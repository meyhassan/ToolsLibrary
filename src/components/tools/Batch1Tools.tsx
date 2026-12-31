import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import JsBarcode from 'jsbarcode';
import JSZip from 'jszip';
import {
  Check,
  Copy,
  Download,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  DropZone,
  InlineAlert,
  accentBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/ToolUI';
import {
  copyToClipboard,
  downloadBlob,
  downloadText,
  loadImageElement,
  readFileAsDataUrl,
  validateFile,
} from '../../lib/fileUtils';
import { canvasToBlobSafe, getCryptoBytes, releaseCanvas } from '../../lib/compatibility';

// ---------------------------------------------------------------------------
// Shared micro helpers
// ---------------------------------------------------------------------------

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyToClipboard(text)) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        }
      }}
      className={secondaryBtnClass}
      disabled={!text}
    >
      {copied ? <Check className="h-4 w-4 text-olive" /> : <Copy className="h-4 w-4" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function cryptoRandomInt(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  const range = hi - lo + 1;
  if (range <= 1) return lo;
  const maxValid = Math.floor(0x100000000 / range) * range;
  while (true) {
    const buf = getCryptoBytes(4);
    const val = ((buf[0] << 24) | (buf[1] << 16) | (buf[2] << 8) | buf[3]) >>> 0;
    if (val < maxValid) return lo + (val % range);
  }
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveStored<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota/private-mode restrictions
  }
}

const panelClass =
  'rounded-xl border border-stone-line bg-paper p-5 sm:p-6 dark:border-night-line dark:bg-night-surface';

// ---------------------------------------------------------------------------
// 1. QR & BARCODE TOOLS (11)
// ---------------------------------------------------------------------------

function QrPayloadPreview({
  payload,
  filename = 'toolslibrary-qr',
  emptyHint = 'Enter details above to generate a scannable QR code.',
}: {
  payload: string;
  filename?: string;
  emptyHint?: string;
}) {
  const [dataUrl, setDataUrl] = useState('');
  const [svg, setSvg] = useState('');
  const [size, setSize] = useState(320);
  const [fg, setFg] = useState('#202321');
  const [bg, setBg] = useState('#ffffff');
  const [ec, setEc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [err, setErr] = useState('');

  useEffect(() => {
    let active = true;
    if (!payload.trim()) {
      setDataUrl('');
      setSvg('');
      setErr('');
      return;
    }
    const opts = {
      width: size,
      margin: 2,
      errorCorrectionLevel: ec,
      color: { dark: fg, light: bg },
    };
    Promise.all([QRCode.toDataURL(payload, opts), QRCode.toString(payload, { ...opts, type: 'svg' })])
      .then(([pngUrl, svgMarkup]) => {
        if (!active) return;
        setDataUrl(pngUrl);
        setSvg(svgMarkup);
        setErr('');
      })
      .catch((e) => {
        if (!active) return;
        setErr(e instanceof Error ? e.message : 'Unable to encode QR payload.');
      });
    return () => {
      active = false;
    };
  }, [payload, size, fg, bg, ec]);

  const downloadPng = async () => {
    if (!dataUrl) return;
    const res = await fetchDataUrlToBlob(dataUrl);
    downloadBlob(res, `${filename}.png`);
  };

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className={labelClass}>Size (px)</label>
            <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={inputClass}>
              <option value={256}>256 px</option>
              <option value={320}>320 px</option>
              <option value={512}>512 px</option>
              <option value={768}>768 px</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Correction</label>
            <select value={ec} onChange={(e) => setEc(e.target.value as 'L' | 'M' | 'Q' | 'H')} className={inputClass}>
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Foreground</label>
            <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className={`${inputClass} p-1`} />
          </div>
          <div>
            <label className={labelClass}>Background</label>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className={`${inputClass} p-1`} />
          </div>
        </div>

        <div>
          <label className={labelClass}>Encoded payload</label>
          <textarea readOnly rows={3} value={payload} className={`${inputClass} font-mono text-xs`} />
        </div>

        {err && <InlineAlert tone="error">{err}</InlineAlert>}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadPng} disabled={!dataUrl} className={accentBtnClass}>
            <Download className="h-4 w-4" /> Download PNG
          </button>
          <button
            type="button"
            onClick={() => downloadText(svg, `${filename}.svg`, 'image/svg+xml;charset=utf-8')}
            disabled={!svg}
            className={primaryBtnClass}
          >
            <Download className="h-4 w-4" /> Download SVG
          </button>
          <CopyBtn text={payload} label="Copy payload" />
        </div>
      </div>

      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised/60">
        {dataUrl ? (
          <img src={dataUrl} alt="Generated QR code preview" className="h-52 w-52 rounded-lg bg-white object-contain p-2 shadow-sm" />
        ) : (
          <p className="text-center text-xs text-muted dark:text-stone-400">{emptyHint}</p>
        )}
      </div>
    </div>
  );
}

function fetchDataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(',');
  const mimeMatch = meta.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: mime });
}

