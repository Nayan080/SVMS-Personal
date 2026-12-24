'use client';

import { Fragment, type MouseEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { ProductsFolder } from './ProductsFolder';
import { Logo } from './Logo';
import { SITE } from '@/data/site';
import { VisitorBadgeLanyard } from './VisitorBadgeLanyard';

export type HeaderLanyardConfig = {
  visible: boolean;
  strapColor: string;
  front: { url: string; alt: string };
  back: { url: string; alt: string };
};

const NAV_ITEMS = [
  { label: 'How It Works', href: '/#how-it-works', match: '' },
  { label: 'Benefits', href: '/#benefits', match: '' },
  { label: 'Pricing', href: '/pricing', match: '/pricing' },
  { label: 'FAQ & Guides', href: '/faq', match: '/faq' },
  { label: 'Reviews', href: '/#success-stories', match: '' },
];

function readTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

export function Header({ lanyardConfig }: { lanyardConfig?: HeaderLanyardConfig }) {
  const [open, setOpen] = useState(false);
  const isDark = useSyncExternalStore(subscribeToTheme, readTheme, () => false);
  const pathname = usePathname();
  const menuTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function onEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setOpen(false);
      menuTrigger.current?.focus();
    }

    document.addEventListener('keydown', onEscape);
    return () => document.removeEventListener('keydown', onEscape);
  }, [open]);


  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const nextDark = !readTheme();
    const value = nextDark ? 'dark' : 'light';
    const commit = () => {
      flushSync(() => {
        document.documentElement.setAttribute('data-theme', value);
      });
      try {
        window.localStorage.setItem('seguevisit-theme', value);
      } catch {
        // Ignore storage errors
      }
    };

    const docWithVT = document as unknown as {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
    };
    const reduced =
      document.documentElement.getAttribute('data-motion') === 'reduce' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!docWithVT.startViewTransition || reduced) {
      commit();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const rootEl = document.documentElement;
    rootEl.classList.add('theme-switching');
    const transition = docWithVT.startViewTransition(commit);
    transition.ready
      .then(() => {
        rootEl.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 550,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});
    transition.finished.finally(() => {
      rootEl.classList.remove('theme-switching');
    });
  }

  const themeToggle = (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      aria-label="Toggle theme"
      title="Switch light or dark theme"
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-brand-100 bg-surface-50 text-ink-800 hover:border-brand-500 transition-colors"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );

  return (
    <header id="site-header" className="fixed top-0 inset-x-0 z-40 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <div data-lanyard-rail className="relative pointer-events-auto mx-auto max-w-[1360px] h-16 rounded-full segue-nav-pill px-3 sm:px-5 flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-full pl-1 shrink-0"
        >
          <span className="inline-flex whitespace-nowrap" data-entrance-logo-target><Logo /></span>
        </Link>

        <nav data-entrance-nav className="hidden lg:flex items-center gap-0.5 xl:gap-2" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = item.match !== '' && pathname === item.match;
            return (
              <Fragment key={item.label}>
              {item.label === 'Reviews' && <ProductsFolder />}
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`text-sm whitespace-nowrap segue-nav-link ${
                  active ? 'segue-nav-link-active' : 'font-medium'
                }`}
              >
                {item.label}
              </Link>
              </Fragment>
            );
          })}
        </nav>

        <div data-entrance-nav className="flex shrink-0 items-center gap-1 sm:gap-2">
          <a
            href={SITE.parentUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="hidden xl:inline-flex items-center gap-1 rounded-full border border-brand-100 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:text-brand-500 hover:border-brand-500 whitespace-nowrap transition-colors"
          >
            SegueIT <ArrowUpRight className="w-3.5 h-3.5" />
          </a>

          <div className="hidden min-[400px]:block">
            {themeToggle}
          </div>

          <Link
            href="/demo"
            className="inline-flex min-h-11 items-center rounded-full btn-primary-segue px-2.5 sm:px-5 text-xs sm:text-sm font-semibold whitespace-nowrap"
          >
            Book a Demo
          </Link>

          <button
            ref={menuTrigger}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            aria-controls={open ? 'site-mobile-navigation' : undefined}
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-full border border-brand-100 text-ink-800 hover:bg-surface-100"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {pathname === '/' && lanyardConfig && <VisitorBadgeLanyard config={lanyardConfig} />}
      </div>

      {open && (
        <nav id="site-mobile-navigation" aria-label="Mobile navigation" className="pointer-events-auto lg:hidden mx-auto max-w-[1360px] mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-3xl segue-nav-pill p-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              aria-current={item.match === pathname ? 'page' : undefined}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-xl px-3.5 text-sm font-medium text-ink-800 hover:bg-surface-100"
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-1 flex items-center justify-between gap-2 border-t border-gray-200 pt-2">
            <a
              href={SITE.parentUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="flex min-h-11 items-center rounded-xl px-3.5 text-sm font-medium text-ink-800 hover:bg-surface-100"
            >
              Visit SegueIT
            </a>
            <div className="min-[400px]:hidden">
              {themeToggle}
            </div>
          </div>
          <div className="products-folder-mobile"><ProductsFolder mobile /></div>
        </nav>
      )}
    </header>
  );
}
