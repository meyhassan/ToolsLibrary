import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  InlineAlert,
  accentBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/ToolUI';
import { copyToClipboard, downloadText } from '../../lib/fileUtils';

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
    // ignore storage errors
  }
}

const escAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function StatRow({ items }: { items: { label: string; value: string; accent?: boolean }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="rounded-lg border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised">
          <p className="text-xs text-muted">{it.label}</p>
          <p className={`mt-1 font-mono text-xl font-bold tabular-nums ${it.accent ? 'text-vermilion' : 'text-ink dark:text-stone-100'}`}>
            {it.value}
          </p>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. SEO TOOLS (15)
// ---------------------------------------------------------------------------

export function SeoToolRouter({ toolId }: { toolId: string }) {
  const [title, setTitle] = useState('ToolsLibrary — Free Open-Source Browser Tools');
  const [desc, setDesc] = useState('Fast, privacy-first browser utilities for PDF, Office, image, text, audio, video, and developer workflows with zero uploads.');
  const [url, setUrl] = useState('https://example.org/tools/pdf-merger');
  const [img, setImg] = useState('https://example.org/og-cover.png');
  const [keyword, setKeyword] = useState('open-source PDF merger');
  const [body, setBody] = useState('<h1>Main Heading</h1>\n<h2>Overview</h2>\n<p>Free browser tools help teams work privately and quickly.</p>\n<h4>Skipped Heading Example</h4>');
  const [sitemapUrls, setSitemapUrls] = useState('https://example.org/\nhttps://example.org/tools\nhttps://example.org/guides');
  const [disallow, setDisallow] = useState('/admin/\n/private/');
  const [schemaType, setSchemaType] = useState<'Article' | 'Organization' | 'Product' | 'FAQPage' | 'BreadcrumbList'>('Article');
  const [utmSource, setUtmSource] = useState('newsletter');
  const [utmMedium, setUtmMedium] = useState('email');
  const [utmCampaign, setUtmCampaign] = useState('launch');
  const [utmTerm, setUtmTerm] = useState('');
  const [utmContent, setUtmContent] = useState('');
  const [hreflangLines, setHreflangLines] = useState('en=https://example.org/en/\nar=https://example.org/ar/\nfr=https://example.org/fr/');
  const [linksPlan, setLinksPlan] = useState<{ id: string; source: string; anchor: string; target: string }[]>(() =>
    loadStored('tl_internal_links_v1', [{ id: '1', source: '/guides/pdf-privacy', anchor: 'merge PDFs locally', target: '/tools/merge-pdf' }])
  );
  const [lpSrc, setLpSrc] = useState('');
  const [lpAnc, setLpAnc] = useState('');
  const [lpTgt, setLpTgt] = useState('');
  useEffect(() => saveStored('tl_internal_links_v1', linksPlan), [linksPlan]);

  if (toolId === 'seo-title-generator') {
    const kw = keyword.trim() || 'your topic';
    const ideas = [
      `${kw}: Complete Free Guide (2026)`,
      `How to Use ${kw} — Fast & Private`,
      `${kw} Explained: Steps, Tips & Examples`,
      `Free ${kw} — No Sign-Up Required`,
      `Best Practices for ${kw} in the Browser`,
      `${kw}: Common Questions Answered`,
    ];
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Uses transparent copywriting templates locally — no paid AI APIs.</InlineAlert>
        <div><label className={labelClass}>Primary topic / keyword</label><input value={keyword} onChange={(e) => setKeyword(e.target.value)} className={inputClass} /></div>
        <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {ideas.map((t) => (
            <div key={t} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
              <span>{t} <span className="font-mono text-xs text-muted">({t.length} chars)</span></span>
              <CopyBtn text={t} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (toolId === 'meta-description-generator') {
    const kw = keyword.trim() || 'your tool';
    const templates = [
      `Discover how to get the most out of ${kw}. Free step-by-step instructions, practical examples, and zero sign-up required.`,
      `Need ${kw}? Follow our clear, privacy-first guide with supported formats, tips, and instant browser-based workflow.`,
      `Learn everything about ${kw} in minutes. Built on open standards with transparent limitations and reliable results.`,
    ];
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Template-based meta description builder (deterministic, no LLM).</InlineAlert>
        <div><label className={labelClass}>Topic or tool name</label><input value={keyword} onChange={(e) => setKeyword(e.target.value)} className={inputClass} /></div>
        <div className="space-y-3">
          {templates.map((d) => (
            <div key={d} className="rounded-lg border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised">
              <p className="text-sm">{d}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-mono text-xs text-muted">{d.length} / 160 chars</span>
                <CopyBtn text={d} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (toolId === 'serp-snippet-preview') {
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Title ({title.length}/60 ideal)</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Page URL</label><input value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} /></div>
        </div>
        <div><label className={labelClass}>Meta description ({desc.length}/160 ideal)</label><textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className={inputClass} /></div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-stone-line bg-white p-5 text-left text-ink shadow-sm">
            <p className="mb-2 text-[11px] font-semibold uppercase text-muted">Desktop Preview</p>
            <p className="truncate text-xs text-emerald-800">{url}</p>
            <p className="mt-1 truncate text-lg font-medium text-blue-800">{title.slice(0, 62)}</p>
            <p className="mt-1 line-clamp-2 text-sm text-stone-700">{desc.slice(0, 160)}</p>
          </div>
          <div className="mx-auto w-full max-w-[340px] rounded-xl border border-stone-line bg-white p-4 text-left text-ink shadow-sm">
            <p className="mb-2 text-[11px] font-semibold uppercase text-muted">Mobile Preview</p>
            <p className="truncate text-xs text-emerald-800">{url}</p>
            <p className="mt-1 line-clamp-2 text-base font-medium text-blue-800">{title.slice(0, 60)}</p>
            <p className="mt-1 line-clamp-3 text-xs text-stone-700">{desc.slice(0, 120)}</p>
          </div>
        </div>
      </div>
    );
  }

  if (toolId === 'keyword-density-checker') {
    const words = body.replace(/<[^>]+>/g, ' ').toLowerCase().match(/[a-z0-9]{2,}/g) ?? [];
    const counts = new Map<string, number>();
    words.forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1));
    const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 15);
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Paste text or article ({words.length} words analyzed)</label>
        <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} className={inputClass} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-stone-line text-xs text-muted dark:border-night-line"><th className="py-2 pr-4">Term</th><th className="py-2 pr-4">Count</th><th className="py-2">Density</th></tr></thead>
            <tbody className="divide-y divide-stone-soft dark:divide-night-line">
              {top.map(([w, n]) => (
                <tr key={w}><td className="py-2 pr-4 font-mono">{w}</td><td className="py-2 pr-4 font-mono tabular-nums">{n}</td><td className="py-2 font-mono tabular-nums">{words.length ? ((n / words.length) * 100).toFixed(2) : 0}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (toolId === 'heading-structure-analyzer') {
    const headings = Array.from(new DOMParser().parseFromString(body, 'text/html').querySelectorAll('h1,h2,h3,h4,h5,h6')).map((el) => ({
      level: Number(el.tagName[1]),
      text: (el.textContent ?? '').trim(),
    }));
    const h1Count = headings.filter((h) => h.level === 1).length;
    const warnings: string[] = [];
    if (h1Count === 0) warnings.push('Missing H1 heading.');
    if (h1Count > 1) warnings.push(`Found ${h1Count} H1 headings (usually aim for 1 primary H1).`);
    for (let i = 1; i < headings.length; i++) {
      if (headings[i].level > headings[i - 1].level + 1) {
        warnings.push(`Skipped level from H${headings[i - 1].level} to H${headings[i].level} ("${headings[i].text}").`);
      }
    }
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Paste HTML snippet</label>
        <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} className={`${inputClass} font-mono text-xs`} />
        {warnings.length > 0 ? <InlineAlert tone="error">{warnings.join(' ')}</InlineAlert> : <InlineAlert tone="success">Heading hierarchy looks clean with zero skipped levels.</InlineAlert>}
        <div className="space-y-1.5">
          {headings.map((h, i) => (
            <div key={i} className="rounded border border-stone-soft px-3 py-1.5 text-sm dark:border-night-line" style={{ marginLeft: `${(h.level - 1) * 16}px` }}>
              <span className="mr-2 font-mono text-xs font-bold text-vermilion">H{h.level}</span>{h.text}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (toolId === 'internal-link-planner') {
    const csv = ['source,anchor,target', ...linksPlan.map((l) => `"${l.source}","${l.anchor}","${l.target}"`)].join('\n');
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-2 sm:grid-cols-4">
          <input value={lpSrc} onChange={(e) => setLpSrc(e.target.value)} placeholder="Source path" className={inputClass} />
          <input value={lpAnc} onChange={(e) => setLpAnc(e.target.value)} placeholder="Anchor text" className={inputClass} />
          <input value={lpTgt} onChange={(e) => setLpTgt(e.target.value)} placeholder="Target path" className={inputClass} />
          <button type="button" onClick={() => { if (!lpSrc.trim() || !lpTgt.trim()) return; setLinksPlan((p) => [...p, { id: String(Date.now()), source: lpSrc.trim(), anchor: lpAnc.trim(), target: lpTgt.trim() }]); setLpSrc(''); setLpAnc(''); setLpTgt(''); }} className={accentBtnClass}><Plus className="h-4 w-4" /> Add</button>
        </div>
        <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {linksPlan.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs font-mono">
              <span>{l.source} → <strong>{l.anchor}</strong> → {l.target}</span>
              <button type="button" onClick={() => setLinksPlan((p) => p.filter((x) => x.id !== l.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => downloadText(csv, 'internal-links.csv', 'text/csv')} className={primaryBtnClass}><Download className="h-4 w-4" /> Export CSV</button>
      </div>
    );
  }

  let output = '';
  let ext = 'html';
  if (toolId === 'robots-txt-generator') {
    ext = 'txt';
    output = `User-agent: *\nAllow: /\n${disallow.split('\n').map((s) => s.trim()).filter(Boolean).map((d) => `Disallow: ${d}`).join('\n')}\n\nSitemap: ${url.replace(/\/$/, '')}/sitemap.xml`;
  } else if (toolId === 'xml-sitemap-generator') {
    ext = 'xml';
    const today = new Date().toISOString().slice(0, 10);
    const urls = sitemapUrls.split('\n').map((s) => s.trim()).filter(Boolean);
    output = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${escAttr(u)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join('\n')}\n</urlset>`;
  } else if (toolId === 'schema-markup-generator') {
    ext = 'json';
    const obj: Record<string, unknown> = { '@context': 'https://schema.org', '@type': schemaType };
    if (schemaType === 'Article') Object.assign(obj, { headline: title, description: desc, url });
    if (schemaType === 'Organization') Object.assign(obj, { name: title, url, description: desc });
    if (schemaType === 'Product') Object.assign(obj, { name: title, description: desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } });
    if (schemaType === 'FAQPage') Object.assign(obj, { mainEntity: [{ '@type': 'Question', name: 'Question here?', acceptedAnswer: { '@type': 'Answer', text: 'Visible answer text.' } }] });
    if (schemaType === 'BreadcrumbList') Object.assign(obj, { itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: url }] });
    output = `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n</script>`;
  } else if (toolId === 'open-graph-generator') {
    output = `<meta property="og:title" content="${escAttr(title)}" />\n<meta property="og:description" content="${escAttr(desc)}" />\n<meta property="og:url" content="${escAttr(url)}" />\n<meta property="og:image" content="${escAttr(img)}" />\n<meta property="og:type" content="website" />`;
  } else if (toolId === 'twitter-card-generator') {
    output = `<meta name="twitter:card" content="summary_large_image" />\n<meta name="twitter:title" content="${escAttr(title)}" />\n<meta name="twitter:description" content="${escAttr(desc)}" />\n<meta name="twitter:image" content="${escAttr(img)}" />`;
  } else if (toolId === 'canonical-url-generator') {
    const clean = url.trim().split('#')[0];
    output = `<link rel="canonical" href="${escAttr(clean)}" />`;
  } else if (toolId === 'hreflang-generator') {
    output = hreflangLines
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.includes('='))
      .map((l) => {
        const [lang, href] = l.split('=');
        return `<link rel="alternate" hreflang="${escAttr(lang.trim())}" href="${escAttr(href.trim())}" />`;
      })
      .join('\n');
  } else if (toolId === 'utm-url-builder') {
    ext = 'txt';
    try {
      const u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
      if (utmSource) u.searchParams.set('utm_source', utmSource);
      if (utmMedium) u.searchParams.set('utm_medium', utmMedium);
      if (utmCampaign) u.searchParams.set('utm_campaign', utmCampaign);
      if (utmTerm) u.searchParams.set('utm_term', utmTerm);
      if (utmContent) u.searchParams.set('utm_content', utmContent);
      output = u.toString();
    } catch {
      output = 'Enter a valid base URL.';
    }
  } else {
    output = `<title>${escAttr(title)}</title>\n<meta name="description" content="${escAttr(desc)}" />\n<meta name="robots" content="index, follow" />\n<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n<link rel="canonical" href="${escAttr(url)}" />`;
  }

  return (
    <div className={`${panelClass} space-y-4`}>
      {['meta-tags-generator', 'open-graph-generator', 'twitter-card-generator', 'schema-markup-generator'].includes(toolId) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Title / Name</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Canonical URL</label><input value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} /></div>
          <div className="sm:col-span-2"><label className={labelClass}>Description</label><textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className={inputClass} /></div>
          {(toolId === 'open-graph-generator' || toolId === 'twitter-card-generator') && (
            <div className="sm:col-span-2"><label className={labelClass}>Image URL</label><input value={img} onChange={(e) => setImg(e.target.value)} className={inputClass} /></div>
          )}
          {toolId === 'schema-markup-generator' && (
            <div><label className={labelClass}>Schema.org Type</label><select value={schemaType} onChange={(e) => setSchemaType(e.target.value as typeof schemaType)} className={inputClass}><option>Article</option><option>Organization</option><option>Product</option><option>FAQPage</option><option>BreadcrumbList</option></select></div>
          )}
        </div>
      )}
      {toolId === 'canonical-url-generator' && (
        <div><label className={labelClass}>Page URL</label><input value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} /></div>
      )}
      {toolId === 'robots-txt-generator' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Site root URL</label><input value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Disallow paths (one per line)</label><textarea rows={3} value={disallow} onChange={(e) => setDisallow(e.target.value)} className={`${inputClass} font-mono text-xs`} /></div>
        </div>
      )}
      {toolId === 'xml-sitemap-generator' && (
        <div><label className={labelClass}>URLs (one per line)</label><textarea rows={5} value={sitemapUrls} onChange={(e) => setSitemapUrls(e.target.value)} className={`${inputClass} font-mono text-xs`} /></div>
      )}
      {toolId === 'hreflang-generator' && (
        <div><label className={labelClass}>Language=URL pairs (one per line)</label><textarea rows={4} value={hreflangLines} onChange={(e) => setHreflangLines(e.target.value)} className={`${inputClass} font-mono text-xs`} /></div>
      )}
      {toolId === 'utm-url-builder' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3"><label className={labelClass}>Base URL</label><input value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>utm_source</label><input value={utmSource} onChange={(e) => setUtmSource(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>utm_medium</label><input value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>utm_campaign</label><input value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>utm_term (opt)</label><input value={utmTerm} onChange={(e) => setUtmTerm(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>utm_content (opt)</label><input value={utmContent} onChange={(e) => setUtmContent(e.target.value)} className={inputClass} /></div>
        </div>
      )}
      <pre className="overflow-x-auto rounded-lg border border-stone-line bg-ivory p-4 font-mono text-xs dark:border-night-line dark:bg-night-raised">{output}</pre>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={output} />
        <button type="button" onClick={() => downloadText(output, `${toolId}.${ext}`)} className={accentBtnClass}><Download className="h-4 w-4" /> Download .{ext}</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. WEB & NETWORK TOOLS (12 — strictly offline RFC math & references)
// ---------------------------------------------------------------------------

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const v = Number(p);
    if (v < 0 || v > 255) return null;
    num = (num << 8) | v;
  }
  return num >>> 0;
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function expandIpv6(addr: string): string | null {
  const clean = addr.trim().toLowerCase();
  if (!clean.includes(':')) return null;
  const parts = clean.split('::');
  if (parts.length > 2) return null;
  const left = parts[0] ? parts[0].split(':') : [];
  const right = parts[1] ? parts[1].split(':') : [];
  if (parts.length === 1 && left.length !== 8) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const full = [...left, ...Array(parts.length === 2 ? missing : 0).fill('0'), ...right];
  if (full.length !== 8 || full.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return full.map((g) => g.padStart(4, '0')).join(':');
}

function compressIpv6(expanded: string): string {
  const groups = expanded.split(':').map((g) => g.replace(/^0+/, '') || '0');
  let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
  groups.forEach((g, i) => {
    if (g === '0') {
      if (curStart === -1) { curStart = i; curLen = 1; } else curLen++;
      if (curLen > bestLen) { bestStart = curStart; bestLen = curLen; }
    } else { curStart = -1; curLen = 0; }
  });
  if (bestLen < 2) return groups.join(':');
  return [...groups.slice(0, bestStart), '', ...groups.slice(bestStart + bestLen)].join(':').replace(/^:$/, '::').replace(/^:([0-9a-f])/, '::$1').replace(/([0-9a-f]):$/, '$1::');
}

const DNS_RECORDS = [
  ['A', 'Maps a hostname to a 32-bit IPv4 address (e.g., 192.0.2.10).'],
  ['AAAA', 'Maps a hostname to a 128-bit IPv6 address (e.g., 2001:db8::1).'],
  ['CNAME', 'Aliases one domain name to another canonical domain name.'],
  ['MX', 'Directs incoming email to mail servers with priority values.'],
  ['TXT', 'Stores arbitrary text (used for SPF, DKIM, DMARC, domain verification).'],
  ['SPF', 'TXT record specifying authorized mail-sending IP addresses/hosts.'],
  ['DKIM', 'TXT record containing the public cryptographic key for email signatures.'],
  ['DMARC', 'TXT policy record instructing receivers how to handle failed SPF/DKIM.'],
  ['NS', 'Delegates a DNS zone to authoritative name servers.'],
  ['SRV', 'Defines host and port locations for specific services.'],
  ['CAA', 'Restricts which Certificate Authorities may issue TLS certificates.'],
];

const HTTP_CODES = [
  ['200', 'OK — Request succeeded normally.'],
  ['201', 'Created — New resource created (common on POST).'],
  ['204', 'No Content — Succeeded with empty response body.'],
  ['301', 'Moved Permanently — Permanent redirect; cacheable.'],
  ['302', 'Found — Temporary redirect.'],
  ['304', 'Not Modified — Cached copy is still fresh.'],
  ['400', 'Bad Request — Malformed syntax or invalid input.'],
  ['401', 'Unauthorized — Authentication required or invalid.'],
  ['403', 'Forbidden — Authenticated or not, access denied.'],
  ['404', 'Not Found — Resource does not exist at this URL.'],
  ['429', 'Too Many Requests — Rate limit exceeded.'],
  ['500', 'Internal Server Error — Unexpected server failure.'],
  ['502', 'Bad Gateway — Invalid response from upstream server.'],
  ['503', 'Service Unavailable — Temporary overload or maintenance.'],
  ['504', 'Gateway Timeout — Upstream server timed out.'],
];

const MIME_LIST = [
  ['.html', 'text/html'], ['.css', 'text/css'], ['.js', 'application/javascript'],
  ['.json', 'application/json'], ['.xml', 'application/xml'], ['.csv', 'text/csv'],
  ['.pdf', 'application/pdf'], ['.zip', 'application/zip'], ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'], ['.webp', 'image/webp'], ['.svg', 'image/svg+xml'],
  ['.mp4', 'video/mp4'], ['.webm', 'video/webm'], ['.mp3', 'audio/mpeg'],
  ['.wav', 'audio/wav'], ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  ['.woff2', 'font/woff2'],
];

const PORTS = [
  ['22', 'TCP', 'SSH — Encrypted remote shell'],
  ['25', 'TCP', 'SMTP — Outgoing mail transfer'],
  ['53', 'TCP/UDP', 'DNS — Domain name resolution'],
  ['80', 'TCP', 'HTTP — Unencrypted web traffic'],
  ['443', 'TCP/UDP', 'HTTPS / QUIC — Encrypted web traffic'],
  ['587', 'TCP', 'SMTP Submission — Authenticated email'],
  ['993', 'TCP', 'IMAPS — Encrypted mail retrieval'],
  ['3306', 'TCP', 'MySQL database'],
  ['5432', 'TCP', 'PostgreSQL database'],
  ['6379', 'TCP', 'Redis in-memory store'],
  ['8080', 'TCP', 'Alternate HTTP / dev proxy'],
];

export function NetworkToolRouter({ toolId }: { toolId: string }) {
  const [ipInput, setIpInput] = useState('192.168.1.42');
  const [cidr, setCidr] = useState(24);
  const [v6, setV6] = useState('2001:0db8:0000:0000:0000:0000:0000:0001');
  const [urlStr, setUrlStr] = useState('https://example.org:8443/tools/search?q=pdf&sort=asc#results');
  const [ua, setUa] = useState(typeof navigator !== 'undefined' ? navigator.userAgent : 'Mozilla/5.0');
  const [q, setQ] = useState('');
  const [hsts, setHsts] = useState(true);
  const [xfo, setXfo] = useState(true);
  const [nosniff, setNosniff] = useState(true);

  if (toolId === 'ipv4-subnet-calculator' || toolId === 'cidr-calculator' || toolId === 'network-range-calculator') {
    const ipInt = ipToInt(ipInput);
    const pfx = Math.max(0, Math.min(32, cidr));
    const mask = pfx === 0 ? 0 : (0xffffffff << (32 - pfx)) >>> 0;
    const wild = (~mask) >>> 0;
    const net = ipInt !== null ? (ipInt & mask) >>> 0 : 0;
    const bcast = (net | wild) >>> 0;
    const total = Math.pow(2, 32 - pfx);
    const usable = pfx >= 31 ? total : Math.max(0, total - 2);
    return (
      <div className={`${panelClass} space-y-5`}>
        <InlineAlert tone="info">Runs 100% offline using standard IPv4 CIDR bitwise math.</InlineAlert>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>IPv4 address</label><input value={ipInput} onChange={(e) => setIpInput(e.target.value)} className={`${inputClass} font-mono`} /></div>
          <div><label className={labelClass}>CIDR prefix (/{pfx})</label><input type="range" min={0} max={32} value={pfx} onChange={(e) => setCidr(Number(e.target.value))} className="mt-2.5 w-full accent-vermilion" /></div>
        </div>
        {ipInt === null ? <InlineAlert tone="error">Enter a valid IPv4 address (e.g. 192.168.1.10).</InlineAlert> : (
          <StatRow items={[
            { label: 'Network address', value: `${intToIp(net)}/${pfx}`, accent: true },
            { label: 'Broadcast address', value: intToIp(bcast) },
            { label: 'Subnet mask', value: intToIp(mask) },
            { label: 'Wildcard mask', value: intToIp(wild) },
            { label: 'First usable host', value: pfx >= 31 ? intToIp(net) : intToIp((net + 1) >>> 0) },
            { label: 'Last usable host', value: pfx >= 31 ? intToIp(bcast) : intToIp((bcast - 1) >>> 0) },
            { label: 'Total addresses', value: total.toLocaleString() },
            { label: 'Usable hosts', value: usable.toLocaleString() },
          ]} />
        )}
      </div>
    );
  }

  if (toolId === 'ip-info-viewer') {
    const intVal = ipToInt(ipInput);
    let info = '';
    if (intVal !== null) {
      const a = (intVal >>> 24) & 255;
      const b = (intVal >>> 16) & 255;
      if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) info = 'Private network address (RFC 1918)';
      else if (a === 127) info = 'Loopback address (localhost)';
      else if (a === 169 && b === 254) info = 'Link-local address (APIPA)';
      else if (a >= 224 && a <= 239) info = 'Multicast range';
      else if (a === 192 && b === 0) info = 'Documentation / TEST-NET range';
      else info = 'Public unicast IPv4 range';
    } else if (expandIpv6(ipInput)) {
      const exp = expandIpv6(ipInput)!;
      if (exp === '0000:0000:0000:0000:0000:0000:0000:0001') info = 'IPv6 Loopback (::1)';
      else if (exp.startsWith('fe80:')) info = 'IPv6 Link-local address';
      else if (exp.startsWith('fc') || exp.startsWith('fd')) info = 'IPv6 Unique Local private address (ULA)';
      else info = 'IPv6 Address (expanded: ' + exp + ')';
    }
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Offline classification only — ToolsLibrary performs NO live WHOIS, GeoIP, or ISP lookups.</InlineAlert>
        <div><label className={labelClass}>Enter any IPv4 or IPv6 address</label><input value={ipInput} onChange={(e) => setIpInput(e.target.value)} className={`${inputClass} font-mono`} /></div>
        {info ? <div className="rounded-lg border border-stone-line bg-ivory p-4 font-medium dark:border-night-line dark:bg-night-raised">{info}</div> : <InlineAlert tone="error">Unrecognized IPv4 or IPv6 address.</InlineAlert>}
      </div>
    );
  }

  if (toolId === 'ipv6-formatter') {
    const expanded = expandIpv6(v6);
    const compressed = expanded ? compressIpv6(expanded) : null;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div><label className={labelClass}>IPv6 address</label><input value={v6} onChange={(e) => setV6(e.target.value)} className={`${inputClass} font-mono`} /></div>
        {expanded ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-line p-3 dark:border-night-line"><code className="font-mono text-sm">Expanded: {expanded}</code><CopyBtn text={expanded} /></div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-line p-3 dark:border-night-line"><code className="font-mono text-sm">Compressed: {compressed}</code><CopyBtn text={compressed ?? ''} /></div>
          </div>
        ) : <InlineAlert tone="error">Invalid IPv6 address syntax.</InlineAlert>}
      </div>
    );
  }

  if (toolId === 'url-parser') {
    let parsed: URL | null = null;
    try { parsed = new URL(urlStr); } catch { /* invalid */ }
    return (
      <div className={`${panelClass} space-y-4`}>
        <div><label className={labelClass}>URL to inspect</label><input value={urlStr} onChange={(e) => setUrlStr(e.target.value)} className={`${inputClass} font-mono text-xs`} /></div>
        {parsed ? (
          <div className="divide-y divide-stone-soft rounded-lg border border-stone-line text-sm dark:divide-night-line dark:border-night-line">
            {[['Protocol', parsed.protocol], ['Host', parsed.hostname], ['Port', parsed.port || '(default)'], ['Path', parsed.pathname], ['Hash', parsed.hash || '(none)']].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-2"><span className="text-muted">{k}</span><code className="font-mono break-all">{v}</code></div>
            ))}
            {Array.from(parsed.searchParams.entries()).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 bg-ivory/50 px-4 py-2 dark:bg-night-raised/50"><span className="text-olive font-mono text-xs">?{k}</span><code className="font-mono text-xs">{v}</code></div>
            ))}
          </div>
        ) : <InlineAlert tone="error">Include a protocol such as https:// to parse the URL.</InlineAlert>}
      </div>
    );
  }

  if (toolId === 'user-agent-parser') {
    const browser = /Edg\//.test(ua) ? 'Microsoft Edge' : /Chrome\//.test(ua) ? 'Google Chrome / Chromium' : /Firefox\//.test(ua) ? 'Mozilla Firefox' : /Safari\//.test(ua) ? 'Apple Safari' : 'Other';
    const os = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iOS / iPadOS' : /Mac OS X/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /Linux/.test(ua) ? 'Linux' : 'Unknown';
    const device = /Mobile|iPhone|Android.*Mobile/.test(ua) ? 'Mobile' : /iPad|Tablet/.test(ua) ? 'Tablet' : 'Desktop';
    return (
      <div className={`${panelClass} space-y-4`}>
        <div><label className={labelClass}>User-Agent string</label><textarea rows={3} value={ua} onChange={(e) => setUa(e.target.value)} className={`${inputClass} font-mono text-xs`} /></div>
        <StatRow items={[{ label: 'Browser family', value: browser, accent: true }, { label: 'Operating system', value: os }, { label: 'Device class', value: device }]} />
      </div>
    );
  }

  if (toolId === 'http-header-builder') {
    const headers = [
      hsts && 'Strict-Transport-Security: max-age=31536000; includeSubDomains',
      xfo && 'X-Frame-Options: DENY',
      nosniff && 'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      "Content-Security-Policy: default-src 'self'",
    ].filter(Boolean).join('\n');
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={hsts} onChange={(e) => setHsts(e.target.checked)} className="h-4 w-4 accent-vermilion" /> HSTS</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={xfo} onChange={(e) => setXfo(e.target.checked)} className="h-4 w-4 accent-vermilion" /> X-Frame-Options</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={nosniff} onChange={(e) => setNosniff(e.target.checked)} className="h-4 w-4 accent-vermilion" /> X-Content-Type-Options</label>
        </div>
        <pre className="overflow-x-auto rounded-lg border border-stone-line bg-ivory p-4 font-mono text-xs dark:border-night-line dark:bg-night-raised">{headers}</pre>
        <CopyBtn text={headers} label="Copy HTTP headers" />
      </div>
    );
  }

  const rows =
    toolId === 'dns-record-explainer'
      ? DNS_RECORDS
      : toolId === 'http-status-codes'
      ? HTTP_CODES
      : toolId === 'mime-type-lookup'
      ? MIME_LIST
      : PORTS;
  const filtered = rows.filter((r) => r.join(' ').toLowerCase().includes(q.toLowerCase()));
  return (
    <div className={`${panelClass} space-y-4`}>
      <InlineAlert tone="info">Offline static reference table — zero live DNS queries or network scans.</InlineAlert>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reference table..." className={inputClass} />
      <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
        {filtered.map((r, i) => (
          <div key={i} className="flex flex-wrap items-center gap-4 px-4 py-2.5 text-sm">
            <code className="w-20 font-mono font-semibold text-vermilion">{r[0]}</code>
            <span className="flex-1 text-graphite dark:text-stone-300">{r.slice(1).join(' — ')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. EDUCATION TOOLS (11 — safe recursive-descent math parser, no eval!)
// ---------------------------------------------------------------------------

function safeEvalMath(expr: string, degMode: boolean): number {
  const tokens = expr
    .replace(/\s+/g, '')
    .replace(/π|pi/gi, `(${Math.PI})`)
    .replace(/\be\b/g, `(${Math.E})`);
  let pos = 0;

  const peek = () => tokens[pos] ?? '';
  const parseNumber = (): number => {
    const start = pos;
    while (/[\d.]/.test(peek())) pos++;
    if (pos === start) throw new Error('Expected number');
    return parseFloat(tokens.slice(start, pos));
  };
  const parseIdent = (): string => {
    const start = pos;
    while (/[a-z]/i.test(peek())) pos++;
    return tokens.slice(start, pos).toLowerCase();
  };
  const factorial = (n: number): number => {
    if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error('Factorial supports integers 0–170');
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  };
  const parseExpr = (): number => {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = tokens[pos++];
      val = op === '+' ? val + parseTerm() : val - parseTerm();
    }
    return val;
  };
  const parseTerm = (): number => {
    let val = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = tokens[pos++];
      const rhs = parsePower();
      if (op === '*') val *= rhs;
      else if (op === '/') val /= rhs;
      else val %= rhs;
    }
    return val;
  };
  const parsePower = (): number => {
    let val = parseUnary();
    if (peek() === '^') {
      pos++;
      val = Math.pow(val, parsePower());
    }
    return val;
  };
  const parseUnary = (): number => {
    if (peek() === '-') { pos++; return -parseUnary(); }
    if (peek() === '+') { pos++; return parseUnary(); }
    let val = parsePrimary();
    while (peek() === '!') { pos++; val = factorial(val); }
    return val;
  };
  const parsePrimary = (): number => {
    if (peek() === '(') {
      pos++;
      const val = parseExpr();
      if (peek() !== ')') throw new Error('Missing closing parenthesis');
      pos++;
      return val;
    }
    if (/[a-z]/i.test(peek())) {
      const fn = parseIdent();
      if (peek() !== '(') throw new Error(`Expected "(" after ${fn}`);
      pos++;
      const arg = parseExpr();
      if (peek() !== ')') throw new Error('Missing ")"');
      pos++;
      const rad = degMode ? (arg * Math.PI) / 180 : arg;
      if (fn === 'sin') return Math.sin(rad);
      if (fn === 'cos') return Math.cos(rad);
      if (fn === 'tan') return Math.tan(rad);
      if (fn === 'sqrt') return Math.sqrt(arg);
      if (fn === 'abs') return Math.abs(arg);
      if (fn === 'log') return Math.log10(arg);
      if (fn === 'ln') return Math.log(arg);
      throw new Error(`Unknown function: ${fn}`);
    }
    return parseNumber();
  };

  const out = parseExpr();
  if (pos !== tokens.length) throw new Error('Unexpected character near "' + tokens.slice(pos) + '"');
  if (!Number.isFinite(out)) throw new Error('Result is undefined or infinite');
  return out;
}

const MATH_FORMULAS = [
  ['Quadratic Formula', 'x = (-b ± √(b² - 4ac)) / (2a)'],
  ['Pythagorean Theorem', 'a² + b² = c²'],
  ['Circle Area / Circumference', 'A = πr²  ·  C = 2πr'],
  ['Sphere Volume', 'V = (4/3)πr³'],
  ['Slope (two points)', 'm = (y₂ - y₁) / (x₂ - x₁)'],
  ['Standard Deviation', 'σ = √(Σ(xᵢ - μ)² / N)'],
  ['Compound Interest', 'A = P(1 + r/n)^(nt)'],
];

export function EducationToolRouter({ toolId }: { toolId: string }) {
  const [courses, setCourses] = useState([
    { name: 'Mathematics', credits: 4, grade: 4.0 },
    { name: 'Computer Science', credits: 3, grade: 3.7 },
    { name: 'History', credits: 3, grade: 3.3 },
  ]);
  const [curGrade, setCurGrade] = useState(84);
  const [finalWeight, setFinalWeight] = useState(30);
  const [targetGrade, setTargetGrade] = useState(90);
  const [expr, setExpr] = useState('sin(30) + sqrt(144) * 2');
  const [deg, setDeg] = useState(true);
  const [studySec, setStudySec] = useState(45 * 60);
  const [studyRun, setStudyRun] = useState(false);
  const [cards, setCards] = useState<{ id: string; q: string; a: string }[]>(() =>
    loadStored('tl_flashcards_v1', [{ id: '1', q: 'What does HTTP stand for?', a: 'Hypertext Transfer Protocol' }])
  );
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');
  useEffect(() => saveStored('tl_flashcards_v1', cards), [cards]);

  const [citAuthor, setCitAuthor] = useState('Smith, J.');
  const [citYear, setCitYear] = useState('2025');
  const [citTitle, setCitTitle] = useState('Open Standards in Web Engineering');
  const [citSite, setCitSite] = useState('Example Press');
  const [citUrl, setCitUrl] = useState('https://example.org/article');

  const [essay, setEssay] = useState('');
  const [essayGoal, setEssayGoal] = useState(1000);
  const [exams, setExams] = useState<{ id: string; name: string; date: string }[]>(() =>
    loadStored('tl_exams_v1', [])
  );
  const [exName, setExName] = useState('');
  const [exDate, setExDate] = useState('');
  useEffect(() => saveStored('tl_exams_v1', exams), [exams]);

  const [subjects, setSubjects] = useState('Math\nPhysics\nEnglish\nHistory');
  const [progress, setProgress] = useState<{ id: string; title: string; done: boolean }[]>(() =>
    loadStored('tl_learning_v1', [{ id: '1', title: 'Module 1: Foundations', done: true }, { id: '2', title: 'Module 2: Practice Set', done: false }])
  );
  useEffect(() => saveStored('tl_learning_v1', progress), [progress]);

  useEffect(() => {
    if (!studyRun) return;
    const id = window.setInterval(() => setStudySec((s) => (s > 1 ? s - 1 : (setStudyRun(false), 0))), 1000);
    return () => window.clearInterval(id);
  }, [studyRun]);

  if (toolId === 'gpa-calculator') {
    const totalCred = courses.reduce((s, c) => s + (Number(c.credits) || 0), 0);
    const totalPts = courses.reduce((s, c) => s + (Number(c.credits) || 0) * c.grade, 0);
    const gpa = totalCred > 0 ? totalPts / totalCred : 0;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="space-y-2">
          {courses.map((c, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_110px_130px_40px]">
              <input value={c.name} onChange={(e) => setCourses((p) => p.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} className={inputClass} placeholder="Course" />
              <input type="number" min={0} value={c.credits} onChange={(e) => setCourses((p) => p.map((x, j) => j === i ? { ...x, credits: Number(e.target.value) } : x))} className={inputClass} />
              <select value={c.grade} onChange={(e) => setCourses((p) => p.map((x, j) => j === i ? { ...x, grade: Number(e.target.value) } : x))} className={inputClass}>
                <option value={4.0}>A (4.0)</option><option value={3.7}>A- (3.7)</option><option value={3.3}>B+ (3.3)</option><option value={3.0}>B (3.0)</option><option value={2.7}>B- (2.7)</option><option value={2.3}>C+ (2.3)</option><option value={2.0}>C (2.0)</option><option value={1.0}>D (1.0)</option><option value={0}>F (0.0)</option>
              </select>
              <button type="button" onClick={() => setCourses((p) => p.filter((_, j) => j !== i))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4 mx-auto" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setCourses((p) => [...p, { name: 'New Course', credits: 3, grade: 3.0 }])} className={secondaryBtnClass}><Plus className="h-4 w-4" /> Add course</button>
        <StatRow items={[{ label: 'Calculated GPA (4.0)', value: gpa.toFixed(2), accent: true }, { label: 'Total credits', value: String(totalCred) }]} />
      </div>
    );
  }

  if (toolId === 'grade-calculator') {
    const w = finalWeight / 100;
    const needed = w > 0 ? (targetGrade - curGrade * (1 - w)) / w : 0;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Current grade (%)</label><input type="number" value={curGrade} onChange={(e) => setCurGrade(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Final exam weight (%)</label><input type="number" value={finalWeight} onChange={(e) => setFinalWeight(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Target course grade (%)</label><input type="number" value={targetGrade} onChange={(e) => setTargetGrade(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatRow items={[{ label: 'Required final score', value: `${needed.toFixed(1)}%`, accent: true }]} />
      </div>
    );
  }

  if (toolId === 'scientific-calculator') {
    let val = '';
    let err = '';
    try { val = String(Number(safeEvalMath(expr, deg).toPrecision(12))); } catch (e) { err = e instanceof Error ? e.message : 'Invalid expression'; }
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Uses a safe recursive-descent math parser (no JavaScript eval). Supports +, -, *, /, ^, %, !, sin, cos, tan, sqrt, abs, log, ln, pi, e.</InlineAlert>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1"><label className={labelClass}>Expression</label><input value={expr} onChange={(e) => setExpr(e.target.value)} className={`${inputClass} font-mono`} /></div>
          <button type="button" onClick={() => setDeg((d) => !d)} className={secondaryBtnClass}>{deg ? 'Degrees' : 'Radians'}</button>
        </div>
        {err ? <InlineAlert tone="error">{err}</InlineAlert> : <div className="rounded-lg border border-stone-line bg-ivory p-4 font-mono text-3xl font-bold tabular-nums text-vermilion dark:border-night-line dark:bg-night-raised">{val}</div>}
      </div>
    );
  }

  if (toolId === 'study-timer') {
    return (
      <div className={`${panelClass} space-y-5 text-center`}>
        <p className="font-mono text-6xl font-bold tabular-nums">{String(Math.floor(studySec / 60)).padStart(2, '0')}:{String(studySec % 60).padStart(2, '0')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setStudyRun((r) => !r)} className={accentBtnClass}>{studyRun ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {studyRun ? 'Pause' : 'Start'}</button>
          <button type="button" onClick={() => { setStudyRun(false); setStudySec(45 * 60); }} className={secondaryBtnClass}><RotateCcw className="h-4 w-4" /> 45 min</button>
          <button type="button" onClick={() => { setStudyRun(false); setStudySec(10 * 60); }} className={secondaryBtnClass}>10 min break</button>
        </div>
      </div>
    );
  }

  if (toolId === 'flashcard-creator') {
    const active = cards[cardIdx % Math.max(1, cards.length)];
    return (
      <div className={`${panelClass} space-y-5`}>
        {active && (
          <button type="button" onClick={() => setFlipped((f) => !f)} className="flex min-h-[150px] w-full flex-col items-center justify-center rounded-xl border border-stone-line bg-ivory/70 p-6 text-center transition hover:border-vermilion dark:border-night-line dark:bg-night-raised">
            <span className="text-[11px] uppercase text-muted">{flipped ? 'Answer (click to flip)' : 'Question (click to flip)'}</span>
            <p className="mt-2 font-display text-xl font-semibold">{flipped ? active.a : active.q}</p>
          </button>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setFlipped(false); setCardIdx((i) => (i + 1) % Math.max(1, cards.length)); }} className={primaryBtnClass}>Next card ({cards.length})</button>
          <button type="button" onClick={() => downloadText(JSON.stringify(cards, null, 2), 'flashcards.json', 'application/json')} className={secondaryBtnClass}><Download className="h-4 w-4" /> Export JSON</button>
        </div>
        <div className="grid gap-2 border-t border-stone-soft pt-4 sm:grid-cols-[1fr_1fr_auto] dark:border-night-line">
          <input value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="New question" className={inputClass} />
          <input value={newA} onChange={(e) => setNewA(e.target.value)} placeholder="New answer" className={inputClass} />
          <button type="button" onClick={() => { if (!newQ.trim() || !newA.trim()) return; setCards((p) => [...p, { id: String(Date.now()), q: newQ.trim(), a: newA.trim() }]); setNewQ(''); setNewA(''); }} className={accentBtnClass}>Add</button>
        </div>
      </div>
    );
  }

  if (toolId === 'citation-formatter') {
    const apa = `${citAuthor} (${citYear}). ${citTitle}. ${citSite}. ${citUrl}`;
    const mla = `${citAuthor} "${citTitle}." ${citSite}, ${citYear}, ${citUrl}.`;
    const chicago = `${citAuthor} "${citTitle}." ${citSite}, ${citYear}. ${citUrl}.`;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={labelClass}>Author</label><input value={citAuthor} onChange={(e) => setCitAuthor(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Year</label><input value={citYear} onChange={(e) => setCitYear(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Title</label><input value={citTitle} onChange={(e) => setCitTitle(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Publisher / Website</label><input value={citSite} onChange={(e) => setCitSite(e.target.value)} className={inputClass} /></div>
          <div className="sm:col-span-2"><label className={labelClass}>URL</label><input value={citUrl} onChange={(e) => setCitUrl(e.target.value)} className={inputClass} /></div>
        </div>
        {[['APA 7', apa], ['MLA 9', mla], ['Chicago', chicago]].map(([lbl, text]) => (
          <div key={lbl} className="rounded-lg border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised">
            <p className="text-xs font-semibold text-olive">{lbl}</p>
            <p className="mt-1 text-sm">{text}</p>
            <div className="mt-2"><CopyBtn text={text} /></div>
          </div>
        ))}
      </div>
    );
  }

  if (toolId === 'essay-word-counter') {
    const words = essay.trim() ? essay.trim().split(/\s+/).length : 0;
    const paras = essay.trim() ? essay.trim().split(/\n{2,}/).length : 0;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="max-w-xs"><label className={labelClass}>Word goal</label><input type="number" value={essayGoal} onChange={(e) => setEssayGoal(Number(e.target.value))} className={inputClass} /></div>
        <textarea rows={8} value={essay} onChange={(e) => setEssay(e.target.value)} placeholder="Paste your essay..." className={inputClass} />
        <StatRow items={[{ label: 'Words', value: `${words} / ${essayGoal}`, accent: true }, { label: 'Goal progress', value: `${Math.min(100, Math.round((words / Math.max(1, essayGoal)) * 100))}%` }, { label: 'Paragraphs', value: String(paras) }, { label: 'Reading time', value: `${Math.max(1, Math.ceil(words / 220))} min` }]} />
      </div>
    );
  }

  if (toolId === 'exam-countdown') {
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-2 sm:grid-cols-[1fr_170px_auto]">
          <input value={exName} onChange={(e) => setExName(e.target.value)} placeholder="Exam subject" className={inputClass} />
          <input type="date" value={exDate} onChange={(e) => setExDate(e.target.value)} className={inputClass} />
          <button type="button" onClick={() => { if (!exName.trim() || !exDate) return; setExams((p) => [...p, { id: String(Date.now()), name: exName.trim(), date: exDate }]); setExName(''); }} className={accentBtnClass}>Add</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {exams.map((ex) => {
            const days = Math.ceil((new Date(ex.date + 'T00:00:00').getTime() - Date.now()) / 86400000);
            return (
              <div key={ex.id} className="flex items-center justify-between rounded-lg border border-stone-line p-4 dark:border-night-line">
                <div><p className="font-semibold">{ex.name}</p><p className="text-xs text-muted">{ex.date}</p></div>
                <div className="flex items-center gap-3"><span className="font-mono text-xl font-bold text-vermilion">{days >= 0 ? `${days}d` : 'Past'}</span><button type="button" onClick={() => setExams((p) => p.filter((x) => x.id !== ex.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button></div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (toolId === 'study-schedule-generator') {
    const list = subjects.split('\n').map((s) => s.trim()).filter(Boolean);
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Subjects (one per line)</label>
        <textarea rows={4} value={subjects} onChange={(e) => setSubjects(e.target.value)} className={inputClass} />
        <div className="grid gap-2 sm:grid-cols-7">
          {days.map((d, i) => (
            <div key={d} className="rounded-lg border border-stone-line bg-ivory/60 p-3 text-center text-xs dark:border-night-line dark:bg-night-raised">
              <p className="font-semibold text-olive">{d}</p>
              <p className="mt-1 font-medium">{list.length ? list[i % list.length] : 'Rest'}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (toolId === 'math-formula-reference') {
    return (
      <div className={`${panelClass} divide-y divide-stone-soft dark:divide-night-line`}>
        {MATH_FORMULAS.map(([n, f]) => (
          <div key={n} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <span className="font-medium">{n}</span>
            <code className="font-mono text-vermilion">{f}</code>
          </div>
        ))}
      </div>
    );
  }

  // learning-progress-tracker
  const doneCount = progress.filter((x) => x.done).length;
  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="flex gap-2">
        <input value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="Add module or lesson..." className={inputClass} />
        <button type="button" onClick={() => { if (!newQ.trim()) return; setProgress((p) => [...p, { id: String(Date.now()), title: newQ.trim(), done: false }]); setNewQ(''); }} className={accentBtnClass}>Add</button>
      </div>
      <p className="text-xs text-muted">Completed: <strong className="font-mono">{doneCount} / {progress.length}</strong> ({progress.length ? Math.round((doneCount / progress.length) * 100) : 0}%)</p>
      <ul className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
        {progress.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <label className="flex items-center gap-3"><input type="checkbox" checked={x.done} onChange={() => setProgress((p) => p.map((i) => i.id === x.id ? { ...i, done: !i.done } : i))} className="h-4 w-4 accent-vermilion" /><span className={x.done ? 'line-through text-muted' : ''}>{x.title}</span></label>
            <button type="button" onClick={() => setProgress((p) => p.filter((i) => i.id !== x.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. ENGINEERING & CONSTRUCTION TOOLS (20 — non-certified planning disclaimer)
// ---------------------------------------------------------------------------

export function EngineeringToolRouter({ toolId }: { toolId: string }) {
  const [v1, setV1] = useState(10);
  const [v2, setV2] = useState(5);
  const [v3, setV3] = useState(0.15);
  const [v4, setV4] = useState(10);
  const [unitMode, setUnitMode] = useState<'rect' | 'cyl'>('rect');

  const disclaimer = (
    <InlineAlert tone="info">
      <strong>Planning estimate only:</strong> Uses simplified nominal formulas (dry factor 1.54, steel density 7850 kg/m³). Not certified structural or safety-critical engineering design.
    </InlineAlert>
  );

  if (toolId === 'construction-unit-reference') {
    const convs = [
      ['1 m', '3.2808 ft / 39.370 in'],
      ['1 m²', '10.7639 ft² / 1.196 yd²'],
      ['1 m³', '35.3147 ft³ / 1.3079 yd³ / 1000 L'],
      ['1 kg/m³', '0.06243 lb/ft³'],
      ['1 MPa', '145.038 psi / 10 bar'],
      ['1 kN/m²', '20.885 psf'],
      ['1 bag cement (nominal)', '50 kg ≈ 0.035 m³'],
    ];
    return (
      <div className={`${panelClass} space-y-4`}>
        {disclaimer}
        <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {convs.map(([a, b]) => <div key={a} className="flex justify-between px-4 py-2.5 text-sm"><code className="font-mono font-semibold text-vermilion">{a}</code><span>{b}</span></div>)}
        </div>
      </div>
    );
  }

  let fields: { label: string; value: number; set: (n: number) => void }[] = [];
  let stats: { label: string; value: string; accent?: boolean }[] = [];

  if (toolId === 'concrete-volume-calculator') {
    fields = unitMode === 'rect'
      ? [{ label: 'Length (m)', value: v1, set: setV1 }, { label: 'Width (m)', value: v2, set: setV2 }, { label: 'Thickness (m)', value: v3, set: setV3 }]
      : [{ label: 'Diameter (m)', value: v1, set: setV1 }, { label: 'Height / Depth (m)', value: v2, set: setV2 }, { label: 'Count', value: v4, set: setV4 }];
    const vol = unitMode === 'rect' ? v1 * v2 * v3 : Math.PI * Math.pow(v1 / 2, 2) * v2 * v4;
    stats = [{ label: 'Volume (m³)', value: vol.toFixed(2), accent: true }, { label: 'Volume (yd³)', value: (vol * 1.30795).toFixed(2) }, { label: 'Volume (ft³)', value: (vol * 35.3147).toFixed(1) }, { label: 'With 10% waste (m³)', value: (vol * 1.1).toFixed(2) }];
  } else if (['concrete-mix-estimator', 'cement-quantity-calculator', 'sand-quantity-calculator', 'aggregate-quantity-calculator'].includes(toolId)) {
    fields = [{ label: 'Wet volume (m³)', value: v1, set: setV1 }, { label: 'Cement ratio part', value: 1, set: () => {} }, { label: 'Sand ratio part', value: 2, set: () => {} }, { label: 'Aggregate ratio part', value: 4, set: () => {} }];
    const dry = v1 * 1.54;
    const cementM3 = dry * (1 / 7);
    const sandM3 = dry * (2 / 7);
    const aggM3 = dry * (4 / 7);
    stats = [
      { label: 'Cement bags (50 kg)', value: String(Math.ceil(cementM3 / 0.0347)), accent: true },
      { label: 'Sand (m³)', value: sandM3.toFixed(2) },
      { label: 'Aggregate (m³)', value: aggM3.toFixed(2) },
      { label: 'Dry volume (1.54×)', value: `${dry.toFixed(2)} m³` },
    ];
  } else if (toolId === 'rebar-weight-calculator') {
    fields = [{ label: 'Bar diameter (mm)', value: v1, set: setV1 }, { label: 'Bar length (m)', value: v2, set: setV2 }, { label: 'Number of bars', value: v4, set: setV4 }];
    const unitWt = (v1 * v1) / 162;
    stats = [{ label: 'Total weight (kg)', value: (unitWt * v2 * v4).toFixed(2), accent: true }, { label: 'Unit weight (kg/m)', value: unitWt.toFixed(3) }, { label: 'Total length (m)', value: (v2 * v4).toFixed(1) }];
  } else if (toolId === 'steel-weight-calculator') {
    fields = [{ label: 'Length (m)', value: v1, set: setV1 }, { label: 'Width (m)', value: v2, set: setV2 }, { label: 'Thickness (mm)', value: v4, set: setV4 }];
    const vol = v1 * v2 * (v4 / 1000);
    stats = [{ label: 'Plate weight (kg)', value: (vol * 7850).toFixed(1), accent: true }, { label: 'Volume (m³)', value: vol.toFixed(4) }, { label: 'Assumed density', value: '7850 kg/m³' }];
  } else if (toolId === 'brick-quantity-calculator' || toolId === 'block-quantity-calculator') {
    const isBrick = toolId === 'brick-quantity-calculator';
    fields = [{ label: 'Wall length (m)', value: v1, set: setV1 }, { label: 'Wall height (m)', value: v2, set: setV2 }, { label: 'Openings area (m²)', value: v3, set: setV3 }, { label: 'Waste (%)', value: v4, set: setV4 }];
    const area = Math.max(0, v1 * v2 - v3);
    const perM2 = isBrick ? 55 : 12.5;
    stats = [{ label: isBrick ? 'Est. bricks' : 'Est. CMU blocks', value: String(Math.ceil(area * perM2 * (1 + v4 / 100))), accent: true }, { label: 'Net wall area', value: `${area.toFixed(2)} m²` }, { label: 'Nominal rate', value: `${perM2}/m²` }];
  } else if (toolId === 'plaster-quantity-calculator') {
    fields = [{ label: 'Wall area (m²)', value: v1, set: setV1 }, { label: 'Thickness (mm)', value: v4, set: setV4 }];
    const wet = v1 * (v4 / 1000);
    const dry = wet * 1.33;
    stats = [{ label: 'Wet mortar (m³)', value: wet.toFixed(3), accent: true }, { label: 'Cement bags (1:4 mix)', value: String(Math.ceil((dry / 5) / 0.0347)) }, { label: 'Sand (m³)', value: ((dry * 4) / 5).toFixed(2) }];
  } else if (toolId === 'paint-quantity-calculator') {
    fields = [{ label: 'Wall area (m²)', value: v1, set: setV1 }, { label: 'Coats', value: 2, set: setV2 }, { label: 'Coverage (m²/L)', value: v4, set: setV4 }];
    const liters = v4 > 0 ? (v1 * v2) / v4 : 0;
    stats = [{ label: 'Paint needed (L)', value: liters.toFixed(1), accent: true }, { label: 'US gallons', value: (liters / 3.78541).toFixed(2) }];
  } else if (toolId === 'tile-quantity-calculator') {
    fields = [{ label: 'Room area (m²)', value: v1, set: setV1 }, { label: 'Tile width (m)', value: v2, set: setV2 }, { label: 'Tile length (m)', value: v3, set: setV3 }, { label: 'Waste (%)', value: v4, set: setV4 }];
    const tileArea = Math.max(0.01, v2 * v3);
    const tiles = Math.ceil((v1 / tileArea) * (1 + v4 / 100));
    stats = [{ label: 'Tiles needed', value: String(tiles), accent: true }, { label: 'Area per tile', value: `${tileArea.toFixed(3)} m²` }];
  } else if (toolId === 'excavation-volume-calculator' || toolId === 'earthwork-volume-calculator') {
    fields = [{ label: 'Length / Section L (m)', value: v1, set: setV1 }, { label: 'Width / Area 1 (m)', value: v2, set: setV2 }, { label: 'Depth / Area 2 (m)', value: v3, set: setV3 }, { label: 'Swell (%)', value: v4, set: setV4 }];
    const bank = toolId === 'excavation-volume-calculator' ? v1 * v2 * v3 : ((v2 + v3) / 2) * v1;
    stats = [{ label: 'Bank volume (m³)', value: bank.toFixed(2), accent: true }, { label: 'Loose / swelled (m³)', value: (bank * (1 + v4 / 100)).toFixed(2) }];
  } else if (['slope-calculator', 'gradient-calculator', 'roof-pitch-calculator'].includes(toolId)) {
    fields = [{ label: 'Rise (vertical)', value: v2, set: setV2 }, { label: 'Run (horizontal)', value: v1, set: setV1 }];
    const grade = v1 !== 0 ? (v2 / v1) * 100 : 0;
    const deg = v1 !== 0 ? (Math.atan(v2 / v1) * 180) / Math.PI : 0;
    const hyp = Math.hypot(v1, v2);
    stats = [{ label: 'Grade (%)', value: `${grade.toFixed(2)}%`, accent: true }, { label: 'Angle (degrees)', value: `${deg.toFixed(2)}°` }, { label: 'Pitch (X:12)', value: `${((v2 / Math.max(0.001, v1)) * 12).toFixed(2)}:12` }, { label: 'Slope length', value: hyp.toFixed(2) }];
  } else if (toolId === 'pipe-volume-calculator') {
    fields = [{ label: 'Inner diameter (mm)', value: v1, set: setV1 }, { label: 'Pipe length (m)', value: v2, set: setV2 }];
    const m3 = Math.PI * Math.pow(v1 / 2000, 2) * v2;
    stats = [{ label: 'Capacity (L)', value: (m3 * 1000).toFixed(2), accent: true }, { label: 'US gallons', value: (m3 * 264.172).toFixed(2) }, { label: 'Volume (m³)', value: m3.toFixed(4) }];
  } else {
    // tank-volume-calculator
    fields = [{ label: 'Length / Diameter (m)', value: v1, set: setV1 }, { label: 'Width / Height (m)', value: v2, set: setV2 }, { label: 'Depth (m, rect)', value: v3, set: setV3 }];
    const m3 = unitMode === 'rect' ? v1 * v2 * v3 : Math.PI * Math.pow(v1 / 2, 2) * v2;
    stats = [{ label: 'Capacity (L)', value: (m3 * 1000).toFixed(1), accent: true }, { label: 'US gallons', value: (m3 * 264.172).toFixed(1) }, { label: 'Volume (m³)', value: m3.toFixed(3) }];
  }

  return (
    <div className={`${panelClass} space-y-5`}>
      {disclaimer}
      {(toolId === 'concrete-volume-calculator' || toolId === 'tank-volume-calculator') && (
        <div className="flex gap-2">
          <button type="button" onClick={() => setUnitMode('rect')} className={unitMode === 'rect' ? primaryBtnClass : secondaryBtnClass}>Rectangular</button>
          <button type="button" onClick={() => setUnitMode('cyl')} className={unitMode === 'cyl' ? primaryBtnClass : secondaryBtnClass}>Cylindrical</button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((f) => (
          <div key={f.label}><label className={labelClass}>{f.label}</label><input type="number" step="any" value={f.value} onChange={(e) => f.set(Number(e.target.value))} className={inputClass} /></div>
        ))}
      </div>
      <StatRow items={stats} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. TRAVEL & EVERYDAY TOOLS (12)
// ---------------------------------------------------------------------------

export function TravelToolRouter({ toolId }: { toolId: string }) {
  const [n1, setN1] = useState(500);
  const [n2, setN2] = useState(300);
  const [n3, setN3] = useState(150);
  const [n4, setN4] = useState(15);
  const [dist, setDist] = useState(100);
  const [unit, setUnit] = useState<'km' | 'mi' | 'nm' | 'm' | 'ft'>('km');
  const [list, setList] = useState<{ id: string; text: string; done: boolean }[]>(() =>
    loadStored(toolId === 'personal-budget-checklist' ? 'tl_pbudget_chk' : 'tl_pack_chk', [
      { id: '1', text: toolId === 'personal-budget-checklist' ? 'Review fixed bills' : 'Passport & ID', done: false },
      { id: '2', text: toolId === 'personal-budget-checklist' ? 'Transfer monthly savings' : 'Phone charger & adapter', done: false },
    ])
  );
  const [newItem, setNewItem] = useState('');
  const [tripDate, setTripDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10);
  });
  const [tripPeople, setTripPeople] = useState<{ id: string; name: string; paid: number }[]>([
    { id: '1', name: 'Alex', paid: 120 },
    { id: '2', name: 'Sam', paid: 60 },
    { id: '3', name: 'Noor', paid: 0 },
  ]);
  const [luggage, setLuggage] = useState<{ id: string; item: string; kg: number }[]>([
    { id: '1', item: 'Clothing', kg: 6.5 },
    { id: '2', item: 'Laptop & tech', kg: 2.8 },
  ]);
  const [tzA, setTzA] = useState('UTC');
  const [tzB, setTzB] = useState('Asia/Dubai');
  useEffect(() => {
    if (toolId === 'packing-checklist' || toolId === 'personal-budget-checklist') {
      saveStored(toolId === 'personal-budget-checklist' ? 'tl_pbudget_chk' : 'tl_pack_chk', list);
    }
  }, [list, toolId]);

  if (toolId === 'travel-budget-calculator' || toolId === 'daily-expense-planner') {
    const sub = n1 + n2 + n3;
    const total = sub * (1 + n4 / 100);
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className={labelClass}>{toolId === 'daily-expense-planner' ? 'Lodging / day' : 'Flights / transit'}</label><input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>{toolId === 'daily-expense-planner' ? 'Food / day' : 'Lodging'}</label><input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>{toolId === 'daily-expense-planner' ? 'Activities / day' : 'Food & activities'}</label><input type="number" value={n3} onChange={(e) => setN3(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Safety buffer (%)</label><input type="number" value={n4} onChange={(e) => setN4(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatRow items={[{ label: 'Subtotal', value: `$${sub.toFixed(2)}` }, { label: 'Total with buffer', value: `$${total.toFixed(2)}`, accent: true }]} />
      </div>
    );
  }

  if (toolId === 'fuel-cost-calculator') {
    const liters = (n1 * n2) / 100;
    const cost = liters * n3;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Trip distance (km)</label><input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Efficiency (L / 100 km)</label><input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Fuel price per liter ($)</label><input type="number" step="0.01" value={n3} onChange={(e) => setN3(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatRow items={[{ label: 'Fuel needed', value: `${liters.toFixed(1)} L` }, { label: 'Estimated cost', value: `$${cost.toFixed(2)}`, accent: true }]} />
      </div>
    );
  }

  if (toolId === 'trip-expense-splitter') {
    const total = tripPeople.reduce((s, p) => s + p.paid, 0);
    const share = tripPeople.length ? total / tripPeople.length : 0;
    const debtors = tripPeople.map((p) => ({ name: p.name, bal: p.paid - share })).filter((p) => p.bal < -0.01);
    const creditors = tripPeople.map((p) => ({ name: p.name, bal: p.paid - share })).filter((p) => p.bal > 0.01);
    const settlements: string[] = [];
    const dCopy = debtors.map((d) => ({ ...d, bal: -d.bal }));
    const cCopy = creditors.map((c) => ({ ...c }));
    let i = 0, j = 0;
    while (i < dCopy.length && j < cCopy.length) {
      const amt = Math.min(dCopy[i].bal, cCopy[j].bal);
      settlements.push(`${dCopy[i].name} pays ${cCopy[j].name} $${amt.toFixed(2)}`);
      dCopy[i].bal -= amt; cCopy[j].bal -= amt;
      if (dCopy[i].bal < 0.01) i++;
      if (cCopy[j].bal < 0.01) j++;
    }
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="space-y-2">
          {tripPeople.map((p, idx) => (
            <div key={p.id} className="grid gap-2 sm:grid-cols-[1fr_140px_40px]">
              <input value={p.name} onChange={(e) => setTripPeople((all) => all.map((x, k) => k === idx ? { ...x, name: e.target.value } : x))} className={inputClass} />
              <input type="number" value={p.paid} onChange={(e) => setTripPeople((all) => all.map((x, k) => k === idx ? { ...x, paid: Number(e.target.value) } : x))} className={inputClass} />
              <button type="button" onClick={() => setTripPeople((all) => all.filter((_, k) => k !== idx))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4 mx-auto" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setTripPeople((p) => [...p, { id: String(Date.now()), name: 'Friend', paid: 0 }])} className={secondaryBtnClass}><Plus className="h-4 w-4" /> Add person</button>
        <StatRow items={[{ label: 'Total group spend', value: `$${total.toFixed(2)}` }, { label: 'Equal share / person', value: `$${share.toFixed(2)}`, accent: true }]} />
        {settlements.length > 0 && (
          <div className="rounded-lg border border-stone-line bg-ivory p-4 text-sm dark:border-night-line dark:bg-night-raised">
            <p className="mb-2 text-xs font-semibold uppercase text-olive">Suggested Settlements</p>
            {settlements.map((s) => <p key={s}>{s}</p>)}
          </div>
        )}
      </div>
    );
  }

  if (toolId === 'tip-calculator' || toolId === 'bill-splitter') {
    const tip = (n1 * n4) / 100;
    const total = n1 + tip;
    const people = Math.max(1, Math.round(n2 || 1));
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Bill amount ($)</label><input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Tip (%)</label><input type="number" value={n4} onChange={(e) => setN4(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Split between (people)</label><input type="number" min={1} value={n2} onChange={(e) => setN2(Number(e.target.value))} className={inputClass} /></div>
        </div>
        <StatRow items={[{ label: 'Tip total', value: `$${tip.toFixed(2)}` }, { label: 'Grand total', value: `$${total.toFixed(2)}` }, { label: 'Per person', value: `$${(total / people).toFixed(2)}`, accent: true }]} />
      </div>
    );
  }

  if (toolId === 'distance-unit-converter') {
    const toMeters: Record<typeof unit, number> = { km: 1000, mi: 1609.344, nm: 1852, m: 1, ft: 0.3048 };
    const m = dist * toMeters[unit];
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Distance value</label><input type="number" value={dist} onChange={(e) => setDist(Number(e.target.value))} className={inputClass} /></div>
          <div><label className={labelClass}>Input unit</label><select value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)} className={inputClass}><option value="km">Kilometers (km)</option><option value="mi">Miles (mi)</option><option value="nm">Nautical miles (nm)</option><option value="m">Meters (m)</option><option value="ft">Feet (ft)</option></select></div>
        </div>
        <StatRow items={[
          { label: 'Kilometers', value: (m / 1000).toFixed(3) },
          { label: 'Miles', value: (m / 1609.344).toFixed(3) },
          { label: 'Nautical miles', value: (m / 1852).toFixed(3) },
          { label: 'Feet', value: (m / 0.3048).toFixed(1) },
        ]} />
      </div>
    );
  }

  if (toolId === 'luggage-weight-calculator') {
    const sumKg = luggage.reduce((s, x) => s + x.kg, 0);
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="space-y-2">
          {luggage.map((x, idx) => (
            <div key={x.id} className="grid gap-2 sm:grid-cols-[1fr_120px_40px]">
              <input value={x.item} onChange={(e) => setLuggage((p) => p.map((a, i) => i === idx ? { ...a, item: e.target.value } : a))} className={inputClass} />
              <input type="number" step="0.1" value={x.kg} onChange={(e) => setLuggage((p) => p.map((a, i) => i === idx ? { ...a, kg: Number(e.target.value) } : a))} className={inputClass} />
              <button type="button" onClick={() => setLuggage((p) => p.filter((_, i) => i !== idx))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4 mx-auto" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setLuggage((p) => [...p, { id: String(Date.now()), item: 'Item', kg: 1 }])} className={secondaryBtnClass}><Plus className="h-4 w-4" /> Add item</button>
        <StatRow items={[{ label: 'Total weight (kg)', value: `${sumKg.toFixed(1)} kg`, accent: true }, { label: 'Total weight (lb)', value: `${(sumKg * 2.20462).toFixed(1)} lb` }]} />
      </div>
    );
  }

  if (toolId === 'travel-countdown') {
    const days = Math.max(0, Math.ceil((new Date(tripDate + 'T00:00:00').getTime() - Date.now()) / 86400000));
    return (
      <div className={`${panelClass} space-y-5 text-center`}>
        <div className="mx-auto max-w-xs text-left"><label className={labelClass}>Departure date</label><input type="date" value={tripDate} onChange={(e) => setTripDate(e.target.value)} className={inputClass} /></div>
        <p className="font-mono text-6xl font-bold tabular-nums text-vermilion">{days} days</p>
      </div>
    );
  }

  if (toolId === 'time-difference-calculator') {
    const now = new Date();
    const zones = ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Africa/Cairo', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Tokyo', 'Australia/Sydney'];
    const fmt = (z: string) => new Intl.DateTimeFormat('en-US', { timeZone: z, dateStyle: 'medium', timeStyle: 'short' }).format(now);
    const getOffsetMin = (z: string) => {
      const s = now.toLocaleString('en-US', { timeZone: z });
      const u = now.toLocaleString('en-US', { timeZone: 'UTC' });
      return Math.round((new Date(s).getTime() - new Date(u).getTime()) / 60000);
    };
    const diffH = (getOffsetMin(tzB) - getOffsetMin(tzA)) / 60;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Origin time zone</label><select value={tzA} onChange={(e) => setTzA(e.target.value)} className={inputClass}>{zones.map((z) => <option key={z}>{z}</option>)}</select></div>
          <div><label className={labelClass}>Destination time zone</label><select value={tzB} onChange={(e) => setTzB(e.target.value)} className={inputClass}>{zones.map((z) => <option key={z}>{z}</option>)}</select></div>
        </div>
        <StatRow items={[{ label: tzA, value: fmt(tzA) }, { label: tzB, value: fmt(tzB) }, { label: 'Time difference', value: `${diffH >= 0 ? '+' : ''}${diffH} hrs`, accent: true }]} />
      </div>
    );
  }

  // packing-checklist / personal-budget-checklist
  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="flex gap-2">
        <input value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Add item..." className={inputClass} />
        <button type="button" onClick={() => { if (!newItem.trim()) return; setList((p) => [...p, { id: String(Date.now()), text: newItem.trim(), done: false }]); setNewItem(''); }} className={accentBtnClass}>Add</button>
      </div>
      <ul className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
        {list.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
            <label className="flex items-center gap-3"><input type="checkbox" checked={x.done} onChange={() => setList((p) => p.map((i) => i.id === x.id ? { ...i, done: !i.done } : i))} className="h-4 w-4 accent-vermilion" /><span className={x.done ? 'line-through text-muted' : ''}>{x.text}</span></label>
            <button type="button" onClick={() => setList((p) => p.filter((i) => i.id !== x.id))} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}
