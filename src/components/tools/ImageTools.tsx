import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Copy, Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw } from 'lucide-react';
import {
  copyToClipboard,
  downloadBlob,
  formatBytes,
  loadImageElement,
  readFileAsDataUrl,
  stripExtension,
  validateFile,
} from '../../lib/fileUtils';
import { inspectImageFile, type ImageMetadataReport } from '../../lib/exif';
import { encodePngBlobsToIco } from '../../lib/ico';
import { canvasToBlobSafe, detectBrowserCapabilities, getRecommendedMaxMB, releaseCanvas } from '../../lib/compatibility';
import {
  DropZone,
  InlineAlert,
  ProgressBar,
  accentBtnClass,
  inputClass,
  labelClass,
  secondaryBtnClass,
} from '../ui/ToolUI';

export function ImageToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'image-compressor':
      return <ImageCompressOrConvertTool mode="compress" />;
    case 'image-converter':
      return <ImageCompressOrConvertTool mode="convert" />;
    case 'jpg-to-png':
      return <ImageCompressOrConvertTool mode="jpg-to-png" />;
    case 'png-to-jpg':
      return <ImageCompressOrConvertTool mode="png-to-jpg" />;
    case 'webp-converter':
      return <ImageCompressOrConvertTool mode="webp" />;
    case 'image-resizer':
      return <ImageResizerTool />;
    case 'image-cropper':
      return <ImageCropperTool />;
    case 'image-rotator':
      return <ImageTransformTool mode="rotate" />;
    case 'image-flipper':
      return <ImageTransformTool mode="flip" />;
    case 'image-watermark':
      return <ImageWatermarkTool />;
    case 'image-to-base64':
      return <ImageToBase64Tool />;
    case 'base64-to-image':
      return <Base64ToImageTool />;
    case 'image-metadata-viewer':
      return <ImageInspectTool mode="metadata" />;
    case 'image-dimension-checker':
      return <ImageInspectTool mode="dimensions" />;
    case 'image-color-picker':
      return <ImageColorPickerTool />;
    case 'favicon-generator':
      return <FaviconGeneratorTool />;
    default:
      return null;
  }
}

async function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  const { blob } = await canvasToBlobSafe(canvas, mime, quality);
  return blob;
}