function QrGenerators({ toolId }: { toolId: string }) {
  const [url, setUrl] = useState('https://example.org');
  const [ssid, setSsid] = useState('HomeOffice');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  const [phone, setPhone] = useState('+15551234567');
  const [waMsg, setWaMsg] = useState('Hello! I found your contact online.');
  const [emailTo, setEmailTo] = useState('hello@example.com');
  const [emailSubject, setEmailSubject] = useState('Quick inquiry');
  const [emailBody, setEmailBody] = useState('');

  const [fullName, setFullName] = useState('Alex Rivera');
  const [org, setOrg] = useState('ToolsLibrary Studio');
  const [site, setSite] = useState('https://example.org');

  const [lat, setLat] = useState('25.2048');
  const [lng, setLng] = useState('55.2708');
  const [geoLabel, setGeoLabel] = useState('Meeting point');

  const escapeWifi = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');

  if (toolId === 'url-qr-generator') {
    const clean = url.trim();
    const payload = clean ? (/^https?:\/\//i.test(clean) ? clean : `https://${clean}`) : '';
    return (
      <div className={panelClass}>
        <label className={labelClass}>Website URL</label>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.org" className={inputClass} />
        <QrPayloadPreview payload={payload} filename="url-qr-code" />
      </div>
    );
  }

  if (toolId === 'wifi-qr-generator') {
    const payload = ssid.trim()
      ? `WIFI:T:${wifiEnc};S:${escapeWifi(ssid)};P:${wifiEnc === 'nopass' ? '' : escapeWifi(wifiPass)};H:${wifiHidden};;`
      : '';
    return (
      <div className={panelClass}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Network name (SSID)</label>
            <input value={ssid} onChange={(e) => setSsid(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Security type</label>
            <select value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')} className={inputClass}>
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">Open (no password)</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Password (never leaves your device)</label>
            <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} disabled={wifiEnc === 'nopass'} className={inputClass} placeholder="Enter Wi-Fi password" />
          </div>
          <label className="flex items-center gap-2 pt-6 text-sm text-graphite dark:text-stone-300">
            <input type="checkbox" checked={wifiHidden} onChange={(e) => setWifiHidden(e.target.checked)} className="h-4 w-4 accent-vermilion" />
            Hidden network
          </label>
        </div>
        <QrPayloadPreview payload={payload} filename="wifi-qr-code" />
      </div>
    );
  }

  if (toolId === 'whatsapp-qr-generator') {
    const digits = phone.replace(/[^\d]/g, '');
    const payload = digits
      ? `https://wa.me/${digits}${waMsg.trim() ? `?text=${encodeURIComponent(waMsg.trim())}` : ''}`
      : '';
    return (
      <div className={panelClass}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Phone number (with country code)</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} placeholder="+15551234567" />
          </div>
          <div>
            <label className={labelClass}>Pre-filled message (optional)</label>
            <input value={waMsg} onChange={(e) => setWaMsg(e.target.value)} className={inputClass} />
          </div>
        </div>
        <QrPayloadPreview payload={payload} filename="whatsapp-qr-code" />
      </div>
    );
  }

  if (toolId === 'email-qr-generator') {
    const params = new URLSearchParams();
    if (emailSubject.trim()) params.set('subject', emailSubject.trim());
    if (emailBody.trim()) params.set('body', emailBody.trim());
    const qs = params.toString();
    const payload = emailTo.trim() ? `mailto:${emailTo.trim()}${qs ? `?${qs}` : ''}` : '';
    return (
      <div className={panelClass}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Recipient email</label>
            <input type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Subject line</label>
            <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Message body (optional)</label>
            <textarea rows={2} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} className={inputClass} />
          </div>
        </div>
        <QrPayloadPreview payload={payload} filename="email-qr-code" />
      </div>
    );
  }

  if (toolId === 'phone-qr-generator') {
    const clean = phone.replace(/[^\d+]/g, '');
    return (
      <div className={panelClass}>
        <label className={labelClass}>Telephone number</label>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+15551234567" className={inputClass} />
        <QrPayloadPreview payload={clean ? `tel:${clean}` : ''} filename="phone-qr-code" />
      </div>
    );
  }

  if (toolId === 'contact-qr-generator') {
    const payload = fullName.trim()
      ? [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${fullName.trim()}`,
          org.trim() ? `ORG:${org.trim()}` : '',
          phone.trim() ? `TEL:${phone.trim()}` : '',
          emailTo.trim() ? `EMAIL:${emailTo.trim()}` : '',
          site.trim() ? `URL:${site.trim()}` : '',
          'END:VCARD',
        ]
          .filter(Boolean)
          .join('\n')
      : '';
    return (
      <div className={panelClass}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Full name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Company / organization</label>
            <input value={org} onChange={(e) => setOrg(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Website</label>
            <input value={site} onChange={(e) => setSite(e.target.value)} className={inputClass} />
          </div>
        </div>
        <QrPayloadPreview payload={payload} filename="contact-vcard-qr" />
      </div>
    );
  }

  // location-qr-generator
  const latNum = Number(lat);
  const lngNum = Number(lng);
  const validGeo = Number.isFinite(latNum) && Number.isFinite(lngNum) && lat.trim() !== '' && lng.trim() !== '';
  const geoPayload = validGeo
    ? `geo:${latNum},${lngNum}${geoLabel.trim() ? `?q=${latNum},${lngNum}(${encodeURIComponent(geoLabel.trim())})` : ''}`
    : '';
  return (
    <div className={panelClass}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Latitude (-90 to 90)</label>
          <input value={lat} onChange={(e) => setLat(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Longitude (-180 to 180)</label>
          <input value={lng} onChange={(e) => setLng(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Label (optional)</label>
          <input value={geoLabel} onChange={(e) => setGeoLabel(e.target.value)} className={inputClass} />
        </div>
      </div>
      <QrPayloadPreview payload={geoPayload} filename="location-geo-qr" />
    </div>
  );
}

function QrCodeReaderTool() {
  const [result, setResult] = useState<string | null>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');

  const handleFile = async (files: File[]) => {
    const file = files[0];
    const invalid = validateFile(file, { maxMB: 15, allowedTypes: ['image/*'], allowedExtensions: ['.png', '.jpg', '.jpeg', '.webp', '.gif'] });
    if (invalid) {
      setError(invalid);
      return;
    }
    setError('');
    setResult(null);
    let canvas: HTMLCanvasElement | null = null;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPreview(dataUrl);
      const img = await loadImageElement(dataUrl);
      canvas = document.createElement('canvas');
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context is unavailable.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
      if (decoded?.data) {
        setResult(decoded.data);
      } else {
        setError('No readable QR code was detected in this image. Try cropping closer or improving contrast.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to scan image.');
    } finally {
      releaseCanvas(canvas);
    }
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <DropZone
        accept="image/png,image/jpeg,image/webp,image/gif"
        label="Upload an image containing a QR code"
        hint="Decoded locally via jsQR (Apache-2.0). PNG, JPG, WebP, or GIF up to 15 MB."
        onFiles={handleFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {result && (
        <div className="space-y-3 rounded-xl border border-olive/40 bg-olive/10 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-olive">Decoded QR Content</p>
          <p className="break-all font-mono text-sm text-ink dark:text-stone-100">{result}</p>
          <div className="flex flex-wrap gap-2">
            <CopyBtn text={result} />
            {/^https?:\/\//i.test(result) && (
              <a href={result} target="_blank" rel="noopener noreferrer" className={primaryBtnClass}>
                Open link
              </a>
            )}
          </div>
        </div>
      )}
      {preview && (
        <img src={preview} alt="Uploaded QR scan preview" className="max-h-64 rounded-lg border border-stone-line object-contain dark:border-night-line" />
      )}
    </div>
  );
}

function BarcodeGeneratorTool() {
  const [value, setValue] = useState('123456789012');
  const [format, setFormat] = useState('CODE128');
  const [height, setHeight] = useState(80);
  const [showText, setShowText] = useState(true);
  const [error, setError] = useState('');
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    if (!value.trim()) {
      svgRef.current.innerHTML = '';
      setError('');
      return;
    }
    try {
      JsBarcode(svgRef.current, value.trim(), {
        format,
        height,
        width: 2,
        displayValue: showText,
        background: '#ffffff',
        lineColor: '#202321',
        margin: 12,
      });
      setError('');
    } catch {
      setError(`"${value.trim()}" is not valid for ${format}. For EAN-13 use 12–13 digits; for UPC use 11–12 digits.`);
    }
  }, [value, format, height, showText]);

  const exportSvg = () => {
    if (!svgRef.current || error) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    downloadText(xml, `barcode-${format.toLowerCase()}.svg`, 'image/svg+xml;charset=utf-8');
  };

  const exportPng = async () => {
    if (!svgRef.current || error) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    let canvas: HTMLCanvasElement | null = null;
    try {
      const img = await loadImageElement(url);
      canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth * 2;
      canvas.height = img.naturalHeight * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const { blob } = await canvasToBlobSafe(canvas, 'image/png');
      downloadBlob(blob, `barcode-${format.toLowerCase()}.png`);
    } finally {
      URL.revokeObjectURL(url);
      releaseCanvas(canvas);
    }
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Barcode value</label>
          <input value={value} onChange={(e) => setValue(e.target.value)} className={`${inputClass} font-mono`} />
        </div>
        <div>
          <label className={labelClass}>Symbology</label>
          <select value={format} onChange={(e) => setFormat(e.target.value)} className={inputClass}>
            <option value="CODE128">CODE128 (alphanumeric)</option>
            <option value="EAN13">EAN-13 (12–13 digits)</option>
            <option value="UPC">UPC-A (11–12 digits)</option>
            <option value="CODE39">CODE39</option>
            <option value="ITF14">ITF-14 (13–14 digits)</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Bar height ({height}px)</label>
          <input type="range" min={40} max={140} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="mt-2.5 w-full accent-vermilion" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-graphite dark:text-stone-300">
        <input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} className="h-4 w-4 accent-vermilion" />
        Show human-readable text below bars
      </label>
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      <div className="flex min-h-[140px] items-center justify-center overflow-x-auto rounded-xl border border-stone-line bg-white p-6">
        <svg ref={svgRef} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={exportPng} disabled={!!error || !value.trim()} className={accentBtnClass}>
          <Download className="h-4 w-4" /> Download PNG
        </button>
        <button type="button" onClick={exportSvg} disabled={!!error || !value.trim()} className={primaryBtnClass}>
          <Download className="h-4 w-4" /> Download SVG
        </button>
      </div>
    </div>
  );
}

function BarcodeReaderTool() {
  const [results, setResults] = useState<{ format: string; rawValue: string }[]>([]);
  const [error, setError] = useState('');
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window;

  const handleFile = async (files: File[]) => {
    const file = files[0];
    setError('');
    setResults([]);
    const invalid = validateFile(file, { maxMB: 15, allowedTypes: ['image/*'], allowedExtensions: ['.png', '.jpg', '.jpeg', '.webp'] });
    if (invalid) {
      setError(invalid);
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const img = await loadImageElement(dataUrl);
      if (supported) {
        const Detector = (window as unknown as { BarcodeDetector: new (o?: { formats?: string[] }) => { detect: (s: HTMLImageElement) => Promise<{ format: string; rawValue: string }[]> } }).BarcodeDetector;
        const det = new Detector();
        const found = await det.detect(img);
        if (found.length === 0) {
          setError('No barcodes detected in this image by the native BarcodeDetector API.');
        } else {
          setResults(found.map((f) => ({ format: f.format, rawValue: f.rawValue })));
        }
      } else {
        // Graceful fallback for QR codes via jsQR
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qr = jsQR(data.data, data.width, data.height);
          releaseCanvas(canvas);
          if (qr?.data) {
            setResults([{ format: 'qr_code (via jsQR fallback)', rawValue: qr.data }]);
            return;
          }
        }
        setError('Your browser does not expose the native BarcodeDetector API (supported mainly in Chrome/Edge on Android, macOS, and ChromeOS). 1D EAN/UPC decoding requires BarcodeDetector; QR images can still be scanned via QR Code Reader.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not scan barcode image.');
    }
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <InlineAlert tone={supported ? 'info' : 'info'}>
        {supported
          ? 'Native BarcodeDetector API is available in this browser. Images are scanned 100% locally.'
          : 'Note: This browser does not support native 1D BarcodeDetector. QR codes still fall back to jsQR (Apache-2.0) locally.'}
      </InlineAlert>
      <DropZone
        accept="image/png,image/jpeg,image/webp"
        label="Upload barcode image"
        hint="PNG, JPG, or WebP up to 15 MB."
        onFiles={handleFile}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-line bg-ivory/70 p-3 dark:border-night-line dark:bg-night-raised">
              <div>
                <p className="text-xs uppercase text-muted">{r.format}</p>
                <p className="font-mono text-sm font-medium text-ink dark:text-stone-100">{r.rawValue}</p>
              </div>
              <CopyBtn text={r.rawValue} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BatchQrGeneratorTool() {
  const [lines, setLines] = useState('https://example.org/page-1\nhttps://example.org/page-2\nhttps://example.org/page-3');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const items = lines
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const exportZip = async () => {
    if (items.length === 0) return;
    if (items.length > 200) {
      setErr('Please keep batches to 200 QR codes or fewer at a time.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const zip = new JSZip();
      for (let i = 0; i < items.length; i++) {
        const text = items[i];
        const dataUrl = await QRCode.toDataURL(text, { width: 400, margin: 2 });
        const slug = text
          .replace(/^https?:\/\//i, '')
          .replace(/[^a-z0-9]+/gi, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 32) || `item-${i + 1}`;
        zip.file(`${String(i + 1).padStart(3, '0')}-${slug}.png`, fetchDataUrlToBlob(dataUrl));
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `toolslibrary-qr-batch-${items.length}.zip`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Batch ZIP failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${panelClass} space-y-4`}>
      <label className={labelClass}>Enter one URL or text payload per line ({items.length} queued, max 200)</label>
      <textarea rows={7} value={lines} onChange={(e) => setLines(e.target.value)} className={`${inputClass} font-mono text-xs`} />
      {err && <InlineAlert tone="error">{err}</InlineAlert>}
      <button type="button" onClick={exportZip} disabled={busy || items.length === 0} className={accentBtnClass}>
        <Download className="h-4 w-4" /> {busy ? 'Packaging ZIP...' : `Download ${items.length} QR codes (.zip)`}
      </button>
    </div>
  );
}

