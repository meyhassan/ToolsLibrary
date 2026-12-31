import React, { useState } from 'react';
import { Check, Copy, Download, Plus, Trash2, Upload } from 'lucide-react';
import { marked } from 'marked';
import {
  InlineAlert,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/ToolUI';
import { copyToClipboard, downloadBlob, downloadText, formatBytes } from '../../lib/fileUtils';
import { escapeXml, sanitizeHtml } from '../../lib/safeHtml';
import { loadStored, saveStored, stringifyCsv } from '../../lib/dataToolUtils';
import { parseStlBuffer, type StlInfo } from '../../lib/stlParser';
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

async function exportDocxFromText(title: string, body: string, filename: string) {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import('docx');
  const lines = body.split(/\r?\n/);
  const children = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
    }),
    ...lines.map((line) => {
      if (line.startsWith('## ')) {
        return new Paragraph({ text: line.slice(3), heading: HeadingLevel.HEADING_2, spacing: { before: 180, after: 80 } });
      }
      if (line.startsWith('# ')) {
        return new Paragraph({ text: line.slice(2), heading: HeadingLevel.HEADING_1, spacing: { before: 200, after: 100 } });
      }
      return new Paragraph({
        children: [new TextRun({ text: line })],
        spacing: { after: 60 },
      });
    }),
  ];
  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, filename);
}

// ===========================================================================
// 1. DATA PRIVACY & COMPLIANCE (12)
// ===========================================================================

