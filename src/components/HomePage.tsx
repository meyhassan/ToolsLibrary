import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  BarChart3,
  BookOpen,
  Box,
  Briefcase,
  Calculator,
  CalendarClock,
  CheckSquare,
  Code2,
  Compass,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Gauge,
  GraduationCap,
  HardHat,
  Image as ImageIcon,
  Layers,
  Lock,
  Mail,
  Network,
  Palette,
  PenLine,
  QrCode,
  Repeat,
  ScanText,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
  Type,
  Video,
  Volume2,
  Wrench,
} from 'lucide-react';
import { CATEGORIES, EDITORIAL_GUIDES, type ToolCategoryId } from '../data/categories';
import {
  TOOLS,
  searchCategoriesLocal,
  searchToolsLocal,
  type ToolDefinition,
} from '../data/tools';
import { AdSlot } from './AdSlot';

interface HomePageProps {
  onNavigate: (path: string) => void;
  favorites: string[];
  onToggleFavorite: (toolId: string) => void;
  recentIds: string[];
}

const CATEGORY_ICONS: Record<ToolCategoryId, React.ComponentType<{ className?: string }>> = {
  pdf: FileText,
  office: FileSpreadsheet,
  image: ImageIcon,
  text: Type,
  developer: Code2,
  calculator: Calculator,
  video: Video,
  audio: Volume2,
  seo: Search,
  qr: QrCode,
  converters: Repeat,
  social: Share2,
  design: Palette,
  security: ShieldCheck,
  network: Network,
  'ai-local': Sparkles,
  ocr: ScanText,
  datetime: CalendarClock,
  productivity: CheckSquare,
  finance: Briefcase,
  education: GraduationCap,
  engineering: HardHat,
  travel: Compass,
  generators: Wrench,
  'seo-geo': TrendingUp,
  performance: Gauge,
  accessibility: Accessibility,
  'data-analytics': BarChart3,
  'email-marketing': Mail,
  ecommerce: ShoppingBag,
  'privacy-compliance': Lock,
  'content-publishing': PenLine,
  'three-d-technical': Box,
  templates: Layers,
};

export function ToolCard({
  tool,
  onNavigate,
  isFavorite,
  onToggleFavorite,
}: {
  tool: ToolDefinition;
  onNavigate: (path: string) => void;
  isFavorite: boolean;
  onToggleFavorite: (toolId: string) => void;
}) {
  return (
    <article className="group relative flex h-full flex-col justify-between rounded-xl border border-stone-line bg-paper p-5 transition-colors hover:border-ink/40 dark:border-night-line dark:bg-night-surface dark:hover:border-stone-500">
      <div>
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-medium text-muted dark:text-stone-400">
            {CATEGORIES.find((c) => c.id === tool.category)?.name}
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(tool.id);
            }}
            aria-label={isFavorite ? `Remove ${tool.name} from favorites` : `Save ${tool.name} to favorites`}
            className="rounded p-1 text-muted transition-colors hover:text-vermilion dark:text-stone-400"
          >
            <Star className={`h-4 w-4 ${isFavorite ? 'fill-vermilion text-vermilion' : ''}`} />
          </button>
        </div>
        <a
          href={`/tools/${tool.slug}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/tools/${tool.slug}`);
          }}
          className="mt-2 block"
        >
          <h3 className="font-display text-lg font-semibold tracking-tight text-ink transition-colors group-hover:text-vermilion dark:text-stone-100">
            {tool.name}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-graphite dark:text-stone-300">
            {tool.shortDesc}
          </p>
        </a>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-stone-soft pt-3 text-xs text-muted dark:border-night-line dark:text-stone-400">
        <span>{tool.acceptsFiles ? 'Local file processing' : 'Instant in-browser'}</span>
        <a
          href={`/tools/${tool.slug}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/tools/${tool.slug}`);
          }}
          className="inline-flex items-center gap-1 font-semibold text-ink transition-colors group-hover:text-vermilion dark:text-stone-100"
        >
          Open <ArrowRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}