export function QrBarcodeToolRouter({ toolId }: { toolId: string }) {
  if (toolId === 'qr-code-reader') return <QrCodeReaderTool />;
  if (toolId === 'barcode-generator') return <BarcodeGeneratorTool />;
  if (toolId === 'barcode-reader') return <BarcodeReaderTool />;
  if (toolId === 'batch-qr-generator') return <BatchQrGeneratorTool />;
  return <QrGenerators toolId={toolId} />;
}

// ---------------------------------------------------------------------------
// 2. DESIGN & COLOR TOOLS (12)
// ---------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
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
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let [r, g, b] = [0, 0, 0];
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function luminance([r, g, b]: [number, number, number]): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function HslConverterTool() {
  const [h, setH] = useState(12);
  const [s, setS] = useState(68);
  const [l, setL] = useState(54);
  const rgb = hslToRgb(h, s, l);
  const hex = rgbToHex(...rgb);
  const cssHsl = `hsl(${h}, ${s}%, ${l}%)`;
  const cssRgb = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;

  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-4">
        <div>
          <label className={labelClass}>Hue ({h}°)</label>
          <input type="range" min={0} max={360} value={h} onChange={(e) => setH(Number(e.target.value))} className="w-full accent-vermilion" />
        </div>
        <div>
          <label className={labelClass}>Saturation ({s}%)</label>
          <input type="range" min={0} max={100} value={s} onChange={(e) => setS(Number(e.target.value))} className="w-full accent-vermilion" />
        </div>
        <div>
          <label className={labelClass}>Lightness ({l}%)</label>
          <input type="range" min={0} max={100} value={l} onChange={(e) => setL(Number(e.target.value))} className="w-full accent-vermilion" />
        </div>
        <div className="space-y-2 font-mono text-sm">
          {[
            { label: 'HEX', val: hex },
            { label: 'HSL', val: cssHsl },
            { label: 'RGB', val: cssRgb },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-2 rounded-lg border border-stone-line px-3 py-2 dark:border-night-line">
              <span>{row.label}: {row.val}</span>
              <CopyBtn text={row.val} label="Copy" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-stone-line" style={{ backgroundColor: hex }}>
        <span className="rounded-lg bg-white/85 px-3 py-1 font-mono text-sm font-semibold text-ink">{hex}</span>
      </div>
    </div>
  );
}

function CmykCalculatorTool() {
  const [hex, setHex] = useState('#d95738');
  const rgb = hexToRgb(hex) ?? [217, 87, 56];
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const k = 1 - Math.max(r, g, b);
  const c = k === 1 ? 0 : (1 - r - k) / (1 - k);
  const m = k === 1 ? 0 : (1 - g - k) / (1 - k);
  const y = k === 1 ? 0 : (1 - b - k) / (1 - k);

  const [ci, setCi] = useState(Math.round(c * 100));
  const [mi, setMi] = useState(Math.round(m * 100));
  const [yi, setYi] = useState(Math.round(y * 100));
  const [ki, setKi] = useState(Math.round(k * 100));

  const syncFromHex = (val: string) => {
    setHex(val);
    const parsed = hexToRgb(val);
    if (!parsed) return;
    const [rn, gn, bn] = parsed.map((v) => v / 255);
    const kn = 1 - Math.max(rn, gn, bn);
    setKi(Math.round(kn * 100));
    setCi(kn === 1 ? 0 : Math.round(((1 - rn - kn) / (1 - kn)) * 100));
    setMi(kn === 1 ? 0 : Math.round(((1 - gn - kn) / (1 - kn)) * 100));
    setYi(kn === 1 ? 0 : Math.round(((1 - bn - kn) / (1 - kn)) * 100));
  };

  const syncFromCmyk = (nc: number, nm: number, ny: number, nk: number) => {
    setCi(nc);
    setMi(nm);
    setYi(ny);
    setKi(nk);
    const rr = 255 * (1 - nc / 100) * (1 - nk / 100);
    const gg = 255 * (1 - nm / 100) * (1 - nk / 100);
    const bb = 255 * (1 - ny / 100) * (1 - nk / 100);
    setHex(rgbToHex(rr, gg, bb));
  };

  const cmykStr = `cmyk(${ci}%, ${mi}%, ${yi}%, ${ki}%)`;
  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-4">
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className={labelClass}>HEX color</label>
            <input value={hex} onChange={(e) => syncFromHex(e.target.value)} className={`${inputClass} font-mono`} />
          </div>
          <input type="color" value={hexToRgb(hex) ? hex : '#000000'} onChange={(e) => syncFromHex(e.target.value)} className="h-11 w-14 rounded-lg border border-stone-line p-1" />
        </div>
        {[
          { label: 'Cyan (C)', val: ci, set: (v: number) => syncFromCmyk(v, mi, yi, ki) },
          { label: 'Magenta (M)', val: mi, set: (v: number) => syncFromCmyk(ci, v, yi, ki) },
          { label: 'Yellow (Y)', val: yi, set: (v: number) => syncFromCmyk(ci, mi, v, ki) },
          { label: 'Key / Black (K)', val: ki, set: (v: number) => syncFromCmyk(ci, mi, yi, v) },
        ].map((ch) => (
          <div key={ch.label}>
            <label className={labelClass}>{ch.label}: {ch.val}%</label>
            <input type="range" min={0} max={100} value={ch.val} onChange={(e) => ch.set(Number(e.target.value))} className="w-full accent-vermilion" />
          </div>
        ))}
        <CopyBtn text={cmykStr} label={`Copy ${cmykStr}`} />
      </div>
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-stone-line p-6" style={{ backgroundColor: hexToRgb(hex) ? hex : '#d95738' }}>
        <span className="rounded-lg bg-white/90 px-3 py-1 font-mono text-sm font-semibold text-ink">{cmykStr}</span>
        <span className="rounded bg-white/80 px-2 py-0.5 text-[11px] text-ink">Mathematical conversion (not ICC press profile)</span>
      </div>
    </div>
  );
}

