import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { dismissNotice, isNoticeDismissed } from '../lib/storage';

interface LayoutProps {
  children: React.ReactNode;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
  currentPath: string;
}

export function ToolsLibraryLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg width="24" height="24" viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        <rect width="64" height="64" rx="10" className="fill-ink dark:fill-ivory" />
        <rect x="14" y="14" width="36" height="9" className="fill-ivory dark:fill-ink" />
        <rect x="27.5" y="23" width="9" height="27" className="fill-ivory dark:fill-ink" />
        <rect x="41" y="41" width="9" height="9" fill="#D95738" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-ink dark:text-stone-100">
        ToolsLibrary
      </span>
    </span>
  );
}

export function Layout({ children, theme, onToggleTheme, onNavigate, currentPath }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [noticeHidden, setNoticeHidden] = useState(() => isNoticeDismissed());
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleNav = (path: string) => {
    setMobileOpen(false);
    setDropdownOpen(false);
    onNavigate(path);
  };

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-ink dark:bg-night dark:text-stone-100 transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-ivory"
      >
        Skip to content
      </a>

      {/* Header without PDF & Images, with All Tools dropdown containing all 34 categories */}
      <header className="header-surface safe-pt safe-px sticky top-0 z-40 border-b border-stone-line bg-ivory/95 backdrop-blur-sm dark:border-night-line dark:bg-night/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            className="whitespace-nowrap shrink-0 focus-visible:outline-vermilion"
            aria-label="ToolsLibrary Home"
          >
            <ToolsLibraryLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-graphite dark:text-stone-300" aria-label="Main navigation">
            {/* All Tools with dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                onMouseEnter={() => setDropdownOpen(true)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border-b pb-0.5 transition-colors ${
                  currentPath.startsWith('/tools') || currentPath.startsWith('/category/')
                    ? 'border-vermilion text-ink dark:text-stone-100'
                    : 'border-transparent hover:border-ink/40 hover:text-ink dark:hover:border-stone-400 dark:hover:text-white'
                }`}
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                <span>All Tools</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {dropdownOpen && (
                <div
                  onMouseLeave={() => setDropdownOpen(false)}
                  className="absolute left-0 mt-2 w-[720px] rounded-2xl border border-stone-line bg-paper p-4 shadow-xl dark:border-night-line dark:bg-night-surface z-50 grid grid-cols-3 gap-2 max-h-[72vh] overflow-y-auto"
                >
                  <div className="col-span-3 pb-2 border-b border-stone-soft dark:border-night-line flex items-center justify-between px-2">
                    <span className="text-xs font-bold text-ink dark:text-stone-100 uppercase tracking-wider">
                      All {CATEGORIES.length} Categories
                    </span>
                    <a
                      href="/tools"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('/tools');
                      }}
                      className="text-xs font-semibold text-vermilion hover:underline"
                    >
                      View all tools →
                    </a>
                  </div>
                  {CATEGORIES.map((cat) => (
                    <a
                      key={cat.id}
                      href={`/category/${cat.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(`/category/${cat.id}`);
                      }}
                      className="group rounded-xl p-2.5 transition-colors hover:bg-stone-soft dark:hover:bg-night-raised flex flex-col justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-ink group-hover:text-vermilion dark:text-stone-100 truncate">
                          {cat.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted dark:text-stone-400 line-clamp-1">
                          {cat.description}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>

            <a
              href="/guides"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/guides');
              }}
              className={`whitespace-nowrap shrink-0 border-b pb-0.5 transition-colors ${
                currentPath.startsWith('/guides')
                  ? 'border-vermilion text-ink dark:text-stone-100'
                  : 'border-transparent hover:border-ink/40 hover:text-ink dark:hover:border-stone-400 dark:hover:text-white'
              }`}
            >
              Guides
            </a>

            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/about');
              }}
              className={`whitespace-nowrap shrink-0 border-b pb-0.5 transition-colors ${
                currentPath === '/about'
                  ? 'border-vermilion text-ink dark:text-stone-100'
                  : 'border-transparent hover:border-ink/40 hover:text-ink dark:hover:border-stone-400 dark:hover:text-white'
              }`}
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/workspace"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/workspace');
              }}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-ivory transition-colors hover:bg-vermilion dark:bg-ivory dark:text-ink dark:hover:bg-vermilion dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Workspace
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-stone-line text-ink dark:border-night-line dark:text-stone-100"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-b border-stone-line bg-paper px-4 py-3 md:hidden dark:border-night-line dark:bg-night-surface max-h-[calc(100vh-4rem)] overflow-y-auto">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              <a
                href="/tools"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/tools');
                }}
                className="flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-stone-soft dark:text-stone-100 dark:hover:bg-night-raised font-bold"
              >
                All Tools &amp; Categories
              </a>
              {CATEGORIES.map((c) => (
                <a
                  key={c.id}
                  href={`/category/${c.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(`/category/${c.id}`);
                  }}
                  className="flex min-h-[40px] items-center rounded-lg pl-6 pr-3 py-2 text-xs font-medium text-graphite hover:bg-stone-soft dark:text-stone-300 dark:hover:bg-night-raised"
                >
                  {c.name}
                </a>
              ))}
              <a
                href="/guides"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/guides');
                }}
                className="flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-stone-soft dark:text-stone-100 dark:hover:bg-night-raised font-bold mt-2"
              >
                Guides
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/about');
                }}
                className="flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-stone-soft dark:text-stone-100 dark:hover:bg-night-raised font-bold"
              >
                About
              </a>
              <a
                href="/workspace"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/workspace');
                }}
                className="flex min-h-[44px] items-center rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-stone-soft dark:text-stone-100 dark:hover:bg-night-raised font-bold"
              >
                Workspace
              </a>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="safe-px flex-1">
        {children}
      </main>

      {/* Lightweight local privacy notice */}
      {!noticeHidden && (
        <div className="border-t border-stone-line bg-paper px-4 py-3 dark:border-night-line dark:bg-night-surface">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-graphite dark:text-stone-300">
            <p>
              ToolsLibrary stores favorites, recent tools, and theme preferences only in your browser. Files never leave your device.{' '}
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/privacy');
                }}
                className="underline hover:text-ink dark:hover:text-white"
              >
                Read Privacy Policy
              </a>
              .
            </p>
            <button
              type="button"
              onClick={() => {
                dismissNotice();
                setNoticeHidden(true);
              }}
              className="rounded-md border border-stone-line px-3 py-1.5 font-semibold text-ink hover:bg-stone-soft dark:border-night-line dark:text-stone-100 dark:hover:bg-night-raised whitespace-nowrap shrink-0"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      <footer className="safe-px safe-pb border-t border-stone-line bg-paper dark:border-night-line dark:bg-night-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-1 space-y-3">
              <ToolsLibraryLogo />
              <p className="text-sm leading-relaxed text-muted dark:text-stone-400">
                Browser-first digital utilities built with open-source software and a strict zero-cost architecture. Your files stay on your device.
              </p>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 rounded-lg border border-stone-line px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-stone-soft dark:border-night-line dark:text-stone-100 dark:hover:bg-night-raised"
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              >
                {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                {theme === 'light' ? 'Dark theme' : 'Light theme'}
              </button>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-ink dark:text-stone-100">Core Suites</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted dark:text-stone-400">
                {[
                  ['PDF & Office Tools', '/category/pdf'],
                  ['Image Tools', '/category/image'],
                  ['Text & Publishing', '/category/text'],
                  ['SEO & GEO Intelligence', '/category/seo-geo'],
                  ['Calculators & Finance', '/category/calculator'],
                ].map(([label, path]) => (
                  <li key={path}>
                    <a
                      href={path}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(path);
                      }}
                      className="hover:text-ink dark:hover:text-white transition-colors"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-ink dark:text-stone-100">Platform</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted dark:text-stone-400">
                {[
                  ['Complete Tool Directory', '/tools'],
                  ['Local Workspace', '/workspace'],
                  ['Editorial Guides', '/guides'],
                  ['About ToolsLibrary', '/about'],
                  ['Contact', '/contact'],
                ].map(([label, path]) => (
                  <li key={path}>
                    <a
                      href={path}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(path);
                      }}
                      className="hover:text-ink dark:hover:text-white transition-colors"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-ink dark:text-stone-100">Trust & Legal</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted dark:text-stone-400">
                {[
                  ['Privacy Policy', '/privacy'],
                  ['Terms of Service', '/terms'],
                  ['Open-Source Licenses', '/licenses'],
                ].map(([label, path]) => (
                  <li key={path}>
                    <a
                      href={path}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(path);
                      }}
                      className="hover:text-ink dark:hover:text-white transition-colors"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-stone-soft pt-6 text-xs text-muted dark:border-night-line dark:text-stone-500">
            <p>© {new Date().getFullYear()} ToolsLibrary. Built with MIT, Apache-2.0, BSD, and OFL open-source software.</p>
            <p>All processing executes locally in your browser · No accounts required</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
