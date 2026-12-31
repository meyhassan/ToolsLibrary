import React, { useMemo, useState } from 'react';
import { Copy, Search, Trash2 } from 'lucide-react';
import { CATEGORIES, EDITORIAL_GUIDES, type ToolCategoryId } from '../data/categories';
import { TOOLS, searchToolsLocal, type ToolDefinition } from '../data/tools';
import { copyToClipboard } from '../lib/fileUtils';
import { clearRecentTools, getWorkspaceNotes, saveWorkspaceNotes, type WorkspaceNote } from '../lib/storage';
import { ToolCard } from './HomePage';
import { AdSlot } from './AdSlot';
import { accentBtnClass, inputClass, labelClass, secondaryBtnClass } from './ui/ToolUI';

export function DirectoryPage({
  initialCategory,
  onNavigate,
  favorites,
  onToggleFavorite,
}: {
  initialCategory?: ToolCategoryId;
  onNavigate: (path: string) => void;
  favorites: string[];
  onToggleFavorite: (toolId: string) => void;
}) {
  const [category, setCategory] = useState<ToolCategoryId | 'all'>(initialCategory ?? 'all');
  const [query, setQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') ?? '';
  });

  React.useEffect(() => {
    setCategory(initialCategory ?? 'all');
  }, [initialCategory]);

  const filtered = useMemo(() => {
    const base = query.trim() ? searchToolsLocal(query) : TOOLS;
    return category === 'all' ? base : base.filter((t) => t.category === category);
  }, [query, category]);

  const activeCat = category === 'all' ? null : CATEGORIES.find((c) => c.id === category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-stone-line pb-6 dark:border-night-line">
        <p className="text-xs font-medium text-olive dark:text-stone-400">
          Tool directory · {filtered.length} tools shown
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl dark:text-stone-100">
          {activeCat ? activeCat.name : `All ${TOOLS.length} Browser Tools`}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-graphite dark:text-stone-300">
          {activeCat
            ? activeCat.description
            : 'Every utility listed below is genuinely functional, open-source, and executes directly inside your browser without uploading files.'}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-stone-soft p-1 dark:bg-night-raised">
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              onNavigate('/tools');
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              category === 'all' ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
            }`}
          >
            All ({TOOLS.length})
          </button>
          {CATEGORIES.map((c) => {
            const count = TOOLS.filter((t) => t.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  onNavigate(`/category/${c.id}`);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  category === c.id ? 'bg-paper text-ink shadow-xs dark:bg-night-surface dark:text-stone-100' : 'text-graphite dark:text-stone-400'
                }`}
              >
                {c.shortName} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools..."
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      <div className="mt-8 mb-4">
        <AdSlot label="Subpage category directory advertisement" />
      </div>

      {filtered.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              onNavigate={onNavigate}
              isFavorite={favorites.includes(tool.id)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-xl border border-stone-line bg-paper p-10 text-center dark:border-night-line dark:bg-night-surface">
          <p className="text-sm text-muted">No tools matched your search query.</p>
          <button type="button" onClick={() => setQuery('')} className={`mt-4 ${secondaryBtnClass}`}>
            Reset filter
          </button>
        </div>
      )}
    </div>
  );
}