function PaletteTool({ modeDefault = 'analogous' }: { modeDefault?: string }) {
  const [base, setBase] = useState('#d95738');
  const [scheme, setScheme] = useState(modeDefault);
  const rgb = hexToRgb(base) ?? [217, 87, 56];
  const [h, s, l] = rgbToHsl(...rgb);

  const colors = useMemo(() => {
    const mkH = (dh: number, ds = 0, dl = 0) => rgbToHex(...hslToRgb(h + dh, Math.max(8, Math.min(95, s + ds)), Math.max(12, Math.min(90, l + dl))));
    if (scheme === 'complementary') return [base, mkH(180), mkH(0, -15, 22), mkH(180, -15, 22), mkH(0, 0, -18)];
    if (scheme === 'split') return [base, mkH(150), mkH(210), mkH(150, -10, 20), mkH(210, -10, 20)];
    if (scheme === 'triadic') return [base, mkH(120), mkH(240), mkH(0, -15, 22), mkH(120, -15, -15)];
    if (scheme === 'mono') return [mkH(0, 0, -24), mkH(0, 0, -12), base, mkH(0, -5, 16), mkH(0, -10, 30)];
    return [mkH(-30), mkH(-15), base, mkH(15), mkH(30)];
  }, [base, h, s, l, scheme]);

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label className={labelClass}>Base color</label>
          <div className="flex gap-2">
            <input type="color" value={hexToRgb(base) ? base : '#d95738'} onChange={(e) => setBase(e.target.value)} className="h-11 w-14 rounded-lg border border-stone-line p-1" />
            <input value={base} onChange={(e) => setBase(e.target.value)} className={`${inputClass} w-32 font-mono`} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Harmony rule</label>
          <select value={scheme} onChange={(e) => setScheme(e.target.value)} className={inputClass}>
            <option value="analogous">Analogous</option>
            <option value="complementary">Complementary</option>
            <option value="split">Split-Complementary</option>
            <option value="triadic">Triadic</option>
            <option value="mono">Monochromatic</option>
          </select>
        </div>
        <CopyBtn text={colors.join(', ')} label="Copy palette HEX" />
      </div>
      <div className="grid gap-3 sm:grid-cols-5">
        {colors.map((c, idx) => (
          <div key={idx} className="overflow-hidden rounded-xl border border-stone-line dark:border-night-line">
            <div className="h-28" style={{ backgroundColor: c }} />
            <div className="flex items-center justify-between bg-ivory px-3 py-2 font-mono text-xs dark:bg-night-raised">
              <span>{c}</span>
              <button type="button" onClick={() => copyToClipboard(c)} className="text-vermilion hover:underline">Copy</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ContrastCheckerTool() {
  const [fg, setFg] = useState('#202321');
  const [bg, setBg] = useState('#f7f5ef');
  const fgRgb = hexToRgb(fg) ?? [32, 35, 33];
  const bgRgb = hexToRgb(bg) ?? [247, 245, 239];
  const ratio = contrastRatio(fgRgb, bgRgb);
  const badge = (pass: boolean) => (
    <span className={`font-mono text-xs font-semibold ${pass ? 'text-olive' : 'text-red-600 dark:text-red-400'}`}>
      {pass ? 'PASS' : 'FAIL'}
    </span>
  );

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Text color</label>
          <div className="flex gap-2">
            <input type="color" value={hexToRgb(fg) ? fg : '#202321'} onChange={(e) => setFg(e.target.value)} className="h-11 w-14 rounded-lg border border-stone-line p-1" />
            <input value={fg} onChange={(e) => setFg(e.target.value)} className={`${inputClass} font-mono`} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Background color</label>
          <div className="flex gap-2">
            <input type="color" value={hexToRgb(bg) ? bg : '#f7f5ef'} onChange={(e) => setBg(e.target.value)} className="h-11 w-14 rounded-lg border border-stone-line p-1" />
            <input value={bg} onChange={(e) => setBg(e.target.value)} className={`${inputClass} font-mono`} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-line p-6" style={{ backgroundColor: bg, color: fg }}>
        <p className="font-display text-2xl font-bold">Large sample heading (24px+)</p>
        <p className="mt-2 text-sm leading-relaxed">
          Normal body copy sample demonstrating foreground-to-background luminance contrast in real time.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">
          <p className="text-xs text-muted">Contrast ratio</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink dark:text-stone-100">{ratio.toFixed(2)}:1</p>
        </div>
        <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">
          <p className="text-xs text-muted">WCAG AA Normal (4.5:1)</p>
          <div className="mt-2">{badge(ratio >= 4.5)}</div>
        </div>
        <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">
          <p className="text-xs text-muted">WCAG AA Large / UI (3:1)</p>
          <div className="mt-2">{badge(ratio >= 3)}</div>
        </div>
        <div className="rounded-lg border border-stone-line p-3 dark:border-night-line">
          <p className="text-xs text-muted">WCAG AAA Normal (7:1)</p>
          <div className="mt-2">{badge(ratio >= 7)}</div>
        </div>
      </div>
    </div>
  );
}

function GradientTool({ allowConic }: { allowConic?: boolean }) {
  const [type, setType] = useState<'linear' | 'radial' | 'conic'>('linear');
  const [angle, setAngle] = useState(135);
  const [c1, setC1] = useState('#d95738');
  const [c2, setC2] = useState('#747a62');
  const [c3, setC3] = useState('');
  const stops = c3.trim() ? `${c1}, ${c2}, ${c3}` : `${c1}, ${c2}`;
  const value =
    type === 'linear'
      ? `linear-gradient(${angle}deg, ${stops})`
      : type === 'radial'
      ? `radial-gradient(circle, ${stops})`
      : `conic-gradient(from ${angle}deg, ${stops})`;
  const css = `background: ${value};`;

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-4">
        <div>
          <label className={labelClass}>Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as 'linear' | 'radial' | 'conic')} className={inputClass}>
            <option value="linear">Linear</option>
            <option value="radial">Radial</option>
            {allowConic && <option value="conic">Conic</option>}
          </select>
        </div>
        <div>
          <label className={labelClass}>Angle ({angle}°)</label>
          <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="mt-2.5 w-full accent-vermilion" disabled={type === 'radial'} />
        </div>
        <div>
          <label className={labelClass}>Start color</label>
          <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className={`${inputClass} p-1`} />
        </div>
        <div>
          <label className={labelClass}>End color</label>
          <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className={`${inputClass} p-1`} />
        </div>
      </div>
      <div className="max-w-xs">
        <label className={labelClass}>Optional 3rd stop (HEX)</label>
        <input value={c3} onChange={(e) => setC3(e.target.value)} placeholder="#202321" className={`${inputClass} font-mono`} />
      </div>
      <div className="h-44 rounded-xl border border-stone-line" style={{ background: value }} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-stone-line bg-ivory/70 p-3 dark:border-night-line dark:bg-night-raised">
        <code className="break-all font-mono text-xs text-ink dark:text-stone-100">{css}</code>
        <CopyBtn text={css} />
      </div>
    </div>
  );
}

function CssShadowTool() {
  const [x, setX] = useState(0);
  const [y, setY] = useState(12);
  const [blur, setBlur] = useState(28);
  const [spread, setSpread] = useState(-4);
  const [alpha, setAlpha] = useState(0.22);
  const [inset, setInset] = useState(false);
  const shadow = `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px rgba(32, 35, 33, ${alpha})`;
  const css = `box-shadow: ${shadow};`;

  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-3">
        {[
          { label: `Offset X (${x}px)`, min: -40, max: 40, val: x, set: setX },
          { label: `Offset Y (${y}px)`, min: -40, max: 40, val: y, set: setY },
          { label: `Blur (${blur}px)`, min: 0, max: 80, val: blur, set: setBlur },
          { label: `Spread (${spread}px)`, min: -30, max: 30, val: spread, set: setSpread },
        ].map((s) => (
          <div key={s.label}>
            <label className={labelClass}>{s.label}</label>
            <input type="range" min={s.min} max={s.max} value={s.val} onChange={(e) => s.set(Number(e.target.value))} className="w-full accent-vermilion" />
          </div>
        ))}
        <div>
          <label className={labelClass}>Opacity ({alpha.toFixed(2)})</label>
          <input type="range" min={0} max={1} step={0.02} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-full accent-vermilion" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={inset} onChange={(e) => setInset(e.target.checked)} className="h-4 w-4 accent-vermilion" /> Inset shadow
        </label>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-stone-line bg-ivory p-3 dark:border-night-line dark:bg-night-raised">
          <code className="break-all font-mono text-xs">{css}</code>
          <CopyBtn text={css} />
        </div>
      </div>
      <div className="flex items-center justify-center rounded-xl bg-stone-soft/50 p-10 dark:bg-night-raised/50">
        <div className="h-36 w-52 rounded-xl bg-paper dark:bg-night-surface" style={{ boxShadow: shadow }} />
      </div>
    </div>
  );
}

function BorderRadiusTool() {
  const [tl, setTl] = useState(16);
  const [tr, setTr] = useState(16);
  const [br, setBr] = useState(16);
  const [bl, setBl] = useState(16);
  const radius = tl === tr && tr === br && br === bl ? `${tl}px` : `${tl}px ${tr}px ${br}px ${bl}px`;
  const css = `border-radius: ${radius};`;
  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-3">
        {[
          { label: `Top-left (${tl}px)`, val: tl, set: setTl },
          { label: `Top-right (${tr}px)`, val: tr, set: setTr },
          { label: `Bottom-right (${br}px)`, val: br, set: setBr },
          { label: `Bottom-left (${bl}px)`, val: bl, set: setBl },
        ].map((c) => (
          <div key={c.label}>
            <label className={labelClass}>{c.label}</label>
            <input type="range" min={0} max={120} value={c.val} onChange={(e) => c.set(Number(e.target.value))} className="w-full accent-vermilion" />
          </div>
        ))}
        <div className="flex items-center justify-between gap-2 rounded-lg border border-stone-line bg-ivory p-3 dark:border-night-line dark:bg-night-raised">
          <code className="font-mono text-xs">{css}</code>
          <CopyBtn text={css} />
        </div>
      </div>
      <div className="flex items-center justify-center rounded-xl bg-stone-soft/50 p-10 dark:bg-night-raised/50">
        <div className="h-44 w-44 border-2 border-vermilion bg-vermilion/20" style={{ borderRadius: radius }} />
      </div>
    </div>
  );
}

