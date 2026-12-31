import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { canvasToBlobSafe, releaseCanvas } from './compatibility';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export interface PdfInspectionResult {
  filename: string;
  fileSize: number;
  pageCount: number;
  encrypted: boolean;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
  pages: {
    pageNumber: number;
    widthPt: number;
    heightPt: number;
    widthIn: string;
    heightIn: string;
    rotation: number;
    orientation: string;
  }[];
  pdfVersion: string;
}

export async function getPdfPageCount(bytes: ArrayBuffer): Promise<number> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return doc.getPageCount();
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    onProgress?.(Math.round((i / files.length) * 90), `Reading ${files[i].name}...`);
    const bytes = await files[i].arrayBuffer();
    const doc = await PDFDocument.load(bytes);
    const copiedPages = await merged.copyPages(doc, doc.getPageIndices());
    copiedPages.forEach((p) => merged.addPage(p));
  }
  onProgress?.(95, 'Finalizing merged document...');
  const result = await merged.save();
  onProgress?.(100, 'Complete');
  return result;
}

export async function extractOrReorderPdfPages(
  file: File,
  zeroBasedIndices: number[],
  pageRotations?: Record<number, number>,
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  onProgress?.(20, 'Loading PDF structure...');
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const out = await PDFDocument.create();
  onProgress?.(55, `Copying ${zeroBasedIndices.length} page(s)...`);
  const copied = await out.copyPages(src, zeroBasedIndices);
  copied.forEach((page, i) => {
    const extraRot = pageRotations?.[i] ?? 0;
    if (extraRot !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + extraRot + 360) % 360));
    }
    out.addPage(page);
  });
  onProgress?.(90, 'Saving PDF...');
  const result = await out.save();
  onProgress?.(100, 'Complete');
  return result;
}

export async function splitPdfToSinglePages(
  file: File,
  onProgress?: (percent: number, message: string) => void
): Promise<{ pageNumber: number; bytes: Uint8Array }[]> {
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const results: { pageNumber: number; bytes: Uint8Array }[] = [];

  for (let i = 0; i < total; i++) {
    onProgress?.(Math.round(((i + 1) / total) * 100), `Splitting page ${i + 1} of ${total}...`);
    const out = await PDFDocument.create();
    const [page] = await out.copyPages(src, [i]);
    out.addPage(page);
    results.push({ pageNumber: i + 1, bytes: await out.save() });
  }
  return results;
}

export async function rotatePdfPages(
  file: File,
  angleDelta: number,
  targetIndices?: number[],
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  onProgress?.(25, 'Loading PDF...');
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  const targets = targetIndices && targetIndices.length > 0 ? new Set(targetIndices) : null;

  pages.forEach((page, idx) => {
    if (!targets || targets.has(idx)) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angleDelta + 360) % 360));
    }
  });
  onProgress?.(85, 'Writing rotated PDF...');
  const result = await doc.save();
  onProgress?.(100, 'Complete');
  return result;
}

export async function addPageNumbersToPdf(
  file: File,
  options: {
    position: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right';
    format: 'number' | 'page-of-total';
    startAt: number;
    fontSize: number;
    margin: number;
  },
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  onProgress?.(20, 'Loading PDF...');
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, i) => {
    const num = options.startAt + i;
    const label = options.format === 'page-of-total' ? `Page ${num} of ${options.startAt + total - 1}` : `${num}`;
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, options.fontSize);

    let x = width / 2 - textWidth / 2;
    let y = options.margin;
    if (options.position.startsWith('top')) y = height - options.margin - options.fontSize;
    if (options.position.endsWith('right')) x = width - options.margin - textWidth;
    if (options.position.endsWith('left')) x = options.margin;

    page.drawText(label, {
      x,
      y,
      size: options.fontSize,
      font,
      color: rgb(0.22, 0.24, 0.23),
    });
    onProgress?.(20 + Math.round(((i + 1) / total) * 70), `Numbering page ${i + 1} of ${total}...`);
  });

  const result = await doc.save();
  onProgress?.(100, 'Complete');
  return result;
}

function hexToRgbUnit(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0.45, g: 0.45, b: 0.45 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export async function addWatermarkToPdf(
  file: File,
  options: {
    text: string;
    fontSize: number;
    opacity: number;
    rotation: number;
    colorHex: string;
  },
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  onProgress?.(20, 'Loading PDF...');
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const { r, g, b } = hexToRgbUnit(options.colorHex);

  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(options.text, options.fontSize);
    const angleRad = (options.rotation * Math.PI) / 180;
    const x = width / 2 - (textWidth / 2) * Math.cos(angleRad);
    const y = height / 2 - (textWidth / 2) * Math.sin(angleRad);

    page.drawText(options.text, {
      x,
      y,
      size: options.fontSize,
      font,
      color: rgb(r, g, b),
      opacity: Math.max(0.05, Math.min(1, options.opacity)),
      rotate: degrees(options.rotation),
    });
    onProgress?.(20 + Math.round(((i + 1) / pages.length) * 70), `Watermarking page ${i + 1} of ${pages.length}...`);
  });

  const result = await doc.save();
  onProgress?.(100, 'Complete');
  return result;
}

