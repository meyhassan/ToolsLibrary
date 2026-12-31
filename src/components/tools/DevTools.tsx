import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, RefreshCw } from 'lucide-react';
import {
  formatCss,
  formatHtml,
  formatJavaScript,
  formatJson,
  formatXml,
  minifyJson,
  validateJson,
} from '../../lib/formatters';
import { copyToClipboard, downloadBlob, downloadText, formatBytes } from '../../lib/fileUtils';
import {
  DropZone,
  InlineAlert,
  accentBtnClass,
  inputClass,
  labelClass,
  secondaryBtnClass,
} from '../ui/ToolUI';

export function DevToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'json-formatter':
    case 'json-validator':
    case 'json-minifier':
      return <JsonTool mode={toolId} />;
    case 'xml-formatter':
      return <CodeFormatterTool language="xml" />;
    case 'html-formatter':
      return <CodeFormatterTool language="html" />;
    case 'css-formatter':
      return <CodeFormatterTool language="css" />;
    case 'js-formatter':
      return <CodeFormatterTool language="js" />;
    case 'base64-encoder':
      return <Base64TextTool mode="encode" />;
    case 'base64-decoder':
      return <Base64TextTool mode="decode" />;
    case 'url-encoder':
      return <UrlEncodeTool mode="encode" />;
    case 'url-decoder':
      return <UrlEncodeTool mode="decode" />;
    case 'uuid-generator':
      return <UuidTool />;
    case 'hash-generator':
      return <HashTool />;
    case 'timestamp-converter':
      return <TimestampTool />;
    case 'color-converter':
    case 'hex-to-rgb':
    case 'rgb-to-hex':
      return <ColorTool focus={toolId} />;
    case 'password-generator':
      return <PasswordTool />;
    case 'qr-code-generator':
      return <QrCodeTool />;
    default:
      return null;
  }
}

function CopyBtn({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={!value}
      onClick={async () => {
        if (await copyToClipboard(value)) {
          setDone(true);
          window.setTimeout(() => setDone(false), 1400);
        }
      }}
      className={secondaryBtnClass}
    >
      <Copy className="h-3.5 w-3.5" />
      {done ? 'Copied' : label}
    </button>
  );
}