function CssButtonTool() {
  const [text, setText] = useState('Get started');
  const [bg, setBg] = useState('#d95738');
  const [fg, setFg] = useState('#ffffff');
  const [px, setPx] = useState(24);
  const [py, setPy] = useState(12);
  const [rad, setRad] = useState(8);
  const css = `.btn {\n  background: ${bg};\n  color: ${fg};\n  padding: ${py}px ${px}px;\n  border-radius: ${rad}px;\n  border: none;\n  font-weight: 600;\n  cursor: pointer;\n}`;
  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-3">
        <div>
          <label className={labelClass}>Label</label>
          <input value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelClass}>Background</label><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className={`${inputClass} p-1`} /></div>
          <div><label className={labelClass}>Text</label><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className={`${inputClass} p-1`} /></div>
          <div><label className={labelClass}>Pad X ({px}px)</label><input type="range" min={8} max={48} value={px} onChange={(e) => setPx(Number(e.target.value))} className="w-full accent-vermilion" /></div>
          <div><label className={labelClass}>Pad Y ({py}px)</label><input type="range" min={6} max={24} value={py} onChange={(e) => setPy(Number(e.target.value))} className="w-full accent-vermilion" /></div>
        </div>
        <div><label className={labelClass}>Radius ({rad}px)</label><input type="range" min={0} max={32} value={rad} onChange={(e) => setRad(Number(e.target.value))} className="w-full accent-vermilion" /></div>
        <pre className="overflow-x-auto rounded-lg border border-stone-line bg-ivory p-3 font-mono text-xs dark:border-night-line dark:bg-night-raised">{css}</pre>
        <CopyBtn text={css} label="Copy CSS" />
      </div>
      <div className="flex items-center justify-center rounded-xl bg-stone-soft/50 p-10 dark:bg-night-raised/50">
        <button type="button" style={{ background: bg, color: fg, padding: `${py}px ${px}px`, borderRadius: `${rad}px`, fontWeight: 600 }}>
          {text || 'Button'}
        </button>
      </div>
    </div>
  );
}

function CssGlassTool() {
  const [blur, setBlur] = useState(14);
  const [opacity, setOpacity] = useState(0.28);
  const [borderA, setBorderA] = useState(0.35);
  const css = `background: rgba(255, 255, 255, ${opacity.toFixed(2)});\nbackdrop-filter: blur(${blur}px);\n-webkit-backdrop-filter: blur(${blur}px);\nborder: 1px solid rgba(255, 255, 255, ${borderA.toFixed(2)});\nborder-radius: 16px;`;
  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-4">
        <div><label className={labelClass}>Blur ({blur}px)</label><input type="range" min={0} max={32} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full accent-vermilion" /></div>
        <div><label className={labelClass}>Fill opacity ({opacity.toFixed(2)})</label><input type="range" min={0.05} max={0.8} step={0.02} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-vermilion" /></div>
        <div><label className={labelClass}>Border opacity ({borderA.toFixed(2)})</label><input type="range" min={0} max={0.9} step={0.05} value={borderA} onChange={(e) => setBorderA(Number(e.target.value))} className="w-full accent-vermilion" /></div>
        <pre className="overflow-x-auto rounded-lg border border-stone-line bg-ivory p-3 font-mono text-xs dark:border-night-line dark:bg-night-raised">{css}</pre>
        <CopyBtn text={css} label="Copy CSS" />
      </div>
      <div className="flex min-h-[240px] items-center justify-center rounded-xl p-8" style={{ background: 'linear-gradient(135deg, #d95738 0%, #202321 55%, #747a62 100%)' }}>
        <div
          className="w-full max-w-[260px] p-6 text-white"
          style={{
            background: `rgba(255,255,255,${opacity})`,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            border: `1px solid rgba(255,255,255,${borderA})`,
            borderRadius: '16px',
          }}
        >
          <p className="font-display text-lg font-bold">Frosted Glass</p>
          <p className="mt-1 text-xs opacity-90">Live backdrop-filter preview</p>
        </div>
      </div>
    </div>
  );
}

export function DesignColorToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'hsl-converter':
      return <HslConverterTool />;
    case 'cmyk-calculator':
      return <CmykCalculatorTool />;
    case 'color-palette-generator':
      return <PaletteTool modeDefault="analogous" />;
    case 'complementary-color-finder':
      return <PaletteTool modeDefault="complementary" />;
    case 'gradient-generator':
      return <GradientTool />;
    case 'css-gradient-generator':
      return <GradientTool allowConic />;
    case 'color-contrast-checker':
    case 'wcag-contrast-checker':
      return <ContrastCheckerTool />;
    case 'css-box-shadow-generator':
      return <CssShadowTool />;
    case 'border-radius-generator':
      return <BorderRadiusTool />;
    case 'css-button-generator':
      return <CssButtonTool />;
    default:
      return <CssGlassTool />;
  }
}

// ---------------------------------------------------------------------------
// 3. DATE & TIME TOOLS (9)
// ---------------------------------------------------------------------------

const COMMON_ZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Africa/Cairo',
  'Asia/Riyadh',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

function fmtInZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function isoWeek(d: Date): { week: number; year: number } {
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { week, year: utc.getUTCFullYear() };
}