function extForMime(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function ImageCompressOrConvertTool({ mode }: { mode: 'compress' | 'convert' | 'jpg-to-png' | 'png-to-jpg' | 'webp' }) {
  const defaultMime =
    mode === 'jpg-to-png' ? 'image/png' : mode === 'png-to-jpg' ? 'image/jpeg' : 'image/webp';
  const [files, setFiles] = useState<File[]>([]);
  const [mime, setMime] = useState<string>(defaultMime);
  const [quality, setQuality] = useState<number>(mode === 'compress' ? 0.72 : 0.88);
  const [bgHex, setBgHex] = useState('#ffffff');
  const [results, setResults] = useState<{ name: string; origSize: number; outBlob: Blob; previewUrl: string }[]>([]);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMime(defaultMime);
  }, [defaultMime]);

  const onFiles = (incoming: File[]) => {
    setError(null);
    const maxMB = getRecommendedMaxMB(25);
    const valid = incoming.filter((f) => {
      const err = validateFile(f, {
        maxMB,
        allowedTypes: ['image/*'],
        allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'],
      });
      if (err) {
        setError(err);
        return false;
      }
      return true;
    });
    if (valid.length) {
      setFiles(valid);
      setResults([]);
    }
  };

  const processBatch = async () => {
    if (!files.length) return;
    setError(null);
    const caps = detectBrowserCapabilities();
    const targetMime = mime === 'image/webp' && !caps.webpEncode ? 'image/jpeg' : mime;
    if (mime === 'image/webp' && !caps.webpEncode) {
      setError('This browser does not support WebP canvas encoding; output was automatically encoded as JPG instead.');
    }
    const out: { name: string; origSize: number; outBlob: Blob; previewUrl: string }[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setProgress({ percent: Math.round((i / files.length) * 100), message: `Processing ${f.name}...` });
        const url = URL.createObjectURL(f);
        const canvas = document.createElement('canvas');
        try {
          const img = await loadImageElement(url);
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable.');
          if (targetMime === 'image/jpeg') {
            ctx.fillStyle = bgHex;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          const { blob, actualMime } = await canvasToBlobSafe(
            canvas,
            targetMime,
            targetMime === 'image/png' ? undefined : quality
          );
          out.push({
            name: `${stripExtension(f.name)}.${extForMime(actualMime)}`,
            origSize: f.size,
            outBlob: blob,
            previewUrl: canvas.toDataURL(actualMime, actualMime === 'image/png' ? undefined : quality),
          });
        } finally {
          releaseCanvas(canvas);
          URL.revokeObjectURL(url);
        }
      }
      setResults(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed.');
    } finally {
      window.setTimeout(() => setProgress(null), 400);
    }
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    results.forEach((r) => zip.file(r.name, r.outBlob));
    downloadBlob(await zip.generateAsync({ type: 'blob' }), 'toolslibrary-images.zip');
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/*"
        multiple
        label="Drop one or more images"
        hint="Processed locally via HTML5 Canvas. Batch results can be downloaded individually or as a ZIP."
        onFiles={onFiles}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {progress && <ProgressBar percent={progress.percent} message={progress.message} />}
      {files.length > 0 && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="img-fmt" className={labelClass}>Output format</label>
              <select
                id="img-fmt"
                className={inputClass}
                value={mime}
                disabled={mode === 'jpg-to-png' || mode === 'png-to-jpg'}
                onChange={(e) => setMime(e.target.value)}
              >
                <option value="image/webp">WebP (Smallest modern)</option>
                <option value="image/jpeg">JPG (Universal photo)</option>
                <option value="image/png">PNG (Lossless / alpha)</option>
              </select>
            </div>
            {mime !== 'image/png' && (
              <div>
                <label htmlFor="img-q" className={labelClass}>Quality ({Math.round(quality * 100)}%)</label>
                <input id="img-q" type="range" min={0.15} max={1} step={0.05} className="w-full accent-vermilion" value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
              </div>
            )}
            {mime === 'image/jpeg' && (
              <div>
                <label htmlFor="img-bg" className={labelClass}>Background (for transparent pixels)</label>
                <input id="img-bg" type="color" className="h-10 w-24 rounded border border-stone-line p-1 dark:border-night-line" value={bgHex} onChange={(e) => setBgHex(e.target.value)} />
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={processBatch} disabled={!!progress} className={accentBtnClass}>
              {mode === 'compress' ? `Compress ${files.length} Image(s)` : `Convert ${files.length} Image(s)`}
            </button>
            {results.length > 1 && (
              <button type="button" onClick={downloadZip} className={secondaryBtnClass}>
                <Download className="h-4 w-4" />
                Download ZIP
              </button>
            )}
          </div>
          {results.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((r, i) => {
                const deltaPct = Math.round(((r.outBlob.size - r.origSize) / r.origSize) * 100);
                return (
                  <div key={`${r.name}-${i}`} className="rounded-lg border border-stone-line bg-ivory/60 p-3 dark:border-night-line dark:bg-night-raised/50">
                    <div className="flex aspect-video items-center justify-center overflow-hidden rounded bg-paper dark:bg-night-surface">
                      <img src={r.previewUrl} alt={r.name} className="max-h-full max-w-full object-contain" />
                    </div>
                    <p className="mt-2 truncate text-xs font-semibold text-ink dark:text-stone-100">{r.name}</p>
                    <p className="mt-0.5 text-xs text-muted font-mono tabular-nums">
                      {formatBytes(r.origSize)} → {formatBytes(r.outBlob.size)} ({deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`})
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadBlob(r.outBlob, r.name)}
                      className="mt-2.5 w-full rounded-md border border-stone-line bg-paper py-1.5 text-xs font-medium text-ink hover:bg-stone-soft dark:border-night-line dark:bg-night-surface dark:text-stone-100 dark:hover:bg-night-line"
                    >
                      Download
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ImageResizerTool() {
  const [file, setFile] = useState<File | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lock, setLock] = useState(true);
  const [mime, setMime] = useState('image/png');
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 25, allowedTypes: ['image/*'], allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'] });
    if (err) return setError(err);
    setError(null);
    const url = await readFileAsDataUrl(f);
    const img = await loadImageElement(url);
    setFile(f);
    setPreview(url);
    setOrigW(img.naturalWidth);
    setOrigH(img.naturalHeight);
    setWidth(img.naturalWidth);
    setHeight(img.naturalHeight);
    setMime(f.type === 'image/jpeg' ? 'image/jpeg' : f.type === 'image/webp' ? 'image/webp' : 'image/png');
  };

  const updateW = (w: number) => {
    setWidth(w);
    if (lock && origW > 0 && w > 0) setHeight(Math.max(1, Math.round((w / origW) * origH)));
  };

  const updateH = (h: number) => {
    setHeight(h);
    if (lock && origH > 0 && h > 0) setWidth(Math.max(1, Math.round((h / origH) * origW)));
  };

  const applyScale = (factor: number) => {
    if (!origW || !origH) return;
    setWidth(Math.max(1, Math.round(origW * factor)));
    setHeight(Math.max(1, Math.round(origH * factor)));
  };

  const run = async () => {
    if (!file || !preview || width < 1 || height < 1) return;
    try {
      const img = await loadImageElement(preview);
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(width, 10000);
      canvas.height = Math.min(height, 10000);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await canvasToBlob(canvas, mime, 0.9);
      downloadBlob(blob, `${stripExtension(file.name)}-${canvas.width}x${canvas.height}.${extForMime(mime)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Resize failed.');
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept="image/*" label="Drop an image to resize" hint="Scale cleanly by pixel dimensions or percentage presets." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {file && preview && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted font-mono tabular-nums">
            <span>Original: {origW} × {origH} px</span>
            <div className="flex gap-1.5">
              {[0.25, 0.5, 0.75, 1.5].map((pct) => (
                <button key={pct} type="button" onClick={() => applyScale(pct)} className="rounded border border-stone-line px-2 py-1 text-xs hover:bg-stone-soft dark:border-night-line dark:hover:bg-night-raised">
                  {Math.round(pct * 100)}%
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="rs-w" className={labelClass}>Width (px)</label>
              <input id="rs-w" type="number" min={1} max={10000} className={inputClass} value={width} onChange={(e) => updateW(Number(e.target.value) || 0)} />
            </div>
            <div>
              <label htmlFor="rs-h" className={labelClass}>Height (px)</label>
              <input id="rs-h" type="number" min={1} max={10000} className={inputClass} value={height} onChange={(e) => updateH(Number(e.target.value) || 0)} />
            </div>
            <div>
              <label htmlFor="rs-fmt" className={labelClass}>Format</label>
              <select id="rs-fmt" className={inputClass} value={mime} onChange={(e) => setMime(e.target.value)}>
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
            <label className="flex items-center gap-2 pt-6 text-sm text-graphite dark:text-stone-300 cursor-pointer">
              <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} className="accent-vermilion" />
              Lock aspect ratio
            </label>
          </div>
          <div className="flex max-h-72 justify-center overflow-hidden rounded-lg bg-stone-soft/60 p-3 dark:bg-night/60">
            <img src={preview} alt="Resize preview" className="max-h-64 object-contain" />
          </div>
          <button type="button" onClick={run} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Resize & Download
          </button>
        </div>
      )}
    </div>
  );
}

function ImageCropperTool() {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(0);
  const [cropH, setCropH] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 25, allowedTypes: ['image/*'], allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'] });
    if (err) return setError(err);
    setError(null);
    const url = await readFileAsDataUrl(f);
    const img = await loadImageElement(url);
    setFile(f);
    setSrc(url);
    setOrigW(img.naturalWidth);
    setOrigH(img.naturalHeight);
    setCropX(Math.round(img.naturalWidth * 0.1));
    setCropY(Math.round(img.naturalHeight * 0.1));
    setCropW(Math.round(img.naturalWidth * 0.8));
    setCropH(Math.round(img.naturalHeight * 0.8));
  };

  const applyPreset = (ratioW: number, ratioH: number) => {
    if (!origW || !origH) return;
    let w = origW;
    let h = Math.round((w * ratioH) / ratioW);
    if (h > origH) {
      h = origH;
      w = Math.round((h * ratioW) / ratioH);
    }
    setCropW(w);
    setCropH(h);
    setCropX(Math.round((origW - w) / 2));
    setCropY(Math.round((origH - h) / 2));
  };

  const downloadCrop = async () => {
    if (!file || !src || cropW < 1 || cropH < 1) return;
    const img = await loadImageElement(src);
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(cropW, origW - cropX);
    canvas.height = Math.min(cropH, origH - cropY);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, cropX, cropY, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    const blob = await canvasToBlob(canvas, 'image/png');
    downloadBlob(blob, `${stripExtension(file.name)}-cropped.png`);
  };

  return (
    <div className="space-y-5">
      <DropZone accept="image/*" label="Drop an image to crop" hint="Use centered aspect-ratio presets or exact pixel coordinates." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {src && file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted mr-1">Aspect presets:</span>
            {[
              ['1:1', 1, 1],
              ['4:3', 4, 3],
              ['3:2', 3, 2],
              ['16:9', 16, 9],
              ['9:16', 9, 16],
            ].map(([label, rw, rh]) => (
              <button key={String(label)} type="button" onClick={() => applyPreset(Number(rw), Number(rh))} className="rounded-md border border-stone-line px-2.5 py-1 text-xs font-medium hover:bg-stone-soft dark:border-night-line dark:hover:bg-night-raised">
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <div>
              <label htmlFor="cr-x" className={labelClass}>Offset X (px)</label>
              <input id="cr-x" type="number" min={0} max={Math.max(0, origW - 1)} className={inputClass} value={cropX} onChange={(e) => setCropX(Math.max(0, Math.min(origW - 1, Number(e.target.value) || 0)))} />
            </div>
            <div>
              <label htmlFor="cr-y" className={labelClass}>Offset Y (px)</label>
              <input id="cr-y" type="number" min={0} max={Math.max(0, origH - 1)} className={inputClass} value={cropY} onChange={(e) => setCropY(Math.max(0, Math.min(origH - 1, Number(e.target.value) || 0)))} />
            </div>
            <div>
              <label htmlFor="cr-w" className={labelClass}>Width (px)</label>
              <input id="cr-w" type="number" min={1} max={origW - cropX} className={inputClass} value={cropW} onChange={(e) => setCropW(Math.max(1, Math.min(origW - cropX, Number(e.target.value) || 1)))} />
            </div>
            <div>
              <label htmlFor="cr-h" className={labelClass}>Height (px)</label>
              <input id="cr-h" type="number" min={1} max={origH - cropY} className={inputClass} value={cropH} onChange={(e) => setCropH(Math.max(1, Math.min(origH - cropY, Number(e.target.value) || 1)))} />
            </div>
          </div>
          <div className="flex justify-center overflow-hidden rounded-lg bg-stone-soft/60 p-4 dark:bg-night/60">
            <div className="relative inline-block max-w-full">
              <img src={src} alt="Crop source" className="max-h-80 w-auto block" />
              {origW > 0 && origH > 0 && (
                <div
                  className="pointer-events-none absolute border-2 border-vermilion bg-vermilion/10"
                  style={{
                    left: `${(cropX / origW) * 100}%`,
                    top: `${(cropY / origH) * 100}%`,
                    width: `${(cropW / origW) * 100}%`,
                    height: `${(cropH / origH) * 100}%`,
                  }}
                />
              )}
            </div>
          </div>
          <button type="button" onClick={downloadCrop} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Download Cropped PNG ({cropW}×{cropH})
          </button>
        </div>
      )}
    </div>
  );
}

function ImageTransformTool({ mode }: { mode: 'rotate' | 'flip' }) {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    const err = validateFile(f, { maxMB: 25, allowedTypes: ['image/*'], allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'] });
    if (err) return setError(err);
    setError(null);
    setFile(f);
    setSrc(await readFileAsDataUrl(f));
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  };

  const download = async () => {
    if (!file || !src) return;
    const img = await loadImageElement(src);
    const swap = Math.abs(rotation % 180) === 90;
    const canvas = document.createElement('canvas');
    canvas.width = swap ? img.naturalHeight : img.naturalWidth;
    canvas.height = swap ? img.naturalWidth : img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    const mime = file.type === 'image/jpeg' ? 'image/jpeg' : file.type === 'image/webp' ? 'image/webp' : 'image/png';
    downloadBlob(await canvasToBlob(canvas, mime, 0.92), `${stripExtension(file.name)}-${mode}.${extForMime(mime)}`);
  };

  return (
    <div className="space-y-5">
      <DropZone accept="image/*" label={mode === 'rotate' ? 'Drop an image to rotate' : 'Drop an image to flip'} hint="Instant live preview at full resolution." onFiles={onFile} />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {src && file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap gap-2">
            {mode === 'rotate' ? (
              <>
                <button type="button" onClick={() => setRotation((r) => (r - 90 + 360) % 360)} className={secondaryBtnClass}>
                  <RotateCcw className="h-4 w-4" /> 90° Left
                </button>
                <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className={secondaryBtnClass}>
                  <RotateCw className="h-4 w-4" /> 90° Right
                </button>
                <button type="button" onClick={() => setRotation((r) => (r + 180) % 360)} className={secondaryBtnClass}>
                  180°
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setFlipH((v) => !v)} className={secondaryBtnClass}>
                  <FlipHorizontal className="h-4 w-4" /> Flip Horizontal
                </button>
                <button type="button" onClick={() => setFlipV((v) => !v)} className={secondaryBtnClass}>
                  <FlipVertical className="h-4 w-4" /> Flip Vertical
                </button>
              </>
            )}
          </div>
          <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-lg bg-stone-soft/60 p-6 dark:bg-night/60">
            <img
              src={src}
              alt="Transform preview"
              className="max-h-72 object-contain transition-transform duration-150"
              style={{ transform: `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})` }}
            />
          </div>
          <button type="button" onClick={download} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Download Image
          </button>
        </div>
      )}
    </div>
  );
}

function ImageWatermarkTool() {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [text, setText] = useState('© ToolsLibrary');
  const [fontSize, setFontSize] = useState(32);
  const [opacity, setOpacity] = useState(0.55);
  const [color, setColor] = useState('#ffffff');
  const [position, setPosition] = useState<'center' | 'bottom-right' | 'bottom-left' | 'top-right'>('bottom-right');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!src || !canvasRef.current) return;
    let cancelled = false;
    loadImageElement(src).then((img) => {
      if (cancelled || !canvasRef.current) return;
      const canvas = canvasRef.current;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.font = `600 ${fontSize}px Manrope, sans-serif`;
      const metrics = ctx.measureText(text);
      const pad = Math.max(18, fontSize * 0.8);
      let x = (canvas.width - metrics.width) / 2;
      let y = canvas.height / 2 + fontSize / 3;
      if (position === 'bottom-right') {
        x = canvas.width - metrics.width - pad;
        y = canvas.height - pad;
      } else if (position === 'bottom-left') {
        x = pad;
        y = canvas.height - pad;
      } else if (position === 'top-right') {
        x = canvas.width - metrics.width - pad;
        y = pad + fontSize;
      }
      ctx.fillText(text, x, y);
      ctx.restore();
    });
    return () => {
      cancelled = true;
    };
  }, [src, text, fontSize, opacity, color, position]);

  const download = async () => {
    if (!canvasRef.current || !file) return;
    const blob = await canvasToBlob(canvasRef.current, 'image/png');
    downloadBlob(blob, `${stripExtension(file.name)}-watermarked.png`);
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/*"
        label="Drop an image to add a watermark"
        hint="Preview updates live on your device before exporting."
        onFiles={async (files) => {
          setFile(files[0]);
          setSrc(await readFileAsDataUrl(files[0]));
        }}
      />
      {src && file && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <label htmlFor="iwm-t" className={labelClass}>Text</label>
              <input id="iwm-t" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
            <div>
              <label htmlFor="iwm-pos" className={labelClass}>Position</label>
              <select id="iwm-pos" className={inputClass} value={position} onChange={(e) => setPosition(e.target.value as typeof position)}>
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="top-right">Top right</option>
                <option value="center">Center</option>
              </select>
            </div>
            <div>
              <label htmlFor="iwm-s" className={labelClass}>Size ({fontSize}px)</label>
              <input id="iwm-s" type="range" min={12} max={120} className="w-full accent-vermilion" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
            </div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label htmlFor="iwm-o" className={labelClass}>Opacity</label>
                <input id="iwm-o" type="range" min={0.1} max={1} step={0.05} className="w-full accent-vermilion" value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
              </div>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-10 rounded border border-stone-line p-0.5 dark:border-night-line" aria-label="Watermark color" />
            </div>
          </div>
          <div className="flex justify-center overflow-hidden rounded-lg bg-stone-soft/60 p-4 dark:bg-night/60">
            <canvas ref={canvasRef} className="max-h-96 max-w-full object-contain" />
          </div>
          <button type="button" onClick={download} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Download Watermarked PNG
          </button>
        </div>
      )}
    </div>
  );
}

function ImageToBase64Tool() {
  const [dataUri, setDataUri] = useState('');
  const [fileName, setFileName] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const onFile = async (files: File[]) => {
    const f = files[0];
    setFileName(f.name);
    setDataUri(await readFileAsDataUrl(f));
  };

  const copy = async (label: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1500);
    }
  };

  return (
    <div className="space-y-5">
      <DropZone accept="image/*" label="Drop an image to encode as Base64" hint="Best for small icons and inline assets under 10 MB." onFiles={onFile} />
      {dataUri && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-4 dark:border-night-line dark:bg-night-surface">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-muted tabular-nums">
              {fileName} · {formatBytes(dataUri.length)} encoded
            </span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copy('uri', dataUri)} className={secondaryBtnClass}>
                <Copy className="h-3.5 w-3.5" /> {copied === 'uri' ? 'Copied URI' : 'Copy Data URI'}
              </button>
              <button type="button" onClick={() => copy('html', `<img src="${dataUri}" alt="${fileName}" />`)} className={secondaryBtnClass}>
                {copied === 'html' ? 'Copied HTML' : 'Copy HTML <img>'}
              </button>
              <button type="button" onClick={() => copy('css', `background-image: url('${dataUri}');`)} className={secondaryBtnClass}>
                {copied === 'css' ? 'Copied CSS' : 'Copy CSS url()'}
              </button>
            </div>
          </div>
          <textarea readOnly rows={6} value={dataUri} className={`${inputClass} font-mono text-xs`} />
        </div>
      )}
    </div>
  );
}

function Base64ToImageTool() {
  const [input, setInput] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const decode = () => {
    setError(null);
    const trimmed = input.trim();
    if (!trimmed) return setError('Paste a Base64 Data URI or raw Base64 image string.');
    const uri = trimmed.startsWith('data:image/') ? trimmed : `data:image/png;base64,${trimmed}`;
    setPreview(uri);
  };

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <label htmlFor="b64-img-in" className={labelClass}>Base64 Data URI or raw Base64 string</label>
      <textarea
        id="b64-img-in"
        rows={5}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="data:image/png;base64,iVBORw0KGgo..."
        className={`${inputClass} font-mono text-xs`}
      />
      <button type="button" onClick={decode} className={accentBtnClass}>
        Preview Image
      </button>
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {preview && (
        <div className="space-y-3 pt-2">
          <div className="flex justify-center rounded-lg bg-stone-soft/60 p-4 dark:bg-night/60">
            <img
              src={preview}
              alt="Decoded preview"
              className="max-h-80 object-contain"
              onError={() => {
                setPreview(null);
                setError('The provided string could not be decoded as a valid image.');
              }}
            />
          </div>
          <a href={preview} download="toolslibrary-decoded.png" className={secondaryBtnClass}>
            <Download className="h-4 w-4" />
            Download Image
          </a>
        </div>
      )}
    </div>
  );
}

function ImageInspectTool({ mode }: { mode: 'metadata' | 'dimensions' }) {
  const [reports, setReports] = useState<ImageMetadataReport[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onFiles = async (files: File[]) => {
    setError(null);
    const list: ImageMetadataReport[] = [];
    for (const f of files) {
      try {
        list.push(await inspectImageFile(f));
      } catch (e) {
        setError(e instanceof Error ? e.message : `Could not inspect ${f.name}`);
      }
    }
    setReports(list);
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/*"
        multiple={mode === 'dimensions'}
        label={mode === 'metadata' ? 'Drop an image to inspect EXIF & metadata' : 'Drop images to check dimensions'}
        hint="Reads headers and JPEG EXIF segments directly inside browser memory."
        onFiles={onFiles}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {mode === 'dimensions' && reports.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-stone-line bg-paper dark:border-night-line dark:bg-night-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-line text-xs text-muted dark:border-night-line dark:text-stone-400">
              <tr>
                <th className="px-4 py-3 font-medium">File</th>
                <th className="px-4 py-3 font-medium">Format</th>
                <th className="px-4 py-3 font-medium">Dimensions</th>
                <th className="px-4 py-3 font-medium">Aspect Ratio</th>
                <th className="px-4 py-3 font-medium">Megapixels</th>
                <th className="px-4 py-3 font-medium">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-soft font-mono text-xs tabular-nums dark:divide-night-line">
              {reports.map((r) => (
                <tr key={r.filename + r.fileSize}>
                  <td className="px-4 py-2.5 font-sans text-ink dark:text-stone-100">{r.filename}</td>
                  <td className="px-4 py-2.5">{r.format}</td>
                  <td className="px-4 py-2.5">{r.width} × {r.height}</td>
                  <td className="px-4 py-2.5">{r.aspectRatio}</td>
                  <td className="px-4 py-2.5">{r.megapixels}</td>
                  <td className="px-4 py-2.5">{formatBytes(r.fileSize)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {mode === 'metadata' && reports[0] && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div>
            <h3 className="font-display text-base font-semibold text-ink dark:text-stone-100">Core File Information</h3>
            <dl className="mt-3 divide-y divide-stone-soft text-sm dark:divide-night-line">
              {[
                ['Filename', reports[0].filename],
                ['Format / MIME', `${reports[0].format} (${reports[0].mimeType})`],
                ['Dimensions', `${reports[0].width} × ${reports[0].height} px`],
                ['Aspect Ratio', reports[0].aspectRatio],
                ['Megapixels', reports[0].megapixels],
                ['File Size', formatBytes(reports[0].fileSize)],
                ['Last Modified', reports[0].lastModified],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                  <dt className="font-medium text-muted dark:text-stone-400">{k}</dt>
                  <dd className="sm:col-span-2 font-mono text-xs sm:text-sm tabular-nums text-ink dark:text-stone-100">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-ink dark:text-stone-100">EXIF Metadata</h3>
            {Object.keys(reports[0].exif).length > 0 ? (
              <dl className="mt-3 divide-y divide-stone-soft text-sm dark:divide-night-line">
                {Object.entries(reports[0].exif).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-3">
                    <dt className="font-medium text-muted dark:text-stone-400">{k}</dt>
                    <dd className="sm:col-span-2 font-mono text-xs sm:text-sm text-ink dark:text-stone-100">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-2 text-sm text-muted dark:text-stone-400">
                No JPEG EXIF camera tags were found in this file (PNG/WebP and stripped social-media images normally omit EXIF segments).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function ImageColorPickerTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [picked, setPicked] = useState<{ hex: string; rgb: string; hsl: string } | null>(null);
  const [palette, setPalette] = useState<string[]>([]);

  const onFile = async (files: File[]) => {
    const url = await readFileAsDataUrl(files[0]);
    const img = await loadImageElement(url);
    setLoaded(true);
    window.requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) ctx.drawImage(img, 0, 0);
    });
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex(r, g, b);
    setPicked({ hex, rgb: `rgb(${r}, ${g}, ${b})`, hsl: rgbToHsl(r, g, b) });
    setPalette((prev) => (prev.includes(hex) ? prev : [hex, ...prev].slice(0, 12)));
  };

  return (
    <div className="space-y-5">
      <DropZone accept="image/*" label="Drop an image to pick pixel colors" hint="Click anywhere on the loaded canvas to copy exact HEX, RGB, and HSL codes." onFiles={onFile} />
      {loaded && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="overflow-auto rounded-lg bg-stone-soft/60 p-3 text-center dark:bg-night/60">
            <canvas ref={canvasRef} onClick={handleClick} className="mx-auto max-h-[420px] max-w-full cursor-crosshair object-contain" />
          </div>
          {picked && (
            <div className="flex flex-wrap items-center gap-4 border-t border-stone-soft pt-4 dark:border-night-line">
              <div className="h-12 w-12 rounded-lg border border-stone-line" style={{ backgroundColor: picked.hex }} />
              <div className="space-y-1 text-xs font-mono">
                <p className="text-ink dark:text-stone-100">{picked.hex}</p>
                <p className="text-graphite dark:text-stone-300">{picked.rgb}</p>
                <p className="text-muted dark:text-stone-400">{picked.hsl}</p>
              </div>
              <button type="button" onClick={() => void copyToClipboard(picked.hex)} className={secondaryBtnClass}>
                <Copy className="h-3.5 w-3.5" /> Copy HEX
              </button>
            </div>
          )}
          {palette.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted mb-2">Picked swatches (click to copy)</p>
              <div className="flex flex-wrap gap-2">
                {palette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => void copyToClipboard(hex)}
                    className="flex items-center gap-2 rounded-md border border-stone-line px-2.5 py-1.5 text-xs font-mono dark:border-night-line"
                  >
                    <span className="h-4 w-4 rounded-sm border border-black/10" style={{ backgroundColor: hex }} />
                    {hex}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const FAVICON_SIZES = [16, 32, 48, 64, 180, 192, 512];

function FaviconGeneratorTool() {
  const [src, setSrc] = useState<string | null>(null);
  const [appName, setAppName] = useState('My Website');
  const [previews, setPreviews] = useState<{ size: number; dataUrl: string; blob: Blob }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const generate = async (file: File) => {
    const err = validateFile(file, { maxMB: 15, allowedTypes: ['image/*'], allowedExtensions: ['.png', '.jpg', '.jpeg', '.webp', '.svg'] });
    if (err) return setError(err);
    setError(null);
    const dataUrl = await readFileAsDataUrl(file);
    setSrc(dataUrl);
    const img = await loadImageElement(dataUrl);
    const items: { size: number; dataUrl: string; blob: Blob }[] = [];

    for (const size of FAVICON_SIZES) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      // Cover-crop center square cleanly
      const minSide = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - minSide) / 2;
      const sy = (img.naturalHeight - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      const blob = await canvasToBlob(canvas, 'image/png');
      items.push({ size, dataUrl: canvas.toDataURL('image/png'), blob });
    }
    setPreviews(items);
  };

  const downloadBundle = async () => {
    if (!previews.length) return;
    const zip = new JSZip();
    const icoFrames = previews.filter((p) => p.size === 16 || p.size === 32 || p.size === 48);
    const icoBlob = await encodePngBlobsToIco(icoFrames);
    zip.file('favicon.ico', icoBlob);

    previews.forEach((p) => {
      if (p.size === 180) zip.file('apple-touch-icon.png', p.blob);
      else if (p.size === 192 || p.size === 512) zip.file(`android-chrome-${p.size}x${p.size}.png`, p.blob);
      else zip.file(`favicon-${p.size}x${p.size}.png`, p.blob);
    });

    zip.file(
      'site.webmanifest',
      JSON.stringify(
        {
          name: appName,
          short_name: appName,
          icons: [
            { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
          ],
          theme_color: '#F7F5EF',
          background_color: '#F7F5EF',
          display: 'standalone',
        },
        null,
        2
      )
    );

    downloadBlob(await zip.generateAsync({ type: 'blob' }), 'toolslibrary-favicon-pack.zip');
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/*"
        label="Drop a square logo or icon image"
        hint="Generates multi-size favicon.ico, PNG icons, apple-touch-icon, and site.webmanifest."
        onFiles={(files) => void generate(files[0])}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {src && previews.length > 0 && (
        <div className="rounded-xl border border-stone-line bg-paper p-5 space-y-5 dark:border-night-line dark:bg-night-surface">
          <div className="max-w-sm">
            <label htmlFor="fav-name" className={labelClass}>App / Site name (for manifest)</label>
            <input id="fav-name" className={inputClass} value={appName} onChange={(e) => setAppName(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-end gap-5">
            {previews.map((p) => (
              <div key={p.size} className="flex flex-col items-center gap-1.5">
                <img
                  src={p.dataUrl}
                  alt={`${p.size}px favicon`}
                  style={{ width: Math.min(p.size, 72), height: Math.min(p.size, 72) }}
                  className="rounded border border-stone-line bg-ivory object-cover dark:border-night-line"
                />
                <span className="text-[11px] font-mono text-muted tabular-nums">{p.size}px</span>
              </div>
            ))}
          </div>
          <button type="button" onClick={downloadBundle} className={accentBtnClass}>
            <Download className="h-4 w-4" />
            Download Complete Favicon ZIP
          </button>
        </div>
      )}
    </div>
  );
}
