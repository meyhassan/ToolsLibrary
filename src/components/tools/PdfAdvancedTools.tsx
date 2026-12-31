import React, { useEffect, useRef, useState } from 'react';
import { diffLines } from 'diff';
import {
  Copy,
  Check,
  Download,
  Eraser,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FlipVertical2,
  ShieldAlert,
  Wrench,
  FilePlus2,
  Grid2x2,
  Crop,
  PenTool,
  Highlighter,
  GitCompare,
  Layers,
} from 'lucide-react';
import {
  applyPdfAnnotations,
  compressPdfRaster,
  cropPdfMargins,
  duplicatePdfPages,
  flattenPdfForm,
  insertBlankPages,
  nUpPdfDocument,
  redactPdfPermanently,
  renderSinglePdfPage,
  repairPdfStructure,
  signPdfDocument,
  textOrHtmlToPdf,
  uint8ToPdfBlob,
  updatePdfMetadata,
  type PdfAnnotationItem,
} from '../../lib/pdfAdvancedEngine';
import {
  extractOrReorderPdfPages,
  extractTextFromPdf,
  getPdfPageCount,
  inspectPdfFile,
} from '../../lib/pdfEngine';
import {
  copyToClipboard,
  downloadBlob,
  downloadText,
  formatBytes,
  parsePageRange,
  readFileAsDataUrl,
  stripExtension,
  validateFile,
} from '../../lib/fileUtils';
import { releaseCanvas } from '../../lib/compatibility';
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

export function PdfAdvancedToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'compress-pdf':
      return <CompressOrGrayscalePdfTool mode="compress" />;
    case 'grayscale-pdf':
      return <CompressOrGrayscalePdfTool mode="grayscale" />;
    case 'sign-pdf':
      return <SignPdfTool />;
    case 'edit-pdf':
      return <EditPdfTool />;
    case 'crop-pdf':
      return <CropPdfTool />;
    case 'redact-pdf':
      return <RedactPdfTool />;
    case 'compare-pdf':
      return <ComparePdfTool />;
    case 'flatten-pdf':
      return <FlattenPdfTool />;
    case 'html-to-pdf':
      return <HtmlToPdfTool />;
    case 'pdf-to-text':
      return <PdfToTextTool />;
    case 'repair-pdf':
      return <RepairPdfTool />;
    case 'n-up-pdf':
      return <NUpPdfTool />;
    case 'edit-pdf-metadata':
      return <EditPdfMetadataTool />;
    case 'duplicate-pdf-pages':
      return <DuplicatePdfPagesTool />;
    case 'reverse-pdf-pages':
      return <ReversePdfPagesTool />;
    case 'add-blank-page-pdf':
      return <AddBlankPagePdfTool />;
    default:
      return null;
  }
}

const PDF_ACCEPT = '.pdf,application/pdf';

function validatePdf(file: File, maxMB = 50): string | null {
  return validateFile(file, {
    maxMB,
    allowedTypes: ['application/pdf'],
    allowedExtensions: ['.pdf'],
  });
}