export async function imagesToPdf(
  files: File[],
  options: {
    pageSize: 'fit' | 'a4' | 'letter';
    orientation: 'portrait' | 'landscape';
    marginPt: number;
  },
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(Math.round((i / files.length) * 90), `Embedding ${file.name}...`);
    let embed;
    const buf = await file.arrayBuffer();
    if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
      embed = await doc.embedPng(buf);
    } else if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
      embed = await doc.embedJpg(buf);
    } else {
      // Convert WebP/GIF/BMP via Canvas to PNG locally before embedding
      const objUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error(`Unable to decode ${file.name}`));
          el.src = objUrl;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable in this browser.');
        ctx.drawImage(img, 0, 0);
        const pngBlob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
        if (!pngBlob) throw new Error(`Could not convert ${file.name} to PNG.`);
        embed = await doc.embedPng(await pngBlob.arrayBuffer());
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    }

    const { width: imgW, height: imgH } = embed.scale(1);
    let pageW = imgW + options.marginPt * 2;
    let pageH = imgH + options.marginPt * 2;

    if (options.pageSize === 'a4') {
      pageW = options.orientation === 'landscape' ? 841.89 : 595.28;
      pageH = options.orientation === 'landscape' ? 595.28 : 841.89;
    } else if (options.pageSize === 'letter') {
      pageW = options.orientation === 'landscape' ? 792 : 612;
      pageH = options.orientation === 'landscape' ? 612 : 792;
    }

    const page = doc.addPage([pageW, pageH]);
    const availW = Math.max(10, pageW - options.marginPt * 2);
    const availH = Math.max(10, pageH - options.marginPt * 2);
    const ratio = Math.min(availW / imgW, availH / imgH, 1);
    const drawW = options.pageSize === 'fit' ? imgW : imgW * ratio;
    const drawH = options.pageSize === 'fit' ? imgH : imgH * ratio;

    page.drawImage(embed, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  onProgress?.(95, 'Saving PDF...');
  const bytes = await doc.save();
  onProgress?.(100, 'Complete');
  return bytes;
}

export async function renderPdfPagesToImages(
  file: File,
  options: { scale: number; format: 'image/png' | 'image/jpeg'; quality: number; maxPages?: number },
  onProgress?: (percent: number, message: string) => void
): Promise<{ pageNumber: number; blob: Blob; dataUrl: string; width: number; height: number }[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const task = pdfjsLib.getDocument({ data: bytes });
  const pdf = await task.promise;
  const total = Math.min(pdf.numPages, options.maxPages ?? pdf.numPages);
  const out: { pageNumber: number; blob: Blob; dataUrl: string; width: number; height: number }[] = [];

  for (let i = 1; i <= total; i++) {
    onProgress?.(Math.round((i / total) * 100), `Rendering page ${i} of ${total}...`);
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: options.scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable.');
    if (options.format === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const { blob } = await canvasToBlobSafe(canvas, options.format, options.quality);
    const dataUrl = canvas.toDataURL(options.format, options.quality);
    out.push({ pageNumber: i, blob, dataUrl, width: canvas.width, height: canvas.height });
    releaseCanvas(canvas);
  }

  await pdf.cleanup();
  return out;
}

export async function renderPdfPageThumbnails(
  file: File,
  thumbWidth = 140,
  onProgress?: (percent: number, message: string) => void
): Promise<{ pageNumber: number; dataUrl: string; width: number; height: number }[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const out: { pageNumber: number; dataUrl: string; width: number; height: number }[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(Math.round((i / pdf.numPages) * 100), `Previewing page ${i} of ${pdf.numPages}...`);
    const page = await pdf.getPage(i);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = thumbWidth / baseVp.width;
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(vp.width);
    canvas.height = Math.ceil(vp.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    out.push({ pageNumber: i, dataUrl: canvas.toDataURL('image/jpeg', 0.72), width: Math.round(baseVp.width), height: Math.round(baseVp.height) });
    releaseCanvas(canvas);
  }

  await pdf.cleanup();
  return out;
}

export async function inspectPdfFile(file: File): Promise<PdfInspectionResult> {
  const buf = await file.arrayBuffer();
  const headerSlice = new TextDecoder('ascii').decode(buf.slice(0, 16));
  const versionMatch = headerSlice.match(/%PDF-(\d+\.\d+)/);
  const pdfVersion = versionMatch ? `PDF ${versionMatch[1]}` : 'Unknown';

  const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = doc.getPages().map((page, idx) => {
    const { width, height } = page.getSize();
    const rot = page.getRotation().angle;
    const orientation = width > height ? 'Landscape' : width === height ? 'Square' : 'Portrait';
    return {
      pageNumber: idx + 1,
      widthPt: Math.round(width),
      heightPt: Math.round(height),
      widthIn: (width / 72).toFixed(2),
      heightIn: (height / 72).toFixed(2),
      rotation: rot,
      orientation,
    };
  });

  const formatDate = (d?: Date) => (d ? d.toLocaleString() : 'Not set');

  return {
    filename: file.name,
    fileSize: file.size,
    pageCount: doc.getPageCount(),
    encrypted: doc.isEncrypted,
    title: doc.getTitle() || 'Not set',
    author: doc.getAuthor() || 'Not set',
    subject: doc.getSubject() || 'Not set',
    keywords: doc.getKeywords() || 'Not set',
    creator: doc.getCreator() || 'Not set',
    producer: doc.getProducer() || 'Not set',
    creationDate: formatDate(doc.getCreationDate()),
    modificationDate: formatDate(doc.getModificationDate()),
    pages,
    pdfVersion,
  };
}

export async function extractTextFromPdf(
  file: File,
  onProgress?: (percent: number, message: string) => void
): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const chunks: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(Math.round((i / pdf.numPages) * 100), `Extracting text from page ${i} of ${pdf.numPages}...`);
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const line = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    chunks.push(`--- Page ${i} ---\n${line}`);
  }

  await pdf.cleanup();
  return chunks.join('\n\n');
}

export { pdfjsLib };
