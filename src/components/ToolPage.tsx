import React, { Suspense, lazy } from 'react';
import { ArrowLeft, ExternalLink, ShieldCheck, Star } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { TOOLS_BY_SLUG, type ToolDefinition } from '../data/tools';
import { getAuthoritativeToolMeta } from '../lib/toolDetails';
import { AdSlot } from './AdSlot';

const PdfToolRouter = lazy(() =>
  import('./tools/PdfTools').then((m) => ({ default: m.PdfToolRouter }))
);
const ImageToolRouter = lazy(() =>
  import('./tools/ImageTools').then((m) => ({ default: m.ImageToolRouter }))
);
const TextToolRouter = lazy(() =>
  import('./tools/TextTools').then((m) => ({ default: m.TextToolRouter }))
);
const DevToolRouter = lazy(() =>
  import('./tools/DevTools').then((m) => ({ default: m.DevToolRouter }))
);
const CalcToolRouter = lazy(() =>
  import('./tools/CalcTools').then((m) => ({ default: m.CalcToolRouter }))
);
const OfficeToolRouter = lazy(() =>
  import('./tools/OfficeTools').then((m) => ({ default: m.OfficeToolRouter }))
);
const QrBarcodeToolRouter = lazy(() =>
  import('./tools/Batch1Tools').then((m) => ({ default: m.QrBarcodeToolRouter }))
);
const DesignColorToolRouter = lazy(() =>
  import('./tools/Batch1Tools').then((m) => ({ default: m.DesignColorToolRouter }))
);
const DateTimeToolRouter = lazy(() =>
  import('./tools/Batch1Tools').then((m) => ({ default: m.DateTimeToolRouter }))
);
const ProductivityToolRouter = lazy(() =>
  import('./tools/Batch1Tools').then((m) => ({ default: m.ProductivityToolRouter }))
);
const ConvertersToolRouter = lazy(() =>
  import('./tools/Batch2Tools').then((m) => ({ default: m.ConvertersToolRouter }))
);
const SocialToolRouter = lazy(() =>
  import('./tools/Batch2Tools').then((m) => ({ default: m.SocialToolRouter }))
);
const FinanceToolRouter = lazy(() =>
  import('./tools/Batch2Tools').then((m) => ({ default: m.FinanceToolRouter }))
);
const GeneratorsToolRouter = lazy(() =>
  import('./tools/Batch2Tools').then((m) => ({ default: m.GeneratorsToolRouter }))
);
const SeoToolRouter = lazy(() =>
  import('./tools/Batch3Tools').then((m) => ({ default: m.SeoToolRouter }))
);
const NetworkToolRouter = lazy(() =>
  import('./tools/Batch3Tools').then((m) => ({ default: m.NetworkToolRouter }))
);
const EducationToolRouter = lazy(() =>
  import('./tools/Batch3Tools').then((m) => ({ default: m.EducationToolRouter }))
);
const EngineeringToolRouter = lazy(() =>
  import('./tools/Batch3Tools').then((m) => ({ default: m.EngineeringToolRouter }))
);
const TravelToolRouter = lazy(() =>
  import('./tools/Batch3Tools').then((m) => ({ default: m.TravelToolRouter }))
);
const VideoToolRouter = lazy(() =>
  import('./tools/Batch4Tools').then((m) => ({ default: m.VideoToolRouter }))
);
const AudioToolRouter = lazy(() =>
  import('./tools/Batch4Tools').then((m) => ({ default: m.AudioToolRouter }))
);
const SecurityToolRouter = lazy(() =>
  import('./tools/Batch4Tools').then((m) => ({ default: m.SecurityToolRouter }))
);
const LocalAnalysisToolRouter = lazy(() =>
  import('./tools/Batch4Tools').then((m) => ({ default: m.LocalAnalysisToolRouter }))
);
const OcrToolRouter = lazy(() =>
  import('./tools/Batch4Tools').then((m) => ({ default: m.OcrToolRouter }))
);
const SeoGeoToolRouter = lazy(() =>
  import('./tools/Batch5Tools').then((m) => ({ default: m.SeoGeoToolRouter }))
);
const PerformanceToolRouter = lazy(() =>
  import('./tools/Batch5Tools').then((m) => ({ default: m.PerformanceToolRouter }))
);
const AccessibilityToolRouter = lazy(() =>
  import('./tools/Batch5Tools').then((m) => ({ default: m.AccessibilityToolRouter }))
);
const DataAnalyticsToolRouter = lazy(() =>
  import('./tools/Batch6Tools').then((m) => ({ default: m.DataAnalyticsToolRouter }))
);
const EmailMarketingToolRouter = lazy(() =>
  import('./tools/Batch6Tools').then((m) => ({ default: m.EmailMarketingToolRouter }))
);
const EcommerceToolRouter = lazy(() =>
  import('./tools/Batch6Tools').then((m) => ({ default: m.EcommerceToolRouter }))
);
const PrivacyComplianceToolRouter = lazy(() =>
  import('./tools/Batch7Tools').then((m) => ({ default: m.PrivacyComplianceToolRouter }))
);
const ContentPublishingToolRouter = lazy(() =>
  import('./tools/Batch7Tools').then((m) => ({ default: m.ContentPublishingToolRouter }))
);
const ThreeDTechnicalToolRouter = lazy(() =>
  import('./tools/Batch7Tools').then((m) => ({ default: m.ThreeDTechnicalToolRouter }))
);
const TemplatesDocsToolRouter = lazy(() =>
  import('./tools/Batch7Tools').then((m) => ({ default: m.TemplatesDocsToolRouter }))
);