export function WorkspacePage({
  favorites,
  recentIds,
  onToggleFavorite,
  onClearRecent,
  onNavigate,
}: {
  favorites: string[];
  recentIds: string[];
  onToggleFavorite: (id: string) => void;
  onClearRecent: () => void;
  onNavigate: (path: string) => void;
}) {
  const [notes, setNotes] = useState<WorkspaceNote[]>(() => getWorkspaceNotes());
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');

  const favTools = favorites.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean) as ToolDefinition[];
  const recTools = recentIds.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean) as ToolDefinition[];

  const addNote = () => {
    if (!draftTitle.trim() && !draftBody.trim()) return;
    const next: WorkspaceNote[] = [
      {
        id: `${Date.now()}`,
        title: draftTitle.trim() || 'Untitled scratchpad',
        content: draftBody,
        updatedAt: Date.now(),
      },
      ...notes,
    ];
    setNotes(next);
    saveWorkspaceNotes(next);
    setDraftTitle('');
    setDraftBody('');
  };

  const deleteNote = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    saveWorkspaceNotes(next);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="border-b border-stone-line pb-6 dark:border-night-line">
        <p className="text-xs font-medium text-olive dark:text-stone-400">Stored solely in your browser · No account</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink dark:text-stone-100">
          Local Workspace
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-graphite dark:text-stone-300">
          Keep favorite tools, review recent history, and jot private scratchpad notes using your browser&apos;s localStorage. Clearing site data removes everything immediately.
        </p>
      </div>

      <section>
        <h2 className="font-display text-xl font-bold text-ink dark:text-stone-100">Favorites ({favTools.length})</h2>
        {favTools.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favTools.map((t) => (
              <ToolCard key={t.id} tool={t} onNavigate={onNavigate} isFavorite onToggleFavorite={onToggleFavorite} />
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">Click the star icon on any tool card or tool page to pin it here.</p>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-ink dark:text-stone-100">Recently used ({recTools.length})</h2>
          {recTools.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearRecentTools();
                onClearRecent();
              }}
              className="text-xs font-medium text-muted hover:text-vermilion"
            >
              Clear history
            </button>
          )}
        </div>
        {recTools.length > 0 ? (
          <div className="mt-4 divide-y divide-stone-line border-t border-b border-stone-line dark:divide-night-line dark:border-night-line">
            {recTools.map((t) => (
              <a
                key={t.id}
                href={`/tools/${t.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/tools/${t.slug}`);
                }}
                className="flex items-center justify-between gap-4 py-3 text-sm hover:text-vermilion"
              >
                <span className="font-medium text-ink dark:text-stone-100">{t.name}</span>
                <span className="text-xs text-muted">{CATEGORIES.find((c) => c.id === t.category)?.shortName}</span>
              </a>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">Tools you open will appear here automatically.</p>
        )}
      </section>

      <section className="rounded-xl border border-stone-line bg-paper p-6 space-y-4 dark:border-night-line dark:bg-night-surface">
        <h2 className="font-display text-xl font-bold text-ink dark:text-stone-100">Local Scratchpad Notes</h2>
        <div className="grid gap-3">
          <input className={inputClass} placeholder="Note title (e.g. Q4 invoice checks)" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} />
          <textarea rows={3} className={inputClass} placeholder="Private note saved only in this browser..." value={draftBody} onChange={(e) => setDraftBody(e.target.value)} />
          <div>
            <button type="button" onClick={addNote} className={accentBtnClass}>Save note locally</button>
          </div>
        </div>
        {notes.length > 0 && (
          <div className="mt-4 space-y-3 border-t border-stone-soft pt-4 dark:border-night-line">
            {notes.map((n) => (
              <div key={n.id} className="rounded-lg border border-stone-soft bg-ivory/60 p-4 dark:border-night-line dark:bg-night-raised/50">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm text-ink dark:text-stone-100">{n.title}</p>
                    <p className="text-xs text-muted">{new Date(n.updatedAt).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void copyToClipboard(n.content)} className="text-muted hover:text-ink dark:hover:text-white" aria-label="Copy note">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => deleteNote(n.id)} className="text-muted hover:text-vermilion" aria-label="Delete note">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {n.content && <p className="mt-2 whitespace-pre-wrap text-sm text-graphite dark:text-stone-300">{n.content}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function GuidesPage({ slug, onNavigate }: { slug?: string; onNavigate: (path: string) => void }) {
  const active = slug ? EDITORIAL_GUIDES.find((g) => g.slug === slug) : null;
  if (active) {
    return (
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <a
          href="/guides"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/guides');
          }}
          className="text-xs font-semibold text-muted hover:text-ink dark:hover:text-white"
        >
          ← All guides
        </a>
        <p className="mt-6 text-xs text-olive">
          {active.category} · {active.readTime} · {active.published}
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-ink sm:text-5xl dark:text-stone-100">
          {active.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-graphite dark:text-stone-300">{active.excerpt}</p>
        <div className="mt-10 space-y-8 border-t border-stone-line pt-8 dark:border-night-line">
          {active.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-display text-xl font-bold text-ink dark:text-stone-100">{sec.heading}</h2>
              <p className="mt-3 text-base leading-relaxed text-graphite dark:text-stone-300">{sec.body}</p>
            </section>
          ))}
          {active.table && (
            <div className="overflow-x-auto rounded-xl border border-stone-line bg-paper dark:border-night-line dark:bg-night-surface">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{active.table.caption}</caption>
                <thead className="border-b border-stone-line text-xs text-muted dark:border-night-line dark:text-stone-400">
                  <tr>
                    {active.table.headers.map((h) => (
                      <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-soft text-xs sm:text-sm dark:divide-night-line">
                  {active.table.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-4 py-3 ${cIdx === 0 ? 'font-semibold text-ink dark:text-stone-100' : 'text-graphite dark:text-stone-300'}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {active.references && active.references.length > 0 && (
            <section className="border-t border-stone-soft pt-6 dark:border-night-line">
              <h2 className="font-display text-base font-semibold text-ink dark:text-stone-100">References & documentation</h2>
              <ul className="mt-2.5 space-y-1.5 text-sm">
                {active.references.map((ref) => (
                  <li key={ref.url}>
                    {ref.url.startsWith('/') ? (
                      <a
                        href={ref.url}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(ref.url);
                        }}
                        className="text-graphite underline decoration-stone-line underline-offset-4 hover:text-vermilion dark:text-stone-300"
                      >
                        {ref.label}
                      </a>
                    ) : (
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-graphite underline decoration-stone-line underline-offset-4 hover:text-vermilion dark:text-stone-300"
                      >
                        {ref.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="mt-12 border-t border-stone-line pt-8 dark:border-night-line">
          <h3 className="font-display text-lg font-semibold text-ink dark:text-stone-100">Try these related tools</h3>
          <div className="mt-4 flex flex-wrap gap-3">
            {active.relatedTools.map((rtSlug) => {
              const t = TOOLS.find((x) => x.slug === rtSlug);
              if (!t) return null;
              return (
                <a
                  key={rtSlug}
                  href={`/tools/${rtSlug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/tools/${rtSlug}`);
                  }}
                  className={secondaryBtnClass}
                >
                  {t.name}
                </a>
              );
            })}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-stone-line pb-6 dark:border-night-line">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl dark:text-stone-100">
          Editorial Guides
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-graphite dark:text-stone-300">
          Practical documentation covering local file privacy, web image formats, cryptography, and zero-cost software architecture.
        </p>
      </div>
      <div className="mt-8 space-y-6">
        {EDITORIAL_GUIDES.map((g) => (
          <a
            key={g.slug}
            href={`/guides/${g.slug}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/guides/${g.slug}`);
            }}
            className="block rounded-xl border border-stone-line bg-paper p-6 transition-colors hover:border-vermilion dark:border-night-line dark:bg-night-surface"
          >
            <p className="text-xs text-muted">{g.category} · {g.readTime} · {g.published}</p>
            <h2 className="mt-2 font-serif text-3xl text-ink dark:text-stone-100">{g.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-graphite dark:text-stone-300">{g.excerpt}</p>
          </a>
        ))}
      </div>
    </div>
  );
}

export function StaticLegalPage({ kind }: { kind: 'about' | 'contact' | 'privacy' | 'terms' | 'licenses' }) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  if (kind === 'contact') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="font-display text-3xl font-bold text-ink dark:text-stone-100">Contact ToolsLibrary</h1>
        <p className="text-sm leading-relaxed text-graphite dark:text-stone-300">
          You can reach us directly via email at <a href="mailto:eng.meyhassan@gmail.com" className="font-semibold text-vermilion underline">eng.meyhassan@gmail.com</a>, or use the quick message generator below. Because ToolsLibrary operates on a strict $0 static hosting architecture with no backend database, messages are prepared locally on your device for easy copying or mailing.
        </p>
        <div className="rounded-xl border border-stone-line bg-paper p-6 space-y-4 dark:border-night-line dark:bg-night-surface">
          <div>
            <label htmlFor="c-name" className={labelClass}>Your name (optional)</label>
            <input id="c-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="c-msg" className={labelClass}>Message, bug report, or tool suggestion</label>
            <textarea id="c-msg" rows={6} className={inputClass} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe the browser, file type, or feature suggestion..." />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                const payload = `ToolsLibrary Inquiry\nFrom: ${name || 'Anonymous'}\n\n${message}`;
                if (await copyToClipboard(payload)) {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1800);
                }
              }}
              className={accentBtnClass}
            >
              <Copy className="h-4 w-4" />
              {copied ? 'Copied message' : 'Copy formatted message'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const content: Record<string, { title: string; updated?: string; sections: { h: string; p: string }[] }> = {
    about: {
      title: 'About ToolsLibrary',
      updated: 'Platform review: December 2026',
      sections: [
        {
          h: 'Purpose & entity identity',
          p: `ToolsLibrary is a free, open-source digital tools platform delivering ${TOOLS.length} browser-native utilities across ${CATEGORIES.length} categories—covering PDFs, Office documents, images, video, audio, OCR, QR/barcodes, converters, SEO & GEO, performance testing, accessibility, data charts, email & marketing, e-commerce, privacy templates, content publishing, 3D/STL geometry, templates, design, security, network math, local text analysis, productivity, date/time, finance, education, engineering, travel, and developer tools.`,
        },
        {
          h: 'Technology & privacy-first architecture',
          p: 'Every utility runs locally in the visitor’s web browser using native web standards (HTML5 Canvas, Web Crypto API, Web Audio API, MediaRecorder, Intl, Web Workers, localStorage) and permissively licensed open-source libraries including pdf-lib (MIT), PDF.js (Apache-2.0), docx (MIT), mammoth (BSD-2-Clause), PptxGenJS (MIT), Tesseract.js (Apache-2.0), jsQR (Apache-2.0), JsBarcode (MIT), qrcode (MIT), js-yaml (MIT), marked (MIT), turndown (MIT), gifenc (MIT), and JSZip (MIT election).',
        },
        {
          h: 'Editorial responsibility & verification standards',
          p: 'ToolsLibrary documents what each utility actually does, its supported file formats, and its real-world hardware limits. We do not publish fabricated user reviews, artificial traffic numbers, or invented processing benchmarks. Every tool can be audited locally using your browser’s Network panel.',
        },
        {
          h: 'Honest limitations & intentional exclusions',
          p: 'We deliberately exclude LGPL MP3 encoding (lamejs), paid LLM/AI APIs, neural background removal, live DNS/WHOIS/port scanning, live FX exchange-rate feeds, and server-side Ghostscript PDF compression to preserve our strict $0 budget, permissive licensing, and privacy guarantees. Local OCR uses Tesseract.js in a Web Worker and fetches open-source .traineddata language packs only when the user clicks "Run OCR".',
        },
        {
          h: 'Machine-readable references',
          p: 'Search engines and AI answer systems can inspect ToolsLibrary’s XML sitemap (/sitemap.xml), crawler policy (/robots.txt), and supplementary llms.txt documentation (/llms.txt), alongside Schema.org JSON-LD metadata on every route.',
        },
        {
          h: 'Contact & Support',
          p: 'For inquiries, feature suggestions, or security reports, you can contact the platform lead directly at eng.meyhassan@gmail.com.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      updated: 'Last updated: December 2026',
      sections: [
        {
          h: '1. Zero server-side file collection',
          p: 'ToolsLibrary processes PDF documents, images, text, code, and calculator inputs locally inside your browser tab. User files are never uploaded to ToolsLibrary servers or transmitted to third-party processing services.',
        },
        {
          h: '2. Local browser storage',
          p: 'Optional convenience features—favorites, recently used tools, theme preference, and scratchpad notes—are saved strictly inside your browser’s localStorage and IndexedDB. Clearing browser site data erases all saved preferences.',
        },
        {
          h: '3. Advertising and cookies',
          p: 'ToolsLibrary may display Google AdSense advertisements in reserved, non-intrusive slots to support ongoing maintenance. If enabled in the future, Google and its partners may use cookies to serve ads in compliance with applicable privacy laws. ToolsLibrary remains usable when ad blockers are active.',
        },
        {
          h: '4. Device limitations',
          p: 'Because all work executes locally, performance and maximum practical file sizes depend on your browser version, CPU, and available device RAM.',
        },
      ],
    },
    terms: {
      title: 'Terms of Service',
      updated: 'Last updated: December 2026',
      sections: [
        {
          h: '1. Free browser-based utilities',
          p: 'ToolsLibrary provides digital tools free of charge without warranties of uninterrupted availability. You remain responsible for keeping original backups of important files before modifying or replacing them.',
        },
        {
          h: '2. Financial, health, and technical outputs',
          p: 'Calculators (including Loan, Compound Interest, VAT, Profit Margin, Currency, and BMI tools) are provided for informational planning only and do not constitute legal, tax, financial, or medical advice.',
        },
        {
          h: '3. Acceptable use',
          p: 'Do not use ToolsLibrary for unlawful purposes or attempt to disrupt static hosting infrastructure. You may use generated outputs (PDFs, resized images, QR codes, favicons, formatted code) for personal and commercial work.',
        },
      ],
    },
    licenses: {
      title: 'Open-Source Licenses',
      sections: [
        {
          h: 'Verified permissive dependencies',
          p: 'Every runtime library bundled into ToolsLibrary permits free commercial use under MIT, Apache-2.0, BSD-3-Clause, or SIL OFL-1.1 licenses with no API keys or royalties.',
        },
        {
          h: 'Core libraries',
          p: 'React & React DOM (MIT) · Vite (MIT) · Tailwind CSS (MIT) · TypeScript (Apache-2.0) · pdf-lib (MIT) · pdfjs-dist / Mozilla PDF.js (Apache-2.0) · qrcode (MIT) · JSZip (MIT election) · diff / jsdiff (BSD-3-Clause) · lucide-react (ISC) · Fontsource Manrope, DM Sans, Instrument Serif, JetBrains Mono (SIL OFL-1.1).',
        },
      ],
    },
  };

  const doc = content[kind];
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl dark:text-stone-100">
        {doc.title}
      </h1>
      {doc.updated && <p className="mt-2 text-xs text-muted">{doc.updated}</p>}
      <div className="mt-8 space-y-8 border-t border-stone-line pt-8 dark:border-night-line">
        {doc.sections.map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-lg font-semibold text-ink dark:text-stone-100">{s.h}</h2>
            <p className="mt-2 text-sm leading-relaxed text-graphite dark:text-stone-300">{s.p}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
