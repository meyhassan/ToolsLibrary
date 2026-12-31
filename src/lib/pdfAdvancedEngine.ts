import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { pdfjsLib } from './pdfEngine';
import { canvasToBlobSafe, releaseCanvas } from './compatibility';

export function uint8ToPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

/**
 * Browser-side raster compression for heavy/scanned PDFs.
 * Re-renders pages to JPEG at configurable scale & quality and rebuilds a compact PDF.
 * Note: text becomes rasterized image content; ideal for scans, receipts, and photo-heavy PDFs.
 */
export async function compressPdfRaster(
  file: File,
  options: { scale: number; quality: number; grayscale?: boolean },
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const src = await pdfjsLib.getDocument({ data: bytes }).promise;
  const outDoc = await PDFDocument.create();

  for (let i = 1; i <= src.numPages; i++) {
    onProgress?.(Math.round(((i - 1) / src.numPages) * 90), `Processing page ${i} of ${src.numPages}...`);
    const page = await src.getPage(i);
    const origVp = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: options.scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(vp.width));
    canvas.height = Math.max(1, Math.ceil(vp.height));
    const ctx = canvas.getContext('2d', { willReadFrequently: !!options.grayscale });
    if (!ctx) throw new Error('Canvas context unavailable in this browser.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

    if (options.grayscale) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let p = 0; p < d.length; p += 4) {
        const lum = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
        d[p] = lum;
        d[p + 1] = lum;
        d[p + 2] = lum;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    const { blob } = await canvasToBlobSafe(canvas, 'image/jpeg', options.quality);
    const jpgBuf = await blob.arrayBuffer();
    releaseCanvas(canvas);

    const jpgEmbed = await outDoc.embedJpg(jpgBuf);
    const outPage = outDoc.addPage([origVp.width, origVp.height]);
    outPage.drawImage(jpgEmbed, { x: 0, y: 0, width: origVp.width, height: origVp.height });
  }

  await src.cleanup();
  onProgress?.(96, 'Finalizing PDF...');
  const result = await outDoc.save();
  onProgress?.(100, 'Complete');
  return result;
}

/**
 * Renders a single PDF page to a data URL for interactive previews (Sign, Edit, Crop, Redact, Compare).
 */
export async function renderSinglePdfPage(
  file: File,
  pageNumber: number,
  targetWidth = 720
): Promise<{ dataUrl: string; numPages: number; widthPt: number; heightPt: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
  const safePage = Math.max(1, Math.min(doc.numPages, pageNumber));
  const page = await doc.getPage(safePage);
  const baseVp = page.getViewport({ scale: 1 });
  const scale = targetWidth / baseVp.width;
  const vp = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(vp.width));
  canvas.height = Math.max(1, Math.ceil(vp.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
  const dataUrl = canvas.toDataURL('image/png');
  const numPages = doc.numPages;
  releaseCanvas(canvas);
  await doc.cleanup();
  return { dataUrl, numPages, widthPt: baseVp.width, heightPt: baseVp.height };
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mime: string } {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) throw new Error('Invalid signature image data.');
  const header = dataUrl.slice(0, commaIdx);
  const mimeMatch = header.match(/data:([^;]+)/i);
  const mime = mimeMatch ? mimeMatch[1].toLowerCase() : 'image/png';
  const base64 = dataUrl.slice(commaIdx + 1);
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  return { bytes, mime };
}

/**
 * Embeds a signature image onto one or all pages using normalized (0..1) top-left coordinates.
 */
