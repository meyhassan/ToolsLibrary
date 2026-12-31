import JSZip from 'jszip';
import mammoth from 'mammoth';
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  BorderStyle,
  AlignmentType,
} from 'docx';
import PptxGenJS from 'pptxgenjs';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { pdfjsLib } from './pdfEngine';
import { canvasToBlobSafe, releaseCanvas } from './compatibility';

export function safeWinAnsi(input: string): string {
  return input
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
}

export function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const ALLOWED_TAGS = new Set([
  'P', 'BR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'U', 'S',
  'BLOCKQUOTE', 'CODE', 'PRE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
  'A', 'SUP', 'SUB', 'HR',
]);

/**
 * Strict allowlist HTML sanitizer for Mammoth DOCX output so no scripts,
 * event handlers, iframes, or javascript: URLs can ever execute.
 */
export function sanitizeOfficeHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const walk = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toUpperCase();
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH'].includes(tag)) {
          el.remove();
          continue;
        }
        if (!ALLOWED_TAGS.has(tag)) {
          // Unwrap unknown element while preserving its sanitized children
          walk(el);
          while (el.firstChild) {
            node.insertBefore(el.firstChild, el);
          }
          el.remove();
          continue;
        }
        // Strip unsafe attributes
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (tag === 'A' && name === 'href') {
            const val = attr.value.trim();
            if (!/^https?:\/\//i.test(val) && !/^mailto:/i.test(val) && !val.startsWith('#')) {
              el.removeAttribute(attr.name);
            } else {
              el.setAttribute('rel', 'noopener noreferrer');
              el.setAttribute('target', '_blank');
            }
          } else if ((tag === 'TD' || tag === 'TH') && (name === 'colspan' || name === 'rowspan')) {
            if (!/^\d+$/.test(attr.value)) el.removeAttribute(attr.name);
          } else {
            el.removeAttribute(attr.name);
          }
        }
        walk(el);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
      }
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

// ======================= WORD (.docx) =======================

export interface DocxReadResult {
  html: string;
  plainText: string;
  wordCount: number;
  charCount: number;
  warnings: string[];
}

export async function readDocxFile(file: File): Promise<DocxReadResult> {
  const arrayBuffer = await file.arrayBuffer();
  const [htmlRes, rawRes] = await Promise.all([
    mammoth.convertToHtml({ arrayBuffer }),
    mammoth.extractRawText({ arrayBuffer }),
  ]);
  const plainText = (rawRes.value || '').trim();
  const words = plainText ? plainText.split(/\s+/).filter(Boolean) : [];
  return {
    html: sanitizeOfficeHtml(htmlRes.value || ''),
    plainText,
    wordCount: words.length,
    charCount: plainText.length,
    warnings: htmlRes.messages.slice(0, 6).map((m) => m.message),
  };
}

function parseInlineRuns(line: string, fontSizeHalfPt = 22): TextRun[] {
  const runs: TextRun[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      runs.push(new TextRun({ text: line.slice(lastIndex, match.index), size: fontSizeHalfPt }));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      runs.push(new TextRun({ text: token.slice(2, -2), bold: true, size: fontSizeHalfPt }));
    } else if (token.startsWith('*') && token.endsWith('*')) {
      runs.push(new TextRun({ text: token.slice(1, -1), italics: true, size: fontSizeHalfPt }));
    } else if (token.startsWith('`') && token.endsWith('`')) {
      runs.push(new TextRun({ text: token.slice(1, -1), font: 'Courier New', size: fontSizeHalfPt - 2 }));
    }
    lastIndex = pattern.lastIndex;
  }
  if (lastIndex < line.length) {
    runs.push(new TextRun({ text: line.slice(lastIndex), size: fontSizeHalfPt }));
  }
  return runs.length > 0 ? runs : [new TextRun({ text: '', size: fontSizeHalfPt })];
}