function CompressOrGrayscalePdfTool({ mode }: { mode: 'compress' | 'grayscale' }) {
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<'light' | 'balanced' | 'maximum'>('balanced');
  const [quality, setQuality] = useState(0.75);
  const [scale, setScale] = useState(1.25);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ origSize: number; outSize: number; blob: Blob; filename: string } | null>(null);

  const presets = {
    light: { label: 'Light (High clarity)', scale: 1.5, quality: 0.78 },
    balanced: { label: 'Balanced (Recommended)', scale: 1.25, quality: 0.6 },
    maximum: { label: 'Maximum (Smallest size)', scale: 0.95, quality: 0.42 },
  };

  const run = async () => {
    if (!file) return;
    setError(null);
    setResult(null);
    try {
      const cfg =
        mode === 'compress'
          ? { scale: presets[preset].scale, quality: presets[preset].quality, grayscale: false }
          : { scale, quality, grayscale: true };
      const bytes = await compressPdfRaster(file, cfg, (percent, message) => setProgress({ percent, message }));
      const blob = uint8ToPdfBlob(bytes);
      const filename = `${stripExtension(file.name)}-${mode === 'compress' ? 'compressed' : 'grayscale'}.pdf`;
      setResult({ origSize: file.size, outSize: blob.size, blob, filename });
      downloadBlob(blob, filename);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed. Ensure the PDF is not password-protected.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  const deltaPct = result ? Math.round(((result.origSize - result.outSize) / Math.max(1, result.origSize)) * 100) : 0;

  return (
    <div className="space-y-5">
      <InlineAlert tone="info">
        {mode === 'compress'
          ? 'Browser-side raster compression re-renders each page to JPEG inside your device—ideal for scans, receipts, and photo-heavy PDFs. Text becomes image-based rather than selectable vector text.'
          : 'Converts every PDF page to luminance grayscale locally using HTML5 Canvas and rebuilds a black-and-white PDF. Text is rasterized during conversion.'}
      </InlineAlert>
      <DropZone
        accept={PDF_ACCEPT}
        label={mode === 'compress' ? 'Drop a PDF file to compress' : 'Drop a PDF file to convert to grayscale'}
        hint="Recommended limit: 45 MB. Everything runs locally in browser memory with zero uploads."
        onFiles={(files) => {
          const err = validatePdf(files[0], 45);
          if (err) setError(err);
          else {
            setError(null);
            setResult(null);
            setFile(files[0]);
          }
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-soft pb-3 dark:border-night-line">
            <div>
              <p className="text-sm font-semibold text-ink dark:text-stone-100">{file.name}</p>
              <p className="text-xs font-mono tabular-nums text-muted dark:text-stone-400">
                Original size: {formatBytes(file.size)}
              </p>
            </div>
            <button type="button" onClick={() => { setFile(null); setResult(null); }} className="text-xs font-medium text-muted hover:text-ink dark:text-stone-400 dark:hover:text-white">
              Replace file
            </button>
          </div>

          {mode === 'compress' ? (
            <div>
              <p className={labelClass}>Compression preset</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {(['light', 'balanced', 'maximum'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreset(key)}
                    className={`min-h-[44px] rounded-lg border p-3 text-left transition-colors ${
                      preset === key
                        ? 'border-vermilion bg-vermilion/5 text-ink dark:bg-vermilion/10 dark:text-stone-100'
                        : 'border-stone-line bg-ivory/50 text-graphite hover:border-ink/40 dark:border-night-line dark:bg-night-raised/50 dark:text-stone-300'
                    }`}
                  >
                    <p className="text-xs font-semibold">{presets[key].label}</p>
                    <p className="mt-1 text-[11px] font-mono tabular-nums text-muted dark:text-stone-400">
                      Scale {presets[key].scale}x · JPEG {Math.round(presets[key].quality * 100)}%
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gray-scale" className={labelClass}>Render sharpness ({scale}x)</label>
                <select id="gray-scale" className={inputClass} value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                  <option value={1}>1x (Fast / compact)</option>
                  <option value={1.25}>1.25x (Standard)</option>
                  <option value={1.6}>1.6x (Crisp print)</option>
                  <option value={2}>2x (High detail)</option>
                </select>
              </div>
              <div>
                <label htmlFor="gray-q" className={labelClass}>JPEG quality ({Math.round(quality * 100)}%)</label>
                <input id="gray-q" type="range" min={0.4} max={0.95} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-2 w-full accent-vermilion" />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={run} disabled={!!progress} className={accentBtnClass}>
              <Download className="h-4 w-4" />
              {mode === 'compress' ? 'Compress & Download PDF' : 'Convert to Grayscale & Download'}
            </button>
            {result && (
              <button type="button" onClick={() => downloadBlob(result.blob, result.filename)} className={secondaryBtnClass}>
                Download again
              </button>
            )}
          </div>

          {result && (
            <div className="grid gap-3 border-t border-stone-soft pt-4 sm:grid-cols-3 dark:border-night-line">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted dark:text-stone-400">Original</p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink dark:text-stone-100">{formatBytes(result.origSize)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted dark:text-stone-400">Output</p>
                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink dark:text-stone-100">{formatBytes(result.outSize)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted dark:text-stone-400">Size change</p>
                <p className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${deltaPct > 0 ? 'text-olive' : 'text-vermilion'}`}>
                  {deltaPct > 0 ? `-${deltaPct}% smaller` : deltaPct === 0 ? 'Unchanged' : `+${Math.abs(deltaPct)}% larger`}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SignPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [typedName, setTypedName] = useState('');
  const [inkColor, setInkColor] = useState('#202321');
  const [applyAll, setApplyAll] = useState(false);
  const [xPct, setXPct] = useState(0.58);
  const [yPct, setYPct] = useState(0.76);
  const [widthPct, setWidthPct] = useState(0.28);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const loadPreview = async (f: File, page: number) => {
    setLoading(true);
    try {
      const p = await renderSinglePdfPage(f, page, 640);
      setNumPages(p.numPages);
      setPreviewUrl(p.dataUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to preview PDF page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (file) loadPreview(file, pageNumber);
  }, [file, pageNumber]);

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(((e.clientX - rect.left) / rect.width) * canvas.width, ((e.clientY - rect.top) / rect.height) * canvas.height);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) setSigDataUrl(canvas.toDataURL('image/png'));
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setSigDataUrl(null);
  };

  const generateTypedSignature = () => {
    if (!typedName.trim()) return;
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = inkColor;
    ctx.font = 'italic 62px "Instrument Serif", Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(typedName.trim(), canvas.width / 2, canvas.height / 2);
    setSigDataUrl(canvas.toDataURL('image/png'));
    releaseCanvas(canvas);
  };

  const handleUploadSig = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const err = validateFile(f, { maxMB: 5, allowedTypes: ['image/png', 'image/jpeg', 'image/webp'], allowedExtensions: ['.png', '.jpg', '.jpeg', '.webp'] });
    if (err) {
      setError(err);
      return;
    }
    const url = await readFileAsDataUrl(f);
    setSigDataUrl(url);
  };

  const saveSigned = async () => {
    if (!file || !sigDataUrl) return setError('Create or upload a signature first.');
    setError(null);
    setDone(null);
    setLoading(true);
    try {
      const bytes = await signPdfDocument(file, sigDataUrl, { pageNumber, applyAll, xPct, yPct, widthPct });
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-signed.pdf`);
      setDone(`Embedded visual signature on ${applyAll ? 'all pages' : `page ${pageNumber}`} (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to sign PDF.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <InlineAlert tone="info">
        Places a transparent visual signature image directly onto your PDF pages in the browser. It does not attach a cryptographic Certificate Authority (CA) PKI digital signature.
      </InlineAlert>
      <DropZone
        accept={PDF_ACCEPT}
        label="Drop a PDF document to sign"
        hint="Draw, type, or upload a signature image and position it visually."
        onFiles={(files) => {
          const err = validatePdf(files[0], 45);
          if (err) setError(err);
          else {
            setError(null);
            setDone(null);
            setFile(files[0]);
            setPageNumber(1);
          }
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}

      {file && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-xl border border-stone-line bg-paper p-4 dark:border-night-line dark:bg-night-surface space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink dark:text-stone-100 truncate">{file.name}</p>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber((p) => p - 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums text-graphite dark:text-stone-300">
                  {pageNumber} / {numPages || '—'}
                </span>
                <button type="button" disabled={pageNumber >= numPages} onClick={() => setPageNumber((p) => p + 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Next page">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            {previewUrl ? (
              <div className="relative overflow-hidden rounded-lg border border-stone-line bg-white">
                <img src={previewUrl} alt={`PDF page ${pageNumber} preview`} className="block w-full select-none" />
                {sigDataUrl && (
                  <img
                    src={sigDataUrl}
                    alt="Signature overlay preview"
                    className="pointer-events-none absolute border border-dashed border-vermilion bg-vermilion/5"
                    style={{
                      left: `${xPct * 100}%`,
                      top: `${yPct * 100}%`,
                      width: `${widthPct * 100}%`,
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-lg border border-stone-soft bg-ivory/50 text-sm text-muted dark:border-night-line dark:bg-night-raised/50">
                {loading ? 'Rendering page preview…' : 'Preview ready'}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
            <div className="flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
              {([['draw', 'Draw'], ['type', 'Type'], ['upload', 'Upload']] as const).map(([m, lbl]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSigMode(m)}
                  className={`flex-1 min-h-[38px] rounded-md text-xs font-semibold transition-colors ${
                    sigMode === m ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {sigMode === 'draw' && (
              <div className="space-y-3">
                <canvas
                  ref={canvasRef}
                  width={480}
                  height={160}
                  onPointerDown={startDraw}
                  onPointerMove={moveDraw}
                  onPointerUp={endDraw}
                  onPointerCancel={endDraw}
                  className="w-full touch-none rounded-lg border border-dashed border-stone-line bg-white cursor-crosshair"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {['#202321', '#1D4ED8', '#D95738'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setInkColor(c)}
                        className={`h-7 w-7 rounded-full border-2 ${inkColor === c ? 'border-vermilion scale-105' : 'border-stone-line'}`}
                        style={{ backgroundColor: c }}
                        aria-label={`Ink color ${c}`}
                      />
                    ))}
                  </div>
                  <button type="button" onClick={clearCanvas} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink dark:text-stone-400">
                    <Eraser className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>
              </div>
            )}

            {sigMode === 'type' && (
              <div className="space-y-3">
                <label htmlFor="sig-name" className={labelClass}>Type your signature</label>
                <input
                  id="sig-name"
                  className={inputClass}
                  placeholder="e.g. Nadia Mansour"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                />
                <button type="button" onClick={generateTypedSignature} className={`${secondaryBtnClass} w-full`}>
                  <PenTool className="h-4 w-4" />
                  Render Signature
                </button>
              </div>
            )}

            {sigMode === 'upload' && (
              <div className="space-y-2">
                <label htmlFor="sig-upload" className={labelClass}>Upload signature PNG/JPG</label>
                <input
                  id="sig-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => e.target.files && handleUploadSig(Array.from(e.target.files))}
                  className="block w-full text-xs text-graphite file:mr-3 file:rounded-md file:border file:border-stone-line file:bg-ivory file:px-3 file:py-2 file:text-xs file:font-semibold file:text-ink hover:file:bg-stone-soft"
                />
              </div>
            )}

            <div className="space-y-3 border-t border-stone-soft pt-4 dark:border-night-line">
              <div>
                <label htmlFor="sig-x" className={labelClass}>Horizontal position ({Math.round(xPct * 100)}%)</label>
                <input id="sig-x" type="range" min={0} max={0.85} step={0.01} value={xPct} onChange={(e) => setXPct(Number(e.target.value))} className="w-full accent-vermilion" />
              </div>
              <div>
                <label htmlFor="sig-y" className={labelClass}>Vertical position ({Math.round(yPct * 100)}%)</label>
                <input id="sig-y" type="range" min={0} max={0.9} step={0.01} value={yPct} onChange={(e) => setYPct(Number(e.target.value))} className="w-full accent-vermilion" />
              </div>
              <div>
                <label htmlFor="sig-w" className={labelClass}>Width ({Math.round(widthPct * 100)}% of page)</label>
                <input id="sig-w" type="range" min={0.1} max={0.55} step={0.01} value={widthPct} onChange={(e) => setWidthPct(Number(e.target.value))} className="w-full accent-vermilion" />
              </div>
              <label className="flex items-center gap-2 text-xs text-graphite dark:text-stone-300 cursor-pointer">
                <input type="checkbox" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} className="h-4 w-4 accent-vermilion" />
                Stamp signature on all pages
              </label>
            </div>

            <button type="button" onClick={saveSigned} disabled={loading || !sigDataUrl} className={`${accentBtnClass} w-full`}>
              <Download className="h-4 w-4" />
              Save Signed PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function EditPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<PdfAnnotationItem[]>([]);
  const [type, setType] = useState<PdfAnnotationItem['type']>('text');
  const [text, setText] = useState('Reviewed');
  const [fontSize, setFontSize] = useState(14);
  const [colorHex, setColorHex] = useState('#D95738');
  const [xPct, setXPct] = useState(0.12);
  const [yPct, setYPct] = useState(0.14);
  const [wPct, setWPct] = useState(0.26);
  const [hPct, setHPct] = useState(0.05);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    let active = true;
    renderSinglePdfPage(file, pageNumber, 640)
      .then((res) => {
        if (!active) return;
        setNumPages(res.numPages);
        setPreviewUrl(res.dataUrl);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Preview failed.'));
    return () => { active = false; };
  }, [file, pageNumber]);

  const addItem = () => {
    setAnnotations((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        pageNumber,
        type,
        xPct,
        yPct,
        wPct,
        hPct,
        text: type === 'text' ? text : undefined,
        fontSize,
        colorHex,
      },
    ]);
  };

  const exportPdf = async () => {
    if (!file || annotations.length === 0) return setError('Add at least one annotation before downloading.');
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const bytes = await applyPdfAnnotations(file, annotations);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-edited.pdf`);
      setDone(`Applied ${annotations.length} annotation(s) and downloaded PDF (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save annotations.');
    } finally {
      setBusy(false);
    }
  };

  const pageAnns = annotations.filter((a) => a.pageNumber === pageNumber);

  return (
    <div className="space-y-5">
      <DropZone
        accept={PDF_ACCEPT}
        label="Drop a PDF to annotate or edit"
        hint="Add text notes, highlights, outline boxes, or whiteout covers locally."
        onFiles={(files) => {
          const err = validatePdf(files[0], 45);
          if (err) setError(err);
          else {
            setError(null);
            setDone(null);
            setFile(files[0]);
            setAnnotations([]);
            setPageNumber(1);
          }
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}

      {file && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-xl border border-stone-line bg-paper p-4 space-y-3 dark:border-night-line dark:bg-night-surface">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink dark:text-stone-100 truncate">{file.name}</p>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber((p) => p - 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums">{pageNumber} / {numPages || '—'}</span>
                <button type="button" disabled={pageNumber >= numPages} onClick={() => setPageNumber((p) => p + 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Next page">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            {previewUrl && (
              <div className="relative overflow-hidden rounded-lg border border-stone-line bg-white">
                <img src={previewUrl} alt={`Page ${pageNumber}`} className="block w-full" />
                {pageAnns.map((a) => (
                  <div
                    key={a.id}
                    className="pointer-events-none absolute"
                    style={{
                      left: `${a.xPct * 100}%`,
                      top: `${a.yPct * 100}%`,
                      width: a.type === 'text' ? 'auto' : `${a.wPct * 100}%`,
                      height: a.type === 'text' ? 'auto' : `${a.hPct * 100}%`,
                      backgroundColor: a.type === 'whiteout' ? '#FFFFFF' : a.type === 'highlight' ? `${a.colorHex}55` : a.type === 'box' ? `${a.colorHex}14` : 'transparent',
                      border: a.type === 'box' ? `2px solid ${a.colorHex}` : a.type === 'whiteout' ? '1px dashed #d4d1c7' : 'none',
                      color: a.colorHex,
                      fontSize: `${Math.max(10, (a.fontSize ?? 14) * 0.9)}px`,
                      fontWeight: 600,
                    }}
                  >
                    {a.type === 'text' ? a.text : null}
                  </div>
                ))}
                {/* Draft marker */}
                <div
                  className="pointer-events-none absolute border border-dashed border-ink/60"
                  style={{
                    left: `${xPct * 100}%`,
                    top: `${yPct * 100}%`,
                    width: type === 'text' ? 'auto' : `${wPct * 100}%`,
                    height: type === 'text' ? 'auto' : `${hPct * 100}%`,
                    color: colorHex,
                  }}
                >
                  {type === 'text' ? <span className="text-xs font-medium bg-white/75 px-1">{text || 'Text'}</span> : null}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
            <div className="grid grid-cols-2 gap-2">
              {([['text', 'Text'], ['highlight', 'Highlight'], ['box', 'Box'], ['whiteout', 'Whiteout']] as const).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setType(val);
                    if (val === 'highlight') setColorHex('#FDE047');
                    else if (val === 'text') setColorHex('#D95738');
                  }}
                  className={`min-h-[40px] rounded-lg border text-xs font-semibold ${
                    type === val ? 'border-vermilion bg-vermilion/5 text-ink dark:text-stone-100' : 'border-stone-line text-graphite dark:border-night-line dark:text-stone-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {type === 'text' && (
              <div className="space-y-3">
                <div>
                  <label htmlFor="ann-text" className={labelClass}>Text content</label>
                  <input id="ann-text" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="ann-size" className={labelClass}>Font size ({fontSize} pt)</label>
                  <input id="ann-size" type="range" min={8} max={48} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-vermilion" />
                </div>
              </div>
            )}

            {type !== 'whiteout' && (
              <div>
                <label htmlFor="ann-color" className={labelClass}>Color</label>
                <input id="ann-color" type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="h-10 w-24 rounded border border-stone-line p-1 dark:border-night-line" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ann-x" className={labelClass}>X ({Math.round(xPct * 100)}%)</label>
                <input id="ann-x" type="range" min={0} max={0.9} step={0.01} value={xPct} onChange={(e) => setXPct(Number(e.target.value))} className="w-full accent-vermilion" />
              </div>
              <div>
                <label htmlFor="ann-y" className={labelClass}>Y ({Math.round(yPct * 100)}%)</label>
                <input id="ann-y" type="range" min={0} max={0.92} step={0.01} value={yPct} onChange={(e) => setYPct(Number(e.target.value))} className="w-full accent-vermilion" />
              </div>
              {type !== 'text' && (
                <>
                  <div>
                    <label htmlFor="ann-w" className={labelClass}>Width ({Math.round(wPct * 100)}%)</label>
                    <input id="ann-w" type="range" min={0.04} max={0.85} step={0.01} value={wPct} onChange={(e) => setWPct(Number(e.target.value))} className="w-full accent-vermilion" />
                  </div>
                  <div>
                    <label htmlFor="ann-h" className={labelClass}>Height ({Math.round(hPct * 100)}%)</label>
                    <input id="ann-h" type="range" min={0.02} max={0.6} step={0.01} value={hPct} onChange={(e) => setHPct(Number(e.target.value))} className="w-full accent-vermilion" />
                  </div>
                </>
              )}
            </div>

            <button type="button" onClick={addItem} className={`${primaryBtnClass} w-full`}>
              <Plus className="h-4 w-4" />
              Add to Page {pageNumber}
            </button>

            {annotations.length > 0 && (
              <div className="space-y-2 border-t border-stone-soft pt-3 dark:border-night-line">
                <p className="text-xs font-semibold text-ink dark:text-stone-100">Queued items ({annotations.length})</p>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {annotations.map((a) => (
                    <div key={a.id} className="flex items-center justify-between rounded-md border border-stone-soft px-2.5 py-1.5 text-xs dark:border-night-line">
                      <span className="truncate capitalize">P{a.pageNumber} · {a.type}{a.text ? `: ${a.text}` : ''}</span>
                      <button type="button" onClick={() => setAnnotations((prev) => prev.filter((item) => item.id !== a.id))} className="text-red-700 dark:text-red-300" aria-label="Delete annotation">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button type="button" onClick={exportPdf} disabled={busy || annotations.length === 0} className={`${accentBtnClass} w-full`}>
              <Highlighter className="h-4 w-4" />
              Save Edited PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CropPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [margins, setMargins] = useState({ top: 5, right: 5, bottom: 5, left: 5 });
  const [scope, setScope] = useState<'all' | 'range'>('all');
  const [rangeText, setRangeText] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const err = validatePdf(files[0], 50);
    if (err) return setError(err);
    setError(null);
    setDone(null);
    setFile(files[0]);
    try {
      const p = await renderSinglePdfPage(files[0], 1, 640);
      setNumPages(p.numPages);
      setPreviewUrl(p.dataUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to preview PDF.');
    }
  };

  const runCrop = async () => {
    if (!file) return;
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      const targets = scope === 'range' ? parsePageRange(rangeText, numPages) : undefined;
      const bytes = await cropPdfMargins(file, margins, targets);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-cropped.pdf`);
      setDone(`Cropped ${scope === 'all' ? 'all pages' : `${targets?.length ?? 0} page(s)`} (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Crop failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF to crop margins" hint="Trims visible page edges using PDF CropBox without re-encoding text or vector graphics." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-xl border border-stone-line bg-paper p-4 dark:border-night-line dark:bg-night-surface">
            <p className="mb-3 text-xs font-mono text-muted dark:text-stone-400">Page 1 live crop guide ({numPages} total)</p>
            {previewUrl && (
              <div className="relative overflow-hidden rounded-lg border border-stone-line bg-white">
                <img src={previewUrl} alt="Crop preview page 1" className="block w-full" />
                <div
                  className="pointer-events-none absolute border-2 border-vermilion bg-vermilion/5"
                  style={{
                    top: `${margins.top}%`,
                    right: `${margins.right}%`,
                    bottom: `${margins.bottom}%`,
                    left: `${margins.left}%`,
                  }}
                />
              </div>
            )}
          </div>
          <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
            {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
              <div key={side}>
                <label htmlFor={`crop-${side}`} className={`${labelClass} capitalize`}>{side} margin ({margins[side]}%)</label>
                <input
                  id={`crop-${side}`}
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  value={margins[side]}
                  onChange={(e) => setMargins((prev) => ({ ...prev, [side]: Number(e.target.value) }))}
                  className="w-full accent-vermilion"
                />
              </div>
            ))}
            <div className="space-y-2 border-t border-stone-soft pt-3 dark:border-night-line">
              <div className="flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
                <button type="button" onClick={() => setScope('all')} className={`flex-1 min-h-[38px] rounded-md text-xs font-semibold ${scope === 'all' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>All pages</button>
                <button type="button" onClick={() => setScope('range')} className={`flex-1 min-h-[38px] rounded-md text-xs font-semibold ${scope === 'range' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Selected</button>
              </div>
              {scope === 'range' && (
                <input className={inputClass} value={rangeText} onChange={(e) => setRangeText(e.target.value)} placeholder="e.g. 1-2, 4" />
              )}
            </div>
            <button type="button" onClick={runCrop} disabled={busy} className={`${accentBtnClass} w-full`}>
              <Crop className="h-4 w-4" />
              Crop & Download PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function RedactPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [boxes, setBoxes] = useState<{ id: string; pageNumber: number; xPct: number; yPct: number; wPct: number; hPct: number }[]>([]);
  const [xPct, setXPct] = useState(0.1);
  const [yPct, setYPct] = useState(0.2);
  const [wPct, setWPct] = useState(0.35);
  const [hPct, setHPct] = useState(0.06);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    renderSinglePdfPage(file, pageNumber, 640)
      .then((res) => {
        setNumPages(res.numPages);
        setPreviewUrl(res.dataUrl);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Preview failed.'));
  }, [file, pageNumber]);

  const addBox = () => {
    setBoxes((prev) => [...prev, { id: `${Date.now()}`, pageNumber, xPct, yPct, wPct, hPct }]);
  };

  const applyRedactions = async () => {
    if (!file || boxes.length === 0) return setError('Add at least one redaction box first.');
    setError(null);
    setDone(null);
    try {
      const bytes = await redactPdfPermanently(file, boxes, (percent, message) => setProgress({ percent, message }));
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-redacted.pdf`);
      setDone(`Permanently redacted ${boxes.length} region(s) across rasterized output (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Redaction failed.');
    } finally {
      window.setTimeout(() => setProgress(null), 500);
    }
  };

  const pageBoxes = boxes.filter((b) => b.pageNumber === pageNumber);

  return (
    <div className="space-y-5">
      <InlineAlert tone="info">
        Unlike simple visual overlays that leave hidden text copyable underneath, this tool burns opaque black boxes into rasterized page images—permanently destroying the underlying text bytes inside redacted areas.
      </InlineAlert>
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF to permanently redact" hint="Mark sensitive text or IDs and flatten the document cleanly in your browser." onFiles={(files) => {
        const err = validatePdf(files[0], 40);
        if (err) setError(err);
        else { setError(null); setDone(null); setFile(files[0]); setBoxes([]); setPageNumber(1); }
      }} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}

      {file && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-xl border border-stone-line bg-paper p-4 space-y-3 dark:border-night-line dark:bg-night-surface">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold truncate">{file.name}</p>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber((p) => p - 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
                <span className="px-2 text-xs font-mono tabular-nums">{pageNumber} / {numPages || '—'}</span>
                <button type="button" disabled={pageNumber >= numPages} onClick={() => setPageNumber((p) => p + 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
            {previewUrl && (
              <div className="relative overflow-hidden rounded-lg border border-stone-line bg-white">
                <img src={previewUrl} alt={`Redact preview page ${pageNumber}`} className="block w-full" />
                {pageBoxes.map((b) => (
                  <div key={b.id} className="pointer-events-none absolute bg-black" style={{ left: `${b.xPct * 100}%`, top: `${b.yPct * 100}%`, width: `${b.wPct * 100}%`, height: `${b.hPct * 100}%` }} />
                ))}
                <div className="pointer-events-none absolute border-2 border-dashed border-vermilion bg-black/40" style={{ left: `${xPct * 100}%`, top: `${yPct * 100}%`, width: `${wPct * 100}%`, height: `${hPct * 100}%` }} />
              </div>
            )}
          </div>
          <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
            <div className="space-y-3">
              <div><label htmlFor="red-x" className={labelClass}>X position ({Math.round(xPct * 100)}%)</label><input id="red-x" type="range" min={0} max={0.9} step={0.01} value={xPct} onChange={(e) => setXPct(Number(e.target.value))} className="w-full accent-vermilion" /></div>
              <div><label htmlFor="red-y" className={labelClass}>Y position ({Math.round(yPct * 100)}%)</label><input id="red-y" type="range" min={0} max={0.94} step={0.01} value={yPct} onChange={(e) => setYPct(Number(e.target.value))} className="w-full accent-vermilion" /></div>
              <div><label htmlFor="red-w" className={labelClass}>Width ({Math.round(wPct * 100)}%)</label><input id="red-w" type="range" min={0.04} max={0.9} step={0.01} value={wPct} onChange={(e) => setWPct(Number(e.target.value))} className="w-full accent-vermilion" /></div>
              <div><label htmlFor="red-h" className={labelClass}>Height ({Math.round(hPct * 100)}%)</label><input id="red-h" type="range" min={0.02} max={0.45} step={0.01} value={hPct} onChange={(e) => setHPct(Number(e.target.value))} className="w-full accent-vermilion" /></div>
            </div>
            <button type="button" onClick={addBox} className={`${primaryBtnClass} w-full`}><Plus className="h-4 w-4" />Mark Redaction Box</button>
            {boxes.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1.5 border-t border-stone-soft pt-3 dark:border-night-line">
                {boxes.map((b, i) => (
                  <div key={b.id} className="flex items-center justify-between rounded border border-stone-soft px-2.5 py-1.5 text-xs dark:border-night-line">
                    <span>Box {i + 1} · Page {b.pageNumber}</span>
                    <button type="button" onClick={() => setBoxes((prev) => prev.filter((item) => item.id !== b.id))} className="text-red-700 dark:text-red-300" aria-label="Remove box"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            )}
            <button type="button" onClick={applyRedactions} disabled={!!progress || boxes.length === 0} className={`${accentBtnClass} w-full`}>
              <ShieldAlert className="h-4 w-4" />
              Permanently Redact & Download
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ComparePdfTool() {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pagesA, setPagesA] = useState(0);
  const [pagesB, setPagesB] = useState(0);
  const [imgA, setImgA] = useState<string | null>(null);
  const [imgB, setImgB] = useState<string | null>(null);
  const [diffResult, setDiffResult] = useState<{ added: number; removed: number; parts: { value: string; added?: boolean; removed?: boolean }[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (fileA) {
      renderSinglePdfPage(fileA, pageNumber, 520).then((r) => { setPagesA(r.numPages); setImgA(r.dataUrl); }).catch(() => setImgA(null));
    }
    if (fileB) {
      renderSinglePdfPage(fileB, pageNumber, 520).then((r) => { setPagesB(r.numPages); setImgB(r.dataUrl); }).catch(() => setImgB(null));
    }
  }, [fileA, fileB, pageNumber]);

  const runTextDiff = async () => {
    if (!fileA || !fileB) return;
    setBusy(true);
    setError(null);
    try {
      const [txtA, txtB] = await Promise.all([extractTextFromPdf(fileA), extractTextFromPdf(fileB)]);
      const parts = diffLines(txtA, txtB);
      let added = 0;
      let removed = 0;
      parts.forEach((p) => {
        if (p.added) added += p.count ?? 0;
        if (p.removed) removed += p.count ?? 0;
      });
      setDiffResult({ added, removed, parts });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to extract text for comparison.');
    } finally {
      setBusy(false);
    }
  };

  const maxPages = Math.max(pagesA, pagesB, 1);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <DropZone accept={PDF_ACCEPT} label="Original PDF (Version A)" hint={fileA ? fileA.name : 'Select first PDF document'} onFiles={(f) => { const e = validatePdf(f[0], 40); if (e) setError(e); else { setError(null); setFileA(f[0]); setDiffResult(null); } }} />
        <DropZone accept={PDF_ACCEPT} label="Revised PDF (Version B)" hint={fileB ? fileB.name : 'Select second PDF document'} onFiles={(f) => { const e = validatePdf(f[0], 40); if (e) setError(e); else { setError(null); setFileB(f[0]); setDiffResult(null); } }} />
      </div>
      {error && <InlineAlert tone="error">{error}</InlineAlert>}

      {(fileA || fileB) && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber((p) => p - 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
              <span className="text-xs font-mono tabular-nums">Page {pageNumber} of {maxPages}</span>
              <button type="button" disabled={pageNumber >= maxPages} onClick={() => setPageNumber((p) => p + 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-line disabled:opacity-35 dark:border-night-line" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
            </div>
            {fileA && fileB && (
              <button type="button" onClick={runTextDiff} disabled={busy} className={accentBtnClass}>
                <GitCompare className="h-4 w-4" />
                {busy ? 'Comparing text…' : 'Compare Extracted Text'}
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-graphite dark:text-stone-300">Version A · {pagesA} pages</p>
              <div className="overflow-hidden rounded-lg border border-stone-line bg-white min-h-[220px] flex items-center justify-center">
                {imgA ? <img src={imgA} alt="PDF Version A" className="w-full" /> : <span className="text-xs text-muted">No page</span>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-graphite dark:text-stone-300">Version B · {pagesB} pages</p>
              <div className="overflow-hidden rounded-lg border border-stone-line bg-white min-h-[220px] flex items-center justify-center">
                {imgB ? <img src={imgB} alt="PDF Version B" className="w-full" /> : <span className="text-xs text-muted">No page</span>}
              </div>
            </div>
          </div>

          {diffResult && (
            <div className="border-t border-stone-soft pt-4 space-y-3 dark:border-night-line">
              <p className="text-xs font-mono tabular-nums text-graphite dark:text-stone-300">
                <span className="text-olive font-semibold">+{diffResult.added} added</span> · <span className="text-vermilion font-semibold">-{diffResult.removed} removed</span>
              </p>
              <pre className="max-h-72 overflow-auto rounded-lg border border-stone-line bg-ivory p-3 text-xs font-mono whitespace-pre-wrap dark:border-night-line dark:bg-night-raised">
                {diffResult.parts.map((part, i) => (
                  <span key={i} className={part.added ? 'bg-olive/20 text-ink dark:text-stone-100' : part.removed ? 'bg-vermilion/20 text-vermilion line-through' : 'text-graphite dark:text-stone-300'}>
                    {part.value}
                  </span>
                ))}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FlattenPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const { bytes, fieldCount } = await flattenPdfForm(file);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-flattened.pdf`);
      setDone(fieldCount > 0 ? `Flattened ${fieldCount} interactive form field(s) (${formatBytes(blob.size)}).` : `No editable form fields detected; saved clean copy (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to flatten PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a fillable PDF form to flatten" hint="Locks AcroForm text inputs, checkboxes, and dropdowns into permanent static page content." onFiles={(f) => { const e = validatePdf(f[0], 50); if (e) setError(e); else { setError(null); setDone(null); setFile(f[0]); } }} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 flex flex-wrap items-center justify-between gap-4 dark:border-night-line dark:bg-night-surface">
          <div>
            <p className="text-sm font-semibold">{file.name}</p>
            <p className="text-xs font-mono text-muted">{formatBytes(file.size)}</p>
          </div>
          <button type="button" onClick={run} disabled={busy} className={accentBtnClass}>
            <Layers className="h-4 w-4" />
            {busy ? 'Flattening…' : 'Flatten & Download PDF'}
          </button>
        </div>
      )}
    </div>
  );
}

function HtmlToPdfTool() {
  const [mode, setMode] = useState<'html' | 'markdown' | 'text'>('markdown');
  const [title, setTitle] = useState('ToolsLibrary Document');
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [fontSize, setFontSize] = useState(11);
  const [content, setContent] = useState('# Project Summary\n\nWrite Markdown, plain text, or paste clean HTML markup below to export a paginated PDF locally in your browser.\n\n**Privacy note:** Zero bytes leave your device.');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!content.trim()) return setError('Enter some text, Markdown, or HTML first.');
    setBusy(true); setError(null); setDone(null);
    try {
      const bytes = await textOrHtmlToPdf(content, { inputMode: mode, title, pageSize, fontSize });
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(title || 'document').toLowerCase().replace(/\s+/g, '-') || 'document'}.pdf`);
      setDone(`Generated ${pageSize.toUpperCase()} PDF (${formatBytes(blob.size)}) and started download.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF generation failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <InlineAlert tone="info">
        Extracts readable text flow from HTML, Markdown, or plain text into a clean paginated PDF using built-in WinAnsi Helvetica fonts. Complex CSS layouts, JavaScript, and non-Latin glyphs require a browser Print-to-PDF engine.
      </InlineAlert>
      <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
            {([['html', 'HTML'], ['markdown', 'Markdown'], ['text', 'Plain Text']] as const).map(([m, lbl]) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={`min-h-[38px] rounded-md px-3.5 text-xs font-semibold ${mode === m ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>{lbl}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label htmlFor="h2p-title" className={labelClass}>Document title</label><input id="h2p-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div><label htmlFor="h2p-size" className={labelClass}>Page size</label><select id="h2p-size" className={inputClass} value={pageSize} onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}><option value="a4">A4 (210 × 297 mm)</option><option value="letter">US Letter (8.5 × 11 in)</option></select></div>
          <div><label htmlFor="h2p-fs" className={labelClass}>Body font size ({fontSize} pt)</label><input id="h2p-fs" type="number" min={8} max={24} className={inputClass} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value) || 11)} /></div>
        </div>
        <div>
          <label htmlFor="h2p-content" className={labelClass}>Content ({mode.toUpperCase()})</label>
          <textarea id="h2p-content" rows={10} className={`${inputClass} font-mono text-xs leading-relaxed`} value={content} onChange={(e) => setContent(e.target.value)} />
        </div>
        {error && <InlineAlert tone="error">{error}</InlineAlert>}
        {done && <InlineAlert tone="success">{done}</InlineAlert>}
        <button type="button" onClick={run} disabled={busy} className={accentBtnClass}>
          <Download className="h-4 w-4" />
          Generate & Download PDF
        </button>
      </div>
    </div>
  );
}

function PdfToTextTool() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'txt' | 'md'>('txt');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const extract = async (target: File, fmt: 'txt' | 'md') => {
    setError(null);
    setOutput('');
    try {
      const raw = await extractTextFromPdf(target, (percent, message) => setProgress({ percent, message }));
      const formatted =
        fmt === 'md'
          ? raw.replace(/^--- Page (\d+) ---$/gm, '## Page $1')
          : raw;
      setOutput(formatted);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to extract text from PDF.');
    } finally {
      window.setTimeout(() => setProgress(null), 400);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF to extract text or Markdown" hint="Works on text-based PDFs. Image-only scanned PDFs require OCR (not bundled)." onFiles={(files) => {
        const err = validatePdf(files[0], 50);
        if (err) setError(err);
        else { setFile(files[0]); extract(files[0], format); }
      }} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {file && output && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
              <button type="button" onClick={() => { setFormat('txt'); extract(file, 'txt'); }} className={`min-h-[36px] rounded-md px-3 text-xs font-semibold ${format === 'txt' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Plain (.txt)</button>
              <button type="button" onClick={() => { setFormat('md'); extract(file, 'md'); }} className={`min-h-[36px] rounded-md px-3 text-xs font-semibold ${format === 'md' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Markdown (.md)</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={async () => { await copyToClipboard(output); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }} className={secondaryBtnClass}>
                {copied ? <Check className="h-4 w-4 text-olive" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" onClick={() => downloadText(output, `${stripExtension(file.name)}.${format}`)} className={accentBtnClass}>
                <Download className="h-4 w-4" />
                Download .{format}
              </button>
            </div>
          </div>
          <textarea readOnly rows={12} className={`${inputClass} font-mono text-xs leading-relaxed`} value={output} />
        </div>
      )}
    </div>
  );
}

function RepairPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const { bytes, recoveredPages } = await repairPdfStructure(file);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-rebuilt.pdf`);
      setDone(`Rebuilt clean PDF structure and recovered ${recoveredPages} page(s) (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF could not be parsed or rebuilt.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <InlineAlert tone="info">
        Attempts to parse damaged cross-reference tables and copies recoverable pages into a fresh PDF with uncompressed object streams for broader reader compatibility.
      </InlineAlert>
      <DropZone accept={PDF_ACCEPT} label="Drop a damaged or incompatible PDF" hint="Rebuilds structure client-side without sending bytes to any server." onFiles={(f) => { const e = validatePdf(f[0], 50); if (e) setError(e); else { setError(null); setDone(null); setFile(f[0]); } }} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 flex flex-wrap items-center justify-between gap-4 dark:border-night-line dark:bg-night-surface">
          <div>
            <p className="text-sm font-semibold">{file.name}</p>
            <p className="text-xs font-mono text-muted">{formatBytes(file.size)}</p>
          </div>
          <button type="button" onClick={run} disabled={busy} className={accentBtnClass}>
            <Wrench className="h-4 w-4" />
            {busy ? 'Rebuilding…' : 'Repair & Download PDF'}
          </button>
        </div>
      )}
    </div>
  );
}

function NUpPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pagesPerSheet, setPagesPerSheet] = useState<2 | 4>(2);
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const bytes = await nUpPdfDocument(file, pagesPerSheet, orientation);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-${pagesPerSheet}up.pdf`);
      setDone(`Created ${pagesPerSheet}-up ${orientation} sheet PDF (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to generate N-Up PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF for N-Up handout printing" hint="Arrange 2 or 4 pages cleanly onto each A4 sheet to save paper." onFiles={(f) => { const e = validatePdf(f[0], 50); if (e) setError(e); else { setError(null); setDone(null); setFile(f[0]); } }} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className={labelClass}>Pages per sheet</p>
              <div className="flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
                <button type="button" onClick={() => setPagesPerSheet(2)} className={`flex-1 min-h-[40px] rounded-md text-xs font-semibold ${pagesPerSheet === 2 ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>2 pages / sheet</button>
                <button type="button" onClick={() => setPagesPerSheet(4)} className={`flex-1 min-h-[40px] rounded-md text-xs font-semibold ${pagesPerSheet === 4 ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>4 pages / sheet</button>
              </div>
            </div>
            <div>
              <p className={labelClass}>Sheet orientation</p>
              <div className="flex rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
                <button type="button" onClick={() => setOrientation('landscape')} className={`flex-1 min-h-[40px] rounded-md text-xs font-semibold ${orientation === 'landscape' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Landscape</button>
                <button type="button" onClick={() => setOrientation('portrait')} className={`flex-1 min-h-[40px] rounded-md text-xs font-semibold ${orientation === 'portrait' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'}`}>Portrait</button>
              </div>
            </div>
          </div>
          <button type="button" onClick={run} disabled={busy} className={accentBtnClass}>
            <Grid2x2 className="h-4 w-4" />
            {busy ? 'Laying out…' : 'Create N-Up PDF'}
          </button>
        </div>
      )}
    </div>
  );
}

function EditPdfMetadataTool() {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '', producer: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const err = validatePdf(files[0], 50);
    if (err) return setError(err);
    setError(null); setDone(null);
    try {
      const info = await inspectPdfFile(files[0]);
      setFile(files[0]);
      setMeta({
        title: info.title === 'Not set' ? '' : info.title,
        author: info.author === 'Not set' ? '' : info.author,
        subject: info.subject === 'Not set' ? '' : info.subject,
        keywords: info.keywords === 'Not set' ? '' : info.keywords,
        creator: info.creator === 'Not set' ? '' : info.creator,
        producer: info.producer === 'Not set' ? '' : info.producer,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to read PDF metadata.');
    }
  };

  const save = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const bytes = await updatePdfMetadata(file, meta);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-metadata.pdf`);
      setDone(`Updated PDF metadata and downloaded (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update metadata.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF to edit its metadata" hint="Update Title, Author, Subject, Keywords, Creator, and Producer tags locally." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <p className="text-sm font-semibold">{file.name}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {(['title', 'author', 'subject', 'keywords', 'creator', 'producer'] as const).map((field) => (
              <div key={field}>
                <label htmlFor={`meta-${field}`} className={`${labelClass} capitalize`}>{field === 'keywords' ? 'Keywords (comma-separated)' : field}</label>
                <input
                  id={`meta-${field}`}
                  className={inputClass}
                  value={meta[field]}
                  onChange={(e) => setMeta((prev) => ({ ...prev, [field]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <button type="button" onClick={save} disabled={busy} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Save Metadata & Download PDF
          </button>
        </div>
      )}
    </div>
  );
}

function DuplicatePdfPagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeText, setRangeText] = useState('1');
  const [copies, setCopies] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const err = validatePdf(files[0], 50);
    if (err) return setError(err);
    setError(null); setDone(null);
    try {
      const count = await getPdfPageCount(await files[0].arrayBuffer());
      setFile(files[0]);
      setPageCount(count);
      setRangeText('1');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load PDF.');
    }
  };

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const indices = parsePageRange(rangeText, pageCount);
      if (!indices.length) throw new Error('Specify at least one valid page number.');
      const bytes = await duplicatePdfPages(file, indices, copies);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-duplicated.pdf`);
      setDone(`Duplicated ${indices.length} page(s) × ${copies} copies (${indices.length * copies} total pages, ${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Duplication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF to duplicate pages" hint="Repeat specific pages or the whole document multiple times." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <p className="text-sm font-semibold">{file.name} <span className="font-mono text-xs text-muted">({pageCount} pages)</span></p>
          <div className="grid gap-4 sm:grid-cols-2 max-w-lg">
            <div><label htmlFor="dup-range" className={labelClass}>Pages to duplicate (e.g. 1, 2-3)</label><input id="dup-range" className={inputClass} value={rangeText} onChange={(e) => setRangeText(e.target.value)} /></div>
            <div><label htmlFor="dup-copies" className={labelClass}>Copies per selected page (1–20)</label><input id="dup-copies" type="number" min={1} max={20} className={inputClass} value={copies} onChange={(e) => setCopies(Number(e.target.value) || 2)} /></div>
          </div>
          <button type="button" onClick={run} disabled={busy} className={accentBtnClass}><Download className="h-4 w-4" />Duplicate & Download PDF</button>
        </div>
      )}
    </div>
  );
}

function ReversePdfPagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const err = validatePdf(files[0], 50);
    if (err) return setError(err);
    setError(null); setDone(null);
    try {
      const count = await getPdfPageCount(await files[0].arrayBuffer());
      setFile(files[0]);
      setPageCount(count);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load PDF.');
    }
  };

  const run = async () => {
    if (!file || pageCount === 0) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const reversed = Array.from({ length: pageCount }, (_, i) => pageCount - 1 - i);
      const bytes = await extractOrReorderPdfPages(file, reversed);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-reversed.pdf`);
      setDone(`Reversed all ${pageCount} pages from last to first (${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reverse PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF to reverse page order" hint="Flips page order from last to first losslessly in your browser." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 flex flex-wrap items-center justify-between gap-4 dark:border-night-line dark:bg-night-surface">
          <div>
            <p className="text-sm font-semibold">{file.name}</p>
            <p className="text-xs font-mono text-muted">{pageCount} pages · {formatBytes(file.size)}</p>
          </div>
          <button type="button" onClick={run} disabled={busy} className={accentBtnClass}>
            <FlipVertical2 className="h-4 w-4" />
            {busy ? 'Reversing…' : 'Reverse Pages & Download'}
          </button>
        </div>
      )}
    </div>
  );
}

function AddBlankPagePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [position, setPosition] = useState<'start' | 'end' | 'after'>('end');
  const [afterPage, setAfterPage] = useState(1);
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const err = validatePdf(files[0], 50);
    if (err) return setError(err);
    setError(null); setDone(null);
    try {
      const total = await getPdfPageCount(await files[0].arrayBuffer());
      setFile(files[0]);
      setPageCount(total);
      setAfterPage(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load PDF.');
    }
  };

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(null);
    try {
      const bytes = await insertBlankPages(file, position, afterPage, count);
      const blob = uint8ToPdfBlob(bytes);
      downloadBlob(blob, `${stripExtension(file.name)}-with-blank.pdf`);
      setDone(`Inserted ${count} blank page(s) (${pageCount + count} total pages, ${formatBytes(blob.size)}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not insert blank pages.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept={PDF_ACCEPT} label="Drop a PDF to insert blank pages" hint="Matches existing page dimensions automatically with zero re-encoding." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {done && <InlineAlert tone="success">{done}</InlineAlert>}
      {file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <p className="text-sm font-semibold">{file.name} <span className="font-mono text-xs text-muted">({pageCount} pages)</span></p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="blk-pos" className={labelClass}>Insert position</label>
              <select id="blk-pos" className={inputClass} value={position} onChange={(e) => setPosition(e.target.value as 'start' | 'end' | 'after')}>
                <option value="start">At beginning (before page 1)</option>
                <option value="after">After a specific page</option>
                <option value="end">At end of document</option>
              </select>
            </div>
            {position === 'after' && (
              <div>
                <label htmlFor="blk-after" className={labelClass}>After page number</label>
                <input id="blk-after" type="number" min={1} max={pageCount} className={inputClass} value={afterPage} onChange={(e) => setAfterPage(Number(e.target.value) || 1)} />
              </div>
            )}
            <div>
              <label htmlFor="blk-count" className={labelClass}>Blank pages to add (1–20)</label>
              <input id="blk-count" type="number" min={1} max={20} className={inputClass} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
            </div>
          </div>
          <button type="button" onClick={run} disabled={busy} className={accentBtnClass}>
            <FilePlus2 className="h-4 w-4" />
            Insert Blank Page(s) & Download
          </button>
        </div>
      )}
    </div>
  );
}