export async function signPdfDocument(
  file: File,
  signatureDataUrl: string,
  options: {
    pageNumber: number; // 1-based
    applyAll: boolean;
    xPct: number; // 0..1 from left
    yPct: number; // 0..1 from top
    widthPct: number; // 0.08..0.6
  }
): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  const doc = await PDFDocument.load(buf);
  const { bytes: sigBytes, mime } = dataUrlToBytes(signatureDataUrl);
  let sigEmbed;
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    sigEmbed = await doc.embedJpg(sigBytes);
  } else if (mime === 'image/png') {
    sigEmbed = await doc.embedPng(sigBytes);
  } else {
    // Convert WebP or other browser-supported image locally to PNG via Canvas
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode signature image.'));
      el.src = signatureDataUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 300;
    canvas.height = img.naturalHeight || 100;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.drawImage(img, 0, 0);
    const pngUrl = canvas.toDataURL('image/png');
    releaseCanvas(canvas);
    sigEmbed = await doc.embedPng(dataUrlToBytes(pngUrl).bytes);
  }
  const ratio = sigEmbed.height / Math.max(1, sigEmbed.width);

  const pages = doc.getPages();
  pages.forEach((page, idx) => {
    if (!options.applyAll && idx + 1 !== options.pageNumber) return;
    const { width, height } = page.getSize();
    const drawW = width * options.widthPct;
    const drawH = drawW * ratio;
    const x = Math.max(0, Math.min(width - drawW, width * options.xPct));
    const y = Math.max(0, Math.min(height - drawH, height - height * options.yPct - drawH));
    page.drawImage(sigEmbed, { x, y, width: drawW, height: drawH });
  });

  return doc.save();
}

export interface PdfAnnotationItem {
  id: string;
  pageNumber: number;
  type: 'text' | 'highlight' | 'box' | 'whiteout';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  text?: string;
  fontSize?: number;
  colorHex: string;
}

function hexToRgbUnit(hex: string) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return rgb(0.12, 0.13, 0.12);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

export async function applyPdfAnnotations(
  file: File,
  annotations: PdfAnnotationItem[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();

  for (const ann of annotations) {
    const page = pages[ann.pageNumber - 1];
    if (!page) continue;
    const { width, height } = page.getSize();
    const x = width * ann.xPct;
    const w = width * ann.wPct;
    const h = height * ann.hPct;
    const y = height - height * ann.yPct - h;

    if (ann.type === 'text' && ann.text) {
      const size = ann.fontSize ?? 14;
      page.drawText(ann.text, {
        x,
        y: height - height * ann.yPct - size,
        size,
        font,
        color: hexToRgbUnit(ann.colorHex),
      });
    } else if (ann.type === 'highlight') {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        color: hexToRgbUnit(ann.colorHex),
        opacity: 0.35,
      });
    } else if (ann.type === 'whiteout') {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        color: rgb(1, 1, 1),
      });
    } else if (ann.type === 'box') {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        borderColor: hexToRgbUnit(ann.colorHex),
        borderWidth: 2,
        opacity: 0.08,
        color: hexToRgbUnit(ann.colorHex),
      });
    }
  }

  return doc.save();
}

/**
 * True permanent redaction: renders affected pages to raster images after painting opaque black
 * rectangles, permanently destroying any underlying selectable text inside redacted regions.
 */
export async function redactPdfPermanently(
  file: File,
  boxes: { pageNumber: number; xPct: number; yPct: number; wPct: number; hPct: number }[],
  onProgress?: (percent: number, message: string) => void
): Promise<Uint8Array> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const srcPdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const outDoc = await PDFDocument.create();

  for (let i = 1; i <= srcPdf.numPages; i++) {
    onProgress?.(Math.round(((i - 1) / srcPdf.numPages) * 90), `Redacting page ${i} of ${srcPdf.numPages}...`);
    const page = await srcPdf.getPage(i);
    const origVp = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(vp.width));
    canvas.height = Math.max(1, Math.ceil(vp.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

    const pageBoxes = boxes.filter((b) => b.pageNumber === i);
    if (pageBoxes.length > 0) {
      ctx.fillStyle = '#000000';
      pageBoxes.forEach((b) => {
        ctx.fillRect(
          b.xPct * canvas.width,
          b.yPct * canvas.height,
          b.wPct * canvas.width,
          b.hPct * canvas.height
        );
      });
    }

    const { blob } = await canvasToBlobSafe(canvas, 'image/jpeg', 0.9);
    const imgBuf = await blob.arrayBuffer();
    releaseCanvas(canvas);
    const embed = await outDoc.embedJpg(imgBuf);
    const newPage = outDoc.addPage([origVp.width, origVp.height]);
    newPage.drawImage(embed, { x: 0, y: 0, width: origVp.width, height: origVp.height });
  }

  await srcPdf.cleanup();
  onProgress?.(100, 'Complete');
  return outDoc.save();
}