function TimezoneConverterTool() {
  const [dateTime, setDateTime] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T12:00`;
  });
  const [target, setTarget] = useState('Asia/Dubai');
  const parsed = new Date(dateTime);
  const valid = !Number.isNaN(parsed.getTime());

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Local date & time</label>
          <input type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Convert to IANA time zone</label>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass}>
            {COMMON_ZONES.map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>
        </div>
      </div>
      {valid && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line">
            <p className="text-xs text-muted">Target zone ({target})</p>
            <p className="mt-1 font-mono text-base font-semibold text-ink dark:text-stone-100">{fmtInZone(parsed, target)}</p>
          </div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line">
            <p className="text-xs text-muted">UTC Reference</p>
            <p className="mt-1 font-mono text-base font-semibold text-ink dark:text-stone-100">{fmtInZone(parsed, 'UTC')}</p>
          </div>
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-3">
        {valid &&
          ['America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Riyadh', 'Asia/Kolkata', 'Asia/Tokyo'].map((z) => (
            <div key={z} className="rounded-lg border border-stone-soft bg-ivory/60 px-3 py-2 text-xs dark:border-night-line dark:bg-night-raised">
              <p className="font-semibold text-ink dark:text-stone-200">{z.split('/')[1]?.replace('_', ' ')}</p>
              <p className="mt-0.5 font-mono text-muted tabular-nums">{fmtInZone(parsed, z)}</p>
            </div>
          ))}
      </div>
    </div>
  );
}

function WorldClockTool() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {COMMON_ZONES.map((z) => (
        <div key={z} className="rounded-xl border border-stone-line bg-paper p-4 dark:border-night-line dark:bg-night-surface">
          <p className="text-xs font-medium text-muted">{z.replace('_', ' ')}</p>
          <p className="mt-1 font-mono text-base font-semibold tabular-nums text-ink dark:text-stone-100">{fmtInZone(now, z)}</p>
        </div>
      ))}
    </div>
  );
}

function CountdownTimerTool() {
  const [h, setH] = useState(0);
  const [m, setM] = useState(5);
  const [s, setS] = useState(0);
  const [rem, setRem] = useState(300);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRem((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const applyInputs = () => {
    setRunning(false);
    setRem(Math.max(0, h * 3600 + m * 60 + s));
  };

  const hh = String(Math.floor(rem / 3600)).padStart(2, '0');
  const mm = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
  const ss = String(rem % 60).padStart(2, '0');

  return (
    <div className={`${panelClass} space-y-6 text-center`}>
      <p className="font-mono text-5xl font-bold tabular-nums text-ink sm:text-6xl dark:text-stone-100">
        {hh}:{mm}:{ss}
      </p>
      {rem === 0 && <InlineAlert tone="success">Countdown finished.</InlineAlert>}
      <div className="mx-auto grid max-w-sm grid-cols-3 gap-3 text-left">
        <div><label className={labelClass}>Hours</label><input type="number" min={0} value={h} onChange={(e) => setH(Number(e.target.value))} className={inputClass} /></div>
        <div><label className={labelClass}>Minutes</label><input type="number" min={0} max={59} value={m} onChange={(e) => setM(Number(e.target.value))} className={inputClass} /></div>
        <div><label className={labelClass}>Seconds</label><input type="number" min={0} max={59} value={s} onChange={(e) => setS(Number(e.target.value))} className={inputClass} /></div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setRunning((r) => !r)} disabled={rem === 0} className={accentBtnClass}>
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button type="button" onClick={applyInputs} className={secondaryBtnClass}>
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      </div>
    </div>
  );
}

function StopwatchTool() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    startRef.current = performance.now() - elapsed;
    const id = window.setInterval(() => setElapsed(performance.now() - startRef.current), 37);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const fmt = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  return (
    <div className={`${panelClass} space-y-5 text-center`}>
      <p className="font-mono text-5xl font-bold tabular-nums text-ink sm:text-6xl dark:text-stone-100">{fmt(elapsed)}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setRunning((r) => !r)} className={accentBtnClass}>
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button type="button" onClick={() => setLaps((l) => [elapsed, ...l])} disabled={elapsed === 0} className={primaryBtnClass}>
          Lap
        </button>
        <button type="button" onClick={() => { setRunning(false); setElapsed(0); setLaps([]); }} className={secondaryBtnClass}>
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      </div>
      {laps.length > 0 && (
        <div className="mx-auto max-w-sm divide-y divide-stone-soft rounded-lg border border-stone-line text-left dark:divide-night-line dark:border-night-line">
          {laps.map((lap, idx) => (
            <div key={idx} className="flex justify-between px-4 py-2 font-mono text-sm tabular-nums">
              <span className="text-muted">Lap {laps.length - idx}</span>
              <span>{fmt(lap)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function WorkingDaysTool({ businessMode }: { businessMode?: boolean }) {
  const today = new Date().toISOString().slice(0, 10);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [weekend, setWeekend] = useState<'sat-sun' | 'fri-sat'>('sat-sun');

  const stats = useMemo(() => {
    const a = new Date(start + 'T00:00:00Z');
    const b = new Date(end + 'T00:00:00Z');
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    const from = a <= b ? a : b;
    const to = a <= b ? b : a;
    let total = 0;
    let work = 0;
    const cur = new Date(from);
    while (cur <= to && total < 40000) {
      total++;
      const day = cur.getUTCDay();
      const isWeekend = weekend === 'sat-sun' ? day === 0 || day === 6 : day === 5 || day === 6;
      if (!isWeekend) work++;
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return { total, work, off: total - work };
  }, [start, end, weekend]);

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className={labelClass}>Start date</label><input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>End date</label><input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} /></div>
        <div>
          <label className={labelClass}>{businessMode ? 'Weekend pattern' : 'Weekends'}</label>
          <select value={weekend} onChange={(e) => setWeekend(e.target.value as 'sat-sun' | 'fri-sat')} className={inputClass}>
            <option value="sat-sun">Saturday & Sunday</option>
            <option value="fri-sat">Friday & Saturday</option>
          </select>
        </div>
      </div>
      {stats && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Working days (inclusive)</p><p className="mt-1 font-mono text-3xl font-bold tabular-nums text-vermilion">{stats.work}</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Calendar days</p><p className="mt-1 font-mono text-3xl font-bold tabular-nums">{stats.total}</p></div>
          <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Weekend days excluded</p><p className="mt-1 font-mono text-3xl font-bold tabular-nums">{stats.off}</p></div>
        </div>
      )}
    </div>
  );
}

function DateUtilitiesTool({ toolId }: { toolId: string }) {
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [year, setYear] = useState(() => new Date().getFullYear());

  if (toolId === 'leap-year-checker') {
    const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const leap = isLeap(year);
    const nearby: number[] = [];
    for (let y = year - 12; y <= year + 16; y++) if (isLeap(y)) nearby.push(y);
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="max-w-xs">
          <label className={labelClass}>Enter any year</label>
          <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className={inputClass} />
        </div>
        <InlineAlert tone={leap ? 'success' : 'info'}>
          <strong>{year}</strong> is {leap ? 'a LEAP year (366 days — Feb has 29 days).' : 'a common year (365 days).'}
        </InlineAlert>
        <div>
          <p className="text-xs text-muted">Nearby leap years:</p>
          <p className="mt-1 font-mono text-sm tabular-nums">{nearby.join(', ')}</p>
        </div>
      </div>
    );
  }

  const parsed = new Date(dateStr + 'T12:00:00Z');
  const valid = !Number.isNaN(parsed.getTime());
  const wk = valid ? isoWeek(parsed) : { week: 0, year: 0 };
  const startOfYear = valid ? new Date(Date.UTC(parsed.getUTCFullYear(), 0, 1)) : new Date();
  const dayOfYear = valid ? Math.floor((parsed.getTime() - startOfYear.getTime()) / 86400000) + 1 : 0;
  const quarter = valid ? Math.floor(parsed.getUTCMonth() / 3) + 1 : 0;

  if (toolId === 'week-number-calculator') {
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="max-w-xs"><label className={labelClass}>Select date</label><input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className={inputClass} /></div>
        {valid && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">ISO-8601 Week</p><p className="mt-1 font-mono text-3xl font-bold tabular-nums text-vermilion">{wk.year}-W{String(wk.week).padStart(2, '0')}</p></div>
            <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Day of Year</p><p className="mt-1 font-mono text-3xl font-bold tabular-nums">{dayOfYear}</p></div>
            <div className="rounded-lg border border-stone-line p-4 dark:border-night-line"><p className="text-xs text-muted">Quarter</p><p className="mt-1 font-mono text-3xl font-bold tabular-nums">Q{quarter}</p></div>
          </div>
        )}
      </div>
    );
  }

  // date-format-converter
  const formats = valid
    ? [
        ['ISO-8601 Date', parsed.toISOString().slice(0, 10)],
        ['ISO-8601 Full', parsed.toISOString()],
        ['RFC-2822 / UTC', parsed.toUTCString()],
        ['US (MM/DD/YYYY)', new Intl.DateTimeFormat('en-US', { timeZone: 'UTC' }).format(parsed)],
        ['UK / EU (DD/MM/YYYY)', new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC' }).format(parsed)],
        ['Long readable', new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' }).format(parsed)],
        ['Unix timestamp (sec)', String(Math.floor(parsed.getTime() / 1000))],
      ]
    : [];
  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="max-w-xs"><label className={labelClass}>Input date</label><input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className={inputClass} /></div>
      <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
        {formats.map(([lbl, val]) => (
          <div key={lbl} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <span className="text-muted">{lbl}</span>
            <div className="flex items-center gap-3">
              <code className="font-mono text-ink dark:text-stone-100">{val}</code>
              <CopyBtn text={val} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DateTimeToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'timezone-converter':
      return <TimezoneConverterTool />;
    case 'world-clock':
      return <WorldClockTool />;
    case 'countdown-timer':
      return <CountdownTimerTool />;
    case 'stopwatch':
      return <StopwatchTool />;
    case 'working-days-calculator':
      return <WorkingDaysTool />;
    case 'business-days-calculator':
      return <WorkingDaysTool businessMode />;
    default:
      return <DateUtilitiesTool toolId={toolId} />;
  }
}

// ---------------------------------------------------------------------------
// 4. PRODUCTIVITY TOOLS (13)
// ---------------------------------------------------------------------------

interface TodoItem { id: string; text: string; done: boolean; priority: 'low' | 'med' | 'high'; }

function TodoListTool() {
  const [items, setItems] = useState<TodoItem[]>(() => loadStored('tl_todos_v1', []));
  const [text, setText] = useState('');
  const [prio, setPrio] = useState<'low' | 'med' | 'high'>('med');

  useEffect(() => saveStored('tl_todos_v1', items), [items]);

  const add = () => {
    if (!text.trim()) return;
    setItems((prev) => [{ id: String(Date.now()), text: text.trim(), done: false, priority: prio }, ...prev]);
    setText('');
  };

  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="flex flex-wrap gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Add a new task..." className={`${inputClass} flex-1 min-w-[200px]`} />
        <select value={prio} onChange={(e) => setPrio(e.target.value as 'low' | 'med' | 'high')} className={`${inputClass} w-32`}>
          <option value="low">Low</option>
          <option value="med">Medium</option>
          <option value="high">High</option>
        </select>
        <button type="button" onClick={add} className={accentBtnClass}><Plus className="h-4 w-4" /> Add</button>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No tasks yet. Saved privately in your browser.</p>
      ) : (
        <ul className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <label className="flex flex-1 items-center gap-3 text-sm cursor-pointer">
                <input type="checkbox" checked={item.done} onChange={() => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x)))} className="h-4 w-4 accent-vermilion" />
                <span className={item.done ? 'line-through text-muted' : 'text-ink dark:text-stone-100'}>{item.text}</span>
                <span className="ml-auto text-[11px] uppercase text-muted">{item.priority}</span>
              </label>
              <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== item.id))} className="text-muted hover:text-red-600" aria-label="Delete task"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FocusPomodoroTool({ isPomodoro }: { isPomodoro: boolean }) {
  const [phase, setPhase] = useState<'focus' | 'short' | 'long'>('focus');
  const [customMin, setCustomMin] = useState(45);
  const [sessions, setSessions] = useState(0);
  const [rem, setRem] = useState(isPomodoro ? 25 * 60 : 45 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRem((p) => {
        if (p <= 1) {
          setRunning(false);
          if (phase === 'focus') setSessions((s) => s + 1);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase]);

  const setPreset = (ph: 'focus' | 'short' | 'long', mins: number) => {
    setRunning(false);
    setPhase(ph);
    setRem(mins * 60);
  };

  return (
    <div className={`${panelClass} space-y-5 text-center`}>
      {isPomodoro ? (
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setPreset('focus', 25)} className={phase === 'focus' ? primaryBtnClass : secondaryBtnClass}>Focus (25m)</button>
          <button type="button" onClick={() => setPreset('short', 5)} className={phase === 'short' ? primaryBtnClass : secondaryBtnClass}>Short break (5m)</button>
          <button type="button" onClick={() => setPreset('long', 15)} className={phase === 'long' ? primaryBtnClass : secondaryBtnClass}>Long break (15m)</button>
        </div>
      ) : (
        <div className="mx-auto max-w-xs">
          <label className={labelClass}>Deep-work session (minutes)</label>
          <input type="number" min={1} max={180} value={customMin} onChange={(e) => { const v = Math.max(1, Number(e.target.value)); setCustomMin(v); setPreset('focus', v); }} className={inputClass} />
        </div>
      )}
      <p className="font-mono text-6xl font-bold tabular-nums text-ink dark:text-stone-100">
        {String(Math.floor(rem / 60)).padStart(2, '0')}:{String(rem % 60).padStart(2, '0')}
      </p>
      <p className="text-xs text-muted">Completed focus sessions this visit: <strong className="font-mono tabular-nums">{sessions}</strong></p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setRunning((r) => !r)} disabled={rem === 0} className={accentBtnClass}>
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {running ? 'Pause' : 'Start'}
        </button>
        <button type="button" onClick={() => setPreset(phase, isPomodoro ? (phase === 'focus' ? 25 : phase === 'short' ? 5 : 15) : customMin)} className={secondaryBtnClass}>
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      </div>
    </div>
  );
}

function HabitTrackerTool() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const [habits, setHabits] = useState<{ id: string; name: string; checks: boolean[] }[]>(() =>
    loadStored('tl_habits_v1', [{ id: '1', name: 'Read 20 minutes', checks: [false, false, false, false, false, false, false] }])
  );
  const [name, setName] = useState('');
  useEffect(() => saveStored('tl_habits_v1', habits), [habits]);

  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New daily habit..." className={inputClass} />
        <button type="button" onClick={() => { if (!name.trim()) return; setHabits((h) => [...h, { id: String(Date.now()), name: name.trim(), checks: Array(7).fill(false) }]); setName(''); }} className={accentBtnClass}>Add</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-stone-line text-xs text-muted dark:border-night-line"><th className="py-2 pr-4">Habit</th>{days.map((d) => <th key={d} className="px-2 py-2 text-center">{d}</th>)}<th className="pl-2 py-2 text-right">Score</th><th /></tr></thead>
          <tbody className="divide-y divide-stone-soft dark:divide-night-line">
            {habits.map((h) => (
              <tr key={h.id}>
                <td className="py-2.5 pr-4 font-medium">{h.name}</td>
                {h.checks.map((ck, i) => (
                  <td key={i} className="px-2 py-2.5 text-center">
                    <input type="checkbox" checked={ck} onChange={() => setHabits((all) => all.map((x) => x.id === h.id ? { ...x, checks: x.checks.map((v, j) => (j === i ? !v : v)) } : x))} className="h-4 w-4 accent-vermilion" />
                  </td>
                ))}
                <td className="pl-2 py-2.5 text-right font-mono tabular-nums">{h.checks.filter(Boolean).length}/7</td>
                <td className="pl-2 text-right"><button type="button" onClick={() => setHabits((all) => all.filter((x) => x.id !== h.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DailyPlannerTool() {
  const [data, setData] = useState<{ date: string; priorities: string; schedule: string; notes: string }>(() =>
    loadStored('tl_planner_v1', { date: new Date().toISOString().slice(0, 10), priorities: '', schedule: '09:00 - Focus block\n11:00 - Messages & review\n14:00 - Project work', notes: '' })
  );
  useEffect(() => saveStored('tl_planner_v1', data), [data]);
  const md = `# Daily Plan (${data.date})\n\n## Top Priorities\n${data.priorities}\n\n## Time Blocks\n${data.schedule}\n\n## Notes\n${data.notes}`;
  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="max-w-xs"><label className={labelClass}>Date</label><input type="date" value={data.date} onChange={(e) => setData({ ...data, date: e.target.value })} className={inputClass} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className={labelClass}>Top 3 priorities</label><textarea rows={4} value={data.priorities} onChange={(e) => setData({ ...data, priorities: e.target.value })} className={inputClass} /></div>
        <div><label className={labelClass}>Time blocks</label><textarea rows={4} value={data.schedule} onChange={(e) => setData({ ...data, schedule: e.target.value })} className={`${inputClass} font-mono text-xs`} /></div>
      </div>
      <div><label className={labelClass}>Scratchpad notes</label><textarea rows={3} value={data.notes} onChange={(e) => setData({ ...data, notes: e.target.value })} className={inputClass} /></div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy Markdown" />
        <button type="button" onClick={() => downloadText(md, `daily-plan-${data.date}.md`)} className={primaryBtnClass}><Download className="h-4 w-4" /> Download .md</button>
      </div>
    </div>
  );
}

