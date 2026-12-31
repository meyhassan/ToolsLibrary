import { useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { HomePage } from './components/HomePage';
import { ToolPage } from './components/ToolPage';
import { DirectoryPage, GuidesPage, StaticLegalPage, WorkspacePage } from './components/StaticPages';
import { CATEGORIES, EDITORIAL_GUIDES, type ToolCategoryId } from './data/categories';
import { TOOLS_BY_SLUG } from './data/tools';
import {
  applySeoHead,
  buildGuideJsonLd,
  buildHomeJsonLd,
  buildSimplePageJsonLd,
  buildToolJsonLd,
} from './lib/seo';
import {
  getFavorites,
  getRecentTools,
  getSavedTheme,
  recordRecentTool,
  saveTheme,
  toggleFavorite,
} from './lib/storage';

export default function App() {
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getSavedTheme());
  const [favorites, setFavorites] = useState<string[]>(() => getFavorites());
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecentTools().map((r) => r.toolId));

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleToggleFavorite = useCallback((toolId: string) => {
    setFavorites(toggleFavorite(toolId));
  }, []);

  // Parse current route
  const cleanPath = path.replace(/\/+$/, '') || '/';
  const toolMatch = cleanPath.match(/^\/tools\/([a-z0-9-]+)$/);
  const catMatch = cleanPath.match(/^\/category\/([a-z0-9-]+)$/);
  const guideMatch = cleanPath.match(/^\/guides\/([a-z0-9-]+)$/);
  const activeTool = toolMatch ? TOOLS_BY_SLUG.get(toolMatch[1]) : undefined;
  const activeCategory = catMatch ? CATEGORIES.find((c) => c.id === catMatch[1]) : undefined;
  const activeGuide = guideMatch ? EDITORIAL_GUIDES.find((g) => g.slug === guideMatch[1]) : undefined;

  // Record recently used tool locally
  useEffect(() => {
    if (activeTool) {
      const updated = recordRecentTool(activeTool.id);
      setRecentIds(updated.map((r) => r.toolId));
    }
  }, [activeTool?.id]);

  // Dynamic per-route SEO & GEO Schema.org @graph metadata
  useEffect(() => {
    if (activeTool) {
      const cat = CATEGORIES.find((c) => c.id === activeTool.category);
      applySeoHead(
        `${activeTool.name} — Free Browser Tool | ToolsLibrary`,
        `${activeTool.shortDesc} Free, open-source, and runs locally with zero file uploads.`,
        `/tools/${activeTool.slug}`,
        buildToolJsonLd(activeTool, cat?.name ?? 'Tools', `/category/${activeTool.category}`)
      );
    } else if (activeGuide) {
      applySeoHead(
        `${activeGuide.title} | ToolsLibrary Guides`,
        activeGuide.excerpt,
        `/guides/${activeGuide.slug}`,
        buildGuideJsonLd(activeGuide)
      );
    } else if (activeCategory) {
      const title = `${activeCategory.name} — Free Online Utilities | ToolsLibrary`;
      applySeoHead(
        title,
        activeCategory.description,
        `/category/${activeCategory.id}`,
        buildSimplePageJsonLd(title, activeCategory.description, `/category/${activeCategory.id}`, [
          { name: 'Home', path: '/' },
          { name: activeCategory.name, path: `/category/${activeCategory.id}` },
        ])
      );
    } else if (cleanPath === '/tools') {
      const title = 'All 484 Browser Tools — Complete Directory | ToolsLibrary';
      const desc = 'Browse all 484 free, open-source browser tools across 34 categories running locally with zero uploads or paid APIs.';
      applySeoHead(
        title,
        desc,
        '/tools',
        buildSimplePageJsonLd(title, desc, '/tools', [
          { name: 'Home', path: '/' },
          { name: 'All Tools', path: '/tools' },
        ])
      );
    } else if (cleanPath === '/workspace') {
      const title = 'Local Workspace — Favorites & Notes | ToolsLibrary';
      const desc = 'Access your saved favorite tools, recent history, and private scratchpad notes stored locally in your browser.';
      applySeoHead(
        title,
        desc,
        '/workspace',
        buildSimplePageJsonLd(title, desc, '/workspace', [
          { name: 'Home', path: '/' },
          { name: 'Workspace', path: '/workspace' },
        ])
      );
    } else if (cleanPath === '/guides') {
      const title = 'Editorial Guides — Privacy, Formats & Web Tools | ToolsLibrary';
      const desc = 'Practical guides, format comparisons, and transparent methodology covering local file processing and open-source web tools.';
      applySeoHead(
        title,
        desc,
        '/guides',
        buildSimplePageJsonLd(title, desc, '/guides', [
          { name: 'Home', path: '/' },
          { name: 'Guides', path: '/guides' },
        ])
      );
    } else if (cleanPath === '/privacy') {
      const title = 'Privacy Policy | ToolsLibrary';
      const desc = 'Read how ToolsLibrary protects your privacy with zero server-side file uploads.';
      applySeoHead(
        title,
        desc,
        '/privacy',
        buildSimplePageJsonLd(title, desc, '/privacy', [
          { name: 'Home', path: '/' },
          { name: 'Privacy Policy', path: '/privacy' },
        ])
      );
    } else if (cleanPath === '/terms') {
      const title = 'Terms of Service | ToolsLibrary';
      const desc = 'Terms of service for using ToolsLibrary’s free browser-based utilities.';
      applySeoHead(
        title,
        desc,
        '/terms',
        buildSimplePageJsonLd(title, desc, '/terms', [
          { name: 'Home', path: '/' },
          { name: 'Terms of Service', path: '/terms' },
        ])
      );
    } else if (cleanPath === '/about') {
      const title = 'About ToolsLibrary — Zero-Cost Open-Source Platform';
      const desc = 'Learn how ToolsLibrary delivers 484 free browser utilities across 34 categories using permissive open-source software and transparent editorial standards.';
      applySeoHead(
        title,
        desc,
        '/about',
        buildSimplePageJsonLd(title, desc, '/about', [
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ])
      );
    } else if (cleanPath === '/licenses') {
      const title = 'Open-Source Licenses | ToolsLibrary';
      const desc = 'Verified MIT, Apache-2.0, BSD-3-Clause, ISC, and SIL OFL-1.1 dependency ledger for ToolsLibrary.';
      applySeoHead(
        title,
        desc,
        '/licenses',
        buildSimplePageJsonLd(title, desc, '/licenses', [
          { name: 'Home', path: '/' },
          { name: 'Open-Source Licenses', path: '/licenses' },
        ])
      );
    } else if (cleanPath === '/contact') {
      const title = 'Contact ToolsLibrary';
      const desc = 'Report a bug or suggest a browser-first tool for ToolsLibrary.';
      applySeoHead(
        title,
        desc,
        '/contact',
        buildSimplePageJsonLd(title, desc, '/contact', [
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ])
      );
    } else {
      applySeoHead(
        'ToolsLibrary — Free Open-Source Browser Tools for Every File',
        'Merge PDFs, compress images, format code, count text, and calculate figures directly in your browser. Free, open-source, no accounts, and zero uploads.',
        '/',
        buildHomeJsonLd()
      );
    }
  }, [cleanPath, activeTool, activeCategory, activeGuide]);

  let pageView = (
    <HomePage
      onNavigate={navigate}
      favorites={favorites}
      onToggleFavorite={handleToggleFavorite}
      recentIds={recentIds}
    />
  );

  if (activeTool) {
    pageView = (
      <ToolPage
        tool={activeTool}
        onNavigate={navigate}
        isFavorite={favorites.includes(activeTool.id)}
        onToggleFavorite={handleToggleFavorite}
      />
    );
  } else if (activeCategory) {
    pageView = (
      <DirectoryPage
        initialCategory={activeCategory.id as ToolCategoryId}
        onNavigate={navigate}
        favorites={favorites}
        onToggleFavorite={handleToggleFavorite}
      />
    );
  } else if (cleanPath === '/tools') {
    pageView = (
      <DirectoryPage
        onNavigate={navigate}
        favorites={favorites}
        onToggleFavorite={handleToggleFavorite}
      />
    );
  } else if (cleanPath === '/workspace') {
    pageView = (
      <WorkspacePage
        favorites={favorites}
        recentIds={recentIds}
        onToggleFavorite={handleToggleFavorite}
        onClearRecent={() => setRecentIds([])}
        onNavigate={navigate}
      />
    );
  } else if (cleanPath === '/guides' || guideMatch) {
    pageView = <GuidesPage slug={guideMatch?.[1]} onNavigate={navigate} />;
  } else if (cleanPath === '/about') {
    pageView = <StaticLegalPage kind="about" />;
  } else if (cleanPath === '/contact') {
    pageView = <StaticLegalPage kind="contact" />;
  } else if (cleanPath === '/privacy') {
    pageView = <StaticLegalPage kind="privacy" />;
  } else if (cleanPath === '/terms') {
    pageView = <StaticLegalPage kind="terms" />;
  } else if (cleanPath === '/licenses') {
    pageView = <StaticLegalPage kind="licenses" />;
  }

  return (
    <Layout
      theme={theme}
      onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
      onNavigate={navigate}
      currentPath={cleanPath}
    >
      {pageView}
    </Layout>
  );
}