export async function cropPdfMargins(
  file: File,
  marginsPct: { top: number; right: number; bottom: number; left: number },
  targetPages?: number[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const pages = doc.getPages();
  const targetSet = targetPages && targetPages.length > 0 ? new Set(targetPages) : null;

  pages.forEach((page, idx) => {
    if (targetSet && !targetSet.has(idx)) return;
    const { width, height } = page.getSize();
    const left = (marginsPct.left / 100) * width;
    const right = (marginsPct.right / 100) * width;
    const bottom = (marginsPct.bottom / 100) * height;
    const top = (marginsPct.top / 100) * height;
    const newW = Math.max(20, width - left - right);
    const newH = Math.max(20, height - top - bottom);
    page.setCropBox(left, bottom, newW, newH);
  });

  return doc.save();
}

export async function flattenPdfForm(file: File): Promise<{ bytes: Uint8Array; fieldCount: number }> {
  const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
  let fieldCount = 0;
  try {
    const form = doc.getForm();
    fieldCount = form.getFields().length;
    if (fieldCount > 0) form.flatten();
  } catch {
    // Document may contain no AcroForm dictionary
  }
  return { bytes: await doc.save(), fieldCount };
}

export async function repairPdfStructure(file: File): Promise<{ bytes: Uint8Array; recoveredPages: number }> {
  const buf = await file.arrayBuffer();
  const src = await PDFDocument.load(buf, { ignoreEncryption: true, updateMetadata: false });
  const fresh = await PDFDocument.create();
  const indices = src.getPageIndices();
  let recoveredPages = 0;

  for (const idx of indices) {
    try {
      const [copied] = await fresh.copyPages(src, [idx]);
      fresh.addPage(copied);
      recoveredPages++;
    } catch {
      // Skip corrupted page gracefully
    }
  }

  if (recoveredPages === 0) {
    throw new Error('No recoverable pages could be extracted from this PDF.');
  }
  return { bytes: await fresh.save({ useObjectStreams: false }), recoveredPages };
}

export async function nUpPdfDocument(
  file: File,
  pagesPerSheet: 2 | 4,
  orientation: 'landscape' | 'portrait'
): Promise<Uint8Array> {
  const src = await PDFDocument.load(await file.arrayBuffer());
  const out = await PDFDocument.create();
  const total = src.getPageCount();
  const embedded = await out.embedPages(src.getPages());

  const sheetW = orientation === 'landscape' ? 841.89 : 595.28;
  const sheetH = orientation === 'landscape' ? 595.28 : 841.89;
  const cols = pagesPerSheet === 2 ? (orientation === 'landscape' ? 2 : 1) : 2;
  const rows = pagesPerSheet === 2 ? (orientation === 'landscape' ? 1 : 2) : 2;
  const pad = 20;
  const cellW = (sheetW - pad * (cols + 1)) / cols;
  const cellH = (sheetH - pad * (rows + 1)) / rows;

  for (let i = 0; i < total; i += pagesPerSheet) {
    const sheet = out.addPage([sheetW, sheetH]);
    for (let slot = 0; slot < pagesPerSheet && i + slot < total; slot++) {
      const ep = embedded[i + slot];
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const scale = Math.min(cellW / ep.width, cellH / ep.height);
      const w = ep.width * scale;
      const h = ep.height * scale;
      const x = pad + col * (cellW + pad) + (cellW - w) / 2;
      const y = sheetH - (pad + (row + 1) * cellH + row * pad) + (cellH - h) / 2;
      sheet.drawPage(ep, { x, y, width: w, height: h });
    }
  }
  return out.save();
}

export async function updatePdfMetadata(
  file: File,
  meta: { title: string; author: string; subject: string; keywords: string; creator: string; producer: string }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await file.arrayBuffer());
  if (meta.title.trim()) doc.setTitle(meta.title.trim());
  if (meta.author.trim()) doc.setAuthor(meta.author.trim());
  if (meta.subject.trim()) doc.setSubject(meta.subject.trim());
  if (meta.keywords.trim()) {
    doc.setKeywords(meta.keywords.split(',').map((k) => k.trim()).filter(Boolean));
  }
  if (meta.creator.trim()) doc.setCreator(meta.creator.trim());
  if (meta.producer.trim()) doc.setProducer(meta.producer.trim());
  doc.setModificationDate(new Date());
  return doc.save();
}

