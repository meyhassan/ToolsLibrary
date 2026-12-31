/**
 * Pure TypeScript ICO binary encoder supporting embedded PNG frames.
 * Zero dependencies, works in every modern browser.
 */
export async function encodePngBlobsToIco(blobs: { size: number; blob: Blob }[]): Promise<Blob> {
  const frames = await Promise.all(
    blobs.map(async (entry) => ({
      size: entry.size,
      bytes: new Uint8Array(await entry.blob.arrayBuffer()),
    }))
  );

  const count = frames.length;
  const headerSize = 6 + count * 16;
  const totalBytes = headerSize + frames.reduce((acc, f) => acc + f.bytes.byteLength, 0);
  const out = new Uint8Array(totalBytes);
  const view = new DataView(out.buffer);

  // ICONDIR
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: 1 = icon
  view.setUint16(4, count, true); // number of images

  let offset = headerSize;
  frames.forEach((frame, i) => {
    const entryOffset = 6 + i * 16;
    const dim = frame.size >= 256 ? 0 : frame.size;
    view.setUint8(entryOffset, dim); // width
    view.setUint8(entryOffset + 1, dim); // height
    view.setUint8(entryOffset + 2, 0); // palette colors
    view.setUint8(entryOffset + 3, 0); // reserved
    view.setUint16(entryOffset + 4, 1, true); // color planes
    view.setUint16(entryOffset + 6, 32, true); // bits per pixel
    view.setUint32(entryOffset + 8, frame.bytes.byteLength, true); // image size
    view.setUint32(entryOffset + 12, offset, true); // offset
    out.set(frame.bytes, offset);
    offset += frame.bytes.byteLength;
  });

  return new Blob([out], { type: 'image/x-icon' });
}