export async function markdownOrTextToDocxBlob(
  rawText: string,
  options: { title?: string; subtitle?: string; pageSize: 'a4' | 'letter'; mode: 'markdown' | 'text' }
): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];

  if (options.title?.trim()) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.TITLE,
        spacing: { after: 120 },
        children: [new TextRun({ text: options.title.trim(), bold: true, size: 44, color: '202321' })],
      })
    );
  }
  if (options.subtitle?.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 260 },
        children: [new TextRun({ text: options.subtitle.trim(), italics: true, size: 24, color: '5C605C' })],
      })
    );
  }

  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      children.push(new Paragraph({ text: '', spacing: { after: 100 } }));
      i++;
      continue;
    }

    if (options.mode === 'markdown') {
      // Pipe table detection
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        const tableLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          const rowText = lines[i].trim();
          if (!/^\|[\s:|-]+\|$/.test(rowText)) {
            tableLines.push(rowText);
          }
          i++;
        }
        if (tableLines.length > 0) {
          const rows = tableLines.map((rl, rIdx) => {
            const cells = rl.slice(1, -1).split('|').map((c) => c.trim());
            return new TableRow({
              children: cells.map(
                (cellText) =>
                  new TableCell({
                    shading: rIdx === 0 ? { fill: 'ECEAE2' } : undefined,
                    margins: { top: 80, bottom: 80, left: 120, right: 120 },
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: cellText, bold: rIdx === 0, size: 20 })],
                      }),
                    ],
                  })
              ),
            });
          });
          children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
          children.push(new Paragraph({ text: '', spacing: { after: 120 } }));
          continue;
        }
      }

      if (trimmed.startsWith('### ')) {
        children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 180, after: 80 }, children: [new TextRun({ text: trimmed.slice(4), bold: true, size: 26 })] }));
        i++;
        continue;
      }
      if (trimmed.startsWith('## ')) {
        children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 220, after: 100 }, children: [new TextRun({ text: trimmed.slice(3), bold: true, size: 30 })] }));
        i++;
        continue;
      }
      if (trimmed.startsWith('# ')) {
        children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 }, children: [new TextRun({ text: trimmed.slice(2), bold: true, size: 34 })] }));
        i++;
        continue;
      }
      if (/^[-*]\s+/.test(trimmed)) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 60 },
            children: parseInlineRuns(trimmed.replace(/^[-*]\s+/, '')),
          })
        );
        i++;
        continue;
      }
      children.push(new Paragraph({ spacing: { after: 120 }, children: parseInlineRuns(trimmed) }));
    } else {
      children.push(new Paragraph({ spacing: { after: 110 }, children: [new TextRun({ text: line, size: 22 })] }));
    }
    i++;
  }

  const pageDims =
    options.pageSize === 'a4'
      ? { width: 11906, height: 16838 }
      : { width: 12240, height: 15840 };

  const doc = new Document({
    title: options.title?.trim() || 'ToolsLibrary Document',
    creator: 'ToolsLibrary',
    sections: [
      {
        properties: {
          page: {
            size: pageDims,
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

// ======================= POWERPOINT (.pptx) =======================

export interface PptxTheme {
  id: 'editorial' | 'slate' | 'forest' | 'midnight';
  label: string;
  bg: string;
  titleColor: string;
  bodyColor: string;
  accent: string;
}

export const PPTX_THEMES: PptxTheme[] = [
  { id: 'editorial', label: 'Warm Editorial', bg: 'F7F5EF', titleColor: '202321', bodyColor: '3F423E', accent: 'D95738' },
  { id: 'slate', label: 'Clean Slate', bg: 'FFFFFF', titleColor: '0F172A', bodyColor: '334155', accent: '2563EB' },
  { id: 'forest', label: 'Botanical Olive', bg: 'F5F6F1', titleColor: '1F291E', bodyColor: '3F4B3C', accent: '5F6F52' },
  { id: 'midnight', label: 'Dark Keynote', bg: '161817', titleColor: 'F7F5EF', bodyColor: 'D1CFC7', accent: 'E86E4E' },
];

export interface SlideDraft {
  id: string;
  title: string;
  body: string; // one bullet per line
  notes: string;
}

export async function createPptxDeckBlob(
  deckTitle: string,
  subtitle: string,
  slides: SlideDraft[],
  themeId: PptxTheme['id']
): Promise<Blob> {
  const theme = PPTX_THEMES.find((t) => t.id === themeId) ?? PPTX_THEMES[0];
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'ToolsLibrary';
  pptx.title = deckTitle || 'Presentation';

  // Cover slide
  const cover = pptx.addSlide();
  cover.background = { color: theme.bg };
  cover.addShape('rect', { x: 0.7, y: 1.9, w: 0.9, h: 0.08, fill: { color: theme.accent } });
  cover.addText(deckTitle || 'Untitled Presentation', {
    x: 0.7,
    y: 2.15,
    w: 8.6,
    h: 1.6,
    fontSize: 38,
    bold: true,
    color: theme.titleColor,
    fontFace: 'Arial',
  });
  if (subtitle.trim()) {
    cover.addText(subtitle.trim(), {
      x: 0.7,
      y: 3.8,
      w: 8.4,
      h: 0.9,
      fontSize: 18,
      color: theme.bodyColor,
      fontFace: 'Arial',
    });
  }

  slides.forEach((s, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: theme.bg };
    slide.addShape('rect', { x: 0, y: 0, w: 10, h: 0.08, fill: { color: theme.accent } });
    slide.addText(s.title || `Slide ${idx + 1}`, {
      x: 0.65,
      y: 0.45,
      w: 8.7,
      h: 0.75,
      fontSize: 26,
      bold: true,
      color: theme.titleColor,
      fontFace: 'Arial',
    });

    const bullets = s.body
      .split('\n')
      .map((l) => l.trim().replace(/^[-*•]\s*/, ''))
      .filter(Boolean);

    if (bullets.length > 0) {
      slide.addText(
        bullets.map((text) => ({
          text,
          options: { bullet: true, breakLine: true, paraSpaceAfter: 8 },
        })),
        {
          x: 0.7,
          y: 1.35,
          w: 8.6,
          h: 3.55,
          fontSize: 18,
          color: theme.bodyColor,
          valign: 'top',
          fontFace: 'Arial',
        }
      );
    }

    slide.addText(`${idx + 2}`, {
      x: 9.0,
      y: 5.15,
      w: 0.55,
      h: 0.3,
      fontSize: 10,
      color: theme.bodyColor,
      align: 'right',
    });

    if (s.notes.trim()) {
      slide.addNotes(s.notes.trim());
    }
  });

  const out = await pptx.write({ outputType: 'blob' });
  return out instanceof Blob ? out : new Blob([out as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

export interface ParsedPptxSlide {
  number: number;
  title: string;
  lines: string[];
  notes: string;
}

function extractDrawingTextParagraphs(xmlText: string): string[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const pNodes = Array.from(doc.getElementsByTagName('*')).filter((el) => el.localName === 'p');
  const lines: string[] = [];
  for (const p of pNodes) {
    const tNodes = Array.from(p.getElementsByTagName('*')).filter((el) => el.localName === 't');
    const line = tNodes.map((t) => t.textContent ?? '').join('').trim();
    if (line) lines.push(line);
  }
  return lines;
}

export async function readPptxFile(file: File): Promise<ParsedPptxSlide[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slidePaths = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = Number.parseInt(a.match(/slide(\d+)/i)?.[1] ?? '0', 10);
      const nb = Number.parseInt(b.match(/slide(\d+)/i)?.[1] ?? '0', 10);
      return na - nb;
    });

  if (slidePaths.length === 0) {
    throw new Error('No slides found. Ensure this is a valid modern .pptx presentation (not legacy .ppt).');
  }

  const slides: ParsedPptxSlide[] = [];
  for (let i = 0; i < slidePaths.length; i++) {
    const path = slidePaths[i];
    const xml = await zip.files[path].async('text');
    const allLines = extractDrawingTextParagraphs(xml);
    const title = allLines[0] ?? `Slide ${i + 1}`;
    const bodyLines = allLines.slice(1);

    // Check matching notes slide if available
    const slideNum = path.match(/slide(\d+)\.xml$/i)?.[1];
    let notes = '';
    const notesPath = slideNum ? `ppt/notesSlides/notesSlide${slideNum}.xml` : '';
    if (notesPath && zip.files[notesPath]) {
      const noteLines = extractDrawingTextParagraphs(await zip.files[notesPath].async('text'));
      // Strip trailing slide number artifact if present
      notes = noteLines.filter((l) => l !== slideNum).join('\n').trim();
    }

    slides.push({ number: i + 1, title, lines: bodyLines, notes });
  }
  return slides;
}

export async function pptxSlidesToPdfBlob(
  slides: ParsedPptxSlide[],
  deckTitle: string,
  includeNotes: boolean
): Promise<Blob> {
  const doc = await PDFDocument.create();
  if (deckTitle) doc.setTitle(safeWinAnsi(deckTitle));
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const pageW = 841.89; // A4 landscape
  const pageH = 595.28;
  const margin = 52;

  for (const s of slides) {
    const page = doc.addPage([pageW, pageH]);
    page.drawRectangle({ x: 0, y: pageH - 8, width: pageW, height: 8, color: rgb(0.85, 0.34, 0.22) });
    page.drawText(safeWinAnsi(s.title), {
      x: margin,
      y: pageH - 68,
      size: 24,
      font: bold,
      color: rgb(0.12, 0.14, 0.13),
      maxWidth: pageW - margin * 2,
    });

    let y = pageH - 116;
    for (const line of s.lines) {
      if (y < (includeNotes && s.notes ? 120 : 54)) break;
      const wrapped = wrapText(safeWinAnsi(`• ${line}`), regular, 14, pageW - margin * 2);
      for (const wLine of wrapped) {
        if (y < (includeNotes && s.notes ? 120 : 54)) break;
        page.drawText(wLine, { x: margin, y, size: 14, font: regular, color: rgb(0.24, 0.26, 0.25) });
        y -= 22;
      }
      y -= 4;
    }

    if (includeNotes && s.notes) {
      page.drawLine({
        start: { x: margin, y: 102 },
        end: { x: pageW - margin, y: 102 },
        thickness: 0.75,
        color: rgb(0.82, 0.8, 0.76),
      });
      const noteText = safeWinAnsi(`Notes: ${s.notes.replace(/\n+/g, ' ')}`);
      const noteLines = wrapText(noteText, regular, 10, pageW - margin * 2).slice(0, 3);
      let ny = 84;
      for (const nl of noteLines) {
        page.drawText(nl, { x: margin, y: ny, size: 10, font: regular, color: rgb(0.45, 0.45, 0.43) });
        ny -= 14;
      }
    }

    page.drawText(`Slide ${s.number} of ${slides.length}`, {
      x: pageW - margin - 80,
      y: 22,
      size: 9,
      font: regular,
      color: rgb(0.5, 0.5, 0.48),
    });
  }

  const bytes = await doc.save();
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

export async function pdfToPptxBlob(
  file: File,
  mode: 'image' | 'text',
  onProgress?: (percent: number, message: string) => void
): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = file.name.replace(/\.pdf$/i, '');

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(Math.round(((i - 1) / pdf.numPages) * 92), `Converting page ${i} of ${pdf.numPages}...`);
    const page = await pdf.getPage(i);
    const slide = pptx.addSlide();

    if (mode === 'image') {
      const vp = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.ceil(vp.width));
      canvas.height = Math.max(1, Math.ceil(vp.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      const { blob } = await canvasToBlobSafe(canvas, 'image/jpeg', 0.86);
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(blob);
      });
      releaseCanvas(canvas);
      const ratio = vp.width / vp.height;
      let w = 10;
      let h = w / ratio;
      if (h > 5.625) {
        h = 5.625;
        w = h * ratio;
      }
      slide.background = { color: 'FFFFFF' };
      slide.addImage({ data: dataUrl, x: (10 - w) / 2, y: (5.625 - h) / 2, w, h });
    } else {
      const content = await page.getTextContent();
      const text = content.items.map((it) => ('str' in it ? it.str : '')).join(' ').replace(/\s+/g, ' ').trim();
      slide.background = { color: 'F7F5EF' };
      slide.addText(`Page ${i}`, { x: 0.6, y: 0.4, w: 8.8, h: 0.6, fontSize: 22, bold: true, color: '202321' });
      slide.addText(text || '(No selectable text found on this page)', {
        x: 0.6,
        y: 1.15,
        w: 8.8,
        h: 4.0,
        fontSize: 13,
        color: '3F423E',
        valign: 'top',
      });
    }
  }

  await pdf.cleanup();
  onProgress?.(98, 'Packaging .pptx presentation...');
  const out = await pptx.write({ outputType: 'blob' });
  onProgress?.(100, 'Complete');
  return out instanceof Blob ? out : new Blob([out as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

// ======================= EXCEL (.xlsx / .csv / .tsv) =======================

export interface ParsedSheet {
  name: string;
  rows: string[][];
}

export function parseCsvOrTsv(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export function rowsToCsv(rows: string[][], delimiter = ','): string {
  return rows
    .map((r) =>
      r
        .map((val) => {
          const s = String(val ?? '');
          if (s.includes(delimiter) || s.includes('"') || s.includes('\n')) {
            return `"${s.replace(/"/g, '""')}"`;
          }
          return s;
        })
        .join(delimiter)
    )
    .join('\n');
}

export function rowsToJsonObjects(rows: string[][]): Record<string, string>[] {
  if (rows.length === 0) return [];
  const headers = rows[0].map((h, i) => h.trim() || `Column_${i + 1}`);
  return rows.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
}

function colRefToIndex(ref: string): number {
  const letters = ref.match(/^[A-Z]+/i)?.[0]?.toUpperCase() ?? '';
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

function indexToColLetters(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export async function readSpreadsheetFile(file: File): Promise<ParsedSheet[]> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const rows = parseCsvOrTsv(await file.text(), ',');
    return [{ name: file.name.replace(/\.csv$/i, ''), rows }];
  }
  if (lower.endsWith('.tsv')) {
    const rows = parseCsvOrTsv(await file.text(), '\t');
    return [{ name: file.name.replace(/\.tsv$/i, ''), rows }];
  }
  if (lower.endsWith('.json')) {
    const parsed = JSON.parse(await file.text());
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      const headers = Array.from(new Set(parsed.flatMap((o) => Object.keys(o as Record<string, unknown>))));
      const rows = [headers, ...parsed.map((o) => headers.map((h) => String((o as Record<string, unknown>)[h] ?? '')))];
      return [{ name: 'Sheet1', rows }];
    }
    throw new Error('JSON must be an array of objects.');
  }

  // Parse modern OOXML .xlsx via JSZip + DOMParser
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const parser = new DOMParser();

  // Shared strings table
  const sharedStrings: string[] = [];
  if (zip.files['xl/sharedStrings.xml']) {
    const sstDoc = parser.parseFromString(await zip.files['xl/sharedStrings.xml'].async('text'), 'application/xml');
    const siNodes = Array.from(sstDoc.getElementsByTagName('*')).filter((el) => el.localName === 'si');
    for (const si of siNodes) {
      const tNodes = Array.from(si.getElementsByTagName('*')).filter((el) => el.localName === 't');
      sharedStrings.push(tNodes.map((t) => t.textContent ?? '').join(''));
    }
  }

  // Workbook sheet names & relationship targets
  const relMap = new Map<string, string>();
  if (zip.files['xl/_rels/workbook.xml.rels']) {
    const relDoc = parser.parseFromString(await zip.files['xl/_rels/workbook.xml.rels'].async('text'), 'application/xml');
    const rels = Array.from(relDoc.getElementsByTagName('*')).filter((el) => el.localName === 'Relationship');
    for (const rel of rels) {
      const id = rel.getAttribute('Id') || '';
      const target = (rel.getAttribute('Target') || '').replace(/^\/?xl\//, '').replace(/^\//, '');
      if (id && target) relMap.set(id, `xl/${target}`);
    }
  }

  const sheetMeta: { name: string; path: string }[] = [];
  if (zip.files['xl/workbook.xml']) {
    const wbDoc = parser.parseFromString(await zip.files['xl/workbook.xml'].async('text'), 'application/xml');
    const sheetEls = Array.from(wbDoc.getElementsByTagName('*')).filter((el) => el.localName === 'sheet');
    for (const sh of sheetEls) {
      const name = sh.getAttribute('name') || 'Sheet';
      const rId = sh.getAttribute('r:id') || sh.getAttribute('id') || '';
      const path = relMap.get(rId);
      if (path && zip.files[path]) {
        sheetMeta.push({ name, path });
      }
    }
  }

  if (sheetMeta.length === 0) {
    Object.keys(zip.files)
      .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p))
      .sort()
      .forEach((path, idx) => sheetMeta.push({ name: `Sheet${idx + 1}`, path }));
  }

  if (sheetMeta.length === 0) {
    throw new Error('No worksheets found. Ensure this is a valid modern .xlsx file (not legacy .xls).');
  }

  const sheets: ParsedSheet[] = [];
  for (const meta of sheetMeta) {
    const shDoc = parser.parseFromString(await zip.files[meta.path].async('text'), 'application/xml');
    const rowNodes = Array.from(shDoc.getElementsByTagName('*')).filter((el) => el.localName === 'row');
    const rows: string[][] = [];
    let maxCols = 0;

    for (const rowEl of rowNodes) {
      const rowArr: string[] = [];
      const cellNodes = Array.from(rowEl.getElementsByTagName('*')).filter((el) => el.localName === 'c');
      for (const cEl of cellNodes) {
        const ref = cEl.getAttribute('r') || '';
        const colIdx = ref ? colRefToIndex(ref) : rowArr.length;
        const type = cEl.getAttribute('t') || '';
        let val = '';
        if (type === 's') {
          const vEl = Array.from(cEl.getElementsByTagName('*')).find((el) => el.localName === 'v');
          const idx = Number.parseInt(vEl?.textContent ?? '', 10);
          val = Number.isNaN(idx) ? '' : sharedStrings[idx] ?? '';
        } else if (type === 'inlineStr') {
          const tNodes = Array.from(cEl.getElementsByTagName('*')).filter((el) => el.localName === 't');
          val = tNodes.map((t) => t.textContent ?? '').join('');
        } else if (type === 'b') {
          const vEl = Array.from(cEl.getElementsByTagName('*')).find((el) => el.localName === 'v');
          val = vEl?.textContent === '1' ? 'TRUE' : 'FALSE';
        } else {
          const vEl = Array.from(cEl.getElementsByTagName('*')).find((el) => el.localName === 'v');
          val = vEl?.textContent ?? '';
        }
        rowArr[colIdx] = val;
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1;
      }
      rows.push(rowArr);
    }

    // Normalize rectangular rows
    const normalized = rows.map((r) => Array.from({ length: maxCols }, (_, idx) => r[idx] ?? ''));
    sheets.push({ name: meta.name, rows: normalized });
  }
  return sheets;
}

/**
 * Pure TypeScript OOXML .xlsx generator (zero CVEs, opens cleanly in Excel, LibreOffice Calc & Google Sheets).
 */
export async function createXlsxBlob(sheets: ParsedSheet[]): Promise<Blob> {
  const safeSheets = sheets.length > 0 ? sheets : [{ name: 'Sheet1', rows: [['']] }];
  const zip = new JSZip();

  const contentTypesSheets = safeSheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${contentTypesSheets}
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  const wbSheetsXml = safeSheets
    .map((s, i) => {
      const safeName = xmlEscape(s.name.replace(/[\\/?*[\]:]/g, '').slice(0, 31) || `Sheet${i + 1}`);
      return `<sheet name="${safeName}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`;
    })
    .join('');

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${wbSheetsXml}</sheets>
</workbook>`
  );

  const wbRelsXml = safeSheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join('');

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${wbRelsXml}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  zip.file(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFECEAE2"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
</styleSheet>`
  );

  safeSheets.forEach((sheet, sIdx) => {
    const rowsXml = sheet.rows
      .map((row, rIdx) => {
        const styleAttr = rIdx === 0 ? ' s="1"' : '';
        const cellsXml = row
          .map((raw, cIdx) => {
            const val = String(raw ?? '');
            const ref = `${indexToColLetters(cIdx)}${rIdx + 1}`;
            const isNum = val.trim() !== '' && /^-?\d+(\.\d+)?$/.test(val.trim()) && val.length < 15;
            if (isNum) {
              return `<c r="${ref}"${styleAttr}><v>${val.trim()}</v></c>`;
            }
            return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${xmlEscape(val)}</t></is></c>`;
          })
          .join('');
        return `<row r="${rIdx + 1}">${cellsXml}</row>`;
      })
      .join('');

    zip.file(
      `xl/worksheets/sheet${sIdx + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${rowsXml}</sheetData>
</worksheet>`
    );
  });

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

// ======================= PDF TABLE & HELPERS =======================

function wrapText(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(cand, size) <= maxWidth) {
      cur = cand;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

export async function tableRowsToPdfBlob(title: string, rows: string[][]): Promise<Blob> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageW = 841.89;
  const pageH = 595.28;
  const margin = 36;
  const maxCols = Math.max(1, ...rows.map((r) => r.length));
  const usableW = pageW - margin * 2;
  const colW = usableW / maxCols;
  const rowH = 22;

  let page = doc.addPage([pageW, pageH]);
  let y = pageH - margin;
  page.drawText(safeWinAnsi(title || 'Spreadsheet Export'), { x: margin, y: y - 16, size: 15, font: bold, color: rgb(0.12, 0.14, 0.13) });
  y -= 34;

  const drawRow = (r: string[], isHeader: boolean, zebra: boolean) => {
    if (isHeader) {
      page.drawRectangle({ x: margin, y: y - rowH, width: usableW, height: rowH, color: rgb(0.92, 0.91, 0.88) });
    } else if (zebra) {
      page.drawRectangle({ x: margin, y: y - rowH, width: usableW, height: rowH, color: rgb(0.97, 0.96, 0.94) });
    }
    for (let c = 0; c < maxCols; c++) {
      const cell = safeWinAnsi(String(r[c] ?? '')).slice(0, Math.max(8, Math.floor(colW / 5.2)));
      page.drawText(cell, {
        x: margin + c * colW + 4,
        y: y - 14,
        size: 9,
        font: isHeader ? bold : font,
        color: rgb(0.14, 0.15, 0.14),
      });
    }
    page.drawLine({
      start: { x: margin, y: y - rowH },
      end: { x: margin + usableW, y: y - rowH },
      thickness: 0.4,
      color: rgb(0.82, 0.81, 0.78),
    });
    y -= rowH;
  };

  const header = rows[0] ?? [];
  if (header.length) drawRow(header, true, false);
  for (let i = 1; i < rows.length; i++) {
    if (y - rowH < margin) {
      page = doc.addPage([pageW, pageH]);
      y = pageH - margin;
      if (header.length) drawRow(header, true, false);
    }
    drawRow(rows[i], false, i % 2 === 0);
  }

  const bytes = await doc.save();
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

// ======================= INVOICE & RESUME BUILDERS =======================

export interface InvoiceData {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  fromName: string;
  fromDetails: string;
  toName: string;
  toDetails: string;
  currency: string;
  taxPct: number;
  discountPct: number;
  notes: string;
  items: { description: string; qty: number; price: number }[];
}

export function calcInvoiceTotals(data: InvoiceData) {
  const subtotal = data.items.reduce((sum, it) => sum + Math.max(0, it.qty) * Math.max(0, it.price), 0);
  const discount = subtotal * (Math.max(0, data.discountPct) / 100);
  const taxable = Math.max(0, subtotal - discount);
  const tax = taxable * (Math.max(0, data.taxPct) / 100);
  const total = taxable + tax;
  return { subtotal, discount, tax, total };
}

export async function generateInvoicePdfBlob(data: InvoiceData): Promise<Blob> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const margin = 48;
  const { subtotal, discount, tax, total } = calcInvoiceTotals(data);
  const fmt = (n: number) => `${safeWinAnsi(data.currency)}${n.toFixed(2)}`;

  page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: rgb(0.85, 0.34, 0.22) });
  page.drawText('INVOICE', { x: margin, y: height - 66, size: 26, font: bold, color: rgb(0.12, 0.14, 0.13) });
  page.drawText(safeWinAnsi(`#${data.invoiceNumber || '001'}`), { x: width - margin - 110, y: height - 56, size: 13, font: bold, color: rgb(0.85, 0.34, 0.22) });
  page.drawText(safeWinAnsi(`Issued: ${data.issueDate}`), { x: width - margin - 110, y: height - 74, size: 9, font, color: rgb(0.4, 0.42, 0.4) });
  if (data.dueDate) page.drawText(safeWinAnsi(`Due: ${data.dueDate}`), { x: width - margin - 110, y: height - 87, size: 9, font, color: rgb(0.4, 0.42, 0.4) });

  // From / To
  page.drawText('FROM', { x: margin, y: height - 122, size: 8, font: bold, color: rgb(0.45, 0.46, 0.43) });
  page.drawText(safeWinAnsi(data.fromName || 'Your Business'), { x: margin, y: height - 138, size: 11, font: bold, color: rgb(0.12, 0.14, 0.13) });
  data.fromDetails.split('\n').slice(0, 4).forEach((l, i) => {
    page.drawText(safeWinAnsi(l), { x: margin, y: height - 152 - i * 13, size: 9.5, font, color: rgb(0.32, 0.34, 0.32) });
  });

  page.drawText('BILL TO', { x: width / 2, y: height - 122, size: 8, font: bold, color: rgb(0.45, 0.46, 0.43) });
  page.drawText(safeWinAnsi(data.toName || 'Client Name'), { x: width / 2, y: height - 138, size: 11, font: bold, color: rgb(0.12, 0.14, 0.13) });
  data.toDetails.split('\n').slice(0, 4).forEach((l, i) => {
    page.drawText(safeWinAnsi(l), { x: width / 2, y: height - 152 - i * 13, size: 9.5, font, color: rgb(0.32, 0.34, 0.32) });
  });

  // Table header
  let y = height - 235;
  page.drawRectangle({ x: margin, y: y - 22, width: width - margin * 2, height: 22, color: rgb(0.93, 0.92, 0.89) });
  page.drawText('Description', { x: margin + 8, y: y - 15, size: 9.5, font: bold, color: rgb(0.12, 0.14, 0.13) });
  page.drawText('Qty', { x: width - margin - 175, y: y - 15, size: 9.5, font: bold, color: rgb(0.12, 0.14, 0.13) });
  page.drawText('Unit Price', { x: width - margin - 128, y: y - 15, size: 9.5, font: bold, color: rgb(0.12, 0.14, 0.13) });
  page.drawText('Amount', { x: width - margin - 58, y: y - 15, size: 9.5, font: bold, color: rgb(0.12, 0.14, 0.13) });
  y -= 22;

  for (const item of data.items) {
    const lineAmt = Math.max(0, item.qty) * Math.max(0, item.price);
    page.drawText(safeWinAnsi(item.description || 'Item').slice(0, 48), { x: margin + 8, y: y - 16, size: 10, font, color: rgb(0.15, 0.17, 0.16) });
    page.drawText(String(item.qty), { x: width - margin - 175, y: y - 16, size: 10, font, color: rgb(0.15, 0.17, 0.16) });
    page.drawText(fmt(item.price), { x: width - margin - 128, y: y - 16, size: 10, font, color: rgb(0.15, 0.17, 0.16) });
    page.drawText(fmt(lineAmt), { x: width - margin - 58, y: y - 16, size: 10, font, color: rgb(0.15, 0.17, 0.16) });
    page.drawLine({ start: { x: margin, y: y - 24 }, end: { x: width - margin, y: y - 24 }, thickness: 0.4, color: rgb(0.84, 0.82, 0.78) });
    y -= 24;
  }

  // Totals
  y -= 18;
  const drawTotalLine = (label: string, val: string, isGrand = false) => {
    page.drawText(label, { x: width - margin - 175, y, size: isGrand ? 12 : 10, font: isGrand ? bold : font, color: rgb(0.14, 0.15, 0.14) });
    page.drawText(val, { x: width - margin - 72, y, size: isGrand ? 12 : 10, font: isGrand ? bold : font, color: isGrand ? rgb(0.85, 0.34, 0.22) : rgb(0.14, 0.15, 0.14) });
    y -= isGrand ? 22 : 16;
  };
  drawTotalLine('Subtotal', fmt(subtotal));
  if (discount > 0) drawTotalLine(`Discount (${data.discountPct}%)`, `-${fmt(discount)}`);
  if (tax > 0) drawTotalLine(`Tax / VAT (${data.taxPct}%)`, fmt(tax));
  drawTotalLine('TOTAL', fmt(total), true);

  if (data.notes.trim()) {
    page.drawText('NOTES', { x: margin, y: 120, size: 8, font: bold, color: rgb(0.45, 0.46, 0.43) });
    data.notes.split('\n').slice(0, 4).forEach((l, i) => {
      page.drawText(safeWinAnsi(l), { x: margin, y: 104 - i * 13, size: 9.5, font, color: rgb(0.32, 0.34, 0.32) });
    });
  }

  const bytes = await doc.save();
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

export async function generateInvoiceDocxBlob(data: InvoiceData): Promise<Blob> {
  const { subtotal, discount, tax, total } = calcInvoiceTotals(data);
  const fmt = (n: number) => `${data.currency}${n.toFixed(2)}`;
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({ text: `INVOICE #${data.invoiceNumber || '001'}`, bold: true, size: 42, color: '202321' }),
            ],
          }),
          new Paragraph({
            spacing: { after: 220 },
            children: [new TextRun({ text: `Issued: ${data.issueDate}${data.dueDate ? `  |  Due: ${data.dueDate}` : ''}`, size: 20, color: '5C605C' })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    children: [
                      new Paragraph({ children: [new TextRun({ text: 'FROM', bold: true, size: 16, color: '747A62' })] }),
                      new Paragraph({ children: [new TextRun({ text: data.fromName || 'Your Business', bold: true, size: 22 })] }),
                      ...data.fromDetails.split('\n').map((l) => new Paragraph({ children: [new TextRun({ text: l, size: 19 })] })),
                    ],
                  }),
                  new TableCell({
                    children: [
                      new Paragraph({ children: [new TextRun({ text: 'BILL TO', bold: true, size: 16, color: '747A62' })] }),
                      new Paragraph({ children: [new TextRun({ text: data.toName || 'Client Name', bold: true, size: 22 })] }),
                      ...data.toDetails.split('\n').map((l) => new Paragraph({ children: [new TextRun({ text: l, size: 19 })] })),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new Paragraph({ text: '', spacing: { after: 200 } }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ['Description', 'Qty', 'Unit Price', 'Amount'].map(
                  (h) =>
                    new TableCell({
                      shading: { fill: 'ECEAE2' },
                      margins: { top: 80, bottom: 80, left: 100, right: 100 },
                      children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20 })] })],
                    })
                ),
              }),
              ...data.items.map(
                (it) =>
                  new TableRow({
                    children: [it.description, String(it.qty), fmt(it.price), fmt(it.qty * it.price)].map(
                      (val) =>
                        new TableCell({
                          margins: { top: 70, bottom: 70, left: 100, right: 100 },
                          children: [new Paragraph({ children: [new TextRun({ text: val, size: 20 })] })],
                        })
                    ),
                  })
              ),
            ],
          }),
          new Paragraph({ text: '', spacing: { after: 180 } }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `Subtotal: ${fmt(subtotal)}`, size: 21 })] }),
          ...(discount > 0 ? [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `Discount (${data.discountPct}%): -${fmt(discount)}`, size: 21 })] })] : []),
          ...(tax > 0 ? [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: `Tax (${data.taxPct}%): ${fmt(tax)}`, size: 21 })] })] : []),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { before: 80, after: 220 },
            children: [new TextRun({ text: `TOTAL: ${fmt(total)}`, bold: true, size: 28, color: 'D95738' })],
          }),
          ...(data.notes.trim()
            ? [
                new Paragraph({ children: [new TextRun({ text: 'NOTES', bold: true, size: 16, color: '747A62' })] }),
                new Paragraph({ children: [new TextRun({ text: data.notes, size: 19 })] }),
              ]
            : []),
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}