export async function duplicatePdfPages(
  file: File,
  zeroBasedIndices: number[],
  copies: number
): Promise<Uint8Array> {
  const src = await PDFDocument.load(await file.arrayBuffer());
  const out = await PDFDocument.create();
  const safeCopies = Math.max(1, Math.min(20, copies));

  for (const idx of zeroBasedIndices) {
    for (let c = 0; c < safeCopies; c++) {
      const [page] = await out.copyPages(src, [idx]);
      out.addPage(page);
    }
  }
  return out.save();
}

export async function insertBlankPages(
  file: File,
  position: 'start' | 'end' | 'after',
  afterPage: number,
  count: number
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await file.arrayBuffer());
  const first = doc.getPage(0);
  const { width, height } = first ? first.getSize() : { width: 595.28, height: 841.89 };
  const safeCount = Math.max(1, Math.min(20, count));

  let insertIndex = doc.getPageCount();
  if (position === 'start') insertIndex = 0;
  else if (position === 'after') insertIndex = Math.max(0, Math.min(doc.getPageCount(), afterPage));

  for (let i = 0; i < safeCount; i++) {
    doc.insertPage(insertIndex + i, [width, height]);
  }
  return doc.save();
}

/**
 * Clean client-side plain text / basic Markdown / stripped HTML -> paginated PDF generator.
 */
export async function textOrHtmlToPdf(
  rawInput: string,
  options: { inputMode: 'text' | 'html' | 'markdown'; title?: string; pageSize: 'a4' | 'letter'; fontSize: number }
): Promise<Uint8Array> {
  let content = rawInput;
  if (options.inputMode === 'html') {
    const parser = new DOMParser();
    const htmlDoc = parser.parseFromString(rawInput, 'text/html');
    htmlDoc.querySelectorAll('br, p, div, li, h1, h2, h3, h4').forEach((el) => {
      el.appendChild(htmlDoc.createTextNode('\n'));
    });
    content = htmlDoc.body.textContent ?? '';
  } else if (options.inputMode === 'markdown') {
    content = rawInput
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1');
  }

  const doc = await PDFDocument.create();
  if (options.title?.trim()) doc.setTitle(options.title.trim());
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const pageW = options.pageSize === 'a4' ? 595.28 : 612;
  const pageH = options.pageSize === 'a4' ? 841.89 : 792;
  const margin = 48;
  const maxW = pageW - margin * 2;
  const lineH = options.fontSize * 1.48;

  // Replace characters outside WinAnsi safely so StandardFonts never throws
  const safeLineText = (s: string) => s.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');

  let page = doc.addPage([pageW, pageH]);
  let y = pageH - margin;

  if (options.title?.trim()) {
    const cleanTitle = safeLineText(options.title.trim());
    page.drawText(cleanTitle, { x: margin, y: y - 18, size: 18, font: boldFont, color: rgb(0.12, 0.14, 0.13) });
    y -= 38;
  }

  const paragraphs = safeLineText(content).replace(/\r\n/g, '\n').split('\n');
  for (const para of paragraphs) {
    if (!para.trim()) {
      y -= lineH * 0.65;
      if (y < margin + lineH) {
        page = doc.addPage([pageW, pageH]);
        y = pageH - margin;
      }
      continue;
    }

    const words = para.split(/\s+/);
    let currentLine = '';
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, options.fontSize) <= maxW) {
        currentLine = candidate;
      } else {
        if (y < margin + lineH) {
          page = doc.addPage([pageW, pageH]);
          y = pageH - margin;
        }
        page.drawText(currentLine, { x: margin, y: y - options.fontSize, size: options.fontSize, font, color: rgb(0.15, 0.16, 0.15) });
        y -= lineH;
        currentLine = word;
      }
    }
    if (currentLine) {
      if (y < margin + lineH) {
        page = doc.addPage([pageW, pageH]);
        y = pageH - margin;
      }
      page.drawText(currentLine, { x: margin, y: y - options.fontSize, size: options.fontSize, font, color: rgb(0.15, 0.16, 0.15) });
      y -= lineH;
    }
  }

  return doc.save();
}
