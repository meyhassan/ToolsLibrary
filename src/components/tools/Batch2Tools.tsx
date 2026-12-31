import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as yaml from 'js-yaml';
import { marked } from 'marked';
import TurndownService from 'turndown';
import JsBarcode from 'jsbarcode';
import { Check, Copy, Download, Plus, Shuffle, Trash2 } from 'lucide-react';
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
// Helpers (zero heavy office/pdf imports so this chunk stays lean)
// ---------------------------------------------------------------------------

const panelClass =
  'rounded-xl border border-stone-line bg-paper p-5 sm:p-6 dark:border-night-line dark:bg-night-surface';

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
    // ignore storage limits
  }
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

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeHtml(rawHtml: string): string {
  const allowed = new Set([
    'P', 'BR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI',
    'STRONG', 'B', 'EM', 'I', 'U', 'S', 'BLOCKQUOTE', 'CODE', 'PRE',
    'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'A', 'HR', 'IMG',
  ]);
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toUpperCase();
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH'].includes(tag)) {
          el.remove();
          continue;
        }
        if (!allowed.has(tag)) {
          walk(el);
          while (el.firstChild) node.insertBefore(el.firstChild, el);
          el.remove();
          continue;
        }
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
          } else if (tag === 'IMG' && (name === 'src' || name === 'alt')) {
            if (name === 'src' && !/^https?:\/\//i.test(attr.value.trim())) {
              el.removeAttribute(attr.name);
            }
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

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const src = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function toCsvLine(values: unknown[]): string {
  return values
    .map((v) => {
      const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    })
    .join(',');
}

function jsonToXml(value: unknown, tag = 'item', indent = 0): string {
  const pad = '  '.repeat(indent);
  const safeTag = tag.replace(/[^a-zA-Z0-9_-]/g, '_') || 'item';
  if (value === null || value === undefined) return `${pad}<${safeTag} />`;
  if (Array.isArray(value)) {
    return value.map((item) => jsonToXml(item, safeTag, indent)).join('\n');
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return `${pad}<${safeTag} />`;
    const inner = entries.map(([k, v]) => jsonToXml(v, k, indent + 1)).join('\n');
    return `${pad}<${safeTag}>\n${inner}\n${pad}</${safeTag}>`;
  }
  return `${pad}<${safeTag}>${escapeXml(String(value))}</${safeTag}>`;
}

function xmlNodeToJson(node: Element): unknown {
  const children = Array.from(node.children);
  if (children.length === 0) {
    const text = (node.textContent ?? '').trim();
    if (node.attributes.length === 0) return text;
    const obj: Record<string, unknown> = { '#text': text };
    for (const attr of Array.from(node.attributes)) obj[`@${attr.name}`] = attr.value;
    return obj;
  }
  const obj: Record<string, unknown> = {};
  for (const attr of Array.from(node.attributes)) obj[`@${attr.name}`] = attr.value;
  for (const child of children) {
    const val = xmlNodeToJson(child);
    if (child.tagName in obj) {
      const existing = obj[child.tagName];
      obj[child.tagName] = Array.isArray(existing) ? [...existing, val] : [existing, val];
    } else {
      obj[child.tagName] = val;
    }
  }
  return obj;
}

// ---------------------------------------------------------------------------
// 1. FILE CONVERTERS (12)
// ---------------------------------------------------------------------------

const SAMPLE_INPUTS: Record<string, string> = {
  'csv-to-json': 'name,role,city\nAlex,Designer,Berlin\nSam,Engineer,Cairo\nNoor,Editor,Amman',
  'json-to-csv': '[\n  { "name": "Alex", "role": "Designer", "city": "Berlin" },\n  { "name": "Sam", "role": "Engineer", "city": "Cairo" }\n]',
  'json-to-xml': '{\n  "user": { "name": "Alex", "active": true, "roles": ["editor", "admin"] }\n}',
  'xml-to-json': '<catalog>\n  <book id="101"><title>Open Standards</title><year>2026</year></book>\n</catalog>',
  'json-to-yaml': '{\n  "site": "ToolsLibrary",\n  "budget": 0,\n  "categories": ["pdf", "office", "ocr"]\n}',
  'yaml-to-json': 'site: ToolsLibrary\nbudget: 0\ncategories:\n  - pdf\n  - office\n  - ocr',
  'markdown-to-html': '# ToolsLibrary\n\nFast **browser-native** utilities with *zero uploads*.\n\n- Free forever\n- Open-source licenses',
  'html-to-markdown': '<h1>Hello World</h1><p>This is <strong>clean</strong> HTML with a <a href="https://example.org">link</a>.</p>',
  'txt-to-html': 'First paragraph of plain text.\n\nSecond paragraph with <symbols> & "quotes".',
  'html-to-txt': '<div><h2>Title</h2><p>Hello <b>world</b>! <script>alert(1)</script></p></div>',
  'vtt-to-srt': 'WEBVTT\n\n00:00:01.000 --> 00:00:04.200\nWelcome to ToolsLibrary.\n\n00:00:04.500 --> 00:00:08.000\nEverything runs locally.',
  'srt-to-vtt': '1\n00:00:01,000 --> 00:00:04,200\nWelcome to ToolsLibrary.\n\n2\n00:00:04,500 --> 00:00:08,000\nEverything runs locally.',
};

const OUT_EXT: Record<string, { ext: string; mime: string }> = {
  'csv-to-json': { ext: 'json', mime: 'application/json' },
  'json-to-csv': { ext: 'csv', mime: 'text/csv' },
  'json-to-xml': { ext: 'xml', mime: 'application/xml' },
  'xml-to-json': { ext: 'json', mime: 'application/json' },
  'json-to-yaml': { ext: 'yaml', mime: 'text/yaml' },
  'yaml-to-json': { ext: 'json', mime: 'application/json' },
  'markdown-to-html': { ext: 'html', mime: 'text/html' },
  'html-to-markdown': { ext: 'md', mime: 'text/markdown' },
  'txt-to-html': { ext: 'html', mime: 'text/html' },
  'html-to-txt': { ext: 'txt', mime: 'text/plain' },
  'vtt-to-srt': { ext: 'srt', mime: 'text/plain' },
  'srt-to-vtt': { ext: 'vtt', mime: 'text/vtt' },
};

export function ConvertersToolRouter({ toolId }: { toolId: string }) {
  const [input, setInput] = useState(SAMPLE_INPUTS[toolId] ?? '');
  useEffect(() => {
    setInput(SAMPLE_INPUTS[toolId] ?? '');
  }, [toolId]);

  const result = useMemo<{ out: string; err: string; previewHtml?: string }>(() => {
    if (!input.trim()) return { out: '', err: '' };
    try {
      switch (toolId) {
        case 'csv-to-json': {
          const rows = parseCsvRows(input);
          if (rows.length === 0) return { out: '[]', err: '' };
          const headers = rows[0];
          const objs = rows.slice(1).map((r) => {
            const o: Record<string, string> = {};
            headers.forEach((h, i) => { o[h.trim() || `col_${i + 1}`] = r[i] ?? ''; });
            return o;
          });
          return { out: JSON.stringify(objs, null, 2), err: '' };
        }
        case 'json-to-csv': {
          const parsed = JSON.parse(input);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          if (arr.length === 0) return { out: '', err: '' };
          const keys = Array.from(new Set(arr.flatMap((x) => (x && typeof x === 'object' ? Object.keys(x) : ['value']))));
          const lines = [toCsvLine(keys)];
          for (const item of arr) {
            lines.push(toCsvLine(keys.map((k) => (item && typeof item === 'object' ? (item as Record<string, unknown>)[k] : item))));
          }
          return { out: lines.join('\n'), err: '' };
        }
        case 'json-to-xml': {
          const parsed = JSON.parse(input);
          return { out: `<?xml version="1.0" encoding="UTF-8"?>\n${jsonToXml(parsed, 'root')}`, err: '' };
        }
        case 'xml-to-json': {
          const doc = new DOMParser().parseFromString(input, 'application/xml');
          const parserErr = doc.querySelector('parsererror');
          if (parserErr) throw new Error('Invalid XML syntax. Please check matching tags.');
          const root = doc.documentElement;
          return { out: JSON.stringify({ [root.tagName]: xmlNodeToJson(root) }, null, 2), err: '' };
        }
        case 'json-to-yaml': {
          return { out: yaml.dump(JSON.parse(input), { indent: 2, lineWidth: 100 }), err: '' };
        }
        case 'yaml-to-json': {
          return { out: JSON.stringify(yaml.load(input), null, 2), err: '' };
        }
        case 'markdown-to-html': {
          const raw = marked.parse(input, { async: false }) as string;
          const clean = sanitizeHtml(raw);
          return { out: clean, err: '', previewHtml: clean };
        }
        case 'html-to-markdown': {
          const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
          return { out: td.turndown(sanitizeHtml(input)), err: '' };
        }
        case 'txt-to-html': {
          const paras = input
            .replace(/\r\n/g, '\n')
            .split(/\n{2,}/)
            .map((p) => `<p>${escapeXml(p).replace(/\n/g, '<br />\n')}</p>`);
          return { out: paras.join('\n\n'), err: '' };
        }
        case 'html-to-txt': {
          const doc = new DOMParser().parseFromString(input, 'text/html');
          doc.querySelectorAll('script,style,noscript').forEach((el) => el.remove());
          return { out: (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim(), err: '' };
        }
        case 'vtt-to-srt': {
          const body = input.replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n+/, '').trim();
          const blocks = body.split(/\n{2,}/).filter(Boolean);
          const srt = blocks.map((blk, i) => {
            const lines = blk.split('\n');
            const outLines = lines.map((l) =>
              l.includes('-->') ? l.replace(/(\d{2}:\d{2})\.(\d{3})/g, '$1,$2') : l
            );
            return `${i + 1}\n${outLines.join('\n')}`;
          });
          return { out: srt.join('\n\n'), err: '' };
        }
        case 'srt-to-vtt': {
          const blocks = input.replace(/\r\n/g, '\n').trim().split(/\n{2,}/).filter(Boolean);
          const vttBlocks = blocks.map((blk) => {
            const lines = blk.split('\n');
            const startIdx = /^\d+$/.test(lines[0].trim()) ? 1 : 0;
            return lines
              .slice(startIdx)
              .map((l) => (l.includes('-->') ? l.replace(/(\d{2}:\d{2}),(\d{3})/g, '$1.$2') : l))
              .join('\n');
          });
          return { out: `WEBVTT\n\n${vttBlocks.join('\n\n')}`, err: '' };
        }
        default:
          return { out: input, err: '' };
      }
    } catch (e) {
      return { out: '', err: e instanceof Error ? e.message : 'Conversion failed.' };
    }
  }, [input, toolId]);

  const handleUpload = async (files: File[]) => {
    const file = files[0];
    const invalid = validateFile(file, { maxMB: 10 });
    if (invalid) return;
    setInput(await file.text());
  };

  const meta = OUT_EXT[toolId] ?? { ext: 'txt', mime: 'text/plain' };
  const acceptsUpload = ['csv-to-json', 'json-to-csv', 'vtt-to-srt', 'srt-to-vtt'].includes(toolId);

  return (
    <div className={`${panelClass} space-y-5`}>
      {acceptsUpload && (
        <DropZone
          accept=".csv,.json,.xml,.yaml,.yml,.vtt,.srt,.txt,.md,.html"
          label="Optionally load a local file"
          hint="Reads locally as UTF-8 text (max 10 MB). Nothing is uploaded."
          onFiles={handleUpload}
        />
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label className={labelClass}>Input</label>
          <textarea rows={12} value={input} onChange={(e) => setInput(e.target.value)} className={`${inputClass} font-mono text-xs`} />
        </div>
        <div>
          <label className={labelClass}>Converted output (.{meta.ext})</label>
          <textarea readOnly rows={12} value={result.out} className={`${inputClass} font-mono text-xs bg-ivory/60 dark:bg-night-raised/60`} />
        </div>
      </div>
      {result.err && <InlineAlert tone="error">{result.err}</InlineAlert>}
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={result.out} label="Copy output" />
        <button
          type="button"
          disabled={!result.out}
          onClick={() => downloadText(result.out, `${toolId}-output.${meta.ext}`, `${meta.mime};charset=utf-8`)}
          className={accentBtnClass}
        >
          <Download className="h-4 w-4" /> Download .{meta.ext}
        </button>
      </div>
      {result.previewHtml && (
        <div className="rounded-xl border border-stone-line bg-ivory/50 p-5 dark:border-night-line dark:bg-night-raised/40">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Sanitized Live Preview</p>
          <div className="prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: result.previewHtml }} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. SOCIAL MEDIA TOOLS (11)
// ---------------------------------------------------------------------------

const SOCIAL_SPECS = [
  { name: 'Instagram Square Post', w: 1080, h: 1080, ratio: '1:1' },
  { name: 'Instagram Portrait Post', w: 1080, h: 1350, ratio: '4:5' },
  { name: 'Instagram Story / Reel / TikTok', w: 1080, h: 1920, ratio: '9:16' },
  { name: 'YouTube Thumbnail', w: 1280, h: 720, ratio: '16:9' },
  { name: 'X / Twitter Post Image', w: 1600, h: 900, ratio: '16:9' },
  { name: 'LinkedIn Shared Link', w: 1200, h: 627, ratio: '1.91:1' },
];

function SocialImageDimensionsTool() {
  const [info, setInfo] = useState<{ w: number; h: number; url: string; name: string } | null>(null);
  const [err, setErr] = useState('');

  const handle = async (files: File[]) => {
    const f = files[0];
    const invalid = validateFile(f, { maxMB: 25, allowedTypes: ['image/*'] });
    if (invalid) { setErr(invalid); return; }
    setErr('');
    const url = await readFileAsDataUrl(f);
    const img = await loadImageElement(url);
    setInfo({ w: img.naturalWidth, h: img.naturalHeight, url, name: f.name });
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <DropZone accept="image/*" label="Upload image to check social media fit" hint="Checks resolution and aspect ratio against Instagram, YouTube, X, LinkedIn, and TikTok." onFiles={handle} />
      {err && <InlineAlert tone="error">{err}</InlineAlert>}
      {info && (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <img src={info.url} alt="Uploaded preview" className="h-24 w-24 rounded-lg border border-stone-line object-cover" />
            <div>
              <p className="font-semibold">{info.name}</p>
              <p className="font-mono text-sm text-muted">{info.w} × {info.h} px (ratio {(info.w / info.h).toFixed(2)}:1)</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-stone-line text-xs text-muted dark:border-night-line"><th className="py-2 pr-4">Placement</th><th className="py-2 pr-4">Recommended</th><th className="py-2 pr-4">Ratio fit</th><th className="py-2">Resolution</th></tr></thead>
              <tbody className="divide-y divide-stone-soft dark:divide-night-line">
                {SOCIAL_SPECS.map((s) => {
                  const diff = Math.abs(info.w / info.h - s.w / s.h);
                  const ratioOk = diff < 0.08;
                  const resOk = info.w >= s.w && info.h >= s.h;
                  return (
                    <tr key={s.name}>
                      <td className="py-2.5 pr-4 font-medium">{s.name}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{s.w}×{s.h} ({s.ratio})</td>
                      <td className={`py-2.5 pr-4 font-mono text-xs ${ratioOk ? 'text-olive' : 'text-vermilion'}`}>{ratioOk ? 'Good fit' : 'Will crop'}</td>
                      <td className={`py-2.5 font-mono text-xs ${resOk ? 'text-olive' : 'text-muted'}`}>{resOk ? 'High enough' : 'Below target'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function InstagramPreviewTool() {
  const [handle, setHandle] = useState('toolslibrary');
  const [caption, setCaption] = useState('Privacy-first tools that never upload your files. #opensource #webtools');
  const [imgUrl, setImgUrl] = useState('');
  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-4">
        <div><label className={labelClass}>Handle</label><input value={handle} onChange={(e) => setHandle(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>Caption</label><textarea rows={4} value={caption} onChange={(e) => setCaption(e.target.value)} className={inputClass} /></div>
        <DropZone accept="image/*" label="Optional post image" hint="Preview locally inside the card mockup." onFiles={async (fs) => setImgUrl(await readFileAsDataUrl(fs[0]))} />
      </div>
      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-xl border border-stone-line bg-white text-ink shadow-sm">
        <div className="flex items-center gap-2 border-b border-stone-soft px-4 py-3 text-sm font-semibold">@{handle || 'handle'}</div>
        <div className="flex aspect-square items-center justify-center bg-stone-soft/60">
          {imgUrl ? <img src={imgUrl} alt="Post preview" className="h-full w-full object-cover" /> : <span className="text-xs text-muted">1:1 Image Preview</span>}
        </div>
        <div className="p-4 text-sm">
          <span className="font-semibold">@{handle || 'handle'}</span> {caption}
        </div>
      </div>
    </div>
  );
}

function YouTubePreviewTool() {
  const [title, setTitle] = useState('Build Free Open-Source Browser Tools With Zero Server Costs');
  const [channel, setChannel] = useState('ToolsLibrary Channel');
  const [duration, setDuration] = useState('12:48');
  const [imgUrl, setImgUrl] = useState('');
  return (
    <div className={`${panelClass} grid gap-6 md:grid-cols-2`}>
      <div className="space-y-4">
        <div><label className={labelClass}>Video title ({title.length}/100)</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={labelClass}>Channel name</label><input value={channel} onChange={(e) => setChannel(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Duration badge</label><input value={duration} onChange={(e) => setDuration(e.target.value)} className={inputClass} /></div>
        </div>
        <DropZone accept="image/*" label="Upload 16:9 thumbnail" hint="Preview title truncation locally." onFiles={async (fs) => setImgUrl(await readFileAsDataUrl(fs[0]))} />
      </div>
      <div className="mx-auto w-full max-w-sm rounded-xl border border-stone-line bg-white p-3 text-ink shadow-sm">
        <div className="relative aspect-video overflow-hidden rounded-lg bg-stone-soft">
          {imgUrl ? <img src={imgUrl} alt="Thumbnail preview" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-muted">16:9 Thumbnail</div>}
          <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">{duration}</span>
        </div>
        <p className="mt-3 line-clamp-2 font-display text-sm font-bold leading-snug">{title}</p>
        <p className="mt-1 text-xs text-muted">{channel} · 12K views · 2 days ago</p>
      </div>
    </div>
  );
}

function CharacterLimitsTool({ mode }: { mode: 'ig-bio' | 'yt-title' | 'all' }) {
  const [text, setText] = useState('');
  const limits =
    mode === 'ig-bio'
      ? [{ name: 'Instagram Bio', max: 150, optimal: 150 }]
      : mode === 'yt-title'
      ? [{ name: 'YouTube Title', max: 100, optimal: 70 }]
      : [
          { name: 'X / Twitter Post', max: 280, optimal: 240 },
          { name: 'Threads Post', max: 500, optimal: 450 },
          { name: 'Instagram Caption', max: 2200, optimal: 125 },
          { name: 'Instagram Bio', max: 150, optimal: 150 },
          { name: 'LinkedIn Post', max: 3000, optimal: 1400 },
          { name: 'YouTube Title', max: 100, optimal: 70 },
        ];
  return (
    <div className={`${panelClass} space-y-5`}>
      <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste your draft here..." className={inputClass} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {limits.map((l) => {
          const left = l.max - text.length;
          return (
            <div key={l.name} className="rounded-lg border border-stone-line p-4 dark:border-night-line">
              <p className="text-xs font-medium text-muted">{l.name}</p>
              <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${left < 0 ? 'text-red-600' : 'text-ink dark:text-stone-100'}`}>
                {text.length} / {l.max}
              </p>
              <p className="mt-1 text-xs text-muted">{left >= 0 ? `${left} remaining` : `${Math.abs(left)} over limit`} · Ideal ≤ {l.optimal}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HashtagTool({ randomize }: { randomize?: boolean }) {
  const [raw, setRaw] = useState('#opensource #webdev #privacy #tools #opensource #pdf #productivity');
  const [pickCount, setPickCount] = useState(5);
  const [out, setOut] = useState('');

  const normalizeTags = () =>
    Array.from(
      new Set(
        raw
          .split(/[\s,]+/)
          .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
          .filter(Boolean)
          .map((t) => `#${t}`)
      )
    );

  const run = () => {
    const tags = normalizeTags();
    if (randomize) {
      const copy = [...tags];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = cryptoRandomInt(0, i);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      setOut(copy.slice(0, Math.min(pickCount, copy.length)).join(' '));
    } else {
      setOut(tags.sort().join(' '));
    }
  };

  return (
    <div className={`${panelClass} space-y-4`}>
      <label className={labelClass}>Paste hashtags (space or comma separated)</label>
      <textarea rows={4} value={raw} onChange={(e) => setRaw(e.target.value)} className={inputClass} />
      {randomize && (
        <div className="max-w-xs"><label className={labelClass}>How many random tags to pick</label><input type="number" min={1} max={30} value={pickCount} onChange={(e) => setPickCount(Number(e.target.value))} className={inputClass} /></div>
      )}
      <button type="button" onClick={run} className={accentBtnClass}>
        {randomize ? <Shuffle className="h-4 w-4" /> : null}
        {randomize ? 'Shuffle & pick tags' : 'Deduplicate & sort A–Z'}
      </button>
      {out && (
        <div className="space-y-3 rounded-lg border border-stone-line bg-ivory p-4 dark:border-night-line dark:bg-night-raised">
          <p className="font-mono text-sm">{out}</p>
          <CopyBtn text={out} />
        </div>
      )}
    </div>
  );
}

function CaptionFormatterTool() {
  const [raw, setRaw] = useState('Line one headline\n\nLine two body copy\n\n#hashtags');
  const formatted = raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => (line.trim() === '' ? '\u2800' : line.trimEnd()))
    .join('\n');
  return (
    <div className={`${panelClass} space-y-4`}>
      <label className={labelClass}>Your caption draft</label>
      <textarea rows={6} value={raw} onChange={(e) => setRaw(e.target.value)} className={inputClass} />
      <p className="text-xs text-muted">Blank lines are converted to invisible Braille Pattern Blank spacers so Instagram keeps paragraph breaks intact.</p>
      <div className="flex gap-2">
        <CopyBtn text={formatted} label="Copy formatted caption" />
      </div>
    </div>
  );
}

function SocialCalendarTool() {
  const [posts, setPosts] = useState<{ id: string; date: string; platform: string; topic: string; status: string }[]>(() =>
    loadStored('tl_social_cal_v1', [])
  );
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [platform, setPlatform] = useState('Instagram');
  const [topic, setTopic] = useState('');
  useEffect(() => saveStored('tl_social_cal_v1', posts), [posts]);

  const exportCsv = () => {
    const csv = ['date,platform,status,topic', ...posts.map((p) => toCsvLine([p.date, p.platform, p.status, p.topic]))].join('\n');
    downloadText(csv, 'social-calendar.csv', 'text/csv;charset=utf-8');
  };

  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="grid gap-3 sm:grid-cols-[150px_150px_1fr_auto]">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
        <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={inputClass}>
          <option>Instagram</option><option>YouTube</option><option>LinkedIn</option><option>X</option><option>TikTok</option>
        </select>
        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Post topic or caption note..." className={inputClass} />
        <button type="button" onClick={() => { if (!topic.trim()) return; setPosts((p) => [...p, { id: String(Date.now()), date, platform, topic: topic.trim(), status: 'Planned' }].sort((a, b) => a.date.localeCompare(b.date))); setTopic(''); }} className={accentBtnClass}><Plus className="h-4 w-4" /> Add</button>
      </div>
      {posts.length > 0 && (
        <>
          <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
            {posts.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <div className="flex flex-wrap items-center gap-3"><span className="font-mono text-xs text-muted">{p.date}</span><span className="font-semibold text-olive">{p.platform}</span><span>{p.topic}</span></div>
                <button type="button" onClick={() => setPosts((all) => all.filter((x) => x.id !== p.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <button type="button" onClick={exportCsv} className={primaryBtnClass}><Download className="h-4 w-4" /> Export CSV</button>
        </>
      )}
    </div>
  );
}

function ProfileLinksTool() {
  const [handle, setHandle] = useState('toolslibrary');
  const clean = handle.trim().replace(/^@+/, '');
  const links = clean
    ? [
        ['YouTube', `https://www.youtube.com/@${clean}`],
        ['Instagram', `https://www.instagram.com/${clean}/`],
        ['X / Twitter', `https://x.com/${clean}`],
        ['LinkedIn', `https://www.linkedin.com/in/${clean}/`],
        ['GitHub', `https://github.com/${clean}`],
        ['TikTok', `https://www.tiktok.com/@${clean}`],
      ]
    : [];
  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="max-w-sm"><label className={labelClass}>Username / handle</label><input value={handle} onChange={(e) => setHandle(e.target.value)} className={inputClass} placeholder="yourhandle" /></div>
      <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
        {links.map(([name, url]) => (
          <div key={name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <span className="font-medium w-28">{name}</span>
            <code className="break-all font-mono text-xs text-muted flex-1">{url}</code>
            <CopyBtn text={url} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SocialToolRouter({ toolId }: { toolId: string }) {
  switch (toolId) {
    case 'social-image-dimensions': return <SocialImageDimensionsTool />;
    case 'instagram-post-preview': return <InstagramPreviewTool />;
    case 'instagram-bio-counter': return <CharacterLimitsTool mode="ig-bio" />;
    case 'youtube-thumbnail-preview': return <YouTubePreviewTool />;
    case 'youtube-title-counter': return <CharacterLimitsTool mode="yt-title" />;
    case 'hashtag-organizer': return <HashtagTool />;
    case 'hashtag-randomizer': return <HashtagTool randomize />;
    case 'caption-formatter': return <CaptionFormatterTool />;
    case 'social-post-counter': return <CharacterLimitsTool mode="all" />;
    case 'social-calendar': return <SocialCalendarTool />;
    default: return <ProfileLinksTool />;
  }
}

// ---------------------------------------------------------------------------
// 3. BUSINESS & FINANCE TOOLS (11)
// ---------------------------------------------------------------------------

function StatGrid({ stats }: { stats: { label: string; value: string; accent?: boolean }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-lg border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised">
          <p className="text-xs text-muted">{s.label}</p>
          <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${s.accent ? 'text-vermilion' : 'text-ink dark:text-stone-100'}`}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}

const fmtMoney = (n: number) => `$${(Number.isFinite(n) ? n : 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function FinanceLedgerTool({ mode }: { mode: 'budget' | 'expense' }) {
  const key = mode === 'budget' ? 'tl_budget_v1' : 'tl_expenses_v1';
  const [income, setIncome] = useState(4000);
  const [rows, setRows] = useState<{ id: string; name: string; amount: number; type: 'expense' | 'income' }[]>(() =>
    loadStored(key, mode === 'budget' ? [{ id: '1', name: 'Housing', amount: 1400, type: 'expense' }, { id: '2', name: 'Groceries', amount: 500, type: 'expense' }] : [])
  );
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  useEffect(() => saveStored(key, rows), [key, rows]);

  const totalExp = rows.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
  const totalInc = mode === 'budget' ? income : rows.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0);
  const net = totalInc - totalExp;

  return (
    <div className={`${panelClass} space-y-5`}>
      {mode === 'budget' && (
        <div className="max-w-xs"><label className={labelClass}>Monthly income ($)</label><input type="number" value={income} onChange={(e) => setIncome(Number(e.target.value))} className={inputClass} /></div>
      )}
      <div className="grid gap-2 sm:grid-cols-[1fr_140px_130px_auto]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Description / category" className={inputClass} />
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className={inputClass} />
        {mode === 'expense' ? (
          <select value={type} onChange={(e) => setType(e.target.value as 'expense' | 'income')} className={inputClass}><option value="expense">Expense</option><option value="income">Income</option></select>
        ) : <div />}
        <button type="button" onClick={() => { const a = Number(amount); if (!name.trim() || !Number.isFinite(a) || a <= 0) return; setRows((p) => [{ id: String(Date.now()), name: name.trim(), amount: a, type: mode === 'budget' ? 'expense' : type }, ...p]); setName(''); setAmount(''); }} className={accentBtnClass}>Add</button>
      </div>
      <StatGrid stats={[
        { label: mode === 'budget' ? 'Monthly income' : 'Total income', value: fmtMoney(totalInc) },
        { label: 'Total expenses', value: fmtMoney(totalExp) },
        { label: 'Net balance', value: fmtMoney(net), accent: true },
        { label: 'Savings rate', value: totalInc > 0 ? `${((net / totalInc) * 100).toFixed(1)}%` : '0%' },
      ]} />
      {rows.length > 0 && (
        <>
          <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span>{r.name} <span className="text-xs text-muted">({r.type})</span></span>
                <div className="flex items-center gap-3">
                  <span className={`font-mono tabular-nums ${r.type === 'income' ? 'text-olive' : ''}`}>{r.type === 'income' ? '+' : '-'}{fmtMoney(r.amount)}</span>
                  <button type="button" onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => downloadText(['name,type,amount', ...rows.map((r) => toCsvLine([r.name, r.type, r.amount]))].join('\n'), `${mode}.csv`, 'text/csv')} className={primaryBtnClass}><Download className="h-4 w-4" /> Export CSV</button>
        </>
      )}
    </div>
  );
}

export function FinanceToolRouter({ toolId }: { toolId: string }) {
  const [a, setA] = useState(10000);
  const [b, setB] = useState(4000);
  const [c, setC] = useState(2000);
  const [d, setD] = useState(12);

  if (toolId === 'budget-planner') return <FinanceLedgerTool mode="budget" />;
  if (toolId === 'expense-tracker') return <FinanceLedgerTool mode="expense" />;

  if (toolId === 'profit-calculator') {
    const gross = a - b;
    const net = gross - c;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Revenue ($)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Cost of goods ($)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Operating expenses ($)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatGrid stats={[
          { label: 'Gross profit', value: fmtMoney(gross) },
          { label: 'Net profit', value: fmtMoney(net), accent: true },
          { label: 'Gross margin', value: a > 0 ? `${((gross / a) * 100).toFixed(1)}%` : '0%' },
          { label: 'Net margin', value: a > 0 ? `${((net / a) * 100).toFixed(1)}%` : '0%' },
        ]} />
      </div>
    );
  }

  if (toolId === 'roi-calculator') {
    const gain = a - b;
    const roi = b > 0 ? (gain / b) * 100 : 0;
    const years = Math.max(0.1, c / 12 || 1);
    const annual = b > 0 && a > 0 ? (Math.pow(a / b, 1 / years) - 1) * 100 : 0;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Final value ($)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Initial investment ($)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Duration (months)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatGrid stats={[
          { label: 'Net gain / loss', value: fmtMoney(gain), accent: true },
          { label: 'Total ROI', value: `${roi.toFixed(2)}%` },
          { label: 'Annualized ROI', value: `${annual.toFixed(2)}%` },
          { label: 'Multiple', value: b > 0 ? `${(a / b).toFixed(2)}×` : '0×' },
        ]} />
      </div>
    );
  }

  if (toolId === 'break-even-calculator') {
    const cm = b - c;
    const units = cm > 0 ? Math.ceil(a / cm) : 0;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Fixed costs ($)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Price per unit ($)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Variable cost / unit ($)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatGrid stats={[
          { label: 'Break-even units', value: cm > 0 ? units.toLocaleString() : 'N/A', accent: true },
          { label: 'Break-even revenue', value: cm > 0 ? fmtMoney(units * b) : 'N/A' },
          { label: 'Contribution / unit', value: fmtMoney(cm) },
          { label: 'Contribution ratio', value: b > 0 ? `${((cm / b) * 100).toFixed(1)}%` : '0%' },
        ]} />
      </div>
    );
  }

  if (toolId === 'cash-flow-calculator') {
    const net = a - b;
    const runway = net < 0 && c > 0 ? `${(c / Math.abs(net)).toFixed(1)} mo` : 'Positive';
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Monthly inflows ($)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Monthly outflows ($)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Cash reserves ($)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatGrid stats={[
          { label: 'Net monthly cash flow', value: fmtMoney(net), accent: true },
          { label: 'Annualized flow', value: fmtMoney(net * 12) },
          { label: 'Estimated runway', value: runway },
        ]} />
      </div>
    );
  }

  if (toolId === 'salary-calculator') {
    const annual = a > 500 ? a : a * 2080;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="max-w-xs"><label className={labelClass}>Annual salary ($) — or hourly if ≤ 500</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
        <StatGrid stats={[
          { label: 'Annual', value: fmtMoney(annual), accent: true },
          { label: 'Monthly', value: fmtMoney(annual / 12) },
          { label: 'Bi-weekly (26)', value: fmtMoney(annual / 26) },
          { label: 'Hourly (2080h)', value: fmtMoney(annual / 2080) },
        ]} />
      </div>
    );
  }

  if (toolId === 'commission-calculator') {
    const comm = (b * Math.min(100, c)) / 100;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Base salary ($)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Sales revenue ($)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Commission rate (%)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatGrid stats={[
          { label: 'Commission earned', value: fmtMoney(comm) },
          { label: 'Total earnings', value: fmtMoney(a + comm), accent: true },
        ]} />
      </div>
    );
  }

  if (toolId === 'business-revenue-calculator') {
    const monthly = b * c;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Monthly orders / customers</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Average order value ($)</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatGrid stats={[
          { label: 'Monthly revenue (MRR)', value: fmtMoney(monthly), accent: true },
          { label: 'Quarterly revenue', value: fmtMoney(monthly * 3) },
          { label: 'Annual revenue (ARR)', value: fmtMoney(monthly * 12) },
        ]} />
      </div>
    );
  }

  if (toolId === 'investment-return-calculator') {
    const r = (d || 7) / 100 / 12;
    const n = Math.max(1, c || 120);
    const fv = a * Math.pow(1 + r, n) + b * ((Math.pow(1 + r, n) - 1) / r);
    const contrib = a + b * n;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className={labelClass}>Starting deposit ($)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Monthly contribution ($)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Months</label><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Annual return (%)</label><input type="number" value={d} onChange={(e) => setD(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatGrid stats={[
          { label: 'Projected future value', value: fmtMoney(fv), accent: true },
          { label: 'Total contributed', value: fmtMoney(contrib) },
          { label: 'Estimated growth', value: fmtMoney(fv - contrib) },
        ]} />
        <p className="text-xs text-muted">Illustrative constant-rate projection only — not financial advice.</p>
      </div>
    );
  }

  // markup-calculator
  const price = a * (1 + b / 100);
  const profit = price - a;
  const margin = price > 0 ? (profit / price) * 100 : 0;
  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={labelClass}>Unit cost ($)</label><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className={inputClass} /></div>
        <div><label className={labelClass}>Markup (%)</label><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className={inputClass} /></div>
      </div>
      <StatGrid stats={[
        { label: 'Selling price', value: fmtMoney(price), accent: true },
        { label: 'Gross profit', value: fmtMoney(profit) },
        { label: 'Equivalent gross margin', value: `${margin.toFixed(2)}%` },
      ]} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. GENERATORS & UTILITIES (11)
// ---------------------------------------------------------------------------

const FIRST_NAMES = ['Alex', 'Maya', 'Sam', 'Noor', 'Liam', 'Elena', 'Omar', 'Sofia', 'Noah', 'Hana', 'David', 'Lina'];
const LAST_NAMES = ['Rivera', 'Hassan', 'Patel', 'Kim', 'Novak', 'Bennett', 'Farid', 'Silva', 'Brooks', 'Nassar', 'Chen', 'Moreau'];
const CITIES = ['Riverdale', 'Harborview', 'Oakridge', 'Clearwater', 'Northport', 'Maplewood'];

function BarcodeLabelGeneratorTool() {
  const [sku, setSku] = useState('TL-842109');
  const [title, setTitle] = useState('Sample Product');
  const [price, setPrice] = useState('$19.99');
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !sku.trim()) return;
    try {
      JsBarcode(svgRef.current, sku.trim(), { format: 'CODE128', height: 55, width: 2, displayValue: true, background: '#ffffff', lineColor: '#202321', margin: 8 });
    } catch { /* ignore */ }
  }, [sku]);

  const downloadLabelPng = async () => {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
    let canvas: HTMLCanvasElement | null = null;
    try {
      const img = await loadImageElement(url);
      canvas = document.createElement('canvas');
      canvas.width = Math.max(420, img.naturalWidth + 60);
      canvas.height = img.naturalHeight + 110;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#d8d4c9';
      ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
      ctx.fillStyle = '#202321';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(title, 24, 38);
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(price, canvas.width - 24, 38);
      ctx.drawImage(img, (canvas.width - img.naturalWidth) / 2, 62);
      const { blob } = await canvasToBlobSafe(canvas, 'image/png');
      downloadBlob(blob, `label-${sku.replace(/[^a-z0-9]/gi, '-')}.png`);
    } finally {
      URL.revokeObjectURL(url);
      releaseCanvas(canvas);
    }
  };

  return (
    <div className={`${panelClass} space-y-5`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className={labelClass}>Product title</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>SKU / barcode value</label><input value={sku} onChange={(e) => setSku(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div><label className={labelClass}>Price label</label><input value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} /></div>
      </div>
      <div className="mx-auto max-w-md rounded-xl border border-stone-line bg-white p-5 text-ink">
        <div className="mb-3 flex items-center justify-between"><span className="font-display text-base font-bold">{title}</span><span className="font-mono text-base font-bold">{price}</span></div>
        <div className="flex justify-center"><svg ref={svgRef} /></div>
      </div>
      <button type="button" onClick={downloadLabelPng} className={accentBtnClass}><Download className="h-4 w-4" /> Download printable label (.png)</button>
    </div>
  );
}

const CHECKLIST_TEMPLATES: Record<string, string[]> = {
  launch: ['Verify mobile layout at 320px', 'Check page title & meta description', 'Validate sitemap.xml & robots.txt', 'Test dark mode contrast', 'Confirm zero console errors'],
  qa: ['Test empty/invalid inputs', 'Check keyboard navigation', 'Verify file download filenames', 'Test Safari / Firefox / Chrome'],
  travel: ['Passport & ID', 'Chargers & power bank', 'Travel insurance docs', 'Medications', 'Local offline maps'],
  meeting: ['Share agenda 24h ahead', 'Confirm attendees & duration', 'Assign note taker', 'Capture action items & owners'],
};

export function GeneratorsToolRouter({ toolId }: { toolId: string }) {
  const [count, setCount] = useState(5);
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(1000);
  const [template, setTemplate] = useState('launch');
  const [seed, setSeed] = useState(0);
  const [title, setTitle] = useState('My Web Page');
  const [includeOg, setIncludeOg] = useState(true);
  const [includeMotion, setIncludeMotion] = useState(true);

  const generated = useMemo(() => {
    const n = Math.max(1, Math.min(50, count));
    const pick = <T,>(arr: T[]) => arr[cryptoRandomInt(0, arr.length - 1)];
    const mkRecords = () =>
      Array.from({ length: n }, (_, i) => {
        const fn = pick(FIRST_NAMES);
        const ln = pick(LAST_NAMES);
        return {
          id: i + 1,
          name: `${fn} ${ln}`,
          email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i + 1}@example.com`,
          city: pick(CITIES),
          address: `${cryptoRandomInt(10, 999)} Example Street, ${pick(CITIES)} 0000${cryptoRandomInt(1, 9)}`,
        };
      });
    void seed;
    switch (toolId) {
      case 'random-number-generator':
        return Array.from({ length: n }, () => String(cryptoRandomInt(min, max))).join('\n');
      case 'random-name-generator':
        return Array.from({ length: n }, () => `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`).join('\n');
      case 'test-email-generator':
        return mkRecords().map((r) => r.email).join('\n');
      case 'fake-address-generator':
        return mkRecords().map((r) => `${r.name} — ${r.address} (fictional)`).join('\n');
      case 'dummy-data-generator':
      case 'sample-json-generator':
        return JSON.stringify(mkRecords(), null, 2);
      case 'sample-csv-generator': {
        const recs = mkRecords();
        return ['id,name,email,city,address', ...recs.map((r) => toCsvLine([r.id, r.name, r.email, r.city, r.address]))].join('\n');
      }
      case 'checklist-generator':
        return (CHECKLIST_TEMPLATES[template] ?? CHECKLIST_TEMPLATES.launch).map((x) => `- [ ] ${x}`).join('\n');
      case 'html-boilerplate-generator':
        return `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${escapeXml(title)}</title>\n  <meta name="description" content="Page description here." />${
          includeOg ? `\n  <meta property="og:title" content="${escapeXml(title)}" />\n  <meta property="og:type" content="website" />` : ''
        }\n</head>\n<body>\n  <main>\n    <h1>${escapeXml(title)}</h1>\n  </main>\n</body>\n</html>`;
      case 'css-reset-generator':
        return `*, *::before, *::after { box-sizing: border-box; }\nhtml { -webkit-text-size-adjust: 100%; }\nbody { margin: 0; line-height: 1.5; font-family: system-ui, sans-serif; }\nimg, picture, video, canvas, svg { display: block; max-width: 100%; }\ninput, button, textarea, select { font: inherit; }${
          includeMotion ? `\n@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }\n}` : ''
        }`;
      default:
        return '';
    }
  }, [toolId, count, min, max, template, seed, title, includeOg, includeMotion]);

  if (toolId === 'barcode-label-generator') return <BarcodeLabelGeneratorTool />;

  const ext = toolId.includes('json') || toolId === 'dummy-data-generator'
    ? 'json'
    : toolId.includes('csv')
    ? 'csv'
    : toolId.includes('html')
    ? 'html'
    : toolId.includes('css')
    ? 'css'
    : toolId.includes('checklist')
    ? 'md'
    : 'txt';

  return (
    <div className={`${panelClass} space-y-4`}>
      {toolId === 'random-number-generator' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Min</label><input type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Max</label><input type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Count</label><input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className={inputClass} /></div>
        </div>
      )}
      {['random-name-generator', 'test-email-generator', 'fake-address-generator', 'dummy-data-generator', 'sample-json-generator', 'sample-csv-generator'].includes(toolId) && (
        <div className="max-w-xs"><label className={labelClass}>How many fictional records (1–50)</label><input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className={inputClass} /></div>
      )}
      {toolId === 'checklist-generator' && (
        <div className="max-w-xs"><label className={labelClass}>Checklist template</label><select value={template} onChange={(e) => setTemplate(e.target.value)} className={inputClass}><option value="launch">Website Launch</option><option value="qa">Software QA</option><option value="travel">Travel Packing</option><option value="meeting">Meeting Prep</option></select></div>
      )}
      {toolId === 'html-boilerplate-generator' && (
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[220px] flex-1"><label className={labelClass}>Document title</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={includeOg} onChange={(e) => setIncludeOg(e.target.checked)} className="h-4 w-4 accent-vermilion" /> Include Open Graph tags</label>
        </div>
      )}
      {toolId === 'css-reset-generator' && (
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeMotion} onChange={(e) => setIncludeMotion(e.target.checked)} className="h-4 w-4 accent-vermilion" /> Include prefers-reduced-motion rule</label>
      )}

      {['dummy-data-generator', 'test-email-generator', 'fake-address-generator', 'random-name-generator'].includes(toolId) && (
        <InlineAlert tone="info">All generated names, emails (@example.com per RFC 2606), and street addresses are strictly fictional placeholders for testing.</InlineAlert>
      )}

      <pre className="max-h-96 overflow-auto rounded-lg border border-stone-line bg-ivory p-4 font-mono text-xs dark:border-night-line dark:bg-night-raised">{generated}</pre>
      <div className="flex flex-wrap gap-2">
        {!['checklist-generator', 'html-boilerplate-generator', 'css-reset-generator'].includes(toolId) && (
          <button type="button" onClick={() => setSeed((s) => s + 1)} className={secondaryBtnClass}><Shuffle className="h-4 w-4" /> Regenerate</button>
        )}
        <CopyBtn text={generated} />
        <button type="button" onClick={() => downloadText(generated, `${toolId}.${ext}`)} className={accentBtnClass}><Download className="h-4 w-4" /> Download .{ext}</button>
      </div>
    </div>
  );
}