interface ToolPageProps {
  tool: ToolDefinition;
  onNavigate: (path: string) => void;
  isFavorite: boolean;
  onToggleFavorite: (toolId: string) => void;
}

export function ToolPage({ tool, onNavigate, isFavorite, onToggleFavorite }: ToolPageProps) {
  const category = CATEGORIES.find((c) => c.id === tool.category);
  const meta = getAuthoritativeToolMeta(tool);
  const relatedTools = tool.related
    .map((slug) => TOOLS_BY_SLUG.get(slug))
    .filter(Boolean) as ToolDefinition[];

  const renderWorkspace = () => {
    switch (tool.category) {
      case 'pdf':
        return <PdfToolRouter toolId={tool.id} />;
      case 'image':
        return <ImageToolRouter toolId={tool.id} />;
      case 'text':
        return <TextToolRouter toolId={tool.id} />;
      case 'developer':
        return <DevToolRouter toolId={tool.id} />;
      case 'calculator':
        return <CalcToolRouter toolId={tool.id} />;
      case 'office':
        return <OfficeToolRouter toolId={tool.id} />;
      case 'qr':
        return <QrBarcodeToolRouter toolId={tool.id} />;
      case 'design':
        return <DesignColorToolRouter toolId={tool.id} />;
      case 'datetime':
        return <DateTimeToolRouter toolId={tool.id} />;
      case 'productivity':
        return <ProductivityToolRouter toolId={tool.id} />;
      case 'converters':
        return <ConvertersToolRouter toolId={tool.id} />;
      case 'social':
        return <SocialToolRouter toolId={tool.id} />;
      case 'finance':
        return <FinanceToolRouter toolId={tool.id} />;
      case 'generators':
        return <GeneratorsToolRouter toolId={tool.id} />;
      case 'seo':
        return <SeoToolRouter toolId={tool.id} />;
      case 'network':
        return <NetworkToolRouter toolId={tool.id} />;
      case 'education':
        return <EducationToolRouter toolId={tool.id} />;
      case 'engineering':
        return <EngineeringToolRouter toolId={tool.id} />;
      case 'travel':
        return <TravelToolRouter toolId={tool.id} />;
      case 'video':
        return <VideoToolRouter toolId={tool.id} />;
      case 'audio':
        return <AudioToolRouter toolId={tool.id} />;
      case 'security':
        return <SecurityToolRouter toolId={tool.id} />;
      case 'ai-local':
        return <LocalAnalysisToolRouter toolId={tool.id} />;
      case 'ocr':
        return <OcrToolRouter toolId={tool.id} />;
      case 'seo-geo':
        return <SeoGeoToolRouter toolId={tool.id} />;
      case 'performance':
        return <PerformanceToolRouter toolId={tool.id} />;
      case 'accessibility':
        return <AccessibilityToolRouter toolId={tool.id} />;
      case 'data-analytics':
        return <DataAnalyticsToolRouter toolId={tool.id} />;
      case 'email-marketing':
        return <EmailMarketingToolRouter toolId={tool.id} />;
      case 'ecommerce':
        return <EcommerceToolRouter toolId={tool.id} />;
      case 'privacy-compliance':
        return <PrivacyComplianceToolRouter toolId={tool.id} />;
      case 'content-publishing':
        return <ContentPublishingToolRouter toolId={tool.id} />;
      case 'three-d-technical':
        return <ThreeDTechnicalToolRouter toolId={tool.id} />;
      case 'templates':
        return <TemplatesDocsToolRouter toolId={tool.id} />;
    }
  };

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted dark:text-stone-400">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="hover:text-ink dark:hover:text-white"
        >
          Home
        </a>
        <span aria-hidden="true">/</span>
        <a
          href={`/category/${tool.category}`}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/category/${tool.category}`);
          }}
          className="hover:text-ink dark:hover:text-white"
        >
          {category?.name}
        </a>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-ink dark:text-stone-200">{tool.name}</span>
      </nav>

      {/* High-yield top banner ad slot */}
      <div className="mb-6">
        <AdSlot label="Tool header sponsored banner" />
      </div>

      {/* 1. Header with clear definition & entity metadata */}
      <header className="border-b border-stone-line pb-6 dark:border-night-line">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-olive dark:text-stone-400">
              {category?.name} · {tool.engineLabel} · {tool.licenseNote} · Reviewed {meta.lastReviewed}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl dark:text-stone-100">
              {tool.name}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-graphite dark:text-stone-300">
              {meta.definition}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(tool.id)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isFavorite
                ? 'border-vermilion bg-vermilion/10 text-vermilion'
                : 'border-stone-line bg-paper text-ink hover:bg-stone-soft dark:border-night-line dark:bg-night-surface dark:text-stone-100 dark:hover:bg-night-raised'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-vermilion' : ''}`} />
            {isFavorite ? 'Favorited' : 'Save tool'}
          </button>
        </div>
      </header>

      {/* Interactive Tool Workspace */}
      <section aria-label={`${tool.name} interactive workspace`} className="py-8">
        <Suspense
          fallback={
            <div className="rounded-xl border border-stone-line bg-paper p-10 text-center text-sm text-muted dark:border-night-line dark:bg-night-surface">
              Loading local {tool.name} module...
            </div>
          }
        >
          {renderWorkspace()}
        </Suspense>
      </section>

      {/* 7. Privacy & security notice */}
      <section aria-labelledby="tool-privacy-heading" className="rounded-xl border border-stone-line bg-stone-soft/45 p-5 dark:border-night-line dark:bg-night-surface/60">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-olive" aria-hidden="true" />
          <div className="text-sm leading-relaxed text-graphite dark:text-stone-300">
            <h2 id="tool-privacy-heading" className="inline font-semibold text-ink dark:text-stone-100">
              Privacy & security:{' '}
            </h2>
            {meta.privacyDetails}
            {tool.maxRecommendedSizeMB
              ? ` For reliable speed on laptops and phones, keep files under ${tool.maxRecommendedSizeMB} MB.`
              : ''}
          </div>
        </div>
      </section>

      {/* Placed well below interactive buttons to avoid accidental ad clicks */}
      <div className="my-10">
        <AdSlot label="Tool page advertisement" />
      </div>

      {/* Authoritative, always-visible, AI-readable reference guide (Sections 2–6 & 10) */}
      <section aria-labelledby="overview-heading" className="space-y-10 border-t border-stone-line pt-10 dark:border-night-line">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 id="overview-heading" className="font-display text-xl font-bold text-ink dark:text-stone-100">
              Purpose & when to use {tool.name}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-graphite dark:text-stone-300">
              {meta.primaryPurpose}
            </p>
            <h3 className="mt-5 font-display text-sm font-semibold text-ink dark:text-stone-100">
              Practical use cases
            </h3>
            <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-graphite dark:text-stone-300">
              {meta.useCases.map((uc) => (
                <li key={uc}>{uc}</li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-ink dark:text-stone-100">
              Step-by-step instructions
            </h2>
            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-graphite dark:text-stone-300">
              {tool.instructions.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-xs font-semibold text-vermilion tabular-nums pt-0.5">
                    0{i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="grid gap-8 border-t border-stone-soft pt-8 md:grid-cols-2 dark:border-night-line">
          <div>
            <h2 className="font-display text-lg font-bold text-ink dark:text-stone-100">
              Supported formats
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-graphite dark:text-stone-300">
              {meta.supportedFormats}
            </p>
            <h2 className="mt-6 font-display text-lg font-bold text-ink dark:text-stone-100">
              How it works technically
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-graphite dark:text-stone-300">
              {meta.explanatoryNote}
            </p>
          </div>

          <div>
            <h2 className="font-display text-lg font-bold text-ink dark:text-stone-100">
              Technical limitations
            </h2>
            <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-graphite dark:text-stone-300">
              {meta.technicalLimitations.map((lim) => (
                <li key={lim}>{lim}</li>
              ))}
            </ul>
            <h3 className="mt-6 font-display text-sm font-semibold text-ink dark:text-stone-100">
              Underlying technical references
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {meta.references.map((ref) => (
                <li key={ref.url}>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-graphite underline decoration-stone-line underline-offset-4 hover:text-vermilion dark:text-stone-300"
                  >
                    {ref.label}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 8. Frequently asked questions — rendered visibly in crawlable HTML (never hidden behind clicks) */}
      <section aria-labelledby="tool-faq-heading" className="mt-12 border-t border-stone-line pt-10 dark:border-night-line">
        <h2 id="tool-faq-heading" className="font-display text-xl font-bold text-ink dark:text-stone-100">
          Frequently asked questions about {tool.name}
        </h2>
        <dl className="mt-6 grid gap-6 md:grid-cols-2">
          {tool.faqs.map((faq) => (
            <div key={faq.question} className="rounded-xl border border-stone-soft bg-paper p-5 dark:border-night-line dark:bg-night-surface">
              <dt className="font-display text-sm font-semibold text-ink dark:text-stone-100">
                {faq.question}
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-graphite dark:text-stone-300">
                {faq.answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* High-yield bottom ad slot before related tools */}
      <div className="my-10">
        <AdSlot label="Tool footer sponsored banner" />
      </div>

      {/* 9. Related tools */}
      {relatedTools.length > 0 && (
        <section className="mt-12 border-t border-stone-line pt-10 dark:border-night-line">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-ink dark:text-stone-100">
              Related tools
            </h2>
            <a
              href={`/category/${tool.category}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/category/${tool.category}`);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to {category?.name}
            </a>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedTools.map((rt) => (
              <a
                key={rt.id}
                href={`/tools/${rt.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/tools/${rt.slug}`);
                }}
                className="rounded-xl border border-stone-line bg-paper p-4 transition-colors hover:border-vermilion dark:border-night-line dark:bg-night-surface"
              >
                <p className="font-display text-base font-semibold text-ink dark:text-stone-100">
                  {rt.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted dark:text-stone-400">
                  {rt.shortDesc}
                </p>
              </a>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
