import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Download, RotateCw, RotateCcw, Trash2, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import {
  addPageNumbersToPdf,
  addWatermarkToPdf,
  extractOrReorderPdfPages,
  getPdfPageCount,
  imagesToPdf,
  inspectPdfFile,
  mergePdfFiles,
  pdfjsLib,
  renderPdfPagesToImages,
  renderPdfPageThumbnails,
  rotatePdfPages,
  splitPdfToSinglePages,
  type PdfInspectionResult,
} from '../../lib/pdfEngine';
import { downloadBlob, formatBytes, parsePageRange, stripExtension, validateFile } from '../../lib/fileUtils';
import {
  DropZone,
  FileRow,
  InlineAlert,
  ProgressBar,
  accentBtnClass,
  inputClass,
  labelClass,
  secondaryBtnClass,
} from '../ui/ToolUI';
import { PdfAdvancedToolRouter } from './PdfAdvancedTools';

export function PdfToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'merge-pdf':
      return <MergePdfTool />;
    case 'split-pdf':
      return <SplitPdfTool />;
    case 'extract-pdf-pages':
      return <ExtractOrDeletePdfTool mode="extract" />;
    case 'delete-pdf-pages':
      return <ExtractOrDeletePdfTool mode="delete" />;
    case 'rotate-pdf':
      return <RotatePdfTool />;
    case 'reorder-pdf-pages':
    case 'pdf-page-organizer':
      return <PdfOrganizerTool showControls={toolId === 'pdf-page-organizer'} />;
    case 'add-page-numbers':
      return <AddPageNumbersTool />;
    case 'pdf-watermark':
      return <PdfWatermarkTool />;
    case 'images-to-pdf':
      return <ImagesToPdfTool />;
    case 'pdf-to-images':
      return <PdfToImagesTool />;
    case 'pdf-viewer':
      return <PdfViewerTool />;
    case 'pdf-metadata-viewer':
      return <PdfInspectTool focus="metadata" />;
    case 'pdf-info-checker':
      return <PdfInspectTool focus="info" />;
    default:
      return <PdfAdvancedToolRouter toolId={toolId} />;
  }
}

function pdfBytesToBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/pdf',
  });
}

function MergePdfTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const addFiles = (incoming: File[]) => {
    setError(null);
    setDoneMessage(null);
    const valid: File[] = [];
    for (const f of incoming) {
      const err = validateFile(f, { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
      if (err) {
        setError(err);
      } else {
        valid.push(f);
      }
    }
    if (valid.length) setFiles((prev) => [...prev, ...valid]);
  };

  const move = (idx: number, delta: number) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const runMerge = async () => {
    if (files.length < 2) {
      setError('Add at least two PDF files to merge.');
      return;
    }
    setError(null);
    setDoneMessage(null);
    try {
      const bytes = await mergePdfFiles(files, (percent, message) => setProgress({ percent, message }));
      const blob = pdfBytesToBlob(bytes);
      downloadBlob(blob, 'toolslibrary-merged.pdf');
      setDoneMessage(`Merged ${files.length} files (${formatBytes(blob.size)}) and started download.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to merge these PDFs. Make sure none are password-protected.');
    } finally {
      window.setTimeout(() => setProgress(null), 600);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        multiple
        label="Drop PDF files here to merge"
        hint="Recommended limit: 60 MB total per session. Order can be adjusted below."
        onFiles={addFiles}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {doneMessage && <InlineAlert tone="success">{doneMessage}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {files.length > 0 && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink dark:text-stone-100">
              {files.length} file{files.length === 1 ? '' : 's'} queued · {formatBytes(files.reduce((a, b) => a + b.size, 0))}
            </p>
            <button type="button" onClick={() => setFiles([])} className="text-xs font-medium text-muted hover:text-ink dark:text-stone-400 dark:hover:text-white">
              Clear list
            </button>
          </div>
          <div>
            {files.map((file, i) => (
              <FileRow
                key={`${file.name}-${i}-${file.lastModified}`}
                file={file}
                index={i}
                total={files.length}
                onMoveUp={() => move(i, -1)}
                onMoveDown={() => move(i, 1)}
                onRemove={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
              />
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={runMerge} disabled={files.length < 2 || !!progress} className={accentBtnClass}>
              <Download className="h-4 w-4" />
              Merge PDFs
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SplitPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<'all' | 'range'>('all');
  const [rangeText, setRangeText] = useState('1-2');
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setDone(null);
    try {
      const count = await getPdfPageCount(await f.arrayBuffer());
      setFile(f);
      setPageCount(count);
      setRangeText(count >= 2 ? `1-${Math.min(2, count)}` : '1');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read PDF (it may be encrypted).');
    }
  };

  const runSplit = async () => {
    if (!file) return;
    setError(null);
    setDone(null);
    try {
      if (mode === 'range') {
        const indices = parsePageRange(rangeText, pageCount);
        if (indices.length === 0) throw new Error('Enter at least one valid page number or range.');
        const outBytes = await extractOrReorderPdfPages(file, indices, undefined, (p, m) => setProgress({ percent: p, message: m }));
        const blob = pdfBytesToBlob(outBytes);
        downloadBlob(blob, `${stripExtension(file.name)}-split.pdf`);
        setDone(`Saved ${indices.length} page(s) as a new PDF (${formatBytes(blob.size)}).`);
      } else {
        const parts = await splitPdfToSinglePages(file, (p, m) => setProgress({ percent: p, message: m }));
        const zip = new JSZip();
        const base = stripExtension(file.name);
        parts.forEach((part) => {
          zip.file(`${base}-page-${String(part.pageNumber).padStart(3, '0')}.pdf`, part.bytes);
        });
        setProgress({ percent: 96, message: 'Building ZIP archive...' });
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, `${base}-pages.zip`);
        setDone(`Split into ${parts.length} individual PDFs inside a single ZIP (${formatBytes(zipBlob.size)}).`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Split failed.');
    } finally {
      window.setTimeout(() => setProgress(null), 600);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label="Drop a PDF file to split"
        hint="Split every page into a ZIP bundle or extract a custom page range locally."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-soft pb-3 dark:border-night-line">
            <div>
              <p className="text-sm font-semibold text-ink dark:text-stone-100">{file.name}</p>
              <p className="text-xs text-muted dark:text-stone-400 font-mono tabular-nums">
                {pageCount} page{pageCount === 1 ? '' : 's'} · {formatBytes(file.size)}
              </p>
            </div>
            <button type="button" onClick={() => setFile(null)} className="text-xs font-medium text-muted hover:text-ink dark:text-stone-400 dark:hover:text-white">
              Replace file
            </button>
          </div>
          <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
            <button
              type="button"
              onClick={() => setMode('all')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'all' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
              }`}
            >
              Every page (ZIP)
            </button>
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'range' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
              }`}
            >
              Custom range (PDF)
            </button>
          </div>
          {mode === 'range' && (
            <div className="max-w-sm">
              <label htmlFor="split-range" className={labelClass}>
                Page range (e.g. 1-3, 5)
              </label>
              <input id="split-range" className={inputClass} value={rangeText} onChange={(e) => setRangeText(e.target.value)} />
            </div>
          )}
          <button type="button" onClick={runSplit} disabled={!!progress} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            {mode === 'all' ? 'Split All & Download ZIP' : 'Extract Range as PDF'}
          </button>
        </div>
      )}
    </div>
  );
}

function ExtractOrDeletePdfTool({ mode }: { mode: 'extract' | 'delete' }) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeText, setRangeText] = useState('1');
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
    if (err) return setError(err);
    setError(null);
    setDone(null);
    try {
      const count = await getPdfPageCount(await f.arrayBuffer());
      setFile(f);
      setPageCount(count);
      setRangeText(mode === 'extract' ? `1-${Math.min(2, count)}` : count >= 2 ? '2' : '1');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open PDF.');
    }
  };

  const run = async () => {
    if (!file) return;
    setError(null);
    setDone(null);
    try {
      const selected = parsePageRange(rangeText, pageCount);
      if (!selected.length) throw new Error('Specify at least one page number.');
      let keep: number[];
      if (mode === 'extract') {
        keep = selected;
      } else {
        const dropSet = new Set(selected);
        keep = Array.from({ length: pageCount }, (_, i) => i).filter((i) => !dropSet.has(i));
        if (keep.length === 0) throw new Error('You cannot delete every page in the document.');
      }
      const bytes = await extractOrReorderPdfPages(file, keep, undefined, (p, m) => setProgress({ percent: p, message: m }));
      const blob = pdfBytesToBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-${mode === 'extract' ? 'extracted' : 'trimmed'}.pdf`);
      setDone(`Created new PDF with ${keep.length} page(s) (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operation failed.');
    } finally {
      window.setTimeout(() => setProgress(null), 600);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label={mode === 'extract' ? 'Drop a PDF to extract pages from' : 'Drop a PDF to delete pages from'}
        hint="Specify individual pages or ranges such as 1-3, 5, 8."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <div className="flex items-center justify-between gap-2 border-b border-stone-soft pb-3 dark:border-night-line">
            <div>
              <p className="text-sm font-semibold text-ink dark:text-stone-100">{file.name}</p>
              <p className="text-xs text-muted dark:text-stone-400 font-mono tabular-nums">{pageCount} total pages</p>
            </div>
            <button type="button" onClick={() => setFile(null)} className="text-xs text-muted hover:text-ink dark:text-stone-400">
              Replace file
            </button>
          </div>
          <div className="max-w-sm">
            <label htmlFor="page-spec" className={labelClass}>
              {mode === 'extract' ? 'Pages to keep (e.g. 1-3, 5)' : 'Pages to remove (e.g. 2, 4-5)'}
            </label>
            <input id="page-spec" className={inputClass} value={rangeText} onChange={(e) => setRangeText(e.target.value)} />
          </div>
          <button type="button" onClick={run} disabled={!!progress} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            {mode === 'extract' ? 'Extract Pages & Download' : 'Delete Pages & Download'}
          </button>
        </div>
      )}
    </div>
  );
}

function RotatePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [angle, setAngle] = useState(90);
  const [scope, setScope] = useState<'all' | 'custom'>('all');
  const [rangeText, setRangeText] = useState('1');
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
    if (err) return setError(err);
    setError(null);
    setDone(null);
    try {
      const count = await getPdfPageCount(await f.arrayBuffer());
      setFile(f);
      setPageCount(count);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load PDF.');
    }
  };

  const runRotate = async () => {
    if (!file) return;
    setError(null);
    setDone(null);
    try {
      const targets = scope === 'custom' ? parsePageRange(rangeText, pageCount) : undefined;
      if (scope === 'custom' && (!targets || targets.length === 0)) throw new Error('Enter valid pages to rotate.');
      const bytes = await rotatePdfPages(file, angle, targets, (p, m) => setProgress({ percent: p, message: m }));
      const blob = pdfBytesToBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-rotated.pdf`);
      setDone(`Rotated ${scope === 'all' ? 'all' : targets?.length} page(s) by ${angle}° (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rotation failed.');
    } finally {
      window.setTimeout(() => setProgress(null), 600);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label="Drop a PDF file to rotate"
        hint="Rotate all pages or a specific page range by 90°, 180°, or 270°."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex items-center justify-between gap-2 border-b border-stone-soft pb-3 dark:border-night-line">
            <div>
              <p className="text-sm font-semibold text-ink dark:text-stone-100">{file.name}</p>
              <p className="text-xs text-muted font-mono tabular-nums">{pageCount} pages</p>
            </div>
            <button type="button" onClick={() => setFile(null)} className="text-xs text-muted hover:text-ink dark:text-stone-400">
              Replace file
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className={labelClass}>Rotation angle (clockwise)</p>
              <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
                {[90, 180, 270].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAngle(a)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold font-mono tabular-nums ${
                      angle === a ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
                    }`}
                  >
                    {a}°
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className={labelClass}>Apply to</p>
              <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                    scope === 'all' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
                  }`}
                >
                  All pages
                </button>
                <button
                  type="button"
                  onClick={() => setScope('custom')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                    scope === 'custom' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
                  }`}
                >
                  Selected range
                </button>
              </div>
            </div>
          </div>
          {scope === 'custom' && (
            <div className="max-w-sm">
              <label htmlFor="rot-range" className={labelClass}>
                Page range (e.g. 1, 3-4)
              </label>
              <input id="rot-range" className={inputClass} value={rangeText} onChange={(e) => setRangeText(e.target.value)} />
            </div>
          )}
          <button type="button" onClick={runRotate} disabled={!!progress} className={accentBtnClass}>
            <RotateCw className="h-4 w-4" />
            Rotate & Download PDF
          </button>
        </div>
      )}
    </div>
  );
}

