export interface StlInfo {
  format: 'binary' | 'ascii';
  headerText: string;
  triangleCount: number;
  degenerateTriangles: number;
  min: [number, number, number];
  max: [number, number, number];
  size: [number, number, number];
  center: [number, number, number];
  surfaceArea: number;
  volumeAbs: number;
  fileBytes: number;
}

function triangleArea(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number
): number {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  return 0.5 * Math.sqrt(nx * nx + ny * ny + nz * nz);
}

function signedTetraVolume(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number
): number {
  const v321 = cx * by * az;
  const v231 = bx * cy * az;
  const v312 = cx * ay * bz;
  const v132 = ax * cy * bz;
  const v213 = bx * ay * cz;
  const v123 = ax * by * cz;
  return (1 / 6) * (-v321 + v231 + v312 - v132 - v213 + v123);
}

function isBinaryStl(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 84) return false;
  const view = new DataView(buffer);
  const count = view.getUint32(80, true);
  if (84 + count * 50 === buffer.byteLength) return true;
  const header = new TextDecoder().decode(new Uint8Array(buffer, 0, Math.min(256, buffer.byteLength)));
  return !(header.trimStart().startsWith('solid') && header.includes('facet'));
}

export function parseStlBuffer(buffer: ArrayBuffer): StlInfo {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  let surfaceArea = 0;
  let signedVolume = 0;
  let triangleCount = 0;
  let degenerateTriangles = 0;

  const updateBounds = (x: number, y: number, z: number) => {
    if (x < min[0]) min[0] = x;
    if (y < min[1]) min[1] = y;
    if (z < min[2]) min[2] = z;
    if (x > max[0]) max[0] = x;
    if (y > max[1]) max[1] = y;
    if (z > max[2]) max[2] = z;
  };

  if (isBinaryStl(buffer)) {
    const view = new DataView(buffer);
    const headerBytes = new Uint8Array(buffer, 0, 80);
    const headerText = new TextDecoder().decode(headerBytes).replace(/\0/g, '').trim() || '(empty binary header)';
    const expected = view.getUint32(80, true);
    const maxReadable = Math.floor((buffer.byteLength - 84) / 50);
    const count = Math.min(expected, maxReadable);

    let offset = 84;
    for (let i = 0; i < count; i++) {
      // skip normal (12 bytes)
      const ax = view.getFloat32(offset + 12, true);
      const ay = view.getFloat32(offset + 16, true);
      const az = view.getFloat32(offset + 20, true);
      const bx = view.getFloat32(offset + 24, true);
      const by = view.getFloat32(offset + 28, true);
      const bz = view.getFloat32(offset + 32, true);
      const cx = view.getFloat32(offset + 36, true);
      const cy = view.getFloat32(offset + 40, true);
      const cz = view.getFloat32(offset + 44, true);
      offset += 50;

      updateBounds(ax, ay, az);
      updateBounds(bx, by, bz);
      updateBounds(cx, cy, cz);
      const area = triangleArea(ax, ay, az, bx, by, bz, cx, cy, cz);
      if (area < 1e-12) degenerateTriangles++;
      surfaceArea += area;
      signedVolume += signedTetraVolume(ax, ay, az, bx, by, bz, cx, cy, cz);
      triangleCount++;
    }

    if (triangleCount === 0) {
      throw new Error('No triangles found in binary STL file.');
    }

    return {
      format: 'binary',
      headerText,
      triangleCount,
      degenerateTriangles,
      min,
      max,
      size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
      center: [(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2],
      surfaceArea,
      volumeAbs: Math.abs(signedVolume),
      fileBytes: buffer.byteLength,
    };
  }

  // ASCII STL parser
  const text = new TextDecoder().decode(buffer);
  const firstLine = text.split(/\r?\n/)[0]?.replace(/^solid\s*/i, '').trim() || '(unnamed ASCII solid)';
  const vertexRegex = /vertex\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)/gi;
  const verts: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = vertexRegex.exec(text)) !== null) {
    verts.push(Number(m[1]), Number(m[2]), Number(m[3]));
  }
  if (verts.length < 9) {
    throw new Error('No valid STL triangles found in this file.');
  }
  for (let i = 0; i + 8 < verts.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = verts.slice(i, i + 9);
    updateBounds(ax, ay, az);
    updateBounds(bx, by, bz);
    updateBounds(cx, cy, cz);
    const area = triangleArea(ax, ay, az, bx, by, bz, cx, cy, cz);
    if (area < 1e-12) degenerateTriangles++;
    surfaceArea += area;
    signedVolume += signedTetraVolume(ax, ay, az, bx, by, bz, cx, cy, cz);
    triangleCount++;
  }

  return {
    format: 'ascii',
    headerText: firstLine,
    triangleCount,
    degenerateTriangles,
    min,
    max,
    size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]],
    center: [(max[0] + min[0]) / 2, (max[1] + min[1]) / 2, (max[2] + min[2]) / 2],
    surfaceArea,
    volumeAbs: Math.abs(signedVolume),
    fileBytes: buffer.byteLength,
  };
}