function NotesOrganizerTool() {
  const [notes, setNotes] = useState<{ id: string; title: string; tag: string; body: string }[]>(() =>
    loadStored('tl_notes_v1', [{ id: '1', title: 'Welcome note', tag: 'general', body: 'All notes remain strictly inside your browser localStorage.' }])
  );
  const [filter, setFilter] = useState('');
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('general');
  const [body, setBody] = useState('');
  useEffect(() => saveStored('tl_notes_v1', notes), [notes]);

  const shown = notes.filter((n) => `${n.title} ${n.tag} ${n.body}`.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-3 sm:grid-cols-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title" className={inputClass} />
        <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Tag" className={inputClass} />
        <button type="button" onClick={() => { if (!title.trim() && !body.trim()) return; setNotes((p) => [{ id: String(Date.now()), title: title.trim() || 'Untitled', tag: tag.trim() || 'general', body }, ...p]); setTitle(''); setBody(''); }} className={accentBtnClass}>Save note</button>
      </div>
      <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write note content..." className={inputClass} />
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search saved notes..." className={inputClass} />
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((n) => (
          <div key={n.id} className="rounded-xl border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised">
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-semibold text-ink dark:text-stone-100">{n.title}</p><p className="text-[11px] uppercase text-olive">{n.tag}</p></div>
              <button type="button" onClick={() => setNotes((p) => p.filter((x) => x.id !== n.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-graphite dark:text-stone-300">{n.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RandomPickerTool({ mode }: { mode: 'decision' | 'name' | 'number' }) {
  const [raw, setRaw] = useState(mode === 'name' ? 'Alice\nBob\nCarla\nDavid\nElena' : 'Option A\nOption B\nOption C');
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(100);
  const [count, setCount] = useState(1);
  const [removeAfter, setRemoveAfter] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const pick = () => {
    if (mode === 'number') {
      const lo = Math.min(min, max);
      const hi = Math.max(min, max);
      const total = hi - lo + 1;
      const take = Math.min(Math.max(1, count), Math.min(total, 50));
      const set = new Set<number>();
      while (set.size < take) set.add(cryptoRandomInt(lo, hi));
      setPicked(Array.from(set).map(String));
      return;
    }
    const list = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) return;
    const idx = cryptoRandomInt(0, list.length - 1);
    const winner = list[idx];
    setPicked([winner]);
    if (removeAfter) setRaw(list.filter((_, i) => i !== idx).join('\n'));
  };

  return (
    <div className={`${panelClass} space-y-4`}>
      {mode === 'number' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Min</label><input type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Max</label><input type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Count (unique)</label><input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className={inputClass} /></div>
        </div>
      ) : (
        <>
          <label className={labelClass}>{mode === 'name' ? 'Participant names (one per line)' : 'Choices (one per line)'}</label>
          <textarea rows={5} value={raw} onChange={(e) => setRaw(e.target.value)} className={inputClass} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={removeAfter} onChange={(e) => setRemoveAfter(e.target.checked)} className="h-4 w-4 accent-vermilion" />
            Remove picked item from list
          </label>
        </>
      )}
      <button type="button" onClick={pick} className={accentBtnClass}><Shuffle className="h-4 w-4" /> Pick randomly (Web Crypto)</button>
      {picked.length > 0 && (
        <div className="rounded-xl border border-vermilion/40 bg-vermilion/10 p-5 text-center">
          <p className="text-xs uppercase text-vermilion">Selected result</p>
          <p className="mt-1 font-display text-3xl font-bold text-ink dark:text-stone-100">{picked.join(', ')}</p>
        </div>
      )}
    </div>
  );
}

function MeetingAgendaTool() {
  const [title, setTitle] = useState('Weekly Product Sync');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState([
    { topic: 'Status updates', mins: 10, owner: 'Team' },
    { topic: 'Blockers & risks', mins: 15, owner: 'Lead' },
    { topic: 'Next actions', mins: 5, owner: 'Everyone' },
  ]);
  const total = items.reduce((a, b) => a + (Number(b.mins) || 0), 0);
  const output = `# ${title}\nDate: ${date} · Total duration: ${total} min\n\n${items
    .map((x, i) => `${i + 1}. **${x.topic}** (${x.mins} min) — Owner: ${x.owner}`)
    .join('\n')}`;

  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={labelClass}>Meeting title</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} /></div>
      </div>
      <div className="space-y-2">
        {items.map((it, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_90px_140px_40px]">
            <input value={it.topic} onChange={(e) => setItems((p) => p.map((x, i) => i === idx ? { ...x, topic: e.target.value } : x))} className={inputClass} placeholder="Topic" />
            <input type="number" value={it.mins} onChange={(e) => setItems((p) => p.map((x, i) => i === idx ? { ...x, mins: Number(e.target.value) } : x))} className={inputClass} />
            <input value={it.owner} onChange={(e) => setItems((p) => p.map((x, i) => i === idx ? { ...x, owner: e.target.value } : x))} className={inputClass} placeholder="Owner" />
            <button type="button" onClick={() => setItems((p) => p.filter((_, i) => i !== idx))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4 mx-auto" /></button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setItems((p) => [...p, { topic: '', mins: 10, owner: '' }])} className={secondaryBtnClass}><Plus className="h-4 w-4" /> Add item</button>
        <CopyBtn text={output} label="Copy Markdown" />
        <button type="button" onClick={() => downloadText(output, 'meeting-agenda.md')} className={primaryBtnClass}><Download className="h-4 w-4" /> Download .md</button>
      </div>
      <pre className="whitespace-pre-wrap rounded-lg border border-stone-line bg-ivory p-4 font-mono text-xs dark:border-night-line dark:bg-night-raised">{output}</pre>
    </div>
  );
}

function ChecklistMakerTool() {
  const [items, setItems] = useState<{ id: string; text: string; done: boolean }[]>(() =>
    loadStored('tl_checklist_v1', [
      { id: '1', text: 'Define goal', done: false },
      { id: '2', text: 'Review draft', done: false },
      { id: '3', text: 'Export final copy', done: false },
    ])
  );
  const [input, setInput] = useState('');
  useEffect(() => saveStored('tl_checklist_v1', items), [items]);
  const md = items.map((x) => `- [${x.done ? 'x' : ' '}] ${x.text}`).join('\n');
  const pct = items.length ? Math.round((items.filter((x) => x.done).length / items.length) * 100) : 0;

  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && input.trim() && (setItems((p) => [...p, { id: String(Date.now()), text: input.trim(), done: false }]), setInput(''))} placeholder="Add checklist item..." className={inputClass} />
        <button type="button" onClick={() => { if (!input.trim()) return; setItems((p) => [...p, { id: String(Date.now()), text: input.trim(), done: false }]); setInput(''); }} className={accentBtnClass}>Add</button>
      </div>
      <p className="text-xs text-muted">Progress: <strong className="font-mono tabular-nums">{pct}%</strong></p>
      <ul className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
        {items.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <label className="flex flex-1 items-center gap-3 text-sm"><input type="checkbox" checked={x.done} onChange={() => setItems((p) => p.map((i) => i.id === x.id ? { ...i, done: !i.done } : i))} className="h-4 w-4 accent-vermilion" /><span className={x.done ? 'line-through text-muted' : ''}>{x.text}</span></label>
            <button type="button" onClick={() => setItems((p) => p.filter((i) => i.id !== x.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={md} label="Copy Markdown" />
        <button type="button" onClick={() => downloadText(md, 'checklist.md')} className={primaryBtnClass}><Download className="h-4 w-4" /> Download .md</button>
      </div>
    </div>
  );
}

const TYPING_PASSAGES = [
  'The quick brown fox jumps over the lazy dog while thoughtful engineers build fast, reliable, privacy-first software directly inside the modern web browser.',
  'Open-source tools empower students, writers, and teams worldwide to edit documents, analyze text, and convert formats with zero recurring fees or uploads.',
];

function TypingSpeedTestTool() {
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const target = TYPING_PASSAGES[idx];

  const onChange = (val: string) => {
    if (!startedAt && val.length > 0) setStartedAt(performance.now());
    setTyped(val);
    if (val.length >= target.length && !endedAt) setEndedAt(performance.now());
  };

  let correct = 0;
  for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) correct++;
  const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100;
  const elapsedMin = startedAt ? ((endedAt ?? performance.now()) - startedAt) / 60000 : 0;
  const wpm = elapsedMin > 0.01 ? Math.round((correct / 5) / elapsedMin) : 0;

  return (
    <div className={`${panelClass} space-y-4`}>
      <p className="rounded-lg border border-stone-line bg-ivory/70 p-4 font-mono text-sm leading-relaxed dark:border-night-line dark:bg-night-raised">{target}</p>
      <textarea rows={3} value={typed} onChange={(e) => onChange(e.target.value)} placeholder="Start typing the passage above..." className={`${inputClass} font-mono`} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-stone-line p-3 dark:border-night-line"><p className="text-xs text-muted">Speed</p><p className="mt-1 font-mono text-2xl font-bold tabular-nums text-vermilion">{wpm} WPM</p></div>
        <div className="rounded-lg border border-stone-line p-3 dark:border-night-line"><p className="text-xs text-muted">Accuracy</p><p className="mt-1 font-mono text-2xl font-bold tabular-nums">{accuracy}%</p></div>
        <div className="rounded-lg border border-stone-line p-3 dark:border-night-line"><p className="text-xs text-muted">Progress</p><p className="mt-1 font-mono text-2xl font-bold tabular-nums">{Math.min(100, Math.round((typed.length / target.length) * 100))}%</p></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { setTyped(''); setStartedAt(null); setEndedAt(null); }} className={secondaryBtnClass}><RotateCcw className="h-4 w-4" /> Restart</button>
        <button type="button" onClick={() => { setIdx((i) => (i + 1) % TYPING_PASSAGES.length); setTyped(''); setStartedAt(null); setEndedAt(null); }} className={primaryBtnClass}>Next passage</button>
      </div>
    </div>
  );
}

type Col = 'todo' | 'doing' | 'done';

function KanbanTaskTrackerTool() {
  const [tasks, setTasks] = useState<{ id: string; title: string; col: Col }[]>(() => loadStored('tl_kanban_v1', []));
  const [title, setTitle] = useState('');
  useEffect(() => saveStored('tl_kanban_v1', tasks), [tasks]);
  const cols: { id: Col; label: string }[] = [
    { id: 'todo', label: 'To Do' },
    { id: 'doing', label: 'Doing' },
    { id: 'done', label: 'Done' },
  ];
  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="flex gap-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New task card..." className={inputClass} />
        <button type="button" onClick={() => { if (!title.trim()) return; setTasks((p) => [{ id: String(Date.now()), title: title.trim(), col: 'todo' }, ...p]); setTitle(''); }} className={accentBtnClass}>Add</button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {cols.map((col) => (
          <div key={col.id} className="rounded-xl border border-stone-line bg-ivory/60 p-3 dark:border-night-line dark:bg-night-raised">
            <h3 className="mb-3 font-display text-sm font-semibold">{col.label} ({tasks.filter((t) => t.col === col.id).length})</h3>
            <div className="space-y-2">
              {tasks.filter((t) => t.col === col.id).map((t) => (
                <div key={t.id} className="rounded-lg border border-stone-line bg-paper p-3 text-sm dark:border-night-line dark:bg-night-surface">
                  <p className="font-medium">{t.title}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                    {cols.filter((c) => c.id !== col.id).map((target) => (
                      <button key={target.id} type="button" onClick={() => setTasks((p) => p.map((x) => x.id === t.id ? { ...x, col: target.id } : x))} className="rounded border border-stone-line px-2 py-0.5 hover:border-vermilion dark:border-night-line">
                        Move to {target.label}
                      </button>
                    ))}
                    <button type="button" onClick={() => setTasks((p) => p.filter((x) => x.id !== t.id))} className="ml-auto text-muted hover:text-red-600">Del</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductivityToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'todo-list':
      return <TodoListTool />;
    case 'pomodoro-timer':
      return <FocusPomodoroTool isPomodoro />;
    case 'focus-timer':
      return <FocusPomodoroTool isPomodoro={false} />;
    case 'habit-tracker':
      return <HabitTrackerTool />;
    case 'daily-planner':
      return <DailyPlannerTool />;
    case 'notes-organizer':
      return <NotesOrganizerTool />;
    case 'random-decision-maker':
      return <RandomPickerTool mode="decision" />;
    case 'name-picker':
      return <RandomPickerTool mode="name" />;
    case 'random-number-picker':
      return <RandomPickerTool mode="number" />;
    case 'meeting-agenda-generator':
      return <MeetingAgendaTool />;
    case 'checklist-maker':
      return <ChecklistMakerTool />;
    case 'typing-speed-test':
      return <TypingSpeedTestTool />;
    default:
      return <KanbanTaskTrackerTool />;
  }
}