interface OrgPageItem {
  originalIndex: number;
  pageNumber: number;
  dataUrl: string;
  rotation: number;
}

function PdfOrganizerTool({ showControls }: { showControls: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<OrgPageItem[]>([]);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 40, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
    if (err) return setError(err);
    setError(null);
    setDone(null);
    setFile(f);
    setPages([]);
    try {
      const thumbs = await renderPdfPageThumbnails(f, 150, (p, m) => setProgress({ percent: p, message: m }));
      setPages(
        thumbs.map((t, idx) => ({
          originalIndex: idx,
          pageNumber: t.pageNumber,
          dataUrl: t.dataUrl,
          rotation: 0,
        }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to render page previews.');
    } finally {
      window.setTimeout(() => setProgress(null), 400);
    }
  };

  const move = (idx: number, delta: number) => {
    setPages((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const rotate = (idx: number, delta: number) => {
    setPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + delta + 360) % 360 } : p))
    );
  };

  const remove = (idx: number) => {
    setPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const savePdf = async () => {
    if (!file || pages.length === 0) return;
    setError(null);
    setDone(null);
    try {
      const rotations: Record<number, number> = {};
      pages.forEach((p, idx) => {
        if (p.rotation !== 0) rotations[idx] = p.rotation;
      });
      const bytes = await extractOrReorderPdfPages(
        file,
        pages.map((p) => p.originalIndex),
        rotations,
        (p, m) => setProgress({ percent: p, message: m })
      );
      const blob = pdfBytesToBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-organized.pdf`);
      setDone(`Exported organized PDF with ${pages.length} page(s) (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save organized PDF.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label={showControls ? 'Drop a PDF to visually organize pages' : 'Drop a PDF to reorder pages'}
        hint="Thumbnails are rendered directly in your browser using PDF.js. Recommended limit: 40 MB."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {pages.length > 0 && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink dark:text-stone-100">
              {pages.length} page{pages.length === 1 ? '' : 's'} remaining
            </p>
            <button type="button" onClick={savePdf} disabled={!!progress} className={accentBtnClass}>
              <Download className="h-4 w-4" />
              Save Organized PDF
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {pages.map((page, idx) => (
              <div key={`${page.originalIndex}-${idx}`} className="flex flex-col rounded-lg border border-stone-line bg-ivory/60 p-2.5 dark:border-night-line dark:bg-night-raised/50">
                <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-paper dark:bg-night-surface">
                  <img
                    src={page.dataUrl}
                    alt={`Page ${page.pageNumber}`}
                    className="max-h-full max-w-full object-contain transition-transform duration-150"
                    style={{ transform: `rotate(${page.rotation}deg)` }}
                  />
                </div>
                <p className="mt-2 text-center text-xs font-mono tabular-nums text-graphite dark:text-stone-300">
                  Pos {idx + 1} · Orig {page.pageNumber}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
                  <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} className="rounded p-1.5 text-graphite hover:bg-stone-soft disabled:opacity-30 dark:text-stone-300 dark:hover:bg-night-line" aria-label="Move page earlier">
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" disabled={idx === pages.length - 1} onClick={() => move(idx, 1)} className="rounded p-1.5 text-graphite hover:bg-stone-soft disabled:opacity-30 dark:text-stone-300 dark:hover:bg-night-line" aria-label="Move page later">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {showControls && (
                    <>
                      <button type="button" onClick={() => rotate(idx, -90)} className="rounded p-1.5 text-graphite hover:bg-stone-soft dark:text-stone-300 dark:hover:bg-night-line" aria-label="Rotate left">
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => rotate(idx, 90)} className="rounded p-1.5 text-graphite hover:bg-stone-soft dark:text-stone-300 dark:hover:bg-night-line" aria-label="Rotate right">
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => remove(idx)} disabled={pages.length === 1} className="rounded p-1.5 text-red-700 hover:bg-red-100 disabled:opacity-30 dark:text-red-300 dark:hover:bg-red-950/60" aria-label="Remove page">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AddPageNumbersTool() {
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'>('bottom-center');
  const [format, setFormat] = useState<'number' | 'page-of-total'>('page-of-total');
  const [startAt, setStartAt] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [margin, setMargin] = useState(24);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async () => {
    if (!file) return;
    setError(null);
    setDone(null);
    try {
      const bytes = await addPageNumbersToPdf(
        file,
        { position, format, startAt: Math.max(1, startAt), fontSize, margin },
        (p, m) => setProgress({ percent: p, message: m })
      );
      const blob = pdfBytesToBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-numbered.pdf`);
      setDone(`Added page numbers and downloaded (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not number PDF.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label="Drop a PDF to add page numbers"
        hint="Choose placement, label format, starting number, and font size."
        onFiles={(files) => {
          const err = validateFile(files[0], { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
          if (err) setError(err);
          else {
            setError(null);
            setDone(null);
            setFile(files[0]);
          }
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <p className="text-sm font-semibold text-ink dark:text-stone-100">{file.name}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="num-pos" className={labelClass}>Position</label>
              <select id="num-pos" className={inputClass} value={position} onChange={(e) => setPosition(e.target.value as typeof position)}>
                <option value="bottom-center">Bottom center</option>
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="top-center">Top center</option>
                <option value="top-right">Top right</option>
              </select>
            </div>
            <div>
              <label htmlFor="num-fmt" className={labelClass}>Format</label>
              <select id="num-fmt" className={inputClass} value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
                <option value="page-of-total">Page 1 of N</option>
                <option value="number">1, 2, 3...</option>
              </select>
            </div>
            <div>
              <label htmlFor="num-start" className={labelClass}>Starting number</label>
              <input id="num-start" type="number" min={1} className={inputClass} value={startAt} onChange={(e) => setStartAt(Number(e.target.value) || 1)} />
            </div>
            <div>
              <label htmlFor="num-size" className={labelClass}>Font size (pt)</label>
              <input id="num-size" type="number" min={7} max={36} className={inputClass} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value) || 11)} />
            </div>
            <div>
              <label htmlFor="num-margin" className={labelClass}>Edge margin (pt)</label>
              <input id="num-margin" type="number" min={8} max={96} className={inputClass} value={margin} onChange={(e) => setMargin(Number(e.target.value) || 24)} />
            </div>
          </div>
          <button type="button" onClick={run} disabled={!!progress} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Apply Numbers & Download
          </button>
        </div>
      )}
    </div>
  );
}

function PdfWatermarkTool() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(0.25);
  const [rotation, setRotation] = useState(40);
  const [colorHex, setColorHex] = useState('#D95738');
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async () => {
    if (!file) return;
    if (!text.trim()) return setError('Enter watermark text first.');
    setError(null);
    setDone(null);
    try {
      const bytes = await addWatermarkToPdf(
        file,
        { text: text.trim(), fontSize, opacity, rotation, colorHex },
        (p, m) => setProgress({ percent: p, message: m })
      );
      const blob = pdfBytesToBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-watermarked.pdf`);
      setDone(`Watermark applied across all pages (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to watermark PDF.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label="Drop a PDF to watermark"
        hint="Stamp diagonal or flat text across every page without uploading."
        onFiles={(files) => {
          const err = validateFile(files[0], { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
          if (err) setError(err);
          else {
            setError(null);
            setDone(null);
            setFile(files[0]);
          }
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <p className="text-sm font-semibold text-ink dark:text-stone-100">{file.name}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label htmlFor="wm-text" className={labelClass}>Watermark text</label>
              <input id="wm-text" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
            <div>
              <label htmlFor="wm-size" className={labelClass}>Font size ({fontSize} pt)</label>
              <input id="wm-size" type="range" min={16} max={96} className="w-full accent-vermilion" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="wm-opacity" className={labelClass}>Opacity ({Math.round(opacity * 100)}%)</label>
              <input id="wm-opacity" type="range" min={0.05} max={0.9} step={0.05} className="w-full accent-vermilion" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="wm-rot" className={labelClass}>Angle ({rotation}°)</label>
              <input id="wm-rot" type="range" min={-90} max={90} className="w-full accent-vermilion" value={rotation} onChange={(e) => setRotation(Number(e.target.value))} />
            </div>
            <div>
              <label htmlFor="wm-color" className={labelClass}>Color</label>
              <input id="wm-color" type="color" className="h-10 w-24 cursor-pointer rounded border border-stone-line bg-paper p-1 dark:border-night-line dark:bg-night-raised" value={colorHex} onChange={(e) => setColorHex(e.target.value)} />
            </div>
          </div>
          <button type="button" onClick={run} disabled={!!progress} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Apply Watermark & Download
          </button>
        </div>
      )}
    </div>
  );
}

function ImagesToPdfTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [marginPt, setMarginPt] = useState(24);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const addFiles = (incoming: File[]) => {
    setError(null);
    setDone(null);
    const valid: File[] = [];
    for (const f of incoming) {
      const err = validateFile(f, {
        maxMB: 25,
        allowedTypes: ['image/*'],
        allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
      });
      if (err) setError(err);
      else valid.push(f);
    }
    if (valid.length) setFiles((prev) => [...prev, ...valid]);
  };

  const move = (idx: number, delta: number) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const run = async () => {
    if (!files.length) return;
    setError(null);
    setDone(null);
    try {
      const bytes = await imagesToPdf(
        files,
        { pageSize, orientation, marginPt },
        (p, m) => setProgress({ percent: p, message: m })
      );
      const blob = pdfBytesToBlob(bytes);
      downloadBlob(blob, 'toolslibrary-images.pdf');
      setDone(`Converted ${files.length} image(s) into PDF (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Image-to-PDF conversion failed.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        label="Drop JPG, PNG, or WebP images"
        hint="Arrange your image order and choose A4, Letter, or auto-fit page dimensions."
        onFiles={addFiles}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {files.length > 0 && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="i2p-size" className={labelClass}>Page size</label>
              <select id="i2p-size" className={inputClass} value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)}>
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="fit">Fit to image size</option>
              </select>
            </div>
            <div>
              <label htmlFor="i2p-orient" className={labelClass}>Orientation</label>
              <select id="i2p-orient" className={inputClass} disabled={pageSize === 'fit'} value={orientation} onChange={(e) => setOrientation(e.target.value as typeof orientation)}>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label htmlFor="i2p-margin" className={labelClass}>Margin ({marginPt} pt)</label>
              <input id="i2p-margin" type="number" min={0} max={96} className={inputClass} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value) || 0)} />
            </div>
          </div>
          <div>
            {files.map((f, i) => (
              <FileRow
                key={`${f.name}-${i}-${f.lastModified}`}
                file={f}
                index={i}
                total={files.length}
                onMoveUp={() => move(i, -1)}
                onMoveDown={() => move(i, 1)}
                onRemove={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={run} disabled={!!progress} className={accentBtnClass}>
              <Download className="h-4 w-4" />
              Create PDF
            </button>
            <button type="button" onClick={() => setFiles([])} className={secondaryBtnClass}>
              Clear images
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PdfToImagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(0.9);
  const [results, setResults] = useState<{ pageNumber: number; blob: Blob; dataUrl: string; width: number; height: number }[]>([]);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const render = async (targetFile?: File) => {
    const f = targetFile ?? file;
    if (!f) return;
    setError(null);
    setResults([]);
    try {
      const rendered = await renderPdfPagesToImages(
        f,
        { scale, format, quality },
        (p, m) => setProgress({ percent: p, message: m })
      );
      setResults(rendered);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to render PDF pages.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  const downloadAll = async () => {
    if (!file || !results.length) return;
    const zip = new JSZip();
    const base = stripExtension(file.name);
    const ext = format === 'image/png' ? 'png' : 'jpg';
    results.forEach((r) => {
      zip.file(`${base}-page-${String(r.pageNumber).padStart(3, '0')}.${ext}`, r.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${base}-images.zip`);
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label="Drop a PDF to render as images"
        hint="Export every page as crisp PNG or JPG images individually or bundled in a ZIP."
        onFiles={(files) => {
          const err = validateFile(files[0], { maxMB: 50, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
          if (err) setError(err);
          else {
            setError(null);
            setFile(files[0]);
            setResults([]);
          }
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="p2i-fmt" className={labelClass}>Output format</label>
              <select id="p2i-fmt" className={inputClass} value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
                <option value="image/png">PNG (lossless)</option>
                <option value="image/jpeg">JPG (compact)</option>
              </select>
            </div>
            <div>
              <label htmlFor="p2i-scale" className={labelClass}>Resolution scale</label>
              <select id="p2i-scale" className={inputClass} value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                <option value={1}>1x (Fast preview)</option>
                <option value={1.5}>1.5x (Standard)</option>
                <option value={2}>2x (Sharp)</option>
                <option value={3}>3x (High DPI)</option>
              </select>
            </div>
            {format === 'image/jpeg' && (
              <div>
                <label htmlFor="p2i-q" className={labelClass}>JPG quality ({Math.round(quality * 100)}%)</label>
                <input id="p2i-q" type="range" min={0.4} max={1} step={0.05} className="w-full accent-vermilion" value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => render()} disabled={!!progress} className={accentBtnClass}>
              Render Pages
            </button>
            {results.length > 0 && (
              <button type="button" onClick={downloadAll} className={secondaryBtnClass}>
                <Download className="h-4 w-4" />
                Download All as ZIP ({results.length})
              </button>
            )}
          </div>
          {results.length > 0 && (
            <div className="grid grid-cols-2 gap-4 pt-2 sm:grid-cols-3 lg:grid-cols-4">
              {results.map((r) => (
                <div key={r.pageNumber} className="rounded-lg border border-stone-line bg-ivory/60 p-2.5 dark:border-night-line dark:bg-night-raised/50">
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded bg-paper dark:bg-night-surface">
                    <img src={r.dataUrl} alt={`Rendered page ${r.pageNumber}`} className="max-h-full max-w-full object-contain" />
                  </div>
                  <p className="mt-2 text-xs text-muted font-mono tabular-nums">
                    Page {r.pageNumber} · {r.width}×{r.height}
                  </p>
                  <button
                    type="button"
                    onClick={() => downloadBlob(r.blob, `${stripExtension(file.name)}-p${r.pageNumber}.${format === 'image/png' ? 'png' : 'jpg'}`)}
                    className="mt-2 w-full rounded-md border border-stone-line bg-paper py-1.5 text-xs font-medium text-ink hover:bg-stone-soft dark:border-night-line dark:bg-night-surface dark:text-stone-100 dark:hover:bg-night-line"
                  >
                    Download ({formatBytes(r.blob.size)})
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PdfViewerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1.25);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    return () => {
      void pdfDoc?.cleanup();
    };
  }, [pdfDoc]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const vp = page.getViewport({ scale: zoom });
        if (cancelled || !canvasRef.current) return;
        const canvas = canvasRef.current;
        canvas.width = Math.ceil(vp.width);
        canvas.height = Math.ceil(vp.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to render page.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, zoom]);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
    if (err) return setError(err);
    setError(null);
    try {
      await pdfDoc?.cleanup();
      const bytes = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
      setFile(f);
      setPdfDoc(doc);
      setNumPages(doc.numPages);
      setPageNum(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to open PDF.');
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label="Open a PDF file locally"
        hint="Read and inspect documents securely inside your browser with zoom and page controls."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {pdfDoc && file && (
        <div className="rounded-xl border border-stone-line bg-paper dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-line px-4 py-3 dark:border-night-line">
            <span className="truncate text-sm font-medium text-ink dark:text-stone-100">{file.name}</span>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={pageNum <= 1} onClick={() => setPageNum((p) => p - 1)} className="rounded-md border border-stone-line p-1.5 disabled:opacity-35 dark:border-night-line" aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-mono tabular-nums text-graphite dark:text-stone-300">
                {pageNum} / {numPages}
              </span>
              <button type="button" disabled={pageNum >= numPages} onClick={() => setPageNum((p) => p + 1)} className="rounded-md border border-stone-line p-1.5 disabled:opacity-35 dark:border-night-line" aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))} className="rounded-md border border-stone-line p-1.5 dark:border-night-line" aria-label="Zoom out">
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="text-xs font-mono tabular-nums text-graphite dark:text-stone-300">{Math.round(zoom * 100)}%</span>
              <button type="button" onClick={() => setZoom((z) => Math.min(2.75, Number((z + 0.25).toFixed(2))))} className="rounded-md border border-stone-line p-1.5 dark:border-night-line" aria-label="Zoom in">
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="overflow-auto bg-stone-soft/60 p-4 dark:bg-night/60 max-h-[70vh] flex justify-center">
            <canvas ref={canvasRef} className="max-w-full bg-white shadow-sm" />
          </div>
        </div>
      )}
    </div>
  );
}

function PdfInspectTool({ focus }: { focus: 'metadata' | 'info' }) {
  const [report, setReport] = useState<PdfInspectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 60, allowedTypes: ['application/pdf'], allowedExtensions: ['.pdf'] });
    if (err) return setError(err);
    setError(null);
    try {
      setReport(await inspectPdfFile(f));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to inspect PDF.');
    }
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept=".pdf,application/pdf"
        label={focus === 'metadata' ? 'Drop a PDF to view embedded metadata' : 'Drop a PDF to inspect structure and page sizes'}
        hint="Reads headers, properties, and exact dimensions directly from file bytes."
        onFiles={onFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {report && (
        <div className="space-y-5">
          <div className="rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
            <h3 className="font-display text-base font-semibold text-ink dark:text-stone-100">Document Properties</h3>
            <dl className="mt-4 divide-y divide-stone-soft text-sm dark:divide-night-line">
              {[
                ['Filename', report.filename],
                ['PDF Version', report.pdfVersion],
                ['File Size', formatBytes(report.fileSize)],
                ['Page Count', String(report.pageCount)],
                ['Encrypted', report.encrypted ? 'Yes' : 'No'],
                ...(focus === 'metadata'
                  ? [
                      ['Title', report.title],
                      ['Author', report.author],
                      ['Subject', report.subject],
                      ['Keywords', report.keywords],
                      ['Creator Tool', report.creator],
                      ['Producer', report.producer],
                      ['Created', report.creationDate],
                      ['Modified', report.modificationDate],
                    ]
                  : []),
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                  <dt className="font-medium text-muted dark:text-stone-400">{k}</dt>
                  <dd className="sm:col-span-2 font-mono text-xs sm:text-sm text-ink dark:text-stone-100 break-words tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          {focus === 'info' && (
            <div className="overflow-x-auto rounded-xl border border-stone-line bg-paper dark:border-night-line dark:bg-night-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-line text-xs text-muted dark:border-night-line dark:text-stone-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Page</th>
                    <th className="px-4 py-3 font-medium">Points (W×H)</th>
                    <th className="px-4 py-3 font-medium">Inches (W×H)</th>
                    <th className="px-4 py-3 font-medium">Orientation</th>
                    <th className="px-4 py-3 font-medium">Rotation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-soft font-mono text-xs tabular-nums dark:divide-night-line">
                  {report.pages.map((p) => (
                    <tr key={p.pageNumber}>
                      <td className="px-4 py-2.5 text-ink dark:text-stone-100">{p.pageNumber}</td>
                      <td className="px-4 py-2.5">{p.widthPt} × {p.heightPt}</td>
                      <td className="px-4 py-2.5">{p.widthIn} × {p.heightIn} in</td>
                      <td className="px-4 py-2.5 font-sans">{p.orientation}</td>
                      <td className="px-4 py-2.5">{p.rotation}°</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