export function PrivacyComplianceToolRouter({ toolId }: { toolId: string }) {
  const [org, setOrg] = useState('Example Organization');
  const [site, setSite] = useState('https://example.org');
  const [email, setEmail] = useState('privacy@example.org');
  const [collects, setCollects] = useState('Contact form name & email, server access logs, and optional local browser preferences');
  const [retention, setRetention] = useState('12 months');
  const [ropa, setRopa] = useState<{ data: string; purpose: string; storage: string; retention: string }[]>(() =>
    loadStored('tl-ropa-rows', [
      { data: 'Contact email', purpose: 'Support replies', storage: 'Email inbox', retention: '12 months' },
    ])
  );
  const [fileInfo, setFileInfo] = useState<{ name: string; type: string; size: number; modified: string; sha256: string } | null>(null);
  const [fileErr, setFileErr] = useState('');

  if (toolId === 'local-file-metadata-inspector') {
    const inspect = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      setFileErr('');
      try {
        let sha256 = 'Web Crypto unavailable (requires HTTPS/localhost)';
        if (window.crypto?.subtle) {
          const buf = await f.arrayBuffer();
          const digest = await crypto.subtle.digest('SHA-256', buf);
          sha256 = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
        }
        setFileInfo({
          name: f.name,
          type: f.type || 'unknown / binary',
          size: f.size,
          modified: new Date(f.lastModified).toISOString(),
          sha256,
        });
      } catch (err) {
        setFileErr(err instanceof Error ? err.message : 'Unable to inspect file.');
      }
    };
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Inspected 100% locally in browser memory — zero bytes are uploaded.</InlineAlert>
        <label className={`${primaryBtnClass} cursor-pointer w-fit`}>
          <Upload className="h-4 w-4" /> Choose any local file
          <input type="file" className="sr-only" onChange={inspect} />
        </label>
        {fileErr && <InlineAlert tone="error">{fileErr}</InlineAlert>}
        {fileInfo && (
          <dl className="divide-y divide-stone-soft rounded-lg border border-stone-line text-sm dark:divide-night-line dark:border-night-line">
            {[
              ['File name', fileInfo.name],
              ['MIME type', fileInfo.type],
              ['Exact size', `${formatBytes(fileInfo.size)} (${fileInfo.size.toLocaleString()} bytes)`],
              ['Last modified', fileInfo.modified],
              ['SHA-256 digest', fileInfo.sha256],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-4">
                <dt className="font-semibold text-muted">{k}</dt>
                <dd className="sm:col-span-3 font-mono text-xs break-all">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    );
  }

  if (toolId === 'privacy-policy-generator' || toolId === 'cookie-policy-generator' || toolId === 'website-terms-generator' || toolId === 'privacy-notice-generator') {
    const docText =
      toolId === 'cookie-policy-generator'
        ? `# Cookie Policy — ${org}\n\nWebsite: ${site}\nContact: ${email}\n\n## Categories\n1. **Strictly Necessary**: Required for core site navigation and security.\n2. **Functional / Preferences**: Stores local choices (e.g., theme mode) inside your browser.\n3. **Analytics / Advertising** (if applicable): Only used where disclosed and consented to.\n\n*Disclaimer: Informational starter template only — NOT legal advice.*`
        : toolId === 'website-terms-generator'
        ? `# Terms of Use — ${org}\n\nWebsite: ${site}\nContact: ${email}\n\n## 1. Use of Service\nYou agree to use ${site} lawfully and without disrupting service availability.\n\n## 2. Informational Tools\nOutputs are provided "as is" without warranties of fitness for regulated decisions.\n\n## 3. Changes\nTerms may be updated periodically.\n\n*Disclaimer: Informational starter template only — NOT legal advice.*`
        : toolId === 'privacy-notice-generator'
        ? `Privacy Notice (${org}): Information submitted via this form (${collects}) is used solely to respond to your request and retained up to ${retention}. Contact ${email} for requests. (Informational template — not legal advice.)`
        : `# Privacy Policy — ${org}\n\nEffective: ${new Date().toISOString().slice(0, 10)}\nWebsite: ${site}\nContact: ${email}\n\n## Information Processed\n${collects}\n\n## Retention\nRecords are kept only as needed, typically up to ${retention}.\n\n## Your Rights\nDepending on your jurisdiction, you may request access, correction, or deletion by emailing ${email}.\n\n*Disclaimer: Informational starter template only — NOT legal advice. Review with a qualified attorney.*`;

    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">
          Informational starter template ONLY — NOT legal advice. Review with qualified legal counsel for your jurisdiction.
        </InlineAlert>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Organization name" />
          <input className={inputClass} value={site} onChange={(e) => setSite(e.target.value)} placeholder="Website URL" />
          <input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Privacy contact email" />
          <input className={inputClass} value={retention} onChange={(e) => setRetention(e.target.value)} placeholder="Retention period" />
        </div>
        <textarea className={`${inputClass} h-20`} value={collects} onChange={(e) => setCollects(e.target.value)} placeholder="Data categories collected" />
        <div className="flex flex-wrap gap-2">
          <CopyBtn text={docText} label="Copy Markdown" />
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(docText, `${toolId}.md`, 'text/markdown')}><Download className="h-4 w-4" /> Export .md</button>
          <button type="button" className={secondaryBtnClass} onClick={() => exportDocxFromText(org, docText, `${toolId}.docx`)}><Download className="h-4 w-4" /> Export .docx</button>
        </div>
        <pre className="whitespace-pre-wrap rounded-lg bg-ivory/60 p-4 text-xs leading-relaxed dark:bg-night-raised">{docText}</pre>
      </div>
    );
  }

  if (toolId === 'personal-data-inventory-template' || toolId === 'data-retention-planner') {
    const csvOut = stringifyCsv(['Data Category', 'Purpose', 'Storage Location', 'Retention'], ropa.map((r) => [r.data, r.purpose, r.storage, r.retention]));
    const save = (next: typeof ropa) => { setRopa(next); saveStored('tl-ropa-rows', next); };
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Stored strictly in your browser localStorage. Informational planning record — not legal advice.</InlineAlert>
        {ropa.map((r, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-5 items-center">
            <input className={inputClass} value={r.data} onChange={(e) => save(ropa.map((x, j) => (j === i ? { ...x, data: e.target.value } : x)))} placeholder="Data type" />
            <input className={inputClass} value={r.purpose} onChange={(e) => save(ropa.map((x, j) => (j === i ? { ...x, purpose: e.target.value } : x)))} placeholder="Purpose" />
            <input className={inputClass} value={r.storage} onChange={(e) => save(ropa.map((x, j) => (j === i ? { ...x, storage: e.target.value } : x)))} placeholder="Storage" />
            <input className={inputClass} value={r.retention} onChange={(e) => save(ropa.map((x, j) => (j === i ? { ...x, retention: e.target.value } : x)))} placeholder="Retention" />
            <button type="button" className={secondaryBtnClass} onClick={() => save(ropa.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className={primaryBtnClass} onClick={() => save([...ropa, { data: '', purpose: '', storage: '', retention: '12 months' }])}><Plus className="h-4 w-4" /> Add entry</button>
          <button type="button" className={secondaryBtnClass} onClick={() => downloadText(csvOut, 'data-inventory.csv', 'text/csv')}><Download className="h-4 w-4" /> Export CSV</button>
        </div>
      </div>
    );
  }

  if (toolId === 'cookie-classification-reference') {
    const rows = [
      ['Session Cookie', 'Expires when browser closes', 'Temporary login or form state'],
      ['Persistent Cookie', 'Has Max-Age / Expires date', 'Saved language or preference'],
      ['HttpOnly', 'Hidden from JavaScript document.cookie', 'Session token protection'],
      ['Secure', 'Sent over HTTPS connections only', 'Prevents plaintext interception'],
      ['SameSite=Lax / Strict', 'Controls cross-site sending', 'CSRF mitigation'],
      ['localStorage', 'Client-side only (not sent in HTTP headers)', 'Offline preferences & local tools'],
    ];
    return (
      <div className={panelClass}>
        <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
          {rows.map(([k, d, u]) => (
            <div key={k} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-3">
              <strong className="font-mono text-xs text-vermilion">{k}</strong>
              <span className="text-graphite dark:text-stone-300">{d}</span>
              <span className="text-muted text-xs">{u}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <InteractiveChecklist
      storageKey={`tl-chk-${toolId}`}
      filename={`${toolId}.md`}
      title={toolId === 'cookie-consent-checklist' ? 'Cookie Consent Checklist' : toolId === 'data-breach-response-checklist' ? 'Data Breach Response Checklist' : 'Privacy Compliance & Audit Checklist'}
      note="Self-audit planning checklist — not legal certification."
      groups={[
        {
          title: 'Transparency & Minimization',
          items: [
            'Collect only the minimum data strictly required for the stated feature.',
            'Publish plain-language Privacy and Cookie notices with real contact details.',
            'Disclose third-party scripts, embeds, and external fonts accurately.',
          ],
        },
        {
          title: 'Security & Governance',
          items: [
            'Serve every page over HTTPS with secure cookie flags where used.',
            'Document retention intervals and periodic deletion procedures.',
            'Maintain a clear escalation contact plan for suspected incidents.',
          ],
        },
      ]}
    />
  );
}

// ===========================================================================
// 2. CONTENT & PUBLISHING TOOLS (18)
// ===========================================================================

export function ContentPublishingToolRouter({ toolId }: { toolId: string }) {
  const [topic, setTopic] = useState('How to Organize Digital Invoices Locally');
  const [audience, setAudience] = useState('Freelancers and small teams');
  const [formatKind, setFormatKind] = useState<'guide' | 'listicle' | 'comparison'>('guide');
  const [md, setMd] = useState(
    `# Getting Started with Local Tools\n\nWrite cleanly in **Markdown** and preview sanitized HTML offline.\n\n## Key Steps\n- Draft headings cleanly\n- Review word count\n- Export HTML or Markdown\n\n## Summary\nFast, private, and free publishing without external AI APIs.`
  );
  const [mdCompare, setMdCompare] = useState(
    `# Getting Started with Browser Tools\n\nWrite clearly in **Markdown** and preview sanitized HTML offline.\n\n## Key Steps\n- Draft headings cleanly\n- Check accessibility\n- Export HTML or Markdown`
  );
  const [feedTitle, setFeedTitle] = useState('ToolsLibrary Notes');
  const [feedUrl, setFeedUrl] = useState('https://example.org');
  const [feedXml, setFeedXml] = useState(
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Example Feed</title><link>https://example.org</link><description>Sample updates</description><item><title>First Post</title><link>https://example.org/first</link><description>Hello RSS</description></item></channel></rss>`
  );
  const [faqs, setFaqs] = useState([{ q: 'Is this tool free?', a: 'Yes, it runs completely in your browser.' }]);
  const [targetWords, setTargetWords] = useState(800);
  const [calItems, setCalItems] = useState<{ title: string; date: string; status: string }[]>(() =>
    loadStored('tl-editorial-cal', [{ title: 'Browser Privacy Guide', date: '2027-01-10', status: 'Draft' }])
  );
  const [startDate, setStartDate] = useState('2027-01-04');
  const [weeks, setWeeks] = useState(4);

  if (toolId === 'markdown-editor' || toolId === 'html-content-preview') {
    const rendered = (() => {
      if (toolId === 'html-content-preview') return sanitizeHtml(md, true);
      const raw = marked.parse(md, { async: false }) as string;
      return sanitizeHtml(raw, false);
    })();
    const words = md.trim() ? md.trim().split(/\s+/).length : 0;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-muted">{words} words · sanitized preview</span>
          <div className="flex gap-2">
            <CopyBtn text={rendered} label="Copy HTML" />
            <button type="button" className={secondaryBtnClass} onClick={() => downloadText(md, 'document.md', 'text/markdown')}><Download className="h-4 w-4" /> .md</button>
            <button type="button" className={secondaryBtnClass} onClick={() => downloadText(rendered, 'document.html', 'text/html')}><Download className="h-4 w-4" /> .html</button>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <textarea className={`${inputClass} h-80 font-mono text-xs`} value={md} onChange={(e) => setMd(e.target.value)} />
          <div className="h-80 overflow-y-auto rounded-lg border border-stone-line bg-white p-5 prose prose-sm max-w-none text-ink" dangerouslySetInnerHTML={{ __html: rendered }} />
        </div>
      </div>
    );
  }

  if (toolId === 'table-of-contents-generator') {
    const lines = md.split(/\r?\n/);
    const hs = lines
      .map((l) => l.match(/^(#{1,4})\s+(.+)/))
      .filter(Boolean)
      .map((m) => {
        const level = m![1].length;
        const text = m![2].trim();
        const slug = text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
        return `${'  '.repeat(level - 1)}- [${text}](#${slug})`;
      })
      .join('\n');
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-44 font-mono text-xs`} value={md} onChange={(e) => setMd(e.target.value)} />
        <div className="flex justify-end"><CopyBtn text={hs} label="Copy TOC Markdown" /></div>
        <pre className="whitespace-pre-wrap rounded-lg bg-ivory/60 p-4 font-mono text-xs dark:bg-night-raised">{hs || 'No Markdown headings found.'}</pre>
      </div>
    );
  }

  if (toolId === 'faq-generator') {
    const jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    }, null, 2);
    return (
      <div className={`${panelClass} space-y-4`}>
        {faqs.map((f, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-12 items-start">
            <input className={`${inputClass} sm:col-span-4`} value={f.q} onChange={(e) => setFaqs((p) => p.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} placeholder="Question" />
            <input className={`${inputClass} sm:col-span-7`} value={f.a} onChange={(e) => setFaqs((p) => p.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} placeholder="Answer" />
            <button type="button" className={`${secondaryBtnClass} sm:col-span-1`} onClick={() => setFaqs((p) => p.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className={primaryBtnClass} onClick={() => setFaqs((p) => [...p, { q: '', a: '' }])}><Plus className="h-4 w-4" /> Add Q&amp;A</button>
          <CopyBtn text={jsonLd} label="Copy FAQPage JSON-LD" />
        </div>
        <pre className="overflow-x-auto rounded-lg bg-ivory/60 p-4 font-mono text-xs dark:bg-night-raised">{jsonLd}</pre>
      </div>
    );
  }

  if (toolId === 'rss-feed-template-generator') {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>${escapeXml(feedTitle)}</title>\n    <link>${escapeXml(feedUrl)}</link>\n    <description>${escapeXml(audience)}</description>\n    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n    <item>\n      <title>${escapeXml(topic)}</title>\n      <link>${escapeXml(feedUrl)}/post</link>\n      <guid>${escapeXml(feedUrl)}/post</guid>\n      <description>${escapeXml(topic)}</description>\n    </item>\n  </channel>\n</rss>`;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-3 sm:grid-cols-3">
          <input className={inputClass} value={feedTitle} onChange={(e) => setFeedTitle(e.target.value)} placeholder="Feed title" />
          <input className={inputClass} value={feedUrl} onChange={(e) => setFeedUrl(e.target.value)} placeholder="https://example.org" />
          <input className={inputClass} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Sample item title" />
        </div>
        <div className="flex gap-2"><CopyBtn text={xml} label="Copy XML" /><button type="button" className={secondaryBtnClass} onClick={() => downloadText(xml, 'feed.xml', 'application/rss+xml')}><Download className="h-4 w-4" /> Export .xml</button></div>
        <pre className="overflow-x-auto rounded-lg bg-ivory/60 p-4 font-mono text-xs dark:bg-night-raised">{xml}</pre>
      </div>
    );
  }

  if (toolId === 'xml-rss-validator') {
    let err = '';
    let info = '';
    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(feedXml, 'application/xml');
      const parseErr = doc.querySelector('parsererror');
      if (parseErr) err = parseErr.textContent?.slice(0, 220) || 'Invalid XML syntax';
      else {
        const items = doc.querySelectorAll('item, entry').length;
        const ch = doc.querySelector('channel > title, feed > title')?.textContent ?? '(missing title)';
        info = `Valid XML · Feed title: "${ch}" · Entries/items: ${items}`;
      }
    }
    return (
      <div className={`${panelClass} space-y-4`}>
        <textarea className={`${inputClass} h-44 font-mono text-xs`} value={feedXml} onChange={(e) => setFeedXml(e.target.value)} />
        <InlineAlert tone={err ? 'error' : 'success'}>{err || info}</InlineAlert>
      </div>
    );
  }

  if (toolId === 'duplicate-text-checker' || toolId === 'text-comparison-tool') {
    const tokenize = (s: string) => new Set(s.toLowerCase().match(/\b[a-z0-9]{3,}\b/g) ?? []);
    const setA = tokenize(md);
    const setB = tokenize(mdCompare);
    const inter = Array.from(setA).filter((w) => setB.has(w)).length;
    const union = new Set([...setA, ...setB]).size;
    const jaccard = union ? (inter / union) * 100 : 0;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className={labelClass}>Draft A</label><textarea className={`${inputClass} mt-1 h-44 font-mono text-xs`} value={md} onChange={(e) => setMd(e.target.value)} /></div>
          <div><label className={labelClass}>Draft B</label><textarea className={`${inputClass} mt-1 h-44 font-mono text-xs`} value={mdCompare} onChange={(e) => setMdCompare(e.target.value)} /></div>
        </div>
        <StatRow items={[{ label: 'Vocabulary overlap (Jaccard)', value: `${jaccard.toFixed(1)}%`, accent: true }, { label: 'Shared unique words', value: String(inter) }, { label: 'Words A / B', value: `${md.trim().split(/\s+/).length} / ${mdCompare.trim().split(/\s+/).length}` }]} />
      </div>
    );
  }

  if (toolId === 'article-word-counter' || toolId === 'excerpt-generator' || toolId === 'content-formatting-tool') {
    const clean = md.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    const words = clean ? clean.split(/\s+/) : [];
    const excerpt = words.slice(0, 28).join(' ') + (words.length > 28 ? '…' : '');
    const pct = Math.min(100, Math.round((words.length / Math.max(1, targetWords)) * 100));
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="flex flex-wrap items-center gap-3">
          <label className={labelClass}>Target words</label>
          <input type="number" className={`${inputClass} w-28 font-mono`} value={targetWords} onChange={(e) => setTargetWords(Math.max(1, Number(e.target.value) || 800))} />
        </div>
        <textarea className={`${inputClass} h-44`} value={md} onChange={(e) => setMd(e.target.value)} />
        <StatRow items={[{ label: 'Words', value: `${words.length} (${pct}%)`, accent: true }, { label: 'Est. reading time', value: `${Math.max(1, Math.ceil(words.length / 220))} min` }, { label: 'Est. speaking time', value: `${Math.max(1, Math.ceil(words.length / 130))} min` }]} />
        <div className="rounded-lg border border-stone-soft bg-ivory/60 p-4 text-sm dark:border-night-line dark:bg-night-raised">
          <p className="text-xs font-semibold text-muted mb-1">Clean Excerpt Preview</p>
          <p>{excerpt}</p>
        </div>
        <CopyBtn text={toolId === 'content-formatting-tool' ? clean : excerpt} label={toolId === 'content-formatting-tool' ? 'Copy Cleaned Copy' : 'Copy Excerpt'} />
      </div>
    );
  }

  if (toolId === 'content-calendar-generator' || toolId === 'editorial-calendar-planner') {
    const generated = Array.from({ length: weeks }, (_, i) => {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i * 7);
      return { week: i + 1, date: Number.isNaN(d.getTime()) ? startDate : d.toISOString().slice(0, 10), topic: `Article Idea #${i + 1}` };
    });
    const csvOut = stringifyCsv(['Title', 'Date', 'Status'], calItems.map((c) => [c.title, c.date, c.status]));
    const save = (next: typeof calItems) => { setCalItems(next); saveStored('tl-editorial-cal', next); };
    return (
      <div className={`${panelClass} space-y-4`}>
        {toolId === 'content-calendar-generator' ? (
          <>
            <div className="flex flex-wrap gap-3">
              <input type="date" className={inputClass} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <input type="number" min={1} max={24} className={`${inputClass} w-28 font-mono`} value={weeks} onChange={(e) => setWeeks(Math.max(1, Math.min(24, Number(e.target.value) || 4)))} />
              <button type="button" className={secondaryBtnClass} onClick={() => downloadText(stringifyCsv(['Week', 'Date', 'Topic'], generated.map((g) => [String(g.week), g.date, g.topic])), 'content-calendar.csv', 'text/csv')}><Download className="h-4 w-4" /> Export CSV</button>
            </div>
            <div className="divide-y divide-stone-soft rounded-lg border border-stone-line dark:divide-night-line dark:border-night-line">
              {generated.map((g) => (
                <div key={g.week} className="flex justify-between px-4 py-2.5 text-sm font-mono">
                  <span>Week {g.week} · {g.topic}</span>
                  <span className="text-muted">{g.date}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {calItems.map((c, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-4 items-center">
                <input className={inputClass} value={c.title} onChange={(e) => save(calItems.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <input type="date" className={inputClass} value={c.date} onChange={(e) => save(calItems.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} />
                <select className={inputClass} value={c.status} onChange={(e) => save(calItems.map((x, j) => (j === i ? { ...x, status: e.target.value } : x)))}>
                  <option>Idea</option><option>Draft</option><option>Review</option><option>Live</option>
                </select>
                <button type="button" className={secondaryBtnClass} onClick={() => save(calItems.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <div className="flex gap-2">
              <button type="button" className={primaryBtnClass} onClick={() => save([...calItems, { title: 'New article', date: startDate, status: 'Idea' }])}><Plus className="h-4 w-4" /> Add item</button>
              <button type="button" className={secondaryBtnClass} onClick={() => downloadText(csvOut, 'editorial-calendar.csv', 'text/csv')}><Download className="h-4 w-4" /> Export CSV</button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (toolId === 'content-checklist-generator') {
    return (
      <InteractiveChecklist
        storageKey="tl-chk-prepublish"
        filename="pre-publish-checklist.md"
        title="Pre-Publish Content Checklist"
        groups={[
          { title: 'Accuracy & Craft', items: ['Facts, dates, and numbers verified against primary sources.', 'Opening paragraph states the core takeaway clearly.', 'Links tested and descriptive anchor text used.'] },
          { title: 'SEO & Accessibility', items: ['Unique title tag and clear meta description drafted.', 'Images include meaningful alt text and explicit dimensions.', 'H1 → H2 → H3 heading hierarchy has zero skipped levels.'] },
        ]}
      />
    );
  }

  // outline, brief, structure, frontmatter
  const generatedDoc =
    toolId === 'article-metadata-generator'
      ? `---\ntitle: "${topic}"\nslug: "${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}"\ndate: "${new Date().toISOString().slice(0, 10)}"\naudience: "${audience}"\ndraft: false\n---`
      : `# ${topic}\n**Audience:** ${audience}\n**Format:** ${formatKind}\n\n## 1. Clear Definition & Why It Matters\n- Direct 2-sentence answer to the main reader question.\n\n## 2. ${formatKind === 'comparison' ? 'Side-by-Side Comparison' : formatKind === 'listicle' ? 'Core Practical Recommendations' : 'Step-by-Step Walkthrough'}\n- Point 1\n- Point 2\n- Point 3\n\n## 3. Common Mistakes & Limits\n- Honest trade-offs to consider.\n\n## 4. Frequently Asked Questions\n- Question 1\n- Question 2`;

  return (
    <div className={`${panelClass} space-y-4`}>
      <InlineAlert tone="info">Deterministic editorial template — NOT an external AI/LLM generator.</InlineAlert>
      <div className="grid gap-3 sm:grid-cols-3">
        <input className={inputClass} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic / title" />
        <input className={inputClass} value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Target audience" />
        <select className={inputClass} value={formatKind} onChange={(e) => setFormatKind(e.target.value as 'guide' | 'listicle' | 'comparison')}>
          <option value="guide">How-To Guide</option>
          <option value="listicle">Practical List</option>
          <option value="comparison">Comparison</option>
        </select>
      </div>
      <div className="flex gap-2">
        <CopyBtn text={generatedDoc} label="Copy Markdown" />
        <button type="button" className={secondaryBtnClass} onClick={() => downloadText(generatedDoc, 'outline.md', 'text/markdown')}><Download className="h-4 w-4" /> Export .md</button>
      </div>
      <pre className="whitespace-pre-wrap rounded-lg bg-ivory/60 p-4 font-mono text-xs dark:bg-night-raised">{generatedDoc}</pre>
    </div>
  );
}

// ===========================================================================
// 3. 3D & TECHNICAL TOOLS (19)
// ===========================================================================

export function ThreeDTechnicalToolRouter({ toolId }: { toolId: string }) {
  const [shape, setShape] = useState<'box' | 'cylinder' | 'sphere' | 'cone' | 'pyramid'>(
    toolId === 'cylinder-calculator' ? 'cylinder' : toolId === 'sphere-calculator' ? 'sphere' : toolId === 'cone-calculator' ? 'cone' : toolId === 'pyramid-calculator' ? 'pyramid' : 'box'
  );
  const [a, setA] = useState(10);
  const [b, setB] = useState(6);
  const [c, setC] = useState(8);
  const [deg, setDeg] = useState(45);
  const [p1, setP1] = useState<[number, number, number]>([1, 2, 3]);
  const [p2, setP2] = useState<[number, number, number]>([4, 6, 8]);
  const [scaleDen, setScaleDen] = useState(50);
  const [realVal, setRealVal] = useState(250);
  const [stlInfo, setStlInfo] = useState<StlInfo | null>(null);
  const [stlErr, setStlErr] = useState('');
  const [printVolCm3, setPrintVolCm3] = useState(42);
  const [density, setDensity] = useState(1.24);
  const [spoolPrice, setSpoolPrice] = useState(22);
  const [printSpeed, setPrintSpeed] = useState(10);
  const [vertsText, setVertsText] = useState('0, 0, 0\n12, 4, 2\n-3, 18, 9\n5, 7, 14');

  if (toolId === 'stl-file-info-viewer') {
    const loadStl = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      setStlErr('');
      setStlInfo(null);
      try {
        const buf = await f.arrayBuffer();
        setStlInfo(parseStlBuffer(buf));
      } catch (err) {
        setStlErr(err instanceof Error ? err.message : 'Unable to parse STL file.');
      }
    };
    return (
      <div className={`${panelClass} space-y-4`}>
        <InlineAlert tone="info">Real local binary &amp; ASCII .stl parser — files never leave your browser.</InlineAlert>
        <label className={`${primaryBtnClass} cursor-pointer w-fit`}>
          <Upload className="h-4 w-4" /> Open .stl 3D model
          <input type="file" accept=".stl" className="sr-only" onChange={loadStl} />
        </label>
        {stlErr && <InlineAlert tone="error">{stlErr}</InlineAlert>}
        {stlInfo && (
          <div className="space-y-4">
            <StatRow
              items={[
                { label: 'Format', value: stlInfo.format.toUpperCase() },
                { label: 'Triangles', value: stlInfo.triangleCount.toLocaleString(), accent: true },
                { label: 'Surface Area (u²)', value: stlInfo.surfaceArea.toFixed(2) },
                { label: 'Est. Volume (u³)', value: stlInfo.volumeAbs.toFixed(2) },
              ]}
            />
            <dl className="divide-y divide-stone-soft rounded-lg border border-stone-line text-xs font-mono dark:divide-night-line dark:border-night-line">
              <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">Header</dt><dd>{stlInfo.headerText}</dd></div>
              <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">File size</dt><dd>{formatBytes(stlInfo.fileBytes)}</dd></div>
              <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">Bounding box size</dt><dd>{stlInfo.size.map((n) => n.toFixed(2)).join(' × ')}</dd></div>
              <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">Min corner</dt><dd>[{stlInfo.min.map((n) => n.toFixed(2)).join(', ')}]</dd></div>
              <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">Max corner</dt><dd>[{stlInfo.max.map((n) => n.toFixed(2)).join(', ')}]</dd></div>
              <div className="flex justify-between px-4 py-2.5"><dt className="text-muted">Degenerate triangles</dt><dd>{stlInfo.degenerateTriangles}</dd></div>
            </dl>
          </div>
        )}
      </div>
    );
  }

  if (toolId === '3d-printing-cost-calculator' || toolId === '3d-printing-time-estimator') {
    const grams = printVolCm3 * density;
    const matCost = (grams / 1000) * spoolPrice;
    const hours = printVolCm3 / Math.max(0.5, printSpeed);
    const elecCost = hours * 0.12 * 0.18;
    const total = matCost + elecCost;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><label className={labelClass}>Part volume (cm³)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={printVolCm3} onChange={(e) => setPrintVolCm3(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Filament density (g/cm³)</label><input type="number" step="0.01" className={`${inputClass} mt-1 font-mono`} value={density} onChange={(e) => setDensity(Number(e.target.value) || 1.24)} /></div>
          <div><label className={labelClass}>Spool price / kg</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={spoolPrice} onChange={(e) => setSpoolPrice(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Est. flow (cm³/hr)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={printSpeed} onChange={(e) => setPrintSpeed(Number(e.target.value) || 10)} /></div>
        </div>
        <StatRow items={[{ label: 'Est. filament mass', value: `${grams.toFixed(1)} g` }, { label: 'Material cost', value: matCost.toFixed(2) }, { label: 'Est. print time', value: `${hours.toFixed(1)} hrs`, accent: true }, { label: 'Total direct cost', value: total.toFixed(2) }]} />
      </div>
    );
  }

  if (toolId === 'bounding-box-calculator') {
    const pts = vertsText
      .split(/\r?\n/)
      .map((l) => l.split(/[,\s]+/).map(Number))
      .filter((p) => p.length >= 3 && p.every(Number.isFinite));
    const min = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.min(...pts.map((p) => p[2]))];
    const max = [Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[2]))];
    const ext = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    return (
      <div className={`${panelClass} space-y-4`}>
        <label className={labelClass}>Enter 3D points (x, y, z per line)</label>
        <textarea className={`${inputClass} h-32 font-mono text-xs`} value={vertsText} onChange={(e) => setVertsText(e.target.value)} />
        {pts.length > 0 && (
          <StatRow items={[{ label: 'Extents (dx × dy × dz)', value: ext.map((n) => n.toFixed(2)).join(' × '), accent: true }, { label: 'Min', value: min.join(', ') }, { label: 'Max', value: max.join(', ') }, { label: 'AABB Volume', value: (ext[0] * ext[1] * ext[2]).toFixed(2) }]} />
        )}
      </div>
    );
  }

  if (toolId === '3d-distance-calculator' || toolId === 'vector-calculator' || toolId === 'coordinate-converter') {
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], dz = p2[2] - p1[2];
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const dot = p1[0] * p2[0] + p1[1] * p2[1] + p1[2] * p2[2];
    const cross = [p1[1] * p2[2] - p1[2] * p2[1], p1[2] * p2[0] - p1[0] * p2[2], p1[0] * p2[1] - p1[1] * p2[0]];
    const rCyl = Math.sqrt(p1[0] ** 2 + p1[1] ** 2);
    const rho = Math.sqrt(p1[0] ** 2 + p1[1] ** 2 + p1[2] ** 2);
    const theta = (Math.atan2(p1[1], p1[0]) * 180) / Math.PI;
    const phi = rho > 0 ? (Math.acos(p1[2] / rho) * 180) / Math.PI : 0;
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Point / Vector A (x, y, z)</label>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => <input key={i} type="number" className={`${inputClass} font-mono`} value={p1[i]} onChange={(e) => { const next = [...p1] as [number, number, number]; next[i] = Number(e.target.value) || 0; setP1(next); }} />)}
            </div>
          </div>
          <div>
            <label className={labelClass}>Point / Vector B (x, y, z)</label>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => <input key={i} type="number" className={`${inputClass} font-mono`} value={p2[i]} onChange={(e) => { const next = [...p2] as [number, number, number]; next[i] = Number(e.target.value) || 0; setP2(next); }} />)}
            </div>
          </div>
        </div>
        <StatRow items={[{ label: 'Euclidean distance', value: dist.toFixed(4), accent: true }, { label: 'Dot product A·B', value: dot.toFixed(2) }, { label: 'Cross A×B', value: `(${cross.map((n) => n.toFixed(1)).join(', ')})` }, { label: 'Spherical A (ρ,θ,φ)', value: `${rho.toFixed(2)}, ${theta.toFixed(1)}°, ${phi.toFixed(1)}°` }]} />
        <p className="font-mono text-xs text-muted">Cylindrical A: r={rCyl.toFixed(2)}, θ={theta.toFixed(1)}°, z={p1[2]}</p>
      </div>
    );
  }

  if (toolId === 'angle-calculator' || toolId === 'trigonometry-calculator' || toolId === 'triangle-solver') {
    const rad = (deg * Math.PI) / 180;
    const hyp = Math.sqrt(a * a + b * b);
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className={labelClass}>Angle (degrees)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={deg} onChange={(e) => setDeg(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Leg A</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={a} onChange={(e) => setA(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Leg B</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={b} onChange={(e) => setB(Number(e.target.value) || 0)} /></div>
        </div>
        <StatRow items={[{ label: 'Radians', value: rad.toFixed(5) }, { label: 'sin / cos', value: `${Math.sin(rad).toFixed(4)} / ${Math.cos(rad).toFixed(4)}`, accent: true }, { label: 'tan', value: Math.abs(Math.cos(rad)) < 1e-10 ? 'Undefined' : Math.tan(rad).toFixed(4) }, { label: 'Right Hypotenuse √(A²+B²)', value: hyp.toFixed(4) }]} />
      </div>
    );
  }

  if (toolId === 'scale-ratio-calculator' || toolId === 'mesh-unit-converter') {
    return (
      <div className={`${panelClass} space-y-4`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelClass}>Measurement (mm or real units)</label><input type="number" className={`${inputClass} mt-1 font-mono`} value={realVal} onChange={(e) => setRealVal(Number(e.target.value) || 0)} /></div>
          <div><label className={labelClass}>Scale denominator (1 : N)</label><input type="number" min={1} className={`${inputClass} mt-1 font-mono`} value={scaleDen} onChange={(e) => setScaleDen(Math.max(1, Number(e.target.value) || 1))} /></div>
        </div>
        <StatRow items={[{ label: `Scaled (1:${scaleDen})`, value: (realVal / scaleDen).toFixed(3), accent: true }, { label: 'mm → inches', value: (realVal / 25.4).toFixed(4) }, { label: 'mm → cm', value: (realVal / 10).toFixed(3) }, { label: 'mm → meters', value: (realVal / 1000).toFixed(4) }]} />
      </div>
    );
  }

  // 3D solids
  let vol = 0, area = 0;
  if (shape === 'box') { vol = a * b * c; area = 2 * (a * b + b * c + a * c); }
  else if (shape === 'cylinder') { vol = Math.PI * a * a * b; area = 2 * Math.PI * a * (a + b); }
  else if (shape === 'sphere') { vol = (4 / 3) * Math.PI * a ** 3; area = 4 * Math.PI * a * a; }
  else if (shape === 'cone') { const s = Math.sqrt(a * a + b * b); vol = (1 / 3) * Math.PI * a * a * b; area = Math.PI * a * (a + s); }
  else { vol = (1 / 3) * a * b * c; area = a * b + a * Math.sqrt((b / 2) ** 2 + c ** 2) + b * Math.sqrt((a / 2) ** 2 + c ** 2); }

  return (
    <div className={`${panelClass} space-y-4`}>
      <div className="flex flex-wrap gap-2">
        {(['box', 'cylinder', 'sphere', 'cone', 'pyramid'] as const).map((s) => (
          <button key={s} type="button" onClick={() => setShape(s)} className={shape === s ? primaryBtnClass : secondaryBtnClass}>
            {s.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className={labelClass}>{shape === 'box' || shape === 'pyramid' ? 'Length / Width' : 'Radius'}</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={a} onChange={(e) => setA(Number(e.target.value) || 0)} /></div>
        {shape !== 'sphere' && <div><label className={labelClass}>{shape === 'cylinder' || shape === 'cone' ? 'Height' : 'Depth'}</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={b} onChange={(e) => setB(Number(e.target.value) || 0)} /></div>}
        {(shape === 'box' || shape === 'pyramid') && <div><label className={labelClass}>Height</label><input type="number" step="0.1" className={`${inputClass} mt-1 font-mono`} value={c} onChange={(e) => setC(Number(e.target.value) || 0)} /></div>}
      </div>
      <StatRow items={[{ label: 'Volume (u³)', value: vol.toFixed(3), accent: true }, { label: 'Surface Area (u²)', value: area.toFixed(3) }]} />
    </div>
  );
}

// ===========================================================================
// 4. TEMPLATES & DOCUMENTS (18)
// ===========================================================================

const TEMPLATE_PRESETS: Record<string, { title: string; body: string; disclaimer?: boolean }> = {
  'resume-template-generator': {
    title: 'Resume Template',
    body: '## Summary\nDetail-oriented specialist focused on measurable delivery.\n\n## Experience\nRole — Company (Dates)\n- Achievement 1\n- Achievement 2\n\n## Education\nDegree — Institution (Year)\n\n## Skills\nSkill A · Skill B · Skill C',
  },
  'cover-letter-template-generator': {
    title: 'Cover Letter',
    body: 'Dear Hiring Manager,\n\nI am writing to express interest in the [Role] position at [Company]. In my previous work, I delivered [Key Result].\n\nI would welcome the opportunity to discuss how my skills align with your team.\n\nSincerely,\n[Your Name]',
  },
  'invoice-template-generator': {
    title: 'Invoice Template',
    body: 'Invoice #: INV-001\nDue Date: Net 14\n\n## Items\n- Service / Product Description — Qty 1 × $0.00 = $0.00\n\nSubtotal: $0.00\nTax: $0.00\nTotal Due: $0.00',
  },
  'quotation-template-generator': {
    title: 'Price Quotation',
    body: 'Quote #: Q-001\nValid Until: [Date]\n\n## Scope & Pricing\n- Deliverable 1 — $0.00\n- Deliverable 2 — $0.00\n\nTerms: 50% deposit upon acceptance, 50% upon delivery.',
  },
  'purchase-order-template-generator': {
    title: 'Purchase Order',
    body: 'PO #: PO-2027-001\nVendor: [Vendor Name]\nShip To: [Delivery Address]\n\n## Line Items\n- SKU / Description | Qty | Unit Price | Line Total\n\nAuthorized By: [Name]',
  },
  'business-proposal-template': {
    title: 'Business Proposal',
    body: '## Executive Summary\nConcise overview of client goals and proposed outcome.\n\n## Scope of Work\n- Phase 1: Discovery\n- Phase 2: Implementation\n- Phase 3: Handover\n\n## Timeline & Investment\nTotal Estimated Fee: [Amount]\n\n## Acceptance\nClient Signature: _________________  Date: __________',
  },
  'meeting-minutes-template': {
    title: 'Meeting Minutes',
    body: 'Date: [YYYY-MM-DD]\nAttendees: [Names]\n\n## Agenda\n1. Status review\n2. Decisions\n\n## Decisions Made\n- [Decision summary]\n\n## Action Items\n- [ ] Task — Owner — Due date',
  },
  'project-report-template': {
    title: 'Project Status Report',
    body: 'Overall Status: GREEN / AMBER / RED\n\n## Completed This Period\n- Milestone A\n\n## Upcoming Priorities\n- Milestone B\n\n## Risks & Blockers\n- None / describe mitigation',
  },
  'work-schedule-template': {
    title: 'Weekly Work Schedule',
    body: 'Mon: [Team/Shift Hours]\nTue: [Team/Shift Hours]\nWed: [Team/Shift Hours]\nThu: [Team/Shift Hours]\nFri: [Team/Shift Hours]',
  },
  'project-checklist-template': {
    title: 'Project Checklist',
    body: '- [ ] Scope confirmed\n- [ ] Assets collected\n- [ ] Core build verified\n- [ ] QA review complete\n- [ ] Client handover signed',
  },
  'daily-report-template': {
    title: 'Daily Work Report',
    body: '## Completed Today\n- Task 1\n\n## Blockers\n- None\n\n## Tomorrow’s Priorities\n- Priority 1',
  },
  'construction-progress-report-template': {
    title: 'Construction Progress Report',
    body: 'Site: [Project Name]\nWeather: [Clear / Rain]\nCrew Headcount: [Number]\n\n## Work Completed\n- [Structural / MEP / Finishing progress]\n\n## Materials Delivered\n- [Item & Quantity]\n\n## Safety Notes\n- Zero incidents reported.',
  },
  'expense-report-template': {
    title: 'Expense Report',
    body: 'Employee: [Name]\nPeriod: [Month/Year]\n\n- [Date] | [Category] | [Description] | $[Amount] | Receipt: Yes/No\n\nTotal Reimbursement: $0.00',
  },
  'timesheet-template': {
    title: 'Timesheet',
    body: 'Worker: [Name]\nRate: $[Rate]/hr\n\nMon: 8.0 hrs\nTue: 8.0 hrs\nWed: 8.0 hrs\nThu: 8.0 hrs\nFri: 8.0 hrs\n\nTotal Hours: 40.0 hrs',
  },
  'business-letter-template': {
    title: 'Business Letter',
    body: '[Recipient Name]\n[Company]\n[Address]\n\nDear [Recipient],\n\n[Body paragraph stating purpose clearly.]\n\nSincerely,\n[Your Name]',
  },
  'personal-budget-template': {
    title: 'Personal Monthly Budget',
    body: '## Income\n- Net Salary: $0.00\n\n## Fixed Bills\n- Housing: $0.00\n- Utilities: $0.00\n\n## Savings\n- Emergency Fund: $0.00\n\n## Variable\n- Groceries: $0.00',
  },
  'simple-contract-template': {
    title: 'Simple Service Agreement Draft',
    body: 'This starter draft outlines services between [Client] and [Provider].\n\n## Scope\n[Describe deliverables]\n\n## Payment\n[Fee & schedule]\n\n## Termination\nEither party may terminate with written notice.\n\n*Disclaimer: Informational draft only — NOT legal advice.*',
    disclaimer: true,
  },
  'project-handover-checklist': {
    title: 'Project Handover Checklist',
    body: '- [ ] Final deliverables packaged\n- [ ] Documentation & guides transferred\n- [ ] Warranties & maintenance contacts listed\n- [ ] Training completed\n- [ ] Final sign-off received',
  },
};

export function TemplatesDocsToolRouter({ toolId }: { toolId: string }) {
  const preset = TEMPLATE_PRESETS[toolId] ?? { title: 'Document Template', body: 'Start drafting here.' };
  const [docTitle, setDocTitle] = useState(preset.title);
  const [author, setAuthor] = useState('');
  const [dateStr, setDateStr] = useState(new Date().toISOString().slice(0, 10));
  const [body, setBody] = useState(preset.body);

  const compiled = `${docTitle}\n${author ? `Prepared by: ${author}\n` : ''}Date: ${dateStr}\n\n${body}`;

  return (
    <div className={`${panelClass} space-y-4`}>
      {preset.disclaimer && (
        <InlineAlert tone="info">
          Starter template ONLY — NOT legal, tax, or HR advice. Review with qualified counsel before signing.
        </InlineAlert>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label className={labelClass}>Document title</label><input className={`${inputClass} mt-1`} value={docTitle} onChange={(e) => setDocTitle(e.target.value)} /></div>
        <div><label className={labelClass}>Prepared by / Organization</label><input className={`${inputClass} mt-1`} value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Optional" /></div>
        <div><label className={labelClass}>Date</label><input type="date" className={`${inputClass} mt-1`} value={dateStr} onChange={(e) => setDateStr(e.target.value)} /></div>
      </div>
      <div>
        <label className={labelClass}>Editable template body</label>
        <textarea className={`${inputClass} mt-1 h-72 font-mono text-xs leading-relaxed`} value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyBtn text={compiled} label="Copy Text" />
        <button type="button" className={primaryBtnClass} onClick={() => exportDocxFromText(docTitle, compiled, `${toolId}.docx`)}>
          <Download className="h-4 w-4" /> Export Word (.docx)
        </button>
        <button type="button" className={secondaryBtnClass} onClick={() => downloadText(compiled, `${toolId}.md`, 'text/markdown')}>
          <Download className="h-4 w-4" /> Export .md
        </button>
        <button type="button" className={secondaryBtnClass} onClick={() => downloadText(compiled, `${toolId}.txt`, 'text/plain')}>
          <Download className="h-4 w-4" /> Export .txt
        </button>
      </div>
    </div>
  );
}
