import type { EditorialGuide } from '../data/categories';
import type { ToolDefinition } from '../data/tools';

export const BRAND_ENTITY = {
  name: 'ToolsLibrary',
  legalLabel: 'ToolsLibrary Editorial Project',
  tagline: 'Free, privacy-first, open-source browser tools for PDFs, images, text, code, and calculations.',
  description:
    'ToolsLibrary is a zero-budget, open-source digital utility platform with 484 browser-native tools across 34 categories that process files locally without uploads, mandatory accounts, or paid APIs.',
  language: 'en',
  licenseSummary: 'MIT, Apache-2.0, BSD-3-Clause, ISC, and SIL OFL-1.1',
  logoPath: '/favicon.svg',
};

function getOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function buildOrganizationSchema(origin: string) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: BRAND_ENTITY.name,
    url: `${origin}/`,
    description: BRAND_ENTITY.description,
    logo: {
      '@type': 'ImageObject',
      url: `${origin}${BRAND_ENTITY.logoPath}`,
    },
  };
}

export function buildWebSiteSchema(origin: string) {
  return {
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    url: `${origin}/`,
    name: BRAND_ENTITY.name,
    description: BRAND_ENTITY.description,
    inLanguage: BRAND_ENTITY.language,
    publisher: { '@id': `${origin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${origin}/tools?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbSchema(
  origin: string,
  items: { name: string; path: string }[]
) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${origin}${item.path}`,
    })),
  };
}

export function buildHomeJsonLd(): Record<string, unknown> {
  const origin = getOrigin();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(origin),
      buildWebSiteSchema(origin),
      {
        '@type': 'WebPage',
        '@id': `${origin}/#webpage`,
        url: `${origin}/`,
        name: 'ToolsLibrary — Free Open-Source Browser Tools for Every File',
        description: BRAND_ENTITY.description,
        isPartOf: { '@id': `${origin}/#website` },
        about: { '@id': `${origin}/#organization` },
        inLanguage: BRAND_ENTITY.language,
      },
    ],
  };
}

export function buildToolJsonLd(
  tool: ToolDefinition,
  categoryName: string,
  categoryPath: string
): Record<string, unknown> {
  const origin = getOrigin();
  const pageUrl = `${origin}/tools/${tool.slug}`;

  const graph: Record<string, unknown>[] = [
    buildOrganizationSchema(origin),
    buildWebSiteSchema(origin),
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: `${tool.name} — Free Browser Tool | ToolsLibrary`,
      description: tool.description,
      isPartOf: { '@id': `${origin}/#website` },
      inLanguage: BRAND_ENTITY.language,
      breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
    },
    {
      ...buildBreadcrumbSchema(origin, [
        { name: 'Home', path: '/' },
        { name: categoryName, path: categoryPath },
        { name: tool.name, path: `/tools/${tool.slug}` },
      ]),
      '@id': `${pageUrl}#breadcrumb`,
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${pageUrl}#software`,
      name: `${tool.name} (ToolsLibrary)`,
      url: pageUrl,
      description: tool.description,
      applicationCategory:
        tool.category === 'developer' ||
        tool.category === 'network' ||
        tool.category === 'converters' ||
        tool.category === 'generators' ||
        tool.category === 'seo' ||
        tool.category === 'seo-geo' ||
        tool.category === 'performance' ||
        tool.category === 'accessibility'
          ? 'DeveloperApplication'
          : tool.category === 'calculator' ||
            tool.category === 'office' ||
            tool.category === 'finance' ||
            tool.category === 'productivity' ||
            tool.category === 'data-analytics' ||
            tool.category === 'email-marketing' ||
            tool.category === 'ecommerce' ||
            tool.category === 'templates'
          ? 'BusinessApplication'
          : tool.category === 'video' ||
            tool.category === 'audio' ||
            tool.category === 'design' ||
            tool.category === 'social' ||
            tool.category === 'content-publishing' ||
            tool.category === 'three-d-technical'
          ? 'MultimediaApplication'
          : tool.category === 'education'
          ? 'EducationalApplication'
          : tool.category === 'security' ||
            tool.category === 'privacy-compliance'
          ? 'SecurityApplication'
          : 'UtilitiesApplication',
      operatingSystem: 'All (Web Browser)',
      browserRequirements: 'Requires a modern browser with JavaScript enabled.',
      isAccessibleForFree: true,
      inLanguage: BRAND_ENTITY.language,
      publisher: { '@id': `${origin}/#organization` },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ];

  // Emit FAQPage strictly when visible Q&A entries exist on the rendered page
  if (tool.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: tool.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildGuideJsonLd(guide: EditorialGuide): Record<string, unknown> {
  const origin = getOrigin();
  const pageUrl = `${origin}/guides/${guide.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(origin),
      buildWebSiteSchema(origin),
      buildBreadcrumbSchema(origin, [
        { name: 'Home', path: '/' },
        { name: 'Guides', path: '/guides' },
        { name: guide.title, path: `/guides/${guide.slug}` },
      ]),
      {
        '@type': 'Article',
        '@id': `${pageUrl}#article`,
        headline: guide.title,
        description: guide.excerpt,
        articleSection: guide.category,
        datePublished: '2026-12-01',
        dateModified: '2026-12-31',
        inLanguage: BRAND_ENTITY.language,
        author: { '@id': `${origin}/#organization` },
        publisher: { '@id': `${origin}/#organization` },
        mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
      },
    ],
  };
}

export function buildSimplePageJsonLd(
  title: string,
  description: string,
  path: string,
  breadcrumbs: { name: string; path: string }[]
): Record<string, unknown> {
  const origin = getOrigin();
  const pageUrl = `${origin}${path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(origin),
      buildWebSiteSchema(origin),
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        isPartOf: { '@id': `${origin}/#website` },
        inLanguage: BRAND_ENTITY.language,
      },
      buildBreadcrumbSchema(origin, breadcrumbs),
    ],
  };
}

export function applySeoHead(
  title: string,
  description: string,
  path: string,
  jsonLd: Record<string, unknown>
): void {
  document.title = title;
  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };
  setMeta('meta[name="description"]', description);
  setMeta('meta[property="og:title"]', title);
  setMeta('meta[property="og:description"]', description);
  setMeta('meta[name="twitter:title"]', title);
  setMeta('meta[name="twitter:description"]', description);

  const origin = getOrigin();
  const canonicalUrl = `${origin}${path}`;
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);

  const script = document.getElementById('tg-jsonld');
  if (script) {
    script.textContent = JSON.stringify(jsonLd);
  }
}