export interface ResumeData {
  fullName: string;
  headline: string;
  contact: string;
  summary: string;
  experience: string; // blank-line separated entries
  education: string;
  skills: string; // comma separated
}

export async function generateResumeDocxBlob(data: ResumeData): Promise<Blob> {
  const sections: Paragraph[] = [
    new Paragraph({ children: [new TextRun({ text: data.fullName || 'Your Name', bold: true, size: 42, color: '202321' })] }),
    new Paragraph({ children: [new TextRun({ text: data.headline, bold: true, size: 22, color: 'D95738' })] }),
    new Paragraph({ spacing: { after: 220 }, children: [new TextRun({ text: data.contact, size: 19, color: '5C605C' })] }),
  ];

  const pushSection = (title: string, content: string) => {
    if (!content.trim()) return;
    sections.push(
      new Paragraph({
        spacing: { before: 180, after: 80 },
        border: { bottom: { color: 'D8D5CC', space: 4, style: BorderStyle.SINGLE, size: 6 } },
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 20, color: '202321' })],
      })
    );
    content.split('\n').forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        sections.push(new Paragraph({ text: '', spacing: { after: 60 } }));
      } else if (/^[-*•]\s+/.test(trimmed)) {
        sections.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [new TextRun({ text: trimmed.replace(/^[-*•]\s+/, ''), size: 20 })] }));
      } else {
        sections.push(new Paragraph({ spacing: { after: 55 }, children: [new TextRun({ text: trimmed, size: 20 })] }));
      }
    });
  };

  pushSection('Summary', data.summary);
  pushSection('Experience', data.experience);
  pushSection('Education', data.education);
  pushSection('Skills', data.skills);

  const doc = new Document({
    sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 960, right: 960 } } }, children: sections }],
  });
  return Packer.toBlob(doc);
}

