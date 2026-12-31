import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react';
import {
  InlineAlert,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/ToolUI';
import { copyToClipboard, downloadText, formatBytes } from '../../lib/fileUtils';
import { sanitizeHtml } from '../../lib/safeHtml';
import { InteractiveChecklist } from './SharedChecklist';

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

function StatRow({ items }: { items: { label: string; value: string; accent?: boolean }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((it) => (
        <div
          key={it.label}
          className="rounded-lg border border-stone-line bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised"
        >
          <p className="text-xs text-muted">{it.label}</p>
          <p
            className={`mt-1 font-mono text-lg font-bold tabular-nums ${
              it.accent ? 'text-vermilion' : 'text-ink dark:text-stone-100'
            }`}
          >
            {it.value}
          </p>
        </div>
      ))}
    </div>
  );
}

function approxPixelWidth(text: string, fontSize = 18): number {
  let width = 0;
  const scale = fontSize / 18;
  for (const ch of text) {
    if ('iIl1|!.,:;'.includes(ch)) width += 5;
    else if ('mwMW@%'.includes(ch)) width += 15;
    else if (ch === ' ') width += 4.8;
    else if (/[A-Z]/.test(ch)) width += 11.5;
    else width += 9.2;
  }
  return Math.round(width * scale);
}

// ===========================================================================
// 1. SEO & GEO INTELLIGENCE (13 tools)
// ===========================================================================

const SAMPLE_HEAD = `<title>ToolsLibrary — Free Privacy-First Open-Source Browser Tools</title>
<meta name="description" content="Use free browser-native utilities for PDFs, images, text, code, data charts, SEO audits, and calculators without uploading files." />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="https://example.org/tools" />
<meta property="og:title" content="ToolsLibrary — Free Browser Tools" />
<meta property="og:description" content="Local, open-source digital tools that run inside your browser tab." />
<meta property="og:image" content="https://example.org/cover.png" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="ToolsLibrary — Free Browser Tools" />
<meta name="twitter:description" content="Zero uploads, zero paid APIs, open-source utilities." />`;

const SAMPLE_JSONLD = `{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Example Browser Tool",
  "applicationCategory": "UtilitiesApplication",
  "operatingSystem": "All (Web Browser)",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD"
  }
}`;