function JsonTool({ mode }: { mode: 'json-formatter' | 'json-validator' | 'json-minifier' }) {
  const [input, setInput] = useState('{\n  "platform": "ToolsLibrary",\n  "budget": 0,\n  "browserFirst": true,\n  "categories": ["PDF", "Image", "Text", "Developer", "Calculators"]\n}');
  const [indent, setIndent] = useState(2);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const validation = useMemo(() => validateJson(input), [input]);

  const runFormat = (ind = indent) => {
    try {
      setOutput(formatJson(input, ind));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON.');
    }
  };

  const runMinify = () => {
    try {
      setOutput(minifyJson(input));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid JSON.');
    }
  };

  useEffect(() => {
    if (validation.valid) {
      if (mode === 'json-minifier') setOutput(minifyJson(input));
      else setOutput(formatJson(input, indent));
      setError(null);
    }
  }, [mode]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => runFormat(indent)} className={accentBtnClass}>Format</button>
          <button type="button" onClick={runMinify} className={secondaryBtnClass}>Minify</button>
          <select aria-label="Indentation" className="rounded-lg border border-stone-line bg-paper px-3 py-2 text-xs font-medium dark:border-night-line dark:bg-night-raised" value={indent} onChange={(e) => setIndent(Number(e.target.value))}>
            <option value={2}>2 spaces</option>
            <option value={4}>4 spaces</option>
          </select>
        </div>
        {output && <CopyBtn value={output} />}
      </div>
      {validation.valid && validation.stats ? (
        <InlineAlert tone="success">
          Valid JSON · Root: {validation.stats.rootType} · Keys: {validation.stats.keys} · Depth: {validation.stats.depth} · {formatBytes(validation.stats.sizeBytes)}
          {output && mode === 'json-minifier' ? ` → ${formatBytes(new Blob([output]).size)} minified` : ''}
        </InlineAlert>
      ) : (
        <InlineAlert tone="error">
          {error || validation.error}
          {validation.line ? ` (Line ${validation.line}, Col ${validation.column})` : ''}
        </InlineAlert>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="json-in" className={labelClass}>Input JSON</label>
          <textarea id="json-in" rows={12} spellCheck={false} className={`${inputClass} font-mono text-xs leading-relaxed`} value={input} onChange={(e) => setInput(e.target.value)} />
        </div>
        <div>
          <label htmlFor="json-out" className={labelClass}>Output JSON</label>
          <textarea id="json-out" rows={12} readOnly spellCheck={false} className={`${inputClass} font-mono text-xs leading-relaxed`} value={output} />
        </div>
      </div>
      {output && (
        <button type="button" onClick={() => downloadText(output, 'toolslibrary.json', 'application/json')} className={secondaryBtnClass}>
          <Download className="h-3.5 w-3.5" /> Download .json
        </button>
      )}
    </div>
  );
}

function CodeFormatterTool({ language }: { language: 'xml' | 'html' | 'css' | 'js' }) {
  const samples: Record<string, string> = {
    xml: '<catalog><tool id="1"><name>Merge PDF</name><license>MIT</license></tool></catalog>',
    html: '<section class="card"><h2>ToolsLibrary</h2><p>Zero-cost browser utilities.</p></section>',
    css: '.card{display:flex;padding:16px;background:#ffffff;color:#202321;}.card:hover{border-color:#d95738;}',
    js: 'function greet(name){const msg="Hello, "+name;if(name){return msg;}return "Hello";}',
  };
  const [input, setInput] = useState(samples[language]);
  const [indent, setIndent] = useState(2);

  const output = useMemo(() => {
    if (language === 'xml') return formatXml(input, indent);
    if (language === 'html') return formatHtml(input, indent);
    if (language === 'css') return formatCss(input, indent);
    return formatJavaScript(input, indent);
  }, [input, indent, language]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select aria-label="Indent size" className="rounded-lg border border-stone-line bg-paper px-3 py-2 text-xs font-medium dark:border-night-line dark:bg-night-raised" value={indent} onChange={(e) => setIndent(Number(e.target.value))}>
          <option value={2}>2 spaces</option>
          <option value={4}>4 spaces</option>
        </select>
        <div className="flex gap-2">
          <CopyBtn value={output} />
          <button type="button" onClick={() => downloadText(output, `formatted.${language}`)} className={secondaryBtnClass}>
            <Download className="h-3.5 w-3.5" /> Download .{language}
          </button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="cf-in" className={labelClass}>Source {language.toUpperCase()}</label>
          <textarea id="cf-in" rows={12} spellCheck={false} className={`${inputClass} font-mono text-xs leading-relaxed`} value={input} onChange={(e) => setInput(e.target.value)} />
        </div>
        <div>
          <label htmlFor="cf-out" className={labelClass}>Formatted {language.toUpperCase()}</label>
          <textarea id="cf-out" rows={12} readOnly spellCheck={false} className={`${inputClass} font-mono text-xs leading-relaxed`} value={output} />
        </div>
      </div>
    </div>
  );
}

function encodeBase64Utf8(str: string, urlSafe: boolean): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  let b64 = btoa(bin);
  if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

function decodeBase64Utf8(b64: string): string {
  let clean = b64.trim().replace(/-/g, '+').replace(/_/g, '/');
  while (clean.length % 4) clean += '=';
  const bin = atob(clean);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function Base64TextTool({ mode }: { mode: 'encode' | 'decode' }) {
  const [input, setInput] = useState(mode === 'encode' ? 'ToolsLibrary — zero-cost browser tools' : 'VG9vbHNMaWJyYXJ5IOKAlCB6ZXJvLWNvc3QgYnJvd3NlciB0b29scw==');
  const [urlSafe, setUrlSafe] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: null };
    try {
      return {
        output: mode === 'encode' ? encodeBase64Utf8(input, urlSafe) : decodeBase64Utf8(input),
        error: null,
      };
    } catch {
      return { output: '', error: 'Input is not valid Base64 text.' };
    }
  }, [input, mode, urlSafe]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      {mode === 'encode' && (
        <label className="flex items-center gap-2 text-sm text-graphite dark:text-stone-300 cursor-pointer">
          <input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} className="accent-vermilion" />
          URL-safe Base64 (- and _ without padding)
        </label>
      )}
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={8} className={`${inputClass} font-mono text-xs`} value={input} onChange={(e) => setInput(e.target.value)} />
        <textarea rows={8} readOnly className={`${inputClass} font-mono text-xs`} value={output} />
      </div>
      <CopyBtn value={output} />
    </div>
  );
}

