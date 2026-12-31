import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Presentation,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  PPTX_THEMES,
  calcInvoiceTotals,
  createPptxDeckBlob,
  createXlsxBlob,
  generateInvoiceDocxBlob,
  generateInvoicePdfBlob,
  generateResumeDocxBlob,
  generateResumePdfBlob,
  markdownOrTextToDocxBlob,
  parseCsvOrTsv,
  pdfToPptxBlob,
  pptxSlidesToPdfBlob,
  readDocxFile,
  readPptxFile,
  readSpreadsheetFile,
  rowsToCsv,
  rowsToJsonObjects,
  tableRowsToPdfBlob,
  type DocxReadResult,
  type InvoiceData,
  type ParsedPptxSlide,
  type ParsedSheet,
  type PptxTheme,
  type ResumeData,
  type SlideDraft,
} from '../../lib/officeEngine';
import { textOrHtmlToPdf, uint8ToPdfBlob } from '../../lib/pdfAdvancedEngine';
import { extractTextFromPdf } from '../../lib/pdfEngine';
import {
  copyToClipboard,
  downloadBlob,
  downloadText,
  formatBytes,
  stripExtension,
  validateFile,
} from '../../lib/fileUtils';
import {
  DropZone,
  InlineAlert,
  ProgressBar,
  accentBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/ToolUI';

export function OfficeToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'word-editor':
      return <WordCreatorTool defaultMode="markdown" heading="Word Document Creator (.docx)" />;
    case 'text-to-word':
      return <WordCreatorTool defaultMode="markdown" heading="Markdown / Text to Word (.docx)" />;
    case 'word-viewer':
      return <WordReaderTool viewMode="viewer" />;
    case 'word-to-pdf':
      return <WordReaderTool viewMode="pdf" />;
    case 'word-to-text':
      return <WordReaderTool viewMode="text" />;
    case 'powerpoint-creator':
      return <PowerPointCreatorTool />;
    case 'powerpoint-viewer':
      return <PowerPointReaderTool viewMode="viewer" />;
    case 'powerpoint-to-text':
      return <PowerPointReaderTool viewMode="text" />;
    case 'powerpoint-to-pdf':
      return <PowerPointReaderTool viewMode="pdf" />;
    case 'excel-viewer':
      return <SpreadsheetReaderTool viewMode="viewer" />;
    case 'excel-to-csv':
      return <SpreadsheetReaderTool viewMode="export" />;
    case 'excel-to-pdf':
      return <SpreadsheetReaderTool viewMode="pdf" />;
    case 'csv-to-excel':
      return <CsvToExcelTool />;
    case 'spreadsheet-editor':
      return <SpreadsheetEditorTool />;
    case 'pdf-to-word-text':
      return <PdfToOfficeTool target="docx" />;
    case 'pdf-to-powerpoint-text':
      return <PdfToOfficeTool target="pptx" />;
    case 'invoice-maker':
      return <InvoiceMakerTool />;
    case 'resume-builder':
      return <ResumeBuilderTool />;
    default:
      return null;
  }
}

// ======================= WORD CREATOR (.docx) =======================