export function SeoGeoToolRouter({ toolId }: { toolId: string }) {
  const [htmlInput, setHtmlInput] = useState(SAMPLE_HEAD);
  const [title, setTitle] = useState('ToolsLibrary — Free Open-Source Browser Tools');
  const [desc, setDesc] = useState(
    'Process PDFs, images, CSV data, Markdown, and code locally inside your browser with zero uploads and no paid APIs.'
  );
  const [keyword, setKeyword] = useState('browser tools');
  const [pageUrl, setPageUrl] = useState('https://example.org/guides/browser-privacy/');
  const [canonicalUrl, setCanonicalUrl] = useState('https://example.org/guides/browser-privacy');
  const [ogSite, setOgSite] = useState('Example Site');
  const [ogImg, setOgImg] = useState('');
  const [twitterHandle, setTwitterHandle] = useState('@example');
  const [twitterCard, setTwitterCard] = useState<'summary' | 'summary_large_image'>('summary_large_image');
  const [draft, setDraft] = useState(
    `# What Is Browser-First File Processing?\n\nBrowser-first file processing means your computer parses and converts documents locally inside the active tab without transmitting files to remote servers.\n\n## Key Benefits\n- Zero external file uploads for sensitive PDFs and spreadsheets.\n- Lower operating costs ($0 server transcoding bills).\n- Works across modern desktop and mobile browsers in 2026.\n\n## Frequently Asked Questions\n### Is local processing secure?\nYes. According to [MDN Web APIs](https://developer.mozilla.org/), local Blob URLs stay inside the active browser origin.\n`
  );
  const [jsonLdInput, setJsonLdInput] = useState(SAMPLE_JSONLD);
  const [intentTopics, setIntentTopics] = useState(
    'how to compress pdf locally\nbest open source csv viewer\nbuy standing desk\ntoolslibrary login\nwhat is wcag contrast ratio'
  );

  // Parsed HTML meta checks
  const headAudit = useMemo(() => {
    if (typeof DOMParser === 'undefined') return null;
    const doc = new DOMParser().parseFromString(`<html><head>${htmlInput}</head></html>`, 'text/html');
    const t = doc.querySelector('title')?.textContent?.trim() ?? '';
    const d = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() ?? '';
    const vp = doc.querySelector('meta[name="viewport"]')?.getAttribute('content')?.trim() ?? '';
    const robots = doc.querySelector('meta[name="robots"]')?.getAttribute('content')?.trim() ?? '';
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href')?.trim() ?? '';
    const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() ?? '';
    const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim() ?? '';
    const ogImage = doc.querySelector('meta[property="og:image"]')?.getAttribute('content')?.trim() ?? '';
    const twCard = doc.querySelector('meta[name="twitter:card"]')?.getAttribute('content')?.trim() ?? '';
    const checks = [
      { label: 'Title tag', value: t || 'Missing', ok: t.length >= 25 && t.length <= 65 },
      { label: 'Meta description', value: d ? `${d.length} chars` : 'Missing', ok: d.length >= 70 && d.length <= 165 },
      { label: 'Viewport meta', value: vp || 'Missing', ok: vp.includes('width=device-width') },
      { label: 'Canonical link', value: canonical || 'Missing', ok: /^https?:\/\//i.test(canonical) },
      { label: 'Robots directive', value: robots || 'Default (index, follow)', ok: !robots.toLowerCase().includes('noindex') },
      { label: 'Open Graph title', value: ogTitle || 'Missing', ok: !!ogTitle },
      { label: 'Open Graph description', value: ogDesc ? 'Present' : 'Missing', ok: !!ogDesc },
      { label: 'Open Graph image', value: ogImage || 'Missing', ok: /^https?:\/\//i.test(ogImage) },
      { label: 'Twitter card tag', value: twCard || 'Missing', ok: !!twCard },
    ];
    return checks;
  }, [htmlInput]);

  if (toolId === 'seo-metadata-analyzer') {
    const passCount = headAudit?.filter((c) => c.ok).length ?? 0;
    return (
      <div className="space-y-5">
        <div className={panelClass}>
          <InlineAlert tone="info">
            Local DOMParser audit only — does not fetch remote URLs or query Google rankings.
          </InlineAlert>
          <label className={`${labelClass} mt-4`}>Paste HTML &lt;head&gt; markup</label>
          <textarea
            className={`${inputClass} mt-1.5 h-52 font-mono text-xs`}
            value={htmlInput}
            onChange={(e) => setHtmlInput(e.target.value)}
          />
          <div className="mt-4">
            <StatRow
              items={[
                { label: 'Checks Passed', value: `${passCount} / ${headAudit?.length ?? 0}`, accent: true },
                { label: 'Warnings', value: String((headAudit?.length ?? 0) - passCount) },
              ]}
            />
          </div>
          <div className="mt-4 divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
            {headAudit?.map((c) => (
              <div key={c.label} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <span className="font-medium text-ink dark:text-stone-100">{c.label}</span>
                <span className="truncate max-w-md text-xs text-muted">{c.value}</span>
                <span className={`font-mono text-xs font-semibold ${c.ok ? 'text-olive' : 'text-vermilion'}`}>
                  {c.ok ? 'PASS' : 'REVIEW'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (toolId === 'meta-title-checker' || toolId === 'meta-description-checker') {
    const isTitle = toolId === 'meta-title-checker';
    const text = isTitle ? title : desc;
    const setText = isTitle ? setTitle : setDesc;
    const min = isTitle ? 30 : 80;
    const max = isTitle ? 60 : 160;
    const pxLimit = isTitle ? 580 : 920;
    const px = approxPixelWidth(text, isTitle ? 20 : 14);
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const kwMatch = keyword.trim()
      ? text.toLowerCase().includes(keyword.trim().toLowerCase())
      : false;

    return (
      <div className={panelClass}>
        <div className="space-y-4">
          <div>
            <label className={labelClass}>{isTitle ? 'Meta title' : 'Meta description'}</label>
            <textarea
              className={`${inputClass} mt-1.5 ${isTitle ? 'h-20' : 'h-28'}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Target keyword (optional)</label>
            <input
              className={`${inputClass} mt-1.5`}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <StatRow
            items={[
              { label: 'Characters', value: `${text.length} / ${max}`, accent: text.length > max },
              { label: 'Approx. pixel width', value: `${px}px / ${pxLimit}px`, accent: px > pxLimit },
              { label: 'Word count', value: String(words) },
              {
                label: 'Status',
                value:
                  text.length === 0 ? 'Empty' : text.length < min ? 'Short' : text.length > max ? 'May truncate' : 'Good range',
              },
            ]}
          />
          {keyword.trim() && (
            <InlineAlert tone={kwMatch ? 'success' : 'info'}>
              {kwMatch
                ? `Target keyword “${keyword.trim()}” appears in your ${isTitle ? 'title' : 'description'}.`
                : `Target keyword “${keyword.trim()}” was not found verbatim.`}
            </InlineAlert>
          )}
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-soft dark:bg-night-raised">
            <div
              className={`h-full transition-all ${text.length > max ? 'bg-vermilion' : 'bg-olive'}`}
              style={{ width: `${Math.min(100, (text.length / max) * 100)}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (toolId === 'google-search-preview') {
    const cleanUrl = pageUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
    const crumbs = cleanUrl.split('/').join(' › ');
    return (
      <div className="space-y-5">
        <div className={`${panelClass} grid gap-4 md:grid-cols-2`}>
          <div className="md:col-span-2">
            <label className={labelClass}>Page URL</label>
            <input className={`${inputClass} mt-1`} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Title ({title.length} chars)</label>
            <input className={`${inputClass} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Meta description ({desc.length} chars)</label>
            <textarea className={`${inputClass} mt-1 h-24`} value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className={panelClass}>
            <p className="text-xs font-semibold text-muted mb-3">Desktop simulation</p>
            <div className="rounded-lg border border-stone-soft bg-white p-4 text-left">
              <p className="text-xs text-[#202124] truncate">{ogSite} · {crumbs}</p>
              <p className="mt-1 text-lg font-medium text-[#1a0dab] leading-snug line-clamp-1">{title || 'Untitled page'}</p>
              <p className="mt-1 text-sm text-[#4d5156] leading-relaxed line-clamp-2">{desc || 'No description provided.'}</p>
            </div>
          </div>
          <div className={panelClass}>
            <p className="text-xs font-semibold text-muted mb-3">Mobile simulation (360px)</p>
            <div className="mx-auto max-w-[360px] rounded-lg border border-stone-soft bg-white p-4 text-left">
              <p className="text-xs text-[#202124] truncate">{ogSite} · {crumbs}</p>
              <p className="mt-1 text-base font-medium text-[#1a0dab] leading-snug line-clamp-2">{title || 'Untitled page'}</p>
              <p className="mt-1 text-xs text-[#4d5156] leading-relaxed line-clamp-3">{desc || 'No description provided.'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (toolId === 'ai-search-visibility-checklist') {
    return (
      <InteractiveChecklist
        storageKey="tl-chk-ai-visibility"
        filename="ai-search-visibility-checklist.md"
        title="AI Search & GEO Visibility Checklist"
        note="Practical, non-manipulative checklist saved locally in your browser. Does not guarantee AI citations."
        groups={[
          {
            title: 'Crawlable Clarity',
            items: [
              'Core definitions and instructions are visible in HTML without requiring clicks.',
              'Logical H1 → H2 → H3 heading hierarchy matches actual reader questions.',
              'Clean robots.txt and XML sitemap reference canonical live pages.',
              'Self-referencing canonical tag avoids duplicate URL splits.',
            ],
          },
          {
            title: 'Factual & Entity Signals',
            items: [
              'Clear opening definition states what the tool or page does in one sentence.',
              'Accurate Organization, WebPage, BreadcrumbList, and SoftwareApplication JSON-LD.',
              'Explicit limitations, supported formats, and last-reviewed dates are stated honestly.',
              'External reference links cite primary standards or official documentation.',
            ],
          },
          {
            title: 'Answer Readiness',
            items: [
              'Short FAQ answers mirror real user questions clearly without hype.',
              'Tables and numbered steps present comparisons and instructions cleanly.',
              'Consistent brand entity naming across title, meta tags, and visible copy.',
              'Zero fabricated statistics, fake ratings, or unverified claims.',
            ],
          },
        ]}
      />
    );
  }

  if (toolId === 'geo-content-readiness-checker' || toolId === 'ai-citation-readiness-analyzer') {
    const lines = draft.split(/\r?\n/);
    const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
    const hCount = lines.filter((l) => /^#{1,3}\s+/.test(l)).length;
    const listCount = lines.filter((l) => /^\s*([-*]|\d+\.)\s+/.test(l)).length;
    const linkCount = (draft.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) ?? []).length + (draft.match(/https?:\/\/\S+/g) ?? []).length;
    const numCount = (draft.match(/\b\d+(?:\.\d+)?%?\b/g) ?? []).length;
    const hasQuestion = /\?/.test(draft);
    const hasDefinition = /\b(is a|means|refers to|defined as)\b/i.test(draft);
    const hasDate = /\b20\d{2}\b/.test(draft);
    const score = [
      words >= 60,
      hCount >= 2,
      listCount >= 2,
      linkCount >= 1,
      numCount >= 1,
      hasQuestion,
      hasDefinition,
      hasDate,
    ].filter(Boolean).length;

    return (
      <div className={panelClass}>
        <InlineAlert tone="info">
          Deterministic local heuristic — NOT an AI API or live ranking predictor.
        </InlineAlert>
        <label className={`${labelClass} mt-4`}>Paste draft article (Markdown or plain text)</label>
        <textarea className={`${inputClass} mt-1.5 h-48 font-mono text-xs`} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <div className="mt-4">
          <StatRow
            items={[
              { label: 'Structure Signals', value: `${score} / 8`, accent: true },
              { label: 'Words', value: String(words) },
              { label: 'Headings / Lists', value: `${hCount} / ${listCount}` },
              { label: 'Links / Numbers', value: `${linkCount} / ${numCount}` },
            ]}
          />
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 text-xs">
          {[
            ['Clear definition phrase ("is a", "means")', hasDefinition],
            ['Sufficient length (≥ 60 words)', words >= 60],
            ['Structured headings (≥ 2)', hCount >= 2],
            ['Scannable bullet or numbered lists (≥ 2)', listCount >= 2],
            ['Source link or citation URL present', linkCount >= 1],
            ['Concrete numeric facts present', numCount >= 1],
            ['Explicit question / FAQ cues', hasQuestion],
            ['Temporal date context (year)', hasDate],
          ].map(([label, ok]) => (
            <li key={String(label)} className="flex items-center justify-between rounded-lg border border-stone-soft px-3 py-2 dark:border-night-line">
              <span className="text-graphite dark:text-stone-300">{String(label)}</span>
              <span className={`font-mono font-bold ${ok ? 'text-olive' : 'text-vermilion'}`}>{ok ? 'YES' : 'ADD'}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (toolId === 'schema-markup-validator') {
    let parsed: Record<string, unknown> | null = null;
    let err = '';
    const findings: { label: string; ok: boolean; detail: string }[] = [];
    try {
      const cleaned = jsonLdInput.trim().replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
      const raw = JSON.parse(cleaned);
      parsed = raw;
      const ctx = String(raw?.['@context'] ?? '');
      findings.push({ label: 'Valid JSON syntax', ok: true, detail: 'Parsed cleanly' });
      findings.push({ label: '@context schema.org', ok: ctx.includes('schema.org'), detail: ctx || 'Missing' });
      const items = Array.isArray(raw?.['@graph']) ? raw['@graph'] : [raw];
      items.forEach((it: Record<string, unknown>, idx: number) => {
        const type = it?.['@type'];
        findings.push({ label: `Node #${idx + 1} @type`, ok: !!type, detail: String(type ?? 'Missing') });
        if (type === 'FAQPage') {
          findings.push({
            label: `Node #${idx + 1} mainEntity`,
            ok: Array.isArray(it.mainEntity) && it.mainEntity.length > 0,
            detail: Array.isArray(it.mainEntity) ? `${it.mainEntity.length} questions` : 'Missing array',
          });
        }
        if (type === 'SoftwareApplication' || type === 'Article' || type === 'Organization') {
          const hasName = !!(it.name || it.headline);
          findings.push({ label: `Node #${idx + 1} name/headline`, ok: hasName, detail: hasName ? 'Present' : 'Recommended' });
        }
      });
    } catch (e) {
      err = e instanceof Error ? e.message : 'Invalid JSON';
    }

    return (
      <div className={panelClass}>
        <label className={labelClass}>JSON-LD block (raw JSON or &lt;script type="application/ld+json"&gt;)</label>
        <textarea className={`${inputClass} mt-1.5 h-56 font-mono text-xs`} value={jsonLdInput} onChange={(e) => setJsonLdInput(e.target.value)} />
        {err ? (
          <div className="mt-4"><InlineAlert tone="error">JSON parse error: {err}</InlineAlert></div>
        ) : (
          <div className="mt-4 space-y-2">
            {findings.map((f, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-soft px-4 py-2.5 text-sm dark:border-night-line">
                <span className="font-medium text-ink dark:text-stone-100">{f.label}</span>
                <span className="text-xs text-muted">{f.detail}</span>
                <span className={`font-mono text-xs font-bold ${f.ok ? 'text-olive' : 'text-vermilion'}`}>{f.ok ? 'PASS' : 'CHECK'}</span>
              </div>
            ))}
            {parsed && <p className="text-xs text-muted pt-1">Note: Offline structural check only. Verify Google rich-result eligibility against official documentation.</p>}
          </div>
        )}
      </div>
    );
  }

  if (toolId === 'open-graph-preview' || toolId === 'twitter-card-preview') {
    const isTw = toolId === 'twitter-card-preview';
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${panelClass} space-y-3`}>
          <div>
            <label className={labelClass}>{isTw ? 'Card type' : 'Site name'}</label>
            {isTw ? (
              <select className={`${inputClass} mt-1`} value={twitterCard} onChange={(e) => setTwitterCard(e.target.value as 'summary' | 'summary_large_image')}>
                <option value="summary_large_image">summary_large_image</option>
                <option value="summary">summary</option>
              </select>
            ) : (
              <input className={`${inputClass} mt-1`} value={ogSite} onChange={(e) => setOgSite(e.target.value)} />
            )}
          </div>
          {isTw && (
            <div>
              <label className={labelClass}>@handle</label>
              <input className={`${inputClass} mt-1`} value={twitterHandle} onChange={(e) => setTwitterHandle(e.target.value)} />
            </div>
          )}
          <div>
            <label className={labelClass}>Title</label>
            <input className={`${inputClass} mt-1`} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea className={`${inputClass} mt-1 h-20`} value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>URL</label>
            <input className={`${inputClass} mt-1`} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Image URL (optional preview)</label>
            <input className={`${inputClass} mt-1`} value={ogImg} onChange={(e) => setOgImg(e.target.value)} placeholder="https://example.org/og.png" />
          </div>
        </div>
        <div className={panelClass}>
          <p className="text-xs font-semibold text-muted mb-3">Simulated card preview</p>
          <div className={`overflow-hidden rounded-xl border border-stone-line bg-white text-left ${isTw && twitterCard === 'summary' ? 'flex' : ''}`}>
            <div className={`${isTw && twitterCard === 'summary' ? 'h-28 w-28 shrink-0' : 'aspect-[1.91/1] w-full'} bg-stone-soft flex items-center justify-center text-xs text-muted`}>
              {/^https?:\/\//i.test(ogImg) ? (
                <img src={ogImg} alt="Social preview" className="h-full w-full object-cover" />
              ) : (
                <span>1200 × 630 preview area</span>
              )}
            </div>
            <div className="p-4 min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-muted truncate">
                {isTw ? `${twitterHandle} · ${pageUrl.replace(/^https?:\/\//, '').split('/')[0]}` : ogSite}
              </p>
              <p className="mt-1 font-display text-base font-bold text-ink line-clamp-2">{title || 'Missing title'}</p>
              <p className="mt-1 text-xs text-graphite line-clamp-2">{desc || 'Missing description'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (toolId === 'canonical-url-checker') {
    let issues: string[] = [];
    let ok = false;
    try {
      const p = new URL(pageUrl);
      const c = new URL(canonicalUrl);
      if (p.protocol !== c.protocol) issues.push(`Protocol mismatch (${p.protocol} vs ${c.protocol}).`);
      if (p.host !== c.host) issues.push(`Host mismatch (${p.host} vs ${c.host}).`);
      if (p.pathname !== c.pathname) issues.push(`Path differs (${p.pathname} vs ${c.pathname}) — e.g. trailing slash mismatch.`);
      if (p.search !== c.search) issues.push(`Query string differs (${p.search || '(none)'} vs ${c.search || '(none)'}).`);
      if (c.hash) issues.push('Canonical URLs should not include #fragment identifiers.');
      if (c.protocol !== 'https:') issues.push('Prefer https:// canonical URLs.');
      ok = issues.length === 0;
    } catch {
      issues = ['Enter two valid absolute URLs starting with https:// or http://.'];
    }
    return (
      <div className={`${panelClass} space-y-4`}>
        <div>
          <label className={labelClass}>Current page URL</label>
          <input className={`${inputClass} mt-1 font-mono text-xs`} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>Declared rel="canonical" URL</label>
          <input className={`${inputClass} mt-1 font-mono text-xs`} value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} />
        </div>
        <InlineAlert tone={ok ? 'success' : 'error'}>
          {ok ? 'Exact self-referencing HTTPS canonical match.' : issues.join(' ')}
        </InlineAlert>
      </div>
    );
  }

  if (toolId === 'internal-linking-checklist') {
    return (
      <InteractiveChecklist
        storageKey="tl-chk-internal-linking"
        filename="internal-linking-checklist.md"
        title="Internal Linking Audit Checklist"
        groups={[
          {
            title: 'Architecture & Depth',
            items: [
              'Every key category and tool is reachable within 3 clicks from the homepage.',
              'Zero orphan pages lacking incoming internal links.',
              'Breadcrumb navigation reflects the actual category hierarchy.',
              'Related-tool links connect complementary workflows.',
            ],
          },
          {
            title: 'Anchor Text & Quality',
            items: [
              'Anchor text describes the destination clearly (no generic "click here").',
              'Links use clean relative paths or canonical absolute URLs.',
              'Redirected internal URLs are updated to point directly to final destinations.',
              'Top navigation remains readable and focused on desktop and mobile.',
            ],
          },
        ]}
      />
    );
  }

  // search-intent-content-planner
  const classified = intentTopics
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((topic) => {
      const l = topic.toLowerCase();
      let intent = 'Informational';
      if (/\b(buy|price|order|coupon|download|hire|subscribe)\b/.test(l)) intent = 'Transactional';
      else if (/\b(best|vs|compare|review|top|alternative|free)\b/.test(l)) intent = 'Commercial';
      else if (/\b(login|sign in|portal|dashboard|official|docs)\b/.test(l)) intent = 'Navigational';
      return { topic, intent };
    });
  const intentCsv = ['Topic,Intent', ...classified.map((r) => `"${r.topic.replace(/"/g, '""')}",${r.intent}`)].join('\n');

  return (
    <div className={`${panelClass} space-y-4`}>
      <label className={labelClass}>Enter one topic or query per line</label>
      <textarea className={`${inputClass} h-36`} value={intentTopics} onChange={(e) => setIntentTopics(e.target.value)} />
      <div className="flex gap-2">
        <CopyBtn text={intentCsv} label="Copy CSV" />
        <button type="button" className={secondaryBtnClass} onClick={() => downloadText(intentCsv, 'search-intent-plan.csv', 'text/csv')}>
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>
      <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
        {classified.map((r, i) => (
          <div key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
            <span className="text-ink dark:text-stone-100">{r.topic}</span>
            <span className="font-mono text-xs font-semibold text-vermilion">{r.intent}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===========================================================================
// 2. WEBSITE PERFORMANCE & TESTING (17 tools)
// ===========================================================================

function minifyHtml(raw: string): string {
  return raw
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function minifyCss(raw: string): string {
  return raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJsSafe(raw: string): string {
  let out = '';
  let i = 0;
  let quote: string | null = null;
  while (i < raw.length) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < raw.length && raw[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (/\s/.test(ch)) {
      if (out.length && !/\s$/.test(out)) out += ch === '\n' ? '\n' : ' ';
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}

export function PerformanceToolRouter({ toolId }: { toolId: string }) {
  const [code, setCode] = useState(
    toolId === 'css-minifier'
      ? `/* Primary button styles */\n.btn {\n  display: inline-flex;\n  padding: 12px 20px;\n  border-radius: 8px;\n  background: #202321;\n  color: #f7f5ef;\n}\n`
      : toolId === 'js-minifier'
      ? `// Calculate total price with tax\nexport function calcTotal(price, rate) {\n  const tax = price * rate;\n  return Number((price + tax).toFixed(2));\n}\n`
      : `<!-- Hero section -->\n<div class="hero">\n  <h1>Hello World</h1>\n  <p>Fast, clean, privacy-first web tools.</p>\n</div>`
  );
  const [budgets, setBudgets] = useState({ html: 25, css: 45, js: 180, fonts: 80, images: 420, other: 40 });
  const [budgetLimit, setBudgetLimit] = useState(1000);
  const [lcp, setLcp] = useState(2.1);
  const [inp, setInp] = useState(140);
  const [cls, setCls] = useState(0.05);
  const [previewWidth, setPreviewWidth] = useState(375);
  const [vpZoom, setVpZoom] = useState(true);
  const [themeColor, setThemeColor] = useState('#F7F5EF');
  const [mqMin, setMqMin] = useState(768);
  const [mqDark, setMqDark] = useState(true);
  const [mqMotion, setMqMotion] = useState(true);
  const [cacheType, setCacheType] = useState<'static' | 'html' | 'api'>('static');
  const [payloadKB, setPayloadKB] = useState(750);

  if (toolId === 'html-minifier' || toolId === 'css-minifier' || toolId === 'js-minifier' || toolId === 'code-size-calculator') {
    const out =
      toolId === 'css-minifier'
        ? minifyCss(code)
        : toolId === 'js-minifier'
        ? minifyJsSafe(code)
        : minifyHtml(code);
    const inBytes = new TextEncoder().encode(code).length;
    const outBytes = new TextEncoder().encode(out).length;
    const saved = inBytes > 0 ? Math.max(0, ((inBytes - outBytes) / inBytes) * 100) : 0;
    const estGzip = Math.round(outBytes * 0.34);

    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Input code</label>
        <textarea className={`${inputClass} h-44 font-mono text-xs`} value={code} onChange={(e) => setCode(e.target.value)} />
        <StatRow
          items={[
            { label: 'Original UTF-8', value: formatBytes(inBytes) },
            { label: toolId === 'code-size-calculator' ? 'Lines' : 'Minified', value: toolId === 'code-size-calculator' ? String(code.split(/\r?\n/).length) : formatBytes(outBytes) },
            { label: 'Savings', value: `${saved.toFixed(1)}%`, accent: true },
            { label: 'Rough gzip est.', value: formatBytes(estGzip) },
          ]}
        />
        {toolId !== 'code-size-calculator' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className={labelClass}>Minified output</label>
              <div className="flex gap-2">
                <CopyBtn text={out} />
                <button
                  type="button"
                  className={secondaryBtnClass}
                  onClick={() => downloadText(out, `minified.${toolId === 'css-minifier' ? 'css' : toolId === 'js-minifier' ? 'js' : 'html'}`)}
                >
                  <Download className="h-4 w-4" /> Download
                </button>
              </div>
            </div>
            <textarea readOnly className={`${inputClass} h-36 font-mono text-xs bg-ivory/40`} value={out} />
          </div>
        )}
      </div>
    );
  }

  if (toolId === 'page-weight-estimator' || toolId === 'bundle-size-calculator') {
    const total = Object.values(budgets).reduce((a, b) => a + b, 0);
    const over = total > budgetLimit;
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(budgets).map(([k, v]) => (
            <div key={k}>
              <label className={labelClass}>{k.toUpperCase()} (KB)</label>
              <input
                type="number"
                min={0}
                className={`${inputClass} mt-1 font-mono`}
                value={v}
                onChange={(e) => setBudgets((prev) => ({ ...prev, [k]: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </div>
          ))}
          <div>
            <label className={labelClass}>Target Budget (KB)</label>
            <input
              type="number"
              min={1}
              className={`${inputClass} mt-1 font-mono`}
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(Math.max(1, Number(e.target.value) || 1000))}
            />
          </div>
        </div>
        <StatRow
          items={[
            { label: 'Total Weight', value: `${total} KB (${(total / 1024).toFixed(2)} MB)`, accent: over },
            { label: 'Budget Status', value: over ? `+${total - budgetLimit} KB over` : `${budgetLimit - total} KB spare` },
            { label: '4G est. (~10 Mbps)', value: `${((total * 8) / 10000).toFixed(2)} s` },
            { label: '3G est. (~1.5 Mbps)', value: `${((total * 8) / 1500).toFixed(2)} s` },
          ]}
        />
        <div className="space-y-2">
          {Object.entries(budgets).map(([k, v]) => (
            <div key={k} className="flex items-center gap-3 text-xs">
              <span className="w-16 uppercase font-mono text-muted">{k}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-soft dark:bg-night-raised">
                <div className="h-full bg-ink dark:bg-stone-200" style={{ width: `${total ? (v / total) * 100 : 0}%` }} />
              </div>
              <span className="w-20 text-right font-mono tabular-nums">{v} KB</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (toolId === 'core-web-vitals-guide-calc') {
    const rate = (val: number, good: number, poor: number) =>
      val <= good ? 'Good' : val <= poor ? 'Needs Improvement' : 'Poor';
    return (
      <div className={`${panelClass} space-y-5`}>
        <InlineAlert tone="info">
          Enter values you already measured in your browser or field report. This tool does NOT run remote Lighthouse crawls.
        </InlineAlert>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>LCP (seconds)</label>
            <input type="number" step="0.1" min={0} className={`${inputClass} mt-1 font-mono`} value={lcp} onChange={(e) => setLcp(Number(e.target.value) || 0)} />
            <p className="mt-1 text-xs text-muted">Good ≤ 2.5s · Poor &gt; 4.0s</p>
          </div>
          <div>
            <label className={labelClass}>INP (milliseconds)</label>
            <input type="number" step="10" min={0} className={`${inputClass} mt-1 font-mono`} value={inp} onChange={(e) => setInp(Number(e.target.value) || 0)} />
            <p className="mt-1 text-xs text-muted">Good ≤ 200ms · Poor &gt; 500ms</p>
          </div>
          <div>
            <label className={labelClass}>CLS (unitless)</label>
            <input type="number" step="0.01" min={0} className={`${inputClass} mt-1 font-mono`} value={cls} onChange={(e) => setCls(Number(e.target.value) || 0)} />
            <p className="mt-1 text-xs text-muted">Good ≤ 0.1 · Poor &gt; 0.25</p>
          </div>
        </div>
        <StatRow
          items={[
            { label: 'LCP Rating', value: rate(lcp, 2.5, 4), accent: lcp > 2.5 },
            { label: 'INP Rating', value: rate(inp, 200, 500), accent: inp > 200 },
            { label: 'CLS Rating', value: rate(cls, 0.1, 0.25), accent: cls > 0.1 },
            {
              label: 'Overall',
              value: lcp <= 2.5 && inp <= 200 && cls <= 0.1 ? 'All Good' : 'Review Metrics',
            },
          ]}
        />
      </div>
    );
  }

  if (toolId === 'responsive-screen-tester') {
    const safeHtml = sanitizeHtml(code, true);
    const presets = [
      ['320px Small', 320],
      ['375px Mobile', 375],
      ['430px Large Phone', 430],
      ['768px Tablet', 768],
      ['1024px Laptop', 1024],
    ] as const;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap gap-2">
          {presets.map(([label, w]) => (
            <button
              key={w}
              type="button"
              onClick={() => setPreviewWidth(w)}
              className={previewWidth === w ? primaryBtnClass : secondaryBtnClass}
            >
              {label}
            </button>
          ))}
        </div>
        <label className={labelClass}>Sanitized HTML snippet to preview</label>
        <textarea className={`${inputClass} h-28 font-mono text-xs`} value={code} onChange={(e) => setCode(e.target.value)} />
        <div className="overflow-x-auto rounded-lg border border-stone-line bg-stone-soft/50 p-4 dark:border-night-line">
          <div
            className="mx-auto rounded-lg border border-stone-line bg-white p-4 text-ink shadow-xs transition-all"
            style={{ width: `${previewWidth}px`, maxWidth: '100%' }}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
          <p className="mt-2 text-center font-mono text-xs text-muted">Simulated viewport width: {previewWidth}px</p>
        </div>
      </div>
    );
  }

  if (toolId === 'viewport-meta-generator') {
    const snippet = `<meta name="viewport" content="width=device-width, initial-scale=1.0${vpZoom ? '' : ', maximum-scale=1.0'}" />\n<meta name="theme-color" content="${themeColor}" />`;
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className="flex items-center gap-2 text-sm text-graphite dark:text-stone-300">
          <input type="checkbox" checked={vpZoom} onChange={(e) => setVpZoom(e.target.checked)} className="accent-vermilion" />
          Allow pinch-to-zoom (recommended for WCAG accessibility)
        </label>
        <div>
          <label className={labelClass}>Theme color</label>
          <input type="color" value={themeColor} onChange={(e) => setThemeColor(e.target.value)} className="mt-1 h-10 w-20 rounded border border-stone-line" />
        </div>
        <div className="flex justify-end"><CopyBtn text={snippet} /></div>
        <pre className="overflow-x-auto rounded-lg bg-ivory/70 p-4 font-mono text-xs dark:bg-night-raised">{snippet}</pre>
      </div>
    );
  }

  if (toolId === 'media-query-generator') {
    const snippet = [
      `@media (min-width: ${mqMin}px) {\n  .layout {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}`,
      mqDark ? `\n@media (prefers-color-scheme: dark) {\n  :root { color-scheme: dark; }\n}` : '',
      mqMotion ? `\n@media (prefers-reduced-motion: reduce) {\n  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }\n}` : '',
    ].join('\n');
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-3 items-center">
          <div>
            <label className={labelClass}>Min-width (px)</label>
            <input type="number" className={`${inputClass} mt-1 font-mono`} value={mqMin} onChange={(e) => setMqMin(Number(e.target.value) || 768)} />
          </div>
          <label className="flex items-center gap-2 text-sm pt-5">
            <input type="checkbox" checked={mqDark} onChange={(e) => setMqDark(e.target.checked)} className="accent-vermilion" /> Include dark mode
          </label>
          <label className="flex items-center gap-2 text-sm pt-5">
            <input type="checkbox" checked={mqMotion} onChange={(e) => setMqMotion(e.target.checked)} className="accent-vermilion" /> Include reduced motion
          </label>
        </div>
        <div className="flex justify-end"><CopyBtn text={snippet} /></div>
        <pre className="overflow-x-auto rounded-lg bg-ivory/70 p-4 font-mono text-xs dark:bg-night-raised">{snippet}</pre>
      </div>
    );
  }

  if (toolId === 'caching-header-generator') {
    const header =
      cacheType === 'static'
        ? 'Cache-Control: public, max-age=31536000, immutable'
        : cacheType === 'html'
        ? 'Cache-Control: public, max-age=0, must-revalidate'
        : 'Cache-Control: private, no-store, max-age=0';
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap gap-2">
          {(['static', 'html', 'api'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setCacheType(t)} className={cacheType === t ? primaryBtnClass : secondaryBtnClass}>
              {t === 'static' ? 'Hashed static assets' : t === 'html' ? 'HTML documents' : 'Private API / sensitive'}
            </button>
          ))}
        </div>
        <div className="flex justify-end"><CopyBtn text={header} /></div>
        <pre className="overflow-x-auto rounded-lg bg-ivory/70 p-4 font-mono text-xs dark:bg-night-raised">{header}</pre>
      </div>
    );
  }

  if (toolId === 'network-download-time-estimator') {
    const speeds = [
      ['Slow 3G (0.4 Mbps)', 0.4],
      ['Fast 3G (1.5 Mbps)', 1.5],
      ['4G LTE (12 Mbps)', 12],
      ['5G (100 Mbps)', 100],
      ['Home Wi-Fi (50 Mbps)', 50],
      ['Fiber (500 Mbps)', 500],
    ] as const;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div>
          <label className={labelClass}>Payload size (KB)</label>
          <input type="number" min={1} className={`${inputClass} mt-1 max-w-xs font-mono`} value={payloadKB} onChange={(e) => setPayloadKB(Math.max(1, Number(e.target.value) || 1))} />
        </div>
        <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {speeds.map(([label, mbps]) => {
            const sec = (payloadKB * 8) / (mbps * 1000);
            return (
              <div key={label} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span>{label}</span>
                <span className="font-mono font-bold tabular-nums">{sec < 0.1 ? `${Math.round(sec * 1000)} ms` : `${sec.toFixed(2)} s`}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (toolId === 'browser-feature-support-checker') {
    const hasWin = typeof window !== 'undefined';
    const features = hasWin
      ? [
          ['Web Crypto API (crypto.subtle)', !!window.crypto?.subtle],
          ['Web Workers', typeof Worker !== 'undefined'],
          ['HTML5 Canvas 2D', !!document.createElement('canvas').getContext?.('2d')],
          ['Web Audio API', 'AudioContext' in window || 'webkitAudioContext' in window],
          ['MediaRecorder API', typeof MediaRecorder !== 'undefined'],
          ['Clipboard API', !!navigator.clipboard?.writeText],
          ['localStorage', (() => { try { return !!window.localStorage; } catch { return false; } })()],
          ['BarcodeDetector API', 'BarcodeDetector' in window],
          ['Intl.DateTimeFormat', typeof Intl?.DateTimeFormat === 'function'],
          ['WebAssembly', typeof WebAssembly === 'object'],
          ['DOMParser', typeof DOMParser !== 'undefined'],
          ['URL.createObjectURL', typeof URL?.createObjectURL === 'function'],
        ]
      : [];
    return (
      <div className={panelClass}>
        <p className="text-xs text-muted mb-4">Live feature detection executed inside your current browser tab.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {features.map(([label, ok]) => (
            <div key={String(label)} className="flex items-center justify-between rounded-lg border border-stone-soft px-3.5 py-2.5 text-sm dark:border-night-line">
              <span>{String(label)}</span>
              <span className={`font-mono text-xs font-bold ${ok ? 'text-olive' : 'text-vermilion'}`}>
                {ok ? 'SUPPORTED' : 'MISSING'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (toolId === 'image-optimization-checklist') {
    return (
      <InteractiveChecklist
        storageKey="tl-chk-img-opt"
        filename="image-optimization-checklist.md"
        title="Image Optimization Checklist"
        groups={[
          {
            title: 'Format & Sizing',
            items: [
              'Export photos as WebP or JPG rather than oversized PNG.',
              'Resize assets to rendered display dimensions (avoid shipping 4000px hero photos into 800px slots).',
              'Provide explicit width and height attributes to prevent layout shift (CLS).',
            ],
          },
          {
            title: 'Delivery',
            items: [
              'Add loading="lazy" on below-the-fold images only.',
              'Avoid lazy-loading the primary above-the-fold hero LCP image.',
              'Strip unnecessary EXIF metadata on public web assets.',
            ],
          },
        ]}
      />
    );
  }

  if (toolId === 'mobile-compatibility-checklist') {
    return (
      <InteractiveChecklist
        storageKey="tl-chk-mobile-compat"
        filename="mobile-compatibility-checklist.md"
        title="Mobile & Cross-Browser Compatibility Checklist"
        groups={[
          {
            title: 'Layout (320px+)',
            items: [
              'Zero horizontal page overflow at 320px, 375px, 390px, and 430px.',
              'Interactive buttons and links meet comfortable touch targets (≥ 44×44px).',
              'Body text stays readable (≥ 14–16px) without pinching to zoom.',
            ],
          },
          {
            title: 'Browser Fallbacks',
            items: [
              'Feature-detect optional APIs (Clipboard, BarcodeDetector, MediaRecorder).',
              'Avoid disabling user pinch-zoom in viewport meta tags.',
              'Verify dark/light contrast on Safari iOS, Chrome Android, Firefox, and Edge.',
            ],
          },
        ]}
      />
    );
  }

  if (toolId === 'critical-css-checklist') {
    return (
      <InteractiveChecklist
        storageKey="tl-chk-critical-css"
        filename="critical-css-checklist.md"
        title="Critical CSS Checklist"
        groups={[
          {
            title: 'Above-the-Fold Styles',
            items: [
              'Keep header, hero typography, and primary layout styles minimal and fast to parse.',
              'Remove unused CSS selectors and duplicate utility rules.',
              'Avoid heavy @import chains inside CSS files.',
            ],
          },
          {
            title: 'Fonts & Paint',
            items: [
              'Use font-display: swap or system font stacks to prevent invisible text.',
              'Reserve space for ads, embeds, and images to avoid CLS.',
            ],
          },
        ]}
      />
    );
  }

  return (
    <InteractiveChecklist
      storageKey="tl-chk-web-perf"
      filename="website-performance-checklist.md"
      title="Website Performance Checklist"
      groups={[
        {
          title: 'Assets & Bundles',
          items: [
            'Minify HTML, CSS, and JavaScript payloads before deployment.',
            'Lazy-load secondary tools and routes on demand.',
            'Compress images to WebP/JPG and avoid shipping giant uncompressed PNGs.',
          ],
        },
        {
          title: 'Caching & Rendering',
          items: [
            'Serve immutable Cache-Control headers on hashed JS/CSS assets.',
            'Keep third-party scripts and external trackers to an absolute minimum.',
            'Measure real LCP, INP, and CLS on mid-range mobile devices.',
          ],
        },
      ]}
    />
  );
}

// ===========================================================================
// 3. ACCESSIBILITY TOOLS (12 tools)
// ===========================================================================

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relLuminance(hexToRgb(hexA));
  const l2 = relLuminance(hexToRgb(hexB));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const ARIA_REF = [
  { role: 'aria-label', kind: 'Property', usage: 'Accessible name for icon buttons or landmarks without visible text.' },
  { role: 'aria-labelledby', kind: 'Property', usage: 'References the ID of a visible heading or label element.' },
  { role: 'aria-describedby', kind: 'Property', usage: 'Links form inputs to help text or inline validation errors.' },
  { role: 'aria-expanded', kind: 'State', usage: 'Indicates whether a dropdown, accordion, or menu is open (true/false).' },
  { role: 'aria-hidden', kind: 'State', usage: 'Hides decorative icons/elements from screen readers (true/false).' },
  { role: 'aria-live', kind: 'Property', usage: 'Announces dynamic updates ("polite" or "assertive") to assistive tech.' },
  { role: 'aria-current', kind: 'State', usage: 'Marks the current page ("page") or step in navigation.' },
  { role: 'role="dialog"', kind: 'Role', usage: 'Modal dialog container (pair with aria-modal="true" and focus trap).' },
  { role: 'role="alert"', kind: 'Role', usage: 'Urgent error or warning announced immediately.' },
  { role: 'role="status"', kind: 'Role', usage: 'Polite status message (e.g., "Saved successfully").' },
];

export function AccessibilityToolRouter({ toolId }: { toolId: string }) {
  const [text, setText] = useState(
    'Clear, short sentences help every reader understand your page quickly. Avoid jargon where plain words work better.'
  );
  const [fontSize, setFontSize] = useState(16);
  const [lineHeight, setLineHeight] = useState(1.6);
  const [measureCh, setMeasureCh] = useState(65);
  const [baseColor, setBaseColor] = useState('#202321');
  const [htmlSnippet, setHtmlSnippet] = useState(
    `<img src="team.jpg" />\n<img src="logo.png" alt="IMG_0234.png" />\n<h1>Page Title</h1>\n<h3>Skipped H2 Heading</h3>\n<a href="/docs">click here</a>\n<div onclick="save()">Save</div>\n<button aria-label="Close"></button>\n<input type="email" name="email" placeholder="Email" />`
  );
  const [ariaQuery, setAriaQuery] = useState('');
  const [orgName, setOrgName] = useState('Example Organization');
  const [siteUrl, setSiteUrl] = useState('https://example.org');
  const [contactEmail, setContactEmail] = useState('accessibility@example.org');
  const [issues, setIssues] = useState<{ area: string; issue: string; severity: string }[]>([
    { area: 'Header menu', issue: 'Missing visible keyboard focus outline on mobile close button', severity: 'High' },
  ]);
  const [newIssue, setNewIssue] = useState({ area: '', issue: '', severity: 'Medium' });

  if (toolId === 'text-readability-checker') {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const sentences = Math.max(1, text.split(/[.!?]+/).filter((s) => s.trim()).length);
    const syllables = text
      .toLowerCase()
      .split(/\s+/)
      .reduce((acc, w) => acc + Math.max(1, (w.match(/[aeiouy]+/g) ?? []).length), 0);
    const ease = words ? Math.round(206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)) : 0;
    const grade = words ? Math.max(0, 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59) : 0;
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Paste copy to check readability</label>
        <textarea className={`${inputClass} h-36`} value={text} onChange={(e) => setText(e.target.value)} />
        <StatRow
          items={[
            { label: 'Flesch Reading Ease', value: String(ease), accent: ease < 50 },
            { label: 'Est. Grade Level', value: grade.toFixed(1) },
            { label: 'Avg Words / Sentence', value: (words / sentences).toFixed(1) },
            { label: 'Words / Sentences', value: `${words} / ${sentences}` },
          ]}
        />
      </div>
    );
  }

  if (toolId === 'font-size-checker') {
    const rem = (fontSize / 16).toFixed(3);
    const pt = (fontSize * 0.75).toFixed(1);
    const okSize = fontSize >= 16;
    const okLh = lineHeight >= 1.5;
    const okMeasure = measureCh >= 45 && measureCh <= 80;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Body font size (px)</label>
            <input type="number" min={8} max={72} className={`${inputClass} mt-1 font-mono`} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value) || 16)} />
          </div>
          <div>
            <label className={labelClass}>Line height ratio</label>
            <input type="number" step="0.05" min={1} max={3} className={`${inputClass} mt-1 font-mono`} value={lineHeight} onChange={(e) => setLineHeight(Number(e.target.value) || 1.5)} />
          </div>
          <div>
            <label className={labelClass}>Line measure (ch)</label>
            <input type="number" min={20} max={140} className={`${inputClass} mt-1 font-mono`} value={measureCh} onChange={(e) => setMeasureCh(Number(e.target.value) || 65)} />
          </div>
        </div>
        <StatRow
          items={[
            { label: 'Size (rem / pt)', value: `${rem}rem / ${pt}pt`, accent: !okSize },
            { label: 'WCAG Size Tip', value: okSize ? 'Comfortable (≥16px)' : 'Small for body' },
            { label: 'Line Height', value: okLh ? 'WCAG OK (≥1.5)' : 'Tight', accent: !okLh },
            { label: 'Line Width', value: okMeasure ? 'Ideal (45–80ch)' : 'Review width', accent: !okMeasure },
          ]}
        />
        <p
          className="rounded-lg border border-stone-soft bg-white p-4 text-ink"
          style={{ fontSize: `${fontSize}px`, lineHeight, maxWidth: `${measureCh}ch` }}
        >
          Live typography preview: Readable body text scales comfortably across phones, tablets, and wide monitors without forcing horizontal scrolling or zoomed squinting.
        </p>
      </div>
    );
  }

  if (toolId === 'accessible-color-palette-generator') {
    const backgrounds = ['#FFFFFF', '#F7F5EF', '#EFECE4', '#202321', '#141716', '#0F172A'];
    const pairs = backgrounds.map((bg) => {
      const ratio = contrastRatio(baseColor, bg);
      return { bg, ratio, aa: ratio >= 4.5, aaa: ratio >= 7 };
    });
    return (
      <div className={`${panelClass} space-y-5`}>
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className={labelClass}>Foreground / brand color</label>
            <div className="mt-1 flex items-center gap-2">
              <input type="color" value={baseColor} onChange={(e) => setBaseColor(e.target.value)} className="h-10 w-16 rounded border border-stone-line" />
              <input className={`${inputClass} w-32 font-mono`} value={baseColor} onChange={(e) => setBaseColor(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pairs.map((p) => (
            <div key={p.bg} className="rounded-xl border border-stone-line p-4" style={{ background: p.bg, color: baseColor }}>
              <p className="font-display text-lg font-bold">Sample Text</p>
              <p className="mt-1 font-mono text-xs">{baseColor} on {p.bg}</p>
              <p className="mt-2 font-mono text-xs font-bold">
                {p.ratio.toFixed(2)}:1 · {p.aaa ? 'AAA PASS' : p.aa ? 'AA PASS' : 'FAIL (<4.5:1)'}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (
    toolId === 'image-alt-text-checklist' ||
    toolId === 'heading-hierarchy-checker' ||
    toolId === 'link-text-checker' ||
    toolId === 'accessible-button-checker' ||
    toolId === 'accessible-form-checklist'
  ) {
    const findings: string[] = [];
    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(htmlSnippet, 'text/html');
      if (toolId === 'image-alt-text-checklist') {
        doc.querySelectorAll('img').forEach((img, idx) => {
          const alt = img.getAttribute('alt');
          if (alt === null) findings.push(`Image #${idx + 1} (${img.getAttribute('src') ?? 'no src'}): Missing alt attribute.`);
          else if (/\.(png|jpe?g|webp|gif)$/i.test(alt) || /^IMG_\d+/i.test(alt)) findings.push(`Image #${idx + 1}: Alt looks like a filename ("${alt}").`);
        });
      }
      if (toolId === 'heading-hierarchy-checker') {
        const hs = Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((el) => Number(el.tagName[1]));
        if (hs.filter((l) => l === 1).length > 1) findings.push('Multiple <h1> elements detected.');
        for (let i = 1; i < hs.length; i++) {
          if (hs[i] - hs[i - 1] > 1) findings.push(`Skipped heading level: H${hs[i - 1]} jumped directly to H${hs[i]}.`);
        }
      }
      if (toolId === 'link-text-checker') {
        doc.querySelectorAll('a').forEach((a, idx) => {
          const label = (a.textContent ?? '').trim().toLowerCase();
          if (!label && !a.getAttribute('aria-label')) findings.push(`Link #${idx + 1}: Empty link text.`);
          else if (['click here', 'read more', 'more', 'here', 'link'].includes(label)) findings.push(`Link #${idx + 1}: Vague anchor text "${label}".`);
        });
      }
      if (toolId === 'accessible-button-checker') {
        doc.querySelectorAll('[onclick]').forEach((el) => {
          if (!['BUTTON', 'A'].includes(el.tagName)) findings.push(`Clickable <${el.tagName.toLowerCase()}> should be a native <button>.`);
        });
        doc.querySelectorAll('button').forEach((btn, idx) => {
          if (!(btn.textContent ?? '').trim() && !btn.getAttribute('aria-label')) findings.push(`Button #${idx + 1}: Missing text or aria-label.`);
        });
      }
      if (toolId === 'accessible-form-checklist') {
        doc.querySelectorAll('input,select,textarea').forEach((el, idx) => {
          const id = el.getAttribute('id');
          const hasLabel = id ? !!doc.querySelector(`label[for="${id}"]`) : false;
          if (!hasLabel && !el.getAttribute('aria-label')) {
            findings.push(`Control #${idx + 1} (<${el.tagName.toLowerCase()} name="${el.getAttribute('name') ?? ''}">): Missing <label for="..."> or aria-label.`);
          }
        });
      }
    }

    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Paste HTML snippet to inspect locally</label>
        <textarea className={`${inputClass} h-44 font-mono text-xs`} value={htmlSnippet} onChange={(e) => setHtmlSnippet(e.target.value)} />
        {findings.length === 0 ? (
          <InlineAlert tone="success">No automated issues flagged for this check. Still verify manually with keyboard & screen reader.</InlineAlert>
        ) : (
          <div className="space-y-2">
            {findings.map((f, i) => (
              <div key={i} className="rounded-lg border border-vermilion/30 bg-vermilion/5 px-4 py-2.5 text-sm text-ink dark:text-stone-100">
                {f}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (toolId === 'aria-attribute-reference') {
    const filtered = ARIA_REF.filter((r) =>
      `${r.role} ${r.kind} ${r.usage}`.toLowerCase().includes(ariaQuery.trim().toLowerCase())
    );
    return (
      <div className={`${panelClass} space-y-4`}>
        <input className={inputClass} placeholder="Search ARIA roles, states, or properties..." value={ariaQuery} onChange={(e) => setAriaQuery(e.target.value)} />
        <p className="text-xs text-muted">First rule of ARIA: Always prefer native semantic HTML (&lt;button&gt;, &lt;nav&gt;, &lt;label&gt;) before adding ARIA.</p>
        <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {filtered.map((r) => (
            <div key={r.role} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
              <div>
                <code className="font-mono text-sm font-bold text-vermilion">{r.role}</code>
                <p className="mt-1 text-xs text-graphite dark:text-stone-300">{r.usage}</p>
              </div>
              <span className="font-mono text-xs text-muted">{r.kind}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (toolId === 'accessibility-statement-generator') {
    const stmt = `# Accessibility Statement for ${orgName}\n\n${orgName} is committed to improving digital accessibility for people using ${siteUrl}.\n\n## Efforts & Standards\nWe aim to align with WCAG 2.2 Level AA practices including semantic HTML, keyboard navigation, readable typography, and sufficient color contrast.\n\n## Feedback & Contact\nIf you encounter an accessibility barrier, please contact us at ${contactEmail}.\n\n## Disclaimer\n*This statement is an informational starter draft and is not legal advice.*`;
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Informational template only — not legal advice.</InlineAlert>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Organization</label>
            <input className={`${inputClass} mt-1`} value={orgName} onChange={(e) => setOrgName(e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Website URL</label>
            <input className={`${inputClass} mt-1`} value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Contact Email</label>
            <input className={`${inputClass} mt-1`} value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <CopyBtn text={stmt} label="Copy Markdown" />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(stmt, 'accessibility-statement.md', 'text/markdown')}>
            <Download className="h-4 w-4" /> Export .md
          </button>
        </div>
        <pre className="whitespace-pre-wrap rounded-lg bg-ivory/60 p-4 text-xs leading-relaxed dark:bg-night-raised">{stmt}</pre>
      </div>
    );
  }

  if (toolId === 'accessibility-audit-report-generator') {
    const reportMd = [
      '# Accessibility Audit Report',
      '',
      '| Area | Observation | Severity |',
      '| --- | --- | --- |',
      ...issues.map((it) => `| ${it.area} | ${it.issue} | ${it.severity} |`),
    ].join('\n');
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-3 sm:grid-cols-4">
          <input className={inputClass} placeholder="Page / Component" value={newIssue.area} onChange={(e) => setNewIssue((p) => ({ ...p, area: e.target.value }))} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Observation / barrier" value={newIssue.issue} onChange={(e) => setNewIssue((p) => ({ ...p, issue: e.target.value }))} />
          <select className={inputClass} value={newIssue.severity} onChange={(e) => setNewIssue((p) => ({ ...p, severity: e.target.value }))}>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={primaryBtnClass}
            onClick={() => {
              if (!newIssue.area.trim() || !newIssue.issue.trim()) return;
              setIssues((p) => [...p, newIssue]);
              setNewIssue({ area: '', issue: '', severity: 'Medium' });
            }}
          >
            <Plus className="h-4 w-4" /> Add finding
          </button>
          <CopyBtn text={reportMd} label="Copy Markdown" />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(reportMd, 'accessibility-audit-report.md', 'text/markdown')}>
            <Download className="h-4 w-4" /> Export .md
          </button>
        </div>
        <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {issues.map((it, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-ink dark:text-stone-100">{it.area} · <span className="text-vermilion font-mono text-xs">{it.severity}</span></p>
                <p className="text-xs text-graphite dark:text-stone-300">{it.issue}</p>
              </div>
              <button type="button" aria-label="Delete finding" onClick={() => setIssues((p) => p.filter((_, i) => i !== idx))} className="text-muted hover:text-vermilion">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // keyboard-navigation-checklist
  return (
    <InteractiveChecklist
      storageKey="tl-chk-keyboard-nav"
      filename="keyboard-navigation-checklist.md"
      title="Keyboard Navigation Checklist"
      groups={[
        {
          title: 'Focus & Order',
          items: [
            'All interactive actions are reachable via Tab / Shift+Tab.',
            'Visible :focus-visible outline clearly highlights the active control.',
            'Tab sequence matches the visual reading order.',
          ],
        },
        {
          title: 'Widgets & Modals',
          items: [
            'Escape closes open menus, dialogs, and drawers.',
            'Focus returns to the triggering button when a modal closes.',
            'Zero keyboard traps anywhere in the interface.',
          ],
        },
      ]}
    />
  );
}