const HOME_FAQS = [
  {
    q: 'Are all ToolsLibrary utilities genuinely free without hidden quotas?',
    a: 'Yes. Every tool across all categories runs directly inside your browser using permissive open-source software and native Web APIs. There are no subscriptions, API keys, watermarks, or per-file processing charges.',
  },
  {
    q: 'What happens to my files when I use PDF, image, CSV, STL, or OCR tools?',
    a: 'Your browser reads selected files into local memory and executes processing on your own CPU using libraries such as pdf-lib, PDF.js, Tesseract.js, Canvas, and pure TypeScript parsers. Private user files are never uploaded to external servers.',
  },
  {
    q: 'Which capabilities are intentionally excluded from ToolsLibrary?',
    a: 'To protect privacy and maintain a strict $0 budget, ToolsLibrary omits paid AI/LLM APIs, remote Lighthouse/SERP crawlers, live DNS/WHOIS/FX feeds, and LGPL/GPL-only binaries (such as FFmpeg or lamejs MP3 encoding). Local OCR downloads open-source language packs on demand only when you run it.',
  },
  {
    q: 'Are legal, privacy, engineering, and financial outputs professional advice?',
    a: 'No. Policy/contract templates, construction quantities, SEO/GEO readiness scores, and financial calculators are informational planning utilities. Always review legal documents with counsel and verify regulated calculations against official standards.',
  },
];