function UrlEncodeTool({ mode }: { mode: 'encode' | 'decode' }) {
  const [input, setInput] = useState(mode === 'encode' ? 'https://example.com/search?q=pdf merge & compress' : 'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dpdf%20merge%20%26%20compress');
  const [fullUri, setFullUri] = useState(false);

  const { output, error } = useMemo(() => {
    try {
      if (mode === 'encode') {
        return { output: fullUri ? encodeURI(input) : encodeURIComponent(input), error: null };
      }
      return { output: fullUri ? decodeURI(input) : decodeURIComponent(input), error: null };
    } catch {
      return { output: '', error: 'Invalid percent-encoded sequence.' };
    }
  }, [input, mode, fullUri]);

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <label className="flex items-center gap-2 text-sm text-graphite dark:text-stone-300 cursor-pointer">
        <input type="checkbox" checked={fullUri} onChange={(e) => setFullUri(e.target.checked)} className="accent-vermilion" />
        Use full URI mode (preserves :, /, ?, &, =)
      </label>
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      <div className="grid gap-4 md:grid-cols-2">
        <textarea rows={6} className={`${inputClass} font-mono text-xs`} value={input} onChange={(e) => setInput(e.target.value)} />
        <textarea rows={6} readOnly className={`${inputClass} font-mono text-xs`} value={output} />
      </div>
      <CopyBtn value={output} />
    </div>
  );
}

function UuidTool() {
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [uuids, setUuids] = useState<string[]>([]);

  const generate = (n = count, upper = uppercase) => {
    const safe = Math.max(1, Math.min(200, n));
    const list = Array.from({ length: safe }, () => {
      const id =
        typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
              const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
              const v = c === 'x' ? r : (r & 0x3) | 0x8;
              return v.toString(16);
            });
      return upper ? id.toUpperCase() : id;
    });
    setUuids(list);
  };

  useEffect(() => {
    generate(5, false);
  }, []);

  const joined = uuids.join('\n');

  return (
    <div className="space-y-4 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-28">
          <label htmlFor="uuid-n" className={labelClass}>Quantity</label>
          <input id="uuid-n" type="number" min={1} max={200} className={inputClass} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm text-graphite dark:text-stone-300 cursor-pointer">
          <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="accent-vermilion" />
          Uppercase
        </label>
        <button type="button" onClick={() => generate(count, uppercase)} className={accentBtnClass}>
          <RefreshCw className="h-4 w-4" /> Generate UUIDs
        </button>
      </div>
      <textarea readOnly rows={Math.min(14, Math.max(5, uuids.length))} value={joined} className={`${inputClass} font-mono text-xs leading-relaxed`} />
      <CopyBtn value={joined} label="Copy all" />
    </div>
  );
}

function bufferToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function HashTool() {
  const [text, setText] = useState('ToolsLibrary');
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [sourceLabel, setSourceLabel] = useState('text input');
  const [error, setError] = useState<string | null>(null);

  const computeFromBuffer = async (buffer: ArrayBuffer, label: string) => {
    try {
      setError(null);
      const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
      const entries = await Promise.all(
        algos.map(async (alg) => [alg, bufferToHex(await crypto.subtle.digest(alg, buffer))] as const)
      );
      setHashes(Object.fromEntries(entries));
      setSourceLabel(label);
    } catch {
      setError('Web Crypto API is unavailable in this browser context.');
    }
  };

  useEffect(() => {
    const enc = new TextEncoder().encode(text);
    void computeFromBuffer(enc.buffer as ArrayBuffer, 'text input');
  }, [text]);

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div>
        <label htmlFor="hash-in" className={labelClass}>Text to hash</label>
        <textarea id="hash-in" rows={4} className={`${inputClass} font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <DropZone
        accept="*/*"
        label="Or drop any local file to compute checksums"
        hint="Files never leave your device. Computed natively using window.crypto.subtle."
        onFiles={async (files) => {
          const f = files[0];
          if (f.size > 100 * 1024 * 1024) {
            setError('File exceeds 100 MB recommended browser hashing limit.');
            return;
          }
          await computeFromBuffer(await f.arrayBuffer(), f.name);
        }}
      />
      {error && <InlineAlert tone="error">{error}</InlineAlert>}
      <p className="text-xs text-muted">Showing digests for: <span className="font-mono text-ink dark:text-stone-100">{sourceLabel}</span></p>
      <div className="space-y-3">
        {Object.entries(hashes).map(([alg, digest]) => (
          <div key={alg} className="rounded-lg border border-stone-soft bg-ivory/60 p-3 dark:border-night-line dark:bg-night-raised/50">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-semibold text-graphite dark:text-stone-300">{alg}</span>
              <button type="button" onClick={() => void copyToClipboard(digest)} className="text-xs font-medium text-vermilion hover:underline">
                Copy
              </button>
            </div>
            <p className="break-all font-mono text-xs text-ink dark:text-stone-100">{digest}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimestampTool() {
  const [epochInput, setEpochInput] = useState(String(Math.floor(Date.now() / 1000)));
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 16));

  const parsedEpoch = useMemo(() => {
    const raw = Number(epochInput.trim());
    if (!Number.isFinite(raw)) return null;
    const ms = Math.abs(raw) > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return {
      iso: d.toISOString(),
      utc: d.toUTCString(),
      local: d.toLocaleString(),
      unit: Math.abs(raw) > 1e12 ? 'Milliseconds' : 'Seconds',
    };
  }, [epochInput]);

  const parsedDate = useMemo(() => {
    if (!dateInput) return null;
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return null;
    return { seconds: Math.floor(d.getTime() / 1000), ms: d.getTime() };
  }, [dateInput]);

  return (
    <div className="space-y-6 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="ts-in" className={labelClass}>Unix timestamp (seconds or milliseconds)</label>
            <input id="ts-in" className={`${inputClass} font-mono`} value={epochInput} onChange={(e) => setEpochInput(e.target.value)} />
          </div>
          <button type="button" onClick={() => setEpochInput(String(Math.floor(Date.now() / 1000)))} className={secondaryBtnClass}>
            Use Now
          </button>
        </div>
        {parsedEpoch ? (
          <dl className="divide-y divide-stone-soft text-sm dark:divide-night-line">
            {[
              ['Detected Unit', parsedEpoch.unit],
              ['ISO 8601', parsedEpoch.iso],
              ['UTC String', parsedEpoch.utc],
              ['Local Time', parsedEpoch.local],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                <dt className="text-muted">{k}</dt>
                <dd className="sm:col-span-2 font-mono text-xs sm:text-sm text-ink dark:text-stone-100">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <InlineAlert tone="error">Enter a valid numeric Unix timestamp.</InlineAlert>
        )}
      </div>

      <div className="border-t border-stone-soft pt-5 space-y-3 dark:border-night-line">
        <label htmlFor="dt-in" className={labelClass}>Date & time → Unix timestamp</label>
        <input id="dt-in" type="datetime-local" className={`${inputClass} max-w-xs`} value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
        {parsedDate && (
          <div className="flex flex-wrap gap-6 text-sm font-mono tabular-nums">
            <div><span className="text-muted">Seconds: </span><strong className="text-ink dark:text-stone-100">{parsedDate.seconds}</strong></div>
            <div><span className="text-muted">Milliseconds: </span><strong className="text-ink dark:text-stone-100">{parsedDate.ms}</strong></div>
          </div>
        )}
      </div>
    </div>
  );
}

function parseHexColor(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function ColorTool({ focus }: { focus: string }) {
  const [r, setR] = useState(217);
  const [g, setG] = useState(87);
  const [b, setB] = useState(56);
  const [hexInput, setHexInput] = useState('#D95738');

  const hex = `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  const hsl = useMemo(() => {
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
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h /= 6;
    }
    return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  }, [r, g, b]);

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const parsed = parseHexColor(val);
    if (parsed) {
      setR(parsed[0]);
      setG(parsed[1]);
      setB(parsed[2]);
    }
  };

  const handleRgbChange = (channel: 'r' | 'g' | 'b', val: number) => {
    const clamped = Math.max(0, Math.min(255, val || 0));
    const nr = channel === 'r' ? clamped : r;
    const ng = channel === 'g' ? clamped : g;
    const nb = channel === 'b' ? clamped : b;
    setR(nr);
    setG(ng);
    setB(nb);
    setHexInput(`#${[nr, ng, nb].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase());
  };

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="grid gap-5 md:grid-cols-3 items-stretch">
        <div className="rounded-lg border border-stone-line min-h-[112px]" style={{ backgroundColor: hex }} aria-label={`Color preview ${hex}`} />
        <div className="md:col-span-2 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[160px]">
              <label htmlFor="hex-col" className={labelClass}>{focus === 'rgb-to-hex' ? 'Output HEX' : 'HEX Color'}</label>
              <input id="hex-col" className={`${inputClass} font-mono`} value={hexInput} onChange={(e) => handleHexChange(e.target.value)} />
            </div>
            <input type="color" value={hex} onChange={(e) => handleHexChange(e.target.value)} className="h-10 w-14 rounded border border-stone-line p-0.5 cursor-pointer dark:border-night-line" aria-label="Color picker" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {([['R', r, 'r'], ['G', g, 'g'], ['B', b, 'b']] as const).map(([lbl, val, ch]) => (
              <div key={lbl}>
                <label htmlFor={`rgb-${ch}`} className={labelClass}>{lbl} (0–255)</label>
                <input id={`rgb-${ch}`} type="number" min={0} max={255} className={`${inputClass} font-mono tabular-nums`} value={val} onChange={(e) => handleRgbChange(ch, Number(e.target.value))} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ['HEX', hex],
          ['RGB', `rgb(${r}, ${g}, ${b})`],
          ['HSL', hsl],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-2 rounded-lg border border-stone-soft bg-ivory/60 px-3.5 py-2.5 dark:border-night-line dark:bg-night-raised/50">
            <div>
              <p className="text-[11px] text-muted">{k}</p>
              <p className="font-mono text-xs text-ink dark:text-stone-100">{v}</p>
            </div>
            <button type="button" onClick={() => void copyToClipboard(v)} className="text-xs font-medium text-vermilion hover:underline">Copy</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PasswordTool() {
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [password, setPassword] = useState('');

  const generate = () => {
    let pool = '';
    if (upper) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (lower) pool += 'abcdefghijklmnopqrstuvwxyz';
    if (digits) pool += '0123456789';
    if (symbols) pool += '!@#$%^&*()-_=+[]{}';
    if (!pool) pool = 'abcdefghijklmnopqrstuvwxyz';

    if (typeof window === 'undefined' || !window.crypto?.getRandomValues) {
      setPassword('');
      return;
    }
    const bytes = new Uint32Array(length);
    window.crypto.getRandomValues(bytes);
    const out = Array.from(bytes, (n) => pool[n % pool.length]).join('');
    setPassword(out);
  };

  useEffect(() => {
    generate();
  }, [length, upper, lower, digits, symbols]);

  const poolSize =
    (upper ? 26 : 0) + (lower ? 26 : 0) + (digits ? 10 : 0) + (symbols ? 18 : 0) || 26;
  const entropyBits = Math.round(length * Math.log2(poolSize));

  return (
    <div className="space-y-5 rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-stone-line bg-ivory/80 px-4 py-3.5 dark:border-night-line dark:bg-night-raised">
        <span className="flex-1 break-all font-mono text-base font-medium text-ink dark:text-stone-100">{password}</span>
        <CopyBtn value={password} />
        <button type="button" onClick={generate} className={accentBtnClass}>
          <RefreshCw className="h-4 w-4" /> Regenerate
        </button>
      </div>
      <p className="text-xs text-muted font-mono tabular-nums">
        Estimated entropy: ~{entropyBits} bits ({entropyBits >= 80 ? 'Strong' : entropyBits >= 56 ? 'Moderate' : 'Short'}) · Generated with crypto.getRandomValues()
      </p>
      <div className="max-w-md">
        <label htmlFor="pw-len" className={labelClass}>Length: {length} characters</label>
        <input id="pw-len" type="range" min={8} max={64} className="w-full accent-vermilion" value={length} onChange={(e) => setLength(Number(e.target.value))} />
      </div>
      <div className="flex flex-wrap gap-5 text-sm text-graphite dark:text-stone-300">
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="accent-vermilion" /> Uppercase (A–Z)</label>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={lower} onChange={(e) => setLower(e.target.checked)} className="accent-vermilion" /> Lowercase (a–z)</label>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={digits} onChange={(e) => setDigits(e.target.checked)} className="accent-vermilion" /> Numbers (0–9)</label>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} className="accent-vermilion" /> Symbols (!@#$...)</label>
      </div>
    </div>
  );
}

function QrCodeTool() {
  const [content, setContent] = useState('https://toolslibrary.example');
  const [size, setSize] = useState(320);
  const [darkColor, setDarkColor] = useState('#202321');
  const [lightColor, setLightColor] = useState('#FFFFFF');
  const [ecl, setEcl] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (!content.trim()) {
      setError('Enter a URL or text message to generate a QR code.');
      return;
    }
    setError(null);
    QRCode.toCanvas(
      canvasRef.current,
      content,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: ecl,
        color: { dark: darkColor, light: lightColor },
      },
      (err) => {
        if (err) setError(err.message);
      }
    );
  }, [content, size, darkColor, lightColor, ecl]);

  const downloadPng = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'toolslibrary-qr.png');
    }, 'image/png');
  };

  const downloadSvg = async () => {
    const svg = await QRCode.toString(content, {
      type: 'svg',
      width: size,
      margin: 2,
      errorCorrectionLevel: ecl,
      color: { dark: darkColor, light: lightColor },
    });
    downloadText(svg, 'toolslibrary-qr.svg', 'image/svg+xml');
  };

  return (
    <div className="grid gap-6 rounded-xl border border-stone-line bg-paper p-5 lg:grid-cols-5 dark:border-night-line dark:bg-night-surface">
      <div className="space-y-4 lg:col-span-3">
        <div>
          <label htmlFor="qr-text" className={labelClass}>URL, text, email, or Wi-Fi string</label>
          <textarea id="qr-text" rows={4} className={inputClass} value={content} onChange={(e) => setContent(e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="qr-size" className={labelClass}>Size ({size} px)</label>
            <input id="qr-size" type="range" min={160} max={640} step={32} className="w-full accent-vermilion" value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </div>
          <div>
            <label htmlFor="qr-ecl" className={labelClass}>Error correction</label>
            <select id="qr-ecl" className={inputClass} value={ecl} onChange={(e) => setEcl(e.target.value as typeof ecl)}>
              <option value="L">L (7% recovery)</option>
              <option value="M">M (15% standard)</option>
              <option value="Q">Q (25% sturdy)</option>
              <option value="H">H (30% maximum)</option>
            </select>
          </div>
          <div>
            <label htmlFor="qr-fg" className={labelClass}>Foreground color</label>
            <input id="qr-fg" type="color" className="h-10 w-24 rounded border border-stone-line p-1 dark:border-night-line" value={darkColor} onChange={(e) => setDarkColor(e.target.value)} />
          </div>
          <div>
            <label htmlFor="qr-bg" className={labelClass}>Background color</label>
            <input id="qr-bg" type="color" className="h-10 w-24 rounded border border-stone-line p-1 dark:border-night-line" value={lightColor} onChange={(e) => setLightColor(e.target.value)} />
          </div>
        </div>
        {error && <InlineAlert tone="error">{error}</InlineAlert>}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={downloadPng} disabled={!!error} className={accentBtnClass}>
            <Download className="h-4 w-4" /> Download PNG
          </button>
          <button type="button" onClick={() => void downloadSvg()} disabled={!!error} className={secondaryBtnClass}>
            <Download className="h-4 w-4" /> Download SVG
          </button>
        </div>
      </div>
      <div className="flex items-center justify-center rounded-xl border border-stone-soft bg-ivory/60 p-6 lg:col-span-2 dark:border-night-line dark:bg-night/60">
        <canvas ref={canvasRef} className="max-w-full rounded" />
      </div>
    </div>
  );
}