function WordCreatorTool({ defaultMode, heading }: { defaultMode: 'markdown' | 'text'; heading: string }) {
  const [title, setTitle] = useState('Quarterly Project Brief');
  const [subtitle, setSubtitle] = useState('Prepared locally with ToolsLibrary');
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [mode, setMode] = useState<'markdown' | 'text'>(defaultMode);
  const [body, setBody] = useState(
    `# Executive Summary

This document was created directly in your browser using the open-source **docx** library (MIT license). No data is ever uploaded.

## Key Milestones
- Finalize requirements and scope
- Review draft with stakeholders
- Export final deliverables in .docx format

| Phase | Owner | Status |
| --- | --- | --- |
| Research | Product | Complete |
| Build | Engineering | In Progress |
| Launch | Operations | Planned |`
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const wordCount = useMemo(() => body.trim().split(/\s+/).filter(Boolean).length, [body]);

  const exportDocx = async () => {
    if (!body.trim() && !title.trim()) return setError('Enter a document title or content first.');
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const blob = await markdownOrTextToDocxBlob(body, { title, subtitle, pageSize, mode });
      const filename = `${(title.trim() || 'document').toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'document'}.docx`;
      downloadBlob(blob, filename);
      setDone(`Generated ${filename} (${formatBytes(blob.size)}) and started download.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to generate .docx file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-vermilion" aria-hidden="true" />
            <span className="text-sm font-semibold text-ink dark:text-stone-100">{heading}</span>
          </div>
          <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
            {([['markdown', 'Markdown'], ['text', 'Plain Text']] as const).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold ${
                  mode === m ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="docx-title" className={labelClass}>Document title</label>
            <input id="docx-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label htmlFor="docx-sub" className={labelClass}>Subtitle (optional)</label>
            <input id="docx-sub" className={inputClass} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </div>
          <div>
            <label htmlFor="docx-size" className={labelClass}>Page size</label>
            <select id="docx-size" className={inputClass} value={pageSize} onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}>
              <option value="a4">A4 (210 × 297 mm)</option>
              <option value="letter">US Letter (8.5 × 11 in)</option>
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="docx-body" className="text-xs font-medium text-graphite dark:text-stone-300">
              Content {mode === 'markdown' ? '(supports # headings, **bold**, *italic*, - bullets, | tables |)' : '(plain text paragraphs)'}
            </label>
            <span className="text-xs font-mono tabular-nums text-muted dark:text-stone-400">{wordCount} words</span>
          </div>
          <textarea
            id="docx-body"
            rows={12}
            className={`${inputClass} font-mono text-xs leading-relaxed`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>

        {error && <InlineAlert tone="error">{error}</InlineAlert>}
        {done && <InlineAlert tone="success">{done}</InlineAlert>}

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={exportDocx} disabled={busy} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            {busy ? 'Building .docx…' : 'Download Word (.docx)'}
          </button>
          <button type="button" onClick={() => setBody('')} className={secondaryBtnClass}>
            Clear content
          </button>
        </div>
      </div>
    </div>
  );
}

// ======================= WORD READER / CONVERTER (.docx) =======================

function WordReaderTool({ viewMode }: { viewMode: 'viewer' | 'pdf' | 'text' }) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<DocxReadResult | null>(null);
  const [format, setFormat] = useState<'txt' | 'html'>('txt');
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 35, allowedExtensions: ['.docx'] });
    if (err) {
      setError(`${err} Note: legacy binary .doc files are not supported—use modern .docx.`);
      return;
    }
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      const parsed = await readDocxFile(f);
      setFile(f);
      setResult(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to parse this .docx file.');
    } finally {
      setBusy(false);
    }
  };

  const exportPdf = async () => {
    if (!file || !result) return;
    setBusy(true);
    setError(null);
    try {
      const bytes = await textOrHtmlToPdf(result.plainText, {
        inputMode: 'text',
        title: stripExtension(file.name),
        pageSize,
        fontSize: 11,
      });
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}.pdf`);
      setDone(`Converted text content to ${pageSize.toUpperCase()} PDF (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {viewMode === 'pdf' && (
        <InlineAlert tone="info">
          Converts .docx text flow cleanly into a paginated PDF using built-in WinAnsi fonts in your browser. Complex Word layouts, floating shapes, or non-Latin scripts require desktop Word/LibreOffice Print-to-PDF.
        </InlineAlert>
      )}
      <DropZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        label={
          viewMode === 'viewer'
            ? 'Drop a Word (.docx) document to read'
            : viewMode === 'pdf'
            ? 'Drop a Word (.docx) file to convert to PDF'
            : 'Drop a Word (.docx) file to extract text or HTML'
        }
        hint="Modern OpenXML .docx files only. Parsed locally via mammoth (BSD-2-Clause)."
        onFiles={onFile}
      />
      {busy && <InlineAlert tone="info">Reading Word document locally…</InlineAlert>}
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}

      {file && result && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-soft pb-3 dark:border-night-line">
            <div>
              <p className="text-sm font-semibold text-ink dark:text-stone-100">{file.name}</p>
              <p className="text-xs font-mono tabular-nums text-muted dark:text-stone-400">
                {result.wordCount} words · {result.charCount} chars · {formatBytes(file.size)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {viewMode === 'viewer' && (
                <>
                  <button type="button" onClick={() => window.print()} className={secondaryBtnClass}>
                    <Printer className="h-4 w-4" /> Print
                  </button>
                  <button type="button" onClick={() => downloadText(result.plainText, `${stripExtension(file.name)}.txt`)} className={secondaryBtnClass}>
                    <Download className="h-4 w-4" /> Save .txt
                  </button>
                </>
              )}
              {viewMode === 'pdf' && (
                <>
                  <select aria-label="PDF page size" className="min-h-[40px] rounded-lg border border-stone-line bg-paper px-3 text-xs font-medium dark:border-night-line dark:bg-night-raised" value={pageSize} onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}>
                    <option value="a4">A4</option>
                    <option value="letter">US Letter</option>
                  </select>
                  <button type="button" onClick={exportPdf} disabled={busy} className={accentBtnClass}>
                    <Download className="h-4 w-4" /> Download PDF
                  </button>
                </>
              )}
              {viewMode === 'text' && (
                <>
                  <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
                    <button type="button" onClick={() => setFormat('txt')} className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${format === 'txt' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>.txt</button>
                    <button type="button" onClick={() => setFormat('html')} className={`min-h-[34px] rounded-md px-3 text-xs font-semibold ${format === 'html' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>.html</button>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyToClipboard(format === 'txt' ? result.plainText : result.html);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                    className={secondaryBtnClass}
                  >
                    {copied ? <Check className="h-4 w-4 text-olive" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadText(
                        format === 'txt' ? result.plainText : result.html,
                        `${stripExtension(file.name)}.${format}`,
                        format === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8'
                      )
                    }
                    className={accentBtnClass}
                  >
                    <Download className="h-4 w-4" /> Download .{format}
                  </button>
                </>
              )}
            </div>
          </div>

          {viewMode === 'viewer' ? (
            <div
              className="prose max-w-none rounded-lg border border-stone-soft bg-ivory/40 p-6 text-sm leading-relaxed text-ink dark:border-night-line dark:bg-night-raised/30 dark:text-stone-100 [&_h1]:font-display [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-3 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:mt-4 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-stone-line [&_th]:bg-stone-soft [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_td]:border [&_td]:border-stone-line [&_td]:px-3 [&_td]:py-1.5"
              dangerouslySetInnerHTML={{ __html: result.html }}
            />
          ) : (
            <textarea
              readOnly
              rows={12}
              className={`${inputClass} font-mono text-xs leading-relaxed`}
              value={viewMode === 'text' && format === 'html' ? result.html : result.plainText}
            />
          )}
        </div>
      )}
    </div>
  );
}

// ======================= POWERPOINT CREATOR (.pptx) =======================