export function HomePage({ onNavigate, favorites, onToggleFavorite, recentIds }: HomePageProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(-1);

  const countByCategory = useMemo(() => {
    const map = new Map<ToolCategoryId, number>();
    for (const c of CATEGORIES) map.set(c.id, 0);
    for (const t of TOOLS) map.set(t.category, (map.get(t.category) ?? 0) + 1);
    return map;
  }, []);

  const matchedCategories = useMemo(
    () => (query.trim() ? searchCategoriesLocal(query).slice(0, 4) : []),
    [query]
  );
  const matchedTools = useMemo(
    () => (query.trim() ? searchToolsLocal(query).slice(0, 8) : []),
    [query]
  );

  const searchSuggestions = useMemo(
    () => [
      ...matchedCategories.map((c) => ({
        kind: 'category' as const,
        key: `cat-${c.id}`,
        path: `/category/${c.id}`,
        title: c.name,
        subtitle: c.description,
        badge: `${countByCategory.get(c.id) ?? 0} tools`,
      })),
      ...matchedTools.map((t) => ({
        kind: 'tool' as const,
        key: `tool-${t.id}`,
        path: `/tools/${t.slug}`,
        title: t.name,
        subtitle: t.shortDesc,
        badge: CATEGORIES.find((c) => c.id === t.category)?.shortName ?? t.category,
      })),
    ],
    [matchedCategories, matchedTools, countByCategory]
  );

  const popular = useMemo(() => TOOLS.filter((t) => t.popular).slice(0, 8), []);
  const featured = useMemo(() => {
    const list = TOOLS.filter((t) => t.featured);
    // Spread across varied categories so the homepage showcases platform breadth
    const picked: ToolDefinition[] = [];
    const seenCats = new Set<string>();
    for (const t of list) {
      if (!seenCats.has(t.category)) {
        picked.push(t);
        seenCats.add(t.category);
      }
      if (picked.length >= 6) break;
    }
    return picked;
  }, []);
  const recentAdded = useMemo(() => {
    const recent = TOOLS.filter((t) => t.recent);
    // Prefer newest additions from end of array while keeping unique categories
    const picked: ToolDefinition[] = [];
    const seenCats = new Set<string>();
    for (let i = recent.length - 1; i >= 0; i--) {
      const t = recent[i];
      if (!seenCats.has(t.category)) {
        picked.push(t);
        seenCats.add(t.category);
      }
      if (picked.length >= 8) break;
    }
    return picked;
  }, []);
  const recentUsed = useMemo(
    () => recentIds.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean) as ToolDefinition[],
    [recentIds]
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!query.trim()) return;
    if (e.key === 'Escape') {
      setQuery('');
      setActiveIdx(-1);
    } else if (e.key === 'ArrowDown' && searchSuggestions.length > 0) {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % searchSuggestions.length);
    } else if (e.key === 'ArrowUp' && searchSuggestions.length > 0) {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? searchSuggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && searchSuggestions.length > 0) {
      e.preventDefault();
      const target = searchSuggestions[activeIdx >= 0 ? activeIdx : 0];
      if (target) onNavigate(target.path);
    }
  };

  return (
    <div>
      {/* 2. Hero + 3. Prominent Global Search Bar */}
      <section className="swiss-grid-bg border-b border-stone-line dark:border-night-line">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold tracking-wide text-olive dark:text-stone-400">
                {TOOLS.length} open-source utilities · {CATEGORIES.length} complete categories · Zero uploads
              </p>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06] dark:text-stone-100">
                Every practical digital tool, running{' '}
                <span className="font-serif font-normal italic text-vermilion">locally</span>{' '}
                in your browser.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-graphite sm:text-lg dark:text-stone-300">
                Work with PDFs, Office files, images, video, audio, data charts, SEO &amp; GEO audits, accessibility checks, e-commerce math, privacy templates, 3D STL meshes, and everyday documents—free, private, and open-source.
              </p>

              {/* Prominent Global Search */}
              <div className="mt-7 max-w-2xl">
                <label htmlFor="hero-search" className="sr-only">
                  Search all {TOOLS.length} tools and {CATEGORIES.length} categories
                </label>
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-4 h-5 w-5 text-muted" aria-hidden="true" />
                  <input
                    id="hero-search"
                    type="search"
                    role="combobox"
                    aria-expanded={query.trim().length > 0}
                    aria-controls="hero-search-results"
                    aria-activedescendant={activeIdx >= 0 ? searchSuggestions[activeIdx]?.key : undefined}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActiveIdx(-1);
                    }}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search tools or categories — pdf, csv chart, wcag, stl, roas, privacy..."
                    className="h-14 w-full rounded-xl border border-stone-line bg-paper pl-12 pr-24 text-base text-ink shadow-xs placeholder:text-muted/75 focus:border-vermilion focus:outline-none dark:border-night-line dark:bg-night-surface dark:text-stone-100"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setActiveIdx(-1);
                      }}
                      className="absolute right-3 rounded-md px-3 py-1.5 text-xs font-medium text-muted hover:bg-stone-soft hover:text-ink dark:hover:bg-night-raised"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Category quick-filter pills container matching attached design */}
                <div className="mt-5 rounded-2xl border border-stone-line bg-paper/90 p-4 shadow-xs dark:border-night-line dark:bg-night-surface">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="/tools"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/tools');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-1.5 text-xs font-semibold text-ivory transition-colors hover:bg-vermilion dark:bg-ivory dark:text-ink dark:hover:bg-vermilion dark:hover:text-white"
                    >
                      All ({TOOLS.length})
                    </a>
                    {CATEGORIES.map((cat) => {
                      const c = countByCategory.get(cat.id) ?? 0;
                      return (
                        <a
                          key={cat.id}
                          href={`/category/${cat.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/category/${cat.id}`);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-line bg-stone-soft/60 px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-vermilion hover:bg-paper dark:border-night-line dark:bg-night-raised dark:text-stone-200 dark:hover:border-vermilion"
                        >
                          <span>{cat.shortName}</span>
                          <span className="font-mono text-[11px] text-muted">({c})</span>
                        </a>
                      );
                    })}
                  </div>
                </div>

                {query.trim() ? (
                  <div
                    id="hero-search-results"
                    role="listbox"
                    className="mt-3 rounded-xl border border-stone-line bg-paper p-2.5 shadow-sm dark:border-night-line dark:bg-night-surface"
                  >
                    {searchSuggestions.length > 0 ? (
                      <ul className="divide-y divide-stone-soft dark:divide-night-line">
                        {searchSuggestions.map((item, idx) => (
                          <li key={item.key} id={item.key} role="option" aria-selected={idx === activeIdx}>
                            <a
                              href={item.path}
                              onClick={(e) => {
                                e.preventDefault();
                                onNavigate(item.path);
                              }}
                              className={`flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 transition-colors ${
                                idx === activeIdx
                                  ? 'bg-ivory dark:bg-night-raised'
                                  : 'hover:bg-ivory dark:hover:bg-night-raised'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-ink dark:text-stone-100">
                                  {item.kind === 'category' ? `Category: ${item.title}` : item.title}
                                </p>
                                <p className="truncate text-xs text-muted dark:text-stone-400">
                                  {item.subtitle}
                                </p>
                              </div>
                              <span className="shrink-0 whitespace-nowrap font-mono text-xs text-olive dark:text-stone-400">
                                {item.badge}
                              </span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="px-3 py-4 text-sm text-muted">
                        No matching tool or category found for “{query}”. Try browsing{' '}
                        <a
                          href="#all-categories"
                          onClick={(e) => {
                            e.preventDefault();
                            document.getElementById('all-categories')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="underline text-ink dark:text-stone-100"
                        >
                          all {CATEGORIES.length} categories
                        </a>{' '}
                        or{' '}
                        <a
                          href="/tools"
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate('/tools');
                          }}
                          className="underline text-ink dark:text-stone-100"
                        >
                          the full directory
                        </a>
                        .
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted dark:text-stone-400">
                    <span>Popular jumps:</span>
                    {['merge-pdf', 'csv-viewer', 'bar-chart-generator', 'stl-file-info-viewer', 'markdown-editor'].map((slug) => {
                      const t = TOOLS.find((x) => x.slug === slug);
                      if (!t) return null;
                      return (
                        <a
                          key={slug}
                          href={`/tools/${slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/tools/${slug}`);
                          }}
                          className="font-medium text-graphite underline decoration-stone-line underline-offset-4 hover:text-vermilion hover:decoration-vermilion dark:text-stone-300"
                        >
                          {t.name}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Clean geometric editorial summary card */}
            <div className="lg:col-span-4">
              <div className="rounded-xl border border-stone-line bg-paper p-6 dark:border-night-line dark:bg-night-surface">
                <p className="font-serif text-2xl italic text-ink dark:text-stone-100">
                  Built to cost nothing. Built to keep nothing.
                </p>
                <dl className="mt-5 divide-y divide-stone-soft text-sm dark:divide-night-line">
                  {[
                    ['Total utilities', `${TOOLS.length} working tools`],
                    ['Visible categories', `${CATEGORIES.length} main suites`],
                    ['Server uploads', '0 bytes sent'],
                    ['Paid APIs / fees', 'None ($0)'],
                    ['Open-source stack', 'MIT · Apache-2.0 · BSD'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-muted dark:text-stone-400">{k}</dt>
                      <dd className="font-mono text-xs font-medium tabular-nums text-ink dark:text-stone-100">{v}</dd>
                    </div>
                  ))}
                </dl>
                <a
                  href="#all-categories"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('all-categories')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-ivory transition-colors hover:bg-vermilion dark:bg-ivory dark:text-ink dark:hover:bg-vermilion dark:hover:text-white"
                >
                  Explore All {CATEGORIES.length} Categories <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ad slot above recent tools */}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <AdSlot label="Recent tools section advertisement" />
      </div>

      {/* Recently Used Strip (local history only) */}
      {recentUsed.length > 0 && (
        <section className="border-b border-stone-line bg-paper/70 dark:border-night-line dark:bg-night-surface/50">
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-graphite dark:text-stone-300">
                Recently used on this device
              </p>
              <a
                href="/workspace"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/workspace');
                }}
                className="text-xs font-medium text-vermilion hover:underline"
              >
                Open local workspace
              </a>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
              {recentUsed.slice(0, 6).map((t) => (
                <a
                  key={t.id}
                  href={`/tools/${t.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/tools/${t.slug}`);
                  }}
                  className="font-medium text-ink hover:text-vermilion dark:text-stone-100"
                >
                  {t.name}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Popular Tools Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-line pb-4 dark:border-night-line">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-stone-100">
              Popular tools
            </h2>
            <p className="mt-1 text-sm text-muted dark:text-stone-400">
              Quickly jump into the most frequently used local utilities.
            </p>
          </div>
          <a
            href="/tools"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/tools');
            }}
            className="text-sm font-semibold text-ink hover:text-vermilion dark:text-stone-100"
          >
            Full directory ({TOOLS.length}) →
          </a>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              onNavigate={onNavigate}
              isFavorite={favorites.includes(tool.id)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </section>

      {/* Ad slot above All 34 tool categories */}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <AdSlot label="All categories section advertisement" />
      </div>

      {/* 5. Complete Main Categories Directory — ALL 34 Categories Directly Visible */}
      <section
        id="all-categories"
        aria-labelledby="all-categories-heading"
        className="border-t border-b border-stone-line bg-stone-soft/35 dark:border-night-line dark:bg-night-surface/35"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-line pb-5 dark:border-night-line">
            <div>
              <h2
                id="all-categories-heading"
                className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-stone-100"
              >
                All {CATEGORIES.length} tool categories
              </h2>
              <p className="mt-1 text-sm text-muted dark:text-stone-400">
                Every category on ToolsLibrary is shown directly below—no hidden menus or collapsed lists.
              </p>
            </div>
            <p className="font-mono text-xs text-olive tabular-nums dark:text-stone-400">
              {CATEGORIES.length} categories · {TOOLS.length} total tools
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id] ?? FileCode2;
              const liveCount = countByCategory.get(cat.id) ?? 0;
              return (
                <a
                  key={cat.id}
                  href={`/category/${cat.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/category/${cat.id}`);
                  }}
                  className="group flex h-full flex-col justify-between rounded-xl border border-stone-line bg-paper p-5 transition-colors hover:border-vermilion dark:border-night-line dark:bg-night-surface dark:hover:border-vermilion"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ivory text-ink transition-colors group-hover:bg-vermilion group-hover:text-white dark:bg-night-raised dark:text-stone-100">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-medium text-muted tabular-nums dark:text-stone-400">
                        {liveCount} {liveCount === 1 ? 'tool' : 'tools'}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold leading-snug text-ink transition-colors group-hover:text-vermilion dark:text-stone-100">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-graphite dark:text-stone-300 line-clamp-3">
                      {cat.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-soft pt-3 text-xs font-semibold text-ink group-hover:text-vermilion dark:border-night-line dark:text-stone-200">
                    <span>Open category</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ad slot above Featured tools */}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <AdSlot label="Featured tools section advertisement" />
      </div>

      {/* 6. Featured Tools Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-stone-100">
            Featured tools
          </h2>
          <p className="mt-1 text-sm text-muted dark:text-stone-400">
            Representative highlights spanning document editing, data visualization, web testing, and 3D inspection.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              onNavigate={onNavigate}
              isFavorite={favorites.includes(tool.id)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </section>

      {/* Non-intrusive ad placement */}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <AdSlot label="Homepage editorial break advertisement" />
      </div>

      {/* 7. Recently Added Tools Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-line pb-4 dark:border-night-line">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-stone-100">
              Recently added tools
            </h2>
            <p className="mt-1 text-sm text-muted dark:text-stone-400">
              New browser-native tools from our latest 10-category expansion.
            </p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recentAdded.map((t) => (
            <a
              key={t.id}
              href={`/tools/${t.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/tools/${t.slug}`);
              }}
              className="group flex flex-col justify-between rounded-xl border border-stone-line bg-paper p-4 transition-colors hover:border-vermilion dark:border-night-line dark:bg-night-surface"
            >
              <div>
                <p className="text-xs text-olive dark:text-stone-400">
                  {CATEGORIES.find((c) => c.id === t.category)?.name}
                </p>
                <p className="mt-1 font-display text-base font-semibold text-ink group-hover:text-vermilion dark:text-stone-100">
                  {t.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-graphite dark:text-stone-300">
                  {t.shortDesc}
                </p>
              </div>
              <span className="mt-3 text-xs font-medium text-muted">{t.licenseNote}</span>
            </a>
          ))}
        </div>
      </section>

      {/* 8. How the Platform Works */}
      <section className="border-t border-b border-stone-line bg-ink text-ivory dark:border-night-line dark:bg-night-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight">
              How ToolsLibrary works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-300">
              Every operation runs directly in your browser tab—fast to launch, free to maintain, and private by architecture.
            </p>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Pick any tool or drop a local file',
                body: 'Search across all categories or open any suite directly. Files are read inside local browser memory rather than posted to cloud storage.',
              },
              {
                num: '02',
                title: 'Run permissive open-source engines',
                body: 'pdf-lib, PDF.js, docx, pptxgenjs, marked, js-yaml, Tesseract.js, Web Crypto, Canvas, and pure TypeScript parsers do the work on-device.',
              },
              {
                num: '03',
                title: 'Copy or export right away',
                body: 'Download results as PDF, DOCX, CSV, SVG, HTML, Markdown, WAV, GIF, PNG, or ZIP via temporary Blob URLs with zero sign-in.',
              },
            ].map((step) => (
              <div key={step.num} className="border-t border-white/20 pt-5">
                <p className="font-mono text-xs text-vermilion tabular-nums">{step.num}</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Privacy and Free-Processing Explanation */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-stone-100">
              Privacy &amp; zero-cost processing
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-graphite dark:text-stone-300">
              ToolsLibrary is built to run at $0 in software and API costs using static hosting and permissive open-source dependencies (MIT, Apache-2.0, BSD, ISC). Because documents, spreadsheets, 3D STL models, and drafts stay inside your own browser tab, you never pay per file and never hand private data to external processing servers.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-graphite dark:text-stone-300">
              Honest limits apply: free static hosting means no server-side database sync, very large files depend on your device RAM, and features requiring paid APIs (AI/LLMs, live DNS/WHOIS/FX feeds, remote Lighthouse crawls) are excluded rather than simulated.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink dark:text-stone-100">
                <BookOpen className="h-4 w-4 text-vermilion" aria-hidden="true" />
                Practical Guides &amp; Transparency
              </div>
              <ul className="mt-4 divide-y divide-stone-soft dark:divide-night-line">
                {EDITORIAL_GUIDES.slice(0, 3).map((g) => (
                  <li key={g.slug} className="py-2.5">
                    <a
                      href={`/guides/${g.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/guides/${g.slug}`);
                      }}
                      className="text-sm font-medium text-ink hover:text-vermilion dark:text-stone-100"
                    >
                      {g.title}
                    </a>
                  </li>
                ))}
              </ul>
              <a
                href="/guides"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/guides');
                }}
                className="mt-3 inline-block text-xs font-semibold text-vermilion hover:underline"
              >
                Browse all guides →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FAQ Section */}
      <section className="border-t border-stone-line bg-stone-soft/35 dark:border-night-line dark:bg-night-surface/30">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl dark:text-stone-100">
            Frequently asked questions
          </h2>
          <dl className="mt-8 grid gap-6 md:grid-cols-2">
            {HOME_FAQS.map((item) => (
              <div key={item.q} className="rounded-xl border border-stone-line bg-paper p-5 dark:border-night-line dark:bg-night-surface">
                <dt className="font-display text-base font-semibold text-ink dark:text-stone-100">
                  {item.q}
                </dt>
                <dd className="mt-2.5 text-sm leading-relaxed text-graphite dark:text-stone-300">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
}
