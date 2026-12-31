export interface ImageMetadataReport {
  filename: string;
  mimeType: string;
  format: string;
  fileSize: number;
  width: number;
  height: number;
  aspectRatio: string;
  megapixels: string;
  lastModified: string;
  exif: Record<string, string>;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

const EXIF_TAGS: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'Date Modified',
  0x013b: 'Artist',
  0x8298: 'Copyright',
  0x829a: 'Exposure Time',
  0x829d: 'F-Number',
  0x8827: 'ISO Speed',
  0x9003: 'Date Taken',
  0x920a: 'Focal Length',
  0xa002: 'EXIF Width',
  0xa003: 'EXIF Height',
};

function readString(view: DataView, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    if (offset + i >= view.byteLength) break;
    const code = view.getUint8(offset + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function parseExifFromJpeg(buffer: ArrayBuffer): Record<string, string> {
  const result: Record<string, string> = {};
  const view = new DataView(buffer);
  if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) {
    return result;
  }

  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset, false);
    offset += 2;
    if (marker === 0xffda || marker === 0xffd9) break;
    const segmentLength = view.getUint16(offset, false);
    if (segmentLength < 2 || offset + segmentLength > view.byteLength) break;

    if (marker === 0xffe1 && segmentLength > 10) {
      const header = readString(view, offset + 2, 4);
      if (header === 'Exif') {
        const tiffStart = offset + 8;
        if (tiffStart + 8 <= view.byteLength) {
          const byteOrder = view.getUint16(tiffStart, false);
          const little = byteOrder === 0x4949;
          const ifdOffset = view.getUint32(tiffStart + 4, little);

          const readIfd = (relOffset: number, depth = 0) => {
            if (depth > 2) return;
            const pos = tiffStart + relOffset;
            if (pos + 2 > view.byteLength) return;
            const entries = view.getUint16(pos, little);
            for (let i = 0; i < entries; i++) {
              const entryPos = pos + 2 + i * 12;
              if (entryPos + 12 > view.byteLength) break;
              const tag = view.getUint16(entryPos, little);
              const type = view.getUint16(entryPos + 2, little);
              const count = view.getUint32(entryPos + 4, little);
              const valOffset = entryPos + 8;

              if (tag === 0x8769) {
                const subIfd = view.getUint32(valOffset, little);
                readIfd(subIfd, depth + 1);
                continue;
              }

              const label = EXIF_TAGS[tag];
              if (!label) continue;

              if (type === 2) {
                const strStart = count <= 4 ? valOffset : tiffStart + view.getUint32(valOffset, little);
                const text = readString(view, strStart, count);
                if (text) result[label] = text;
              } else if (type === 3 && count === 1) {
                const v = view.getUint16(valOffset, little);
                if (tag === 0x0112) {
                  const map: Record<number, string> = {
                    1: 'Normal (0°)',
                    3: 'Rotated 180°',
                    6: 'Rotated 90° CW',
                    8: 'Rotated 90° CCW',
                  };
                  result[label] = map[v] || String(v);
                } else {
                  result[label] = String(v);
                }
              } else if (type === 4 && count === 1) {
                result[label] = String(view.getUint32(valOffset, little));
              } else if (type === 5 && count === 1) {
                const ratPos = tiffStart + view.getUint32(valOffset, little);
                if (ratPos + 8 <= view.byteLength) {
                  const num = view.getUint32(ratPos, little);
                  const den = view.getUint32(ratPos + 4, little) || 1;
                  if (tag === 0x829a) {
                    result[label] = num < den ? `1/${Math.round(den / Math.max(num, 1))} s` : `${(num / den).toFixed(2)} s`;
                  } else if (tag === 0x829d) {
                    result[label] = `f/${(num / den).toFixed(1)}`;
                  } else if (tag === 0x920a) {
                    result[label] = `${(num / den).toFixed(1)} mm`;
                  } else {
                    result[label] = `${(num / den).toFixed(2)}`;
                  }
                }
              }
            }
          };

          readIfd(ifdOffset);
        }
      }
      break;
    }
    offset += segmentLength;
  }
  return result;
}

export async function inspectImageFile(file: File): Promise<ImageMetadataReport> {
  const buffer = await file.arrayBuffer();
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser could not decode image dimensions.'));
      el.src = objectUrl;
    });

    const divisor = gcd(img.naturalWidth, img.naturalHeight);
    const aspectRatio = `${Math.round(img.naturalWidth / divisor)}:${Math.round(img.naturalHeight / divisor)}`;
    const megapixels = ((img.naturalWidth * img.naturalHeight) / 1_000_000).toFixed(2);
    const isJpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
    const exif = isJpeg ? parseExifFromJpeg(buffer) : {};

    return {
      filename: file.name,
      mimeType: file.type || 'Unknown',
      format: (file.type.split('/')[1] || file.name.split('.').pop() || 'unknown').toUpperCase(),
      fileSize: file.size,
      width: img.naturalWidth,
      height: img.naturalHeight,
      aspectRatio,
      megapixels: `${megapixels} MP`,
      lastModified: new Date(file.lastModified).toLocaleString(),
      exif,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