function PowerPointCreatorTool() {
  const [deckTitle, setDeckTitle] = useState('Annual Strategy Review');
  const [subtitle, setSubtitle] = useState('Prepared with ToolsLibrary — 100% browser-native');
  const [themeId, setThemeId] = useState<PptxTheme['id']>('editorial');
  const [slides, setSlides] = useState<SlideDraft[]>([
    {
      id: 's1',
      title: 'Agenda & Objectives',
      body: 'Review key project outcomes\nIdentify bottlenecks and cost drivers\nAlign on Q1 delivery milestones',
      notes: 'Spend 2 minutes framing the session.',
    },
    {
      id: 's2',
      title: 'Key Takeaways',
      body: 'Browser-first tools eliminate server costs\nZero file uploads strengthen user trust\nOpen-source licensing allows commercial use',
      notes: 'Highlight the zero-budget architecture.',
    },
  ]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const theme = PPTX_THEMES.find((t) => t.id === themeId) ?? PPTX_THEMES[0];
  const activeSlide = slides[activeIdx] ?? slides[0];

  const addSlide = () => {
    const next: SlideDraft = {
      id: `${Date.now()}`,
      title: `Slide ${slides.length + 1}`,
      body: 'Add your first key point\nAdd a supporting insight',
      notes: '',
    };
    setSlides((prev) => [...prev, next]);
    setActiveIdx(slides.length);
  };

  const updateSlide = (patch: Partial<SlideDraft>) => {
    setSlides((prev) => prev.map((s, i) => (i === activeIdx ? { ...s, ...patch } : s)));
  };

  const moveSlide = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
    setActiveIdx(target);
  };

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx(Math.max(0, idx - 1));
  };

  const exportPptx = async () => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const blob = await createPptxDeckBlob(deckTitle, subtitle, slides, themeId);
      const filename = `${(deckTitle.trim() || 'presentation').toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'presentation'}.pptx`;
      downloadBlob(blob, filename);
      setDone(`Created ${slides.length + 1}-slide PowerPoint deck (${formatBytes(blob.size)}) and started download.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to generate .pptx file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="ppt-title" className={labelClass}>Deck title (Cover slide)</label>
            <input id="ppt-title" className={inputClass} value={deckTitle} onChange={(e) => setDeckTitle(e.target.value)} />
          </div>
          <div>
            <label htmlFor="ppt-sub" className={labelClass}>Subtitle</label>
            <input id="ppt-sub" className={inputClass} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </div>
          <div>
            <label htmlFor="ppt-theme" className={labelClass}>Theme</label>
            <select id="ppt-theme" className={inputClass} value={themeId} onChange={(e) => setThemeId(e.target.value as PptxTheme['id'])}>
              {PPTX_THEMES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-graphite dark:text-stone-300">Content Slides ({slides.length})</p>
              <button type="button" onClick={addSlide} className="inline-flex items-center gap-1 rounded-md border border-stone-line px-2.5 py-1 text-xs font-semibold hover:bg-stone-soft dark:border-night-line dark:hover:bg-night-raised">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div className="space-y-1.5 max-h-80 overflow-y-auto">
              {slides.map((s, i) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-1 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                    i === activeIdx
                      ? 'border-vermilion bg-vermilion/5 text-ink dark:text-stone-100'
                      : 'border-stone-soft text-graphite hover:border-stone-line dark:border-night-line dark:text-stone-300'
                  }`}
                >
                  <button type="button" onClick={() => setActiveIdx(i)} className="min-w-0 flex-1 text-left truncate font-medium">
                    {i + 2}. {s.title || 'Untitled'}
                  </button>
                  <div className="flex items-center shrink-0">
                    <button type="button" disabled={i === 0} onClick={() => moveSlide(i, -1)} className="p-1 disabled:opacity-30" aria-label="Move slide up"><ArrowUp className="h-3 w-3" /></button>
                    <button type="button" disabled={i === slides.length - 1} onClick={() => moveSlide(i, 1)} className="p-1 disabled:opacity-30" aria-label="Move slide down"><ArrowDown className="h-3 w-3" /></button>
                    <button type="button" disabled={slides.length <= 1} onClick={() => removeSlide(i)} className="p-1 text-red-700 disabled:opacity-30 dark:text-red-300" aria-label="Delete slide"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {activeSlide && (
            <div className="space-y-4">
              {/* Live 16:9 preview */}
              <div
                className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-stone-line p-6 sm:p-8 flex flex-col"
                style={{ backgroundColor: `#${theme.bg}`, color: `#${theme.bodyColor}` }}
              >
                <div className="absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: `#${theme.accent}` }} />
                <h3 className="font-display text-lg sm:text-2xl font-bold leading-tight" style={{ color: `#${theme.titleColor}` }}>
                  {activeSlide.title || 'Untitled Slide'}
                </h3>
                <ul className="mt-4 list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                  {activeSlide.body.split('\n').filter((l) => l.trim()).map((line, i) => (
                    <li key={i}>{line.replace(/^[-*•]\s*/, '')}</li>
                  ))}
                </ul>
                <span className="mt-auto self-end text-[11px] font-mono opacity-60">{activeIdx + 2}</span>
              </div>

              <div className="grid gap-3">
                <div>
                  <label htmlFor="sl-title" className={labelClass}>Slide heading</label>
                  <input id="sl-title" className={inputClass} value={activeSlide.title} onChange={(e) => updateSlide({ title: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="sl-body" className={labelClass}>Bullet points (one per line)</label>
                  <textarea id="sl-body" rows={4} className={inputClass} value={activeSlide.body} onChange={(e) => updateSlide({ body: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="sl-notes" className={labelClass}>Speaker notes (optional)</label>
                  <input id="sl-notes" className={inputClass} value={activeSlide.notes} onChange={(e) => updateSlide({ notes: e.target.value })} />
                </div>
              </div>
            </div>
          )}
        </div>

        {error && <InlineAlert tone="error">{error}</InlineAlert>}
        {done && <InlineAlert tone="success">{done}</InlineAlert>}

        <button type="button" onClick={exportPptx} disabled={busy} className={accentBtnClass}>
          <Presentation className="h-4 w-4" />
          {busy ? 'Generating .pptx…' : `Download PowerPoint (.pptx · ${slides.length + 1} slides)`}
        </button>
      </div>
    </div>
  );
}

// ======================= POWERPOINT READER / CONVERTER (.pptx) =======================

function PowerPointReaderTool({ viewMode }: { viewMode: 'viewer' | 'text' | 'pdf' }) {
  const [file, setFile] = useState<File | null>(null);
  const [slides, setSlides] = useState<ParsedPptxSlide[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 50, allowedExtensions: ['.pptx'] });
    if (err) return setError(`${err} Note: legacy binary .ppt files are not supported—use modern .pptx.`);
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      const parsed = await readPptxFile(f);
      setFile(f);
      setSlides(parsed);
      setActiveIdx(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to parse .pptx deck.');
    } finally {
      setBusy(false);
    }
  };

  const fullText = useMemo(
    () =>
      slides
        .map((s) => {
          const body = s.lines.map((l) => `- ${l}`).join('\n');
          const notes = includeNotes && s.notes ? `\n\n> Speaker notes: ${s.notes}` : '';
          return `## Slide ${s.number}: ${s.title}\n${body}${notes}`;
        })
        .join('\n\n---\n\n'),
    [slides, includeNotes]
  );

  const exportPdf = async () => {
    if (!file || slides.length === 0) return;
    setBusy(true);
    try {
      const blob = await pptxSlidesToPdfBlob(slides, stripExtension(file.name), includeNotes);
      downloadBlob(blob, `${stripExtension(file.name)}-slides.pdf`);
      setDone(`Exported ${slides.length} slide(s) to landscape PDF (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF export failed.');
    } finally {
      setBusy(false);
    }
  };

  const current = slides[activeIdx];

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        label={
          viewMode === 'viewer'
            ? 'Drop a PowerPoint (.pptx) deck to view'
            : viewMode === 'pdf'
            ? 'Drop a PowerPoint (.pptx) deck to convert to PDF'
            : 'Drop a PowerPoint (.pptx) deck to extract text'
        }
        hint="Extracts slide text and speaker notes locally using OpenXML parsing (JSZip MIT)."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}

      {file && slides.length > 0 && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-soft pb-3 dark:border-night-line">
            <div>
              <p className="text-sm font-semibold">{file.name}</p>
              <p className="text-xs font-mono tabular-nums text-muted">{slides.length} slides · {formatBytes(file.size)}</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-graphite dark:text-stone-300 cursor-pointer">
              <input type="checkbox" checked={includeNotes} onChange={(e) => setIncludeNotes(e.target.checked)} className="h-4 w-4 accent-vermilion" />
              Include speaker notes
            </label>
          </div>

          {viewMode === 'viewer' && current && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button type="button" disabled={activeIdx <= 0} onClick={() => setActiveIdx((i) => i - 1)} className={secondaryBtnClass}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <span className="text-xs font-mono tabular-nums">Slide {current.number} / {slides.length}</span>
                <button type="button" disabled={activeIdx >= slides.length - 1} onClick={() => setActiveIdx((i) => i + 1)} className={secondaryBtnClass}>
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="rounded-xl border border-stone-line bg-ivory p-6 sm:p-8 min-h-[240px] dark:border-night-line dark:bg-night-raised">
                <h3 className="font-display text-2xl font-bold text-ink dark:text-stone-100">{current.title}</h3>
                {current.lines.length > 0 ? (
                  <ul className="mt-4 list-disc pl-5 space-y-2 text-sm text-graphite dark:text-stone-200">
                    {current.lines.map((l, idx) => <li key={idx}>{l}</li>)}
                  </ul>
                ) : (
                  <p className="mt-4 text-xs text-muted">No additional body text on this slide.</p>
                )}
              </div>
              {includeNotes && current.notes && (
                <div className="rounded-lg border border-stone-soft bg-paper p-4 text-xs text-graphite dark:border-night-line dark:bg-night-surface dark:text-stone-300">
                  <p className="font-semibold text-ink dark:text-stone-100 mb-1">Speaker notes</p>
                  <p className="whitespace-pre-wrap">{current.notes}</p>
                </div>
              )}
            </div>
          )}

          {viewMode === 'text' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={async () => { await copyToClipboard(fullText); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }} className={secondaryBtnClass}>
                  {copied ? <Check className="h-4 w-4 text-olive" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy text'}
                </button>
                <button type="button" onClick={() => downloadText(fullText, `${stripExtension(file.name)}.md`)} className={accentBtnClass}>
                  <Download className="h-4 w-4" /> Download Markdown (.md)
                </button>
              </div>
              <textarea readOnly rows={12} className={`${inputClass} font-mono text-xs leading-relaxed`} value={fullText} />
            </div>
          )}

          {viewMode === 'pdf' && (
            <button type="button" onClick={exportPdf} disabled={busy} className={accentBtnClass}>
              <Download className="h-4 w-4" />
              {busy ? 'Building PDF…' : 'Export Slides to Landscape PDF'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ======================= SPREADSHEET READER / CONVERTER (.xlsx / .csv / .tsv) =======================

function SpreadsheetReaderTool({ viewMode }: { viewMode: 'viewer' | 'export' | 'pdf' }) {
  const [file, setFile] = useState<File | null>(null);
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 30, allowedExtensions: ['.xlsx', '.csv', '.tsv', '.json'] });
    if (err) return setError(`${err} Note: legacy binary .xls files are not supported—use .xlsx, .csv, or .tsv.`);
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      const parsed = await readSpreadsheetFile(f);
      setFile(f);
      setSheets(parsed);
      setSheetIdx(0);
      setQuery('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to parse spreadsheet.');
    } finally {
      setBusy(false);
    }
  };

  const sheet = sheets[sheetIdx];
  const filteredRows = useMemo(() => {
    if (!sheet) return [];
    if (!query.trim()) return sheet.rows;
    const q = query.trim().toLowerCase();
    const header = sheet.rows[0];
    const body = sheet.rows.slice(1).filter((r) => r.some((cell) => cell.toLowerCase().includes(q)));
    return header ? [header, ...body] : body;
  }, [sheet, query]);

  const exportCsv = (delimiter: ',' | '\t', ext: 'csv' | 'tsv') => {
    if (!file || !sheet) return;
    downloadText(rowsToCsv(sheet.rows, delimiter), `${stripExtension(file.name)}-${sheet.name}.${ext}`);
    setDone(`Downloaded ${sheet.name}.${ext} (${sheet.rows.length} rows).`);
  };

  const exportJson = () => {
    if (!file || !sheet) return;
    downloadText(JSON.stringify(rowsToJsonObjects(sheet.rows), null, 2), `${stripExtension(file.name)}-${sheet.name}.json`, 'application/json');
    setDone(`Downloaded ${sheet.name}.json.`);
  };

  const exportPdf = async () => {
    if (!file || !sheet) return;
    setBusy(true);
    try {
      const blob = await tableRowsToPdfBlob(`${stripExtension(file.name)} — ${sheet.name}`, sheet.rows);
      downloadBlob(blob, `${stripExtension(file.name)}-${sheet.name}.pdf`);
      setDone(`Exported table to landscape PDF (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF export failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".xlsx,.csv,.tsv,.json"
        label={
          viewMode === 'viewer'
            ? 'Drop an Excel (.xlsx), CSV, or TSV file to view'
            : viewMode === 'pdf'
            ? 'Drop an Excel (.xlsx) or CSV file to export as PDF'
            : 'Drop an Excel (.xlsx) file to convert to CSV, TSV, or JSON'
        }
        hint="Pure OpenXML browser parser—reads worksheets locally with zero uploads."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}

      {file && sheet && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">{file.name}</p>
              <p className="text-xs font-mono tabular-nums text-muted">
                {sheet.rows.length} rows · {sheet.rows[0]?.length ?? 0} cols · {sheets.length} sheet{sheets.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {sheets.map((sh, i) => (
                <button
                  key={`${sh.name}-${i}`}
                  type="button"
                  onClick={() => setSheetIdx(i)}
                  className={`min-h-[36px] rounded-md px-3 text-xs font-semibold border ${
                    i === sheetIdx ? 'border-vermilion bg-vermilion/5 text-ink dark:text-stone-100' : 'border-stone-line text-graphite dark:border-night-line dark:text-stone-400'
                  }`}
                >
                  {sh.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input className={`${inputClass} pl-9`} placeholder="Filter rows…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              {viewMode === 'pdf' ? (
                <button type="button" onClick={exportPdf} disabled={busy} className={accentBtnClass}><Download className="h-4 w-4" /> Export PDF Table</button>
              ) : (
                <>
                  <button type="button" onClick={() => exportCsv(',', 'csv')} className={accentBtnClass}><Download className="h-4 w-4" /> Export CSV</button>
                  <button type="button" onClick={() => exportCsv('\t', 'tsv')} className={secondaryBtnClass}>Export TSV</button>
                  <button type="button" onClick={exportJson} className={secondaryBtnClass}>Export JSON</button>
                </>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-stone-line dark:border-night-line max-h-[420px]">
            <table className="w-full border-collapse text-xs">
              <tbody>
                {filteredRows.slice(0, 200).map((row, rIdx) => (
                  <tr key={rIdx} className={rIdx === 0 ? 'bg-stone-soft font-semibold sticky top-0 dark:bg-night-raised' : 'border-t border-stone-soft hover:bg-ivory/60 dark:border-night-line dark:hover:bg-night-raised/40'}>
                    <td className="border-r border-stone-soft px-2.5 py-2 font-mono text-[11px] text-muted dark:border-night-line">{rIdx + 1}</td>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="border-r border-stone-soft px-3 py-2 whitespace-nowrap dark:border-night-line">{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredRows.length > 200 && (
            <p className="text-xs text-muted">Showing first 200 rows in preview; full {filteredRows.length} rows are included in exports.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ======================= CSV / JSON TO EXCEL (.xlsx) =======================

function CsvToExcelTool() {
  const [mode, setMode] = useState<'csv' | 'tsv' | 'json'>('csv');
  const [sheetName, setSheetName] = useState('Sheet1');
  const [input, setInput] = useState(
    `Product,Category,Quantity,Price
Laptop Stand,Hardware,12,49.50
USB-C Hub,Hardware,25,29.00
Notebook Set,Stationery,40,12.75`
  );
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const text = await f.text();
    setInput(text);
    if (/\.json$/i.test(f.name)) setMode('json');
    else if (/\.tsv$/i.test(f.name)) setMode('tsv');
    else setMode('csv');
  };

  const convert = async () => {
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      let rows: string[][];
      if (mode === 'json') {
        const parsed = JSON.parse(input);
        if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('JSON must be a non-empty array of objects.');
        const headers = Array.from(new Set(parsed.flatMap((o) => (o && typeof o === 'object' ? Object.keys(o) : []))));
        rows = [headers, ...parsed.map((o) => headers.map((h) => String((o as Record<string, unknown>)?.[h] ?? '')))];
      } else {
        rows = parseCsvOrTsv(input, mode === 'tsv' ? '\t' : ',');
      }
      if (!rows.length) throw new Error('No tabular rows found.');
      const blob = await createXlsxBlob([{ name: sheetName.trim() || 'Sheet1', rows }]);
      downloadBlob(blob, `${(sheetName.trim() || 'workbook').toLowerCase().replace(/\s+/g, '-')}.xlsx`);
      setDone(`Created real Excel workbook (.xlsx) with ${rows.length} rows (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept=".csv,.tsv,.json,.txt" label="Optionally drop a CSV, TSV, or JSON file" hint="Or paste structured data directly below to build a real .xlsx workbook." onFiles={onFile} />
      <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className={labelClass}>Input format</p>
            <div className="flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
              {(['csv', 'tsv', 'json'] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={`flex-1 min-h-[38px] rounded-md text-xs font-semibold uppercase ${mode === m ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>{m}</button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="c2x-name" className={labelClass}>Worksheet name</label>
            <input id="c2x-name" className={inputClass} value={sheetName} onChange={(e) => setSheetName(e.target.value)} />
          </div>
        </div>
        <textarea rows={9} className={`${inputClass} font-mono text-xs leading-relaxed`} value={input} onChange={(e) => setInput(e.target.value)} />
        {error && <InlineAlert tone="error">{error}</InlineAlert>}
        {done && <InlineAlert tone="success">{done}</InlineAlert>}
        <button type="button" onClick={convert} disabled={busy} className={accentBtnClass}>
          <FileSpreadsheet className="h-4 w-4" />
          Convert & Download Excel (.xlsx)
        </button>
      </div>
    </div>
  );
}

// ======================= MINI SPREADSHEET EDITOR =======================

function SpreadsheetEditorTool() {
  const [sheetName, setSheetName] = useState('Budget');
  const [rows, setRows] = useState<string[][]>([
    ['Item', 'Category', 'Amount'],
    ['Domain & Hosting', 'Web', '0'],
    ['Software Licenses', 'Tools', '0'],
    ['Design Assets', 'Media', '0'],
  ]);
  const [done, setDone] = useState<string | null>(null);

  const updateCell = (r: number, c: number, val: string) => {
    setRows((prev) => prev.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row)));
  };

  const addRow = () => setRows((prev) => [...prev, Array.from({ length: prev[0]?.length ?? 3 }, () => '')]);
  const addCol = () => setRows((prev) => prev.map((row, i) => [...row, i === 0 ? `Col ${row.length + 1}` : '']));
  const removeLastRow = () => rows.length > 2 && setRows((prev) => prev.slice(0, -1));

  const numericTotals = useMemo(() => {
    const colCount = rows[0]?.length ?? 0;
    return Array.from({ length: colCount }, (_, c) => {
      const nums = rows
        .slice(1)
        .map((r) => Number.parseFloat(r[c]))
        .filter((n) => Number.isFinite(n));
      if (nums.length === 0) return null;
      const sum = nums.reduce((a, b) => a + b, 0);
      return { sum, avg: sum / nums.length, count: nums.length };
    });
  }, [rows]);

  const exportXlsx = async () => {
    const blob = await createXlsxBlob([{ name: sheetName || 'Sheet1', rows }]);
    downloadBlob(blob, `${(sheetName || 'sheet').toLowerCase().replace(/\s+/g, '-')}.xlsx`);
    setDone(`Saved ${sheetName}.xlsx (${formatBytes(blob.size)}).`);
  };

  return (
    <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Sheet name" className="min-h-[40px] rounded-lg border border-stone-line bg-paper px-3 text-sm font-medium dark:border-night-line dark:bg-night-raised" value={sheetName} onChange={(e) => setSheetName(e.target.value)} />
          <button type="button" onClick={addRow} className={secondaryBtnClass}><Plus className="h-4 w-4" /> Row</button>
          <button type="button" onClick={addCol} className={secondaryBtnClass}><Plus className="h-4 w-4" /> Column</button>
          <button type="button" onClick={removeLastRow} disabled={rows.length <= 2} className={secondaryBtnClass}>Remove row</button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => downloadText(rowsToCsv(rows), `${sheetName || 'sheet'}.csv`)} className={secondaryBtnClass}>Export CSV</button>
          <button type="button" onClick={exportXlsx} className={accentBtnClass}><Download className="h-4 w-4" /> Download .xlsx</button>
        </div>
      </div>

      {done && <InlineAlert tone="success">{done}</InlineAlert>}

      <div className="overflow-x-auto rounded-lg border border-stone-line dark:border-night-line">
        <table className="w-full border-collapse text-xs">
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx === 0 ? 'bg-stone-soft dark:bg-night-raised' : 'border-t border-stone-soft dark:border-night-line'}>
                <td className="border-r border-stone-soft px-2.5 py-2 font-mono text-[11px] text-muted dark:border-night-line">{rIdx + 1}</td>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="border-r border-stone-soft p-0 dark:border-night-line">
                    <input
                      value={cell}
                      onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                      className={`w-full min-w-[120px] bg-transparent px-3 py-2.5 focus:outline-none focus:bg-vermilion/5 ${rIdx === 0 ? 'font-semibold' : ''}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-stone-line bg-ivory/70 font-mono text-[11px] dark:border-night-line dark:bg-night-raised/60">
              <td className="border-r border-stone-soft px-2.5 py-2 font-semibold dark:border-night-line">Σ</td>
              {numericTotals.map((stat, i) => (
                <td key={i} className="border-r border-stone-soft px-3 py-2 text-graphite dark:border-night-line dark:text-stone-300">
                  {stat ? `Sum: ${stat.sum.toFixed(2)} · Avg: ${stat.avg.toFixed(2)}` : '—'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ======================= PDF TO WORD (.docx) / POWERPOINT (.pptx) =======================

function PdfToOfficeTool({ target }: { target: 'docx' | 'pptx' }) {
  const [file, setFile] = useState<File | null>(null);
  const [pptxMode, setPptxMode] = useState<'image' | 'text'>('image');
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async () => {
    if (!file) return;
    setError(null);
    setDone(null);
    try {
      if (target === 'docx') {
        const raw = await extractTextFromPdf(file, (percent, message) => setProgress({ percent, message }));
        const blob = await markdownOrTextToDocxBlob(raw, {
          title: stripExtension(file.name),
          pageSize: 'a4',
          mode: 'text',
        });
        downloadBlob(blob, `${stripExtension(file.name)}.docx`);
        setDone(`Extracted selectable text into editable Word file (${formatBytes(blob.size)}).`);
      } else {
        const blob = await pdfToPptxBlob(file, pptxMode, (percent, message) => setProgress({ percent, message }));
        downloadBlob(blob, `${stripExtension(file.name)}.pptx`);
        setDone(`Converted PDF pages into PowerPoint deck (${formatBytes(blob.size)}).`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  return (
    <div className="space-y-5">
      <InlineAlert tone="info">
        {target === 'docx'
          ? 'Extracts selectable text from text-based PDFs into an editable Word (.docx) document. Does not clone complex graphical layouts or run OCR on scanned images.'
          : 'Converts each PDF page into a 16:9 PowerPoint (.pptx) slide—choose Slide Images for exact visual fidelity or Extracted Text for editable slides.'}
      </InlineAlert>
      <DropZone
        accept=".pdf,application/pdf"
        label={target === 'docx' ? 'Drop a PDF to convert to Word (.docx)' : 'Drop a PDF to convert to PowerPoint (.pptx)'}
        hint="Runs locally inside your browser tab with zero server uploads."
        onFiles={(files) => {
          const err = validateFile(files[0], { maxMB: 45, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
          if (err) setError(err);
          else { setError(null); setDone(null); setFile(files[0]); }
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <p className="text-sm font-semibold">{file.name} <span className="font-mono text-xs text-muted">({formatBytes(file.size)})</span></p>
          {target === 'pptx' && (
            <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
              <button type="button" onClick={() => setPptxMode('image')} className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold ${pptxMode === 'image' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Visual Slide Images</button>
              <button type="button" onClick={() => setPptxMode('text')} className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold ${pptxMode === 'text' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Editable Extracted Text</button>
            </div>
          )}
          <button type="button" onClick={run} disabled={!!progress} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            {target === 'docx' ? 'Convert & Download .docx' : 'Convert & Download .pptx'}
          </button>
        </div>
      )}
    </div>
  );
}

// ======================= INVOICE MAKER (PDF & DOCX) =======================

function InvoiceMakerTool() {
  const today = new Date().toISOString().slice(0, 10);
  const [data, setData] = useState<InvoiceData>({
    invoiceNumber: 'INV-2026-001',
    issueDate: today,
    dueDate: '',
    fromName: 'Studio North',
    fromDetails: 'hello@studionorth.example\n120 Market Street',
    toName: 'Acme Corp',
    toDetails: 'accounts@acme.example',
    currency: '$',
    taxPct: 10,
    discountPct: 0,
    notes: 'Thank you for your business.',
    items: [
      { description: 'Website Audit & Optimization', qty: 1, price: 450 },
      { description: 'Consulting Session (hours)', qty: 3, price: 95 },
    ],
  });
  const [done, setDone] = useState<string | null>(null);
  const totals = calcInvoiceTotals(data);

  const updateItem = (idx: number, patch: Partial<InvoiceData['items'][number]>) => {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const exportPdf = async () => {
    const blob = await generateInvoicePdfBlob(data);
    downloadBlob(blob, `${data.invoiceNumber || 'invoice'}.pdf`);
    setDone(`Downloaded invoice PDF (${formatBytes(blob.size)}).`);
  };

  const exportDocx = async () => {
    const blob = await generateInvoiceDocxBlob(data);
    downloadBlob(blob, `${data.invoiceNumber || 'invoice'}.docx`);
    setDone(`Downloaded editable Word invoice (.docx, ${formatBytes(blob.size)}).`);
  };

  return (
    <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-4">
        <div><label htmlFor="inv-num" className={labelClass}>Invoice #</label><input id="inv-num" className={inputClass} value={data.invoiceNumber} onChange={(e) => setData({ ...data, invoiceNumber: e.target.value })} /></div>
        <div><label htmlFor="inv-date" className={labelClass}>Issue date</label><input id="inv-date" type="date" className={inputClass} value={data.issueDate} onChange={(e) => setData({ ...data, issueDate: e.target.value })} /></div>
        <div><label htmlFor="inv-due" className={labelClass}>Due date</label><input id="inv-due" type="date" className={inputClass} value={data.dueDate} onChange={(e) => setData({ ...data, dueDate: e.target.value })} /></div>
        <div><label htmlFor="inv-cur" className={labelClass}>Currency symbol</label><input id="inv-cur" className={inputClass} value={data.currency} onChange={(e) => setData({ ...data, currency: e.target.value })} /></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="inv-from" className={labelClass}>From (Your business)</label>
          <input id="inv-from" className={inputClass} value={data.fromName} onChange={(e) => setData({ ...data, fromName: e.target.value })} />
          <textarea rows={2} className={inputClass} value={data.fromDetails} onChange={(e) => setData({ ...data, fromDetails: e.target.value })} placeholder="Email, address…" />
        </div>
        <div className="space-y-2">
          <label htmlFor="inv-to" className={labelClass}>Bill to (Client)</label>
          <input id="inv-to" className={inputClass} value={data.toName} onChange={(e) => setData({ ...data, toName: e.target.value })} />
          <textarea rows={2} className={inputClass} value={data.toDetails} onChange={(e) => setData({ ...data, toDetails: e.target.value })} placeholder="Email, address…" />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-graphite dark:text-stone-300">Line items</p>
        {data.items.map((it, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_90px_110px_40px] items-center">
            <input className={inputClass} value={it.description} onChange={(e) => updateItem(i, { description: e.target.value })} placeholder="Description" />
            <input type="number" min={0} className={inputClass} value={it.qty} onChange={(e) => updateItem(i, { qty: Number(e.target.value) })} placeholder="Qty" />
            <input type="number" min={0} step="0.01" className={inputClass} value={it.price} onChange={(e) => updateItem(i, { price: Number(e.target.value) })} placeholder="Price" />
            <button type="button" onClick={() => setData((p) => ({ ...p, items: p.items.filter((_, idx) => idx !== i) }))} disabled={data.items.length <= 1} className="flex h-10 w-10 items-center justify-center rounded-md text-red-700 disabled:opacity-30 dark:text-red-300" aria-label="Remove item">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setData((p) => ({ ...p, items: [...p.items, { description: '', qty: 1, price: 0 }] }))} className={secondaryBtnClass}>
          <Plus className="h-4 w-4" /> Add line item
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 border-t border-stone-soft pt-4 dark:border-night-line">
        <div><label htmlFor="inv-disc" className={labelClass}>Discount (%)</label><input id="inv-disc" type="number" min={0} max={100} className={inputClass} value={data.discountPct} onChange={(e) => setData({ ...data, discountPct: Number(e.target.value) })} /></div>
        <div><label htmlFor="inv-tax" className={labelClass}>Tax / VAT (%)</label><input id="inv-tax" type="number" min={0} max={100} className={inputClass} value={data.taxPct} onChange={(e) => setData({ ...data, taxPct: Number(e.target.value) })} /></div>
        <div className="flex flex-col justify-end text-right font-mono tabular-nums">
          <p className="text-xs text-muted">Subtotal {data.currency}{totals.subtotal.toFixed(2)} · Tax {data.currency}{totals.tax.toFixed(2)}</p>
          <p className="text-xl font-bold text-vermilion">{data.currency}{totals.total.toFixed(2)}</p>
        </div>
      </div>

      <div><label htmlFor="inv-notes" className={labelClass}>Notes / payment instructions</label><input id="inv-notes" className={inputClass} value={data.notes} onChange={(e) => setData({ ...data, notes: e.target.value })} /></div>
      {done && <InlineAlert tone="success">{done}</InlineAlert>}

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={exportPdf} className={accentBtnClass}><Download className="h-4 w-4" /> Download Invoice PDF</button>
        <button type="button" onClick={exportDocx} className={primaryBtnClass}><FileText className="h-4 w-4" /> Download Word (.docx)</button>
      </div>
    </div>
  );
}

// ======================= RESUME / CV BUILDER (PDF & DOCX) =======================

function ResumeBuilderTool() {
  const [data, setData] = useState<ResumeData>({
    fullName: 'Layla Hassan',
    headline: 'Product & Frontend Engineer',
    contact: 'layla@example.com · Cairo · github.com/laylahassan',
    summary: 'Detail-oriented engineer focused on accessible, privacy-first web applications and high-performance browser architectures.',
    experience: `Senior Frontend Engineer — Example Studio (2023–Present)\n- Built zero-backend web utilities serving global users\n- Improved mobile responsiveness and Core Web Vitals\n\nWeb Developer — North Digital (2020–2023)\n- Delivered modular React & TypeScript interfaces`,
    education: 'B.Sc. Computer Engineering — 2020',
    skills: 'TypeScript, React, Tailwind CSS, Accessibility, OpenXML, PDF.js, Performance',
  });
  const [done, setDone] = useState<string | null>(null);

  const exportPdf = async () => {
    const blob = await generateResumePdfBlob(data);
    downloadBlob(blob, `${(data.fullName || 'resume').toLowerCase().replace(/\s+/g, '-')}-cv.pdf`);
    setDone(`Exported ATS-friendly resume PDF (${formatBytes(blob.size)}).`);
  };

  const exportDocx = async () => {
    const blob = await generateResumeDocxBlob(data);
    downloadBlob(blob, `${(data.fullName || 'resume').toLowerCase().replace(/\s+/g, '-')}-cv.docx`);
    setDone(`Exported editable Word resume (.docx, ${formatBytes(blob.size)}).`);
  };

  return (
    <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="cv-name" className={labelClass}>Full name</label><input id="cv-name" className={inputClass} value={data.fullName} onChange={(e) => setData({ ...data, fullName: e.target.value })} /></div>
        <div><label htmlFor="cv-head" className={labelClass}>Role / headline</label><input id="cv-head" className={inputClass} value={data.headline} onChange={(e) => setData({ ...data, headline: e.target.value })} /></div>
      </div>
      <div><label htmlFor="cv-contact" className={labelClass}>Contact line (email, location, portfolio)</label><input id="cv-contact" className={inputClass} value={data.contact} onChange={(e) => setData({ ...data, contact: e.target.value })} /></div>
      <div><label htmlFor="cv-sum" className={labelClass}>Professional summary</label><textarea id="cv-sum" rows={3} className={inputClass} value={data.summary} onChange={(e) => setData({ ...data, summary: e.target.value })} /></div>
      <div><label htmlFor="cv-exp" className={labelClass}>Experience (use - bullets)</label><textarea id="cv-exp" rows={6} className={inputClass} value={data.experience} onChange={(e) => setData({ ...data, experience: e.target.value })} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="cv-edu" className={labelClass}>Education</label><textarea id="cv-edu" rows={3} className={inputClass} value={data.education} onChange={(e) => setData({ ...data, education: e.target.value })} /></div>
        <div><label htmlFor="cv-skills" className={labelClass}>Skills</label><textarea id="cv-skills" rows={3} className={inputClass} value={data.skills} onChange={(e) => setData({ ...data, skills: e.target.value })} /></div>
      </div>
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={exportPdf} className={accentBtnClass}><Download className="h-4 w-4" /> Download Resume PDF</button>
        <button type="button" onClick={exportDocx} className={primaryBtnClass}><FileText className="h-4 w-4" /> Download Word (.docx)</button>
      </div>
    </div>
  );
}