export async function generateResumePdfBlob(data: ResumeData): Promise<Blob> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595.28, 841.89]);
  const margin = 48;
  const maxW = 595.28 - margin * 2;
  let y = 794;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = doc.addPage([595.28, 841.89]);
      y = 794;
    }
  };

  page.drawText(safeWinAnsi(data.fullName || 'Your Name'), { x: margin, y, size: 22, font: bold, color: rgb(0.12, 0.14, 0.13) });
  y -= 20;
  if (data.headline) {
    page.drawText(safeWinAnsi(data.headline), { x: margin, y, size: 11.5, font: bold, color: rgb(0.85, 0.34, 0.22) });
    y -= 16;
  }
  if (data.contact) {
    page.drawText(safeWinAnsi(data.contact), { x: margin, y, size: 9.5, font, color: rgb(0.38, 0.4, 0.38) });
    y -= 26;
  }

  const drawBlock = (title: string, body: string) => {
    if (!body.trim()) return;
    ensureSpace(44);
    page.drawText(title.toUpperCase(), { x: margin, y, size: 10, font: bold, color: rgb(0.12, 0.14, 0.13) });
    page.drawLine({ start: { x: margin, y: y - 4 }, end: { x: margin + maxW, y: y - 4 }, thickness: 0.75, color: rgb(0.82, 0.8, 0.76) });
    y -= 18;
    for (const rawLine of body.split('\n')) {
      const trimmed = rawLine.trim();
      if (!trimmed) { y -= 6; continue; }
      const lines = wrapText(safeWinAnsi(trimmed), font, 10, maxW);
      for (const l of lines) {
        ensureSpace(16);
        page.drawText(l, { x: margin, y, size: 10, font, color: rgb(0.22, 0.24, 0.23) });
        y -= 14;
      }
    }
    y -= 12;
  };

  drawBlock('Summary', data.summary);
  drawBlock('Experience', data.experience);
  drawBlock('Education', data.education);
  drawBlock('Skills', data.skills);

  const bytes = await doc.save();
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}
