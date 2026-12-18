'use client';

import { type MouseEvent, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { Logo } from './Logo';
import { SITE } from '@/data/site';

const NAV_ITEMS = [
  { label: 'How It Works', href: '/#how-it-works', match: '' },
  { label: 'Benefits', href: '/#benefits', match: '' },
  { label: 'Pricing', href: '/pricing', match: '/pricing' },
  { label: 'FAQ & Guides', href: '/faq', match: '/faq' },
  { label: 'Success Stories', href: '/#success-stories', match: '' },
];

function subscribeToTheme(callback: () => void) {
  document.addEventListener('seguevisit-theme-change', callback);
  return () => document.removeEventListener('seguevisit-theme-change', callback);
}

function readTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function readServerTheme() {
  return false;
}

export function Header() {
  const [open, setOpen] = useState(false);
  const isDark = useSyncExternalStore(subscribeToTheme, readTheme, readServerTheme);
  const pathname = usePathname();


  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const nextDark = !isDark;
    const value = nextDark ? 'dark' : 'light';
    const commit = () => {
      flushSync(() => {
        document.documentElement.setAttribute('data-theme', value);
        document.dispatchEvent(new Event('seguevisit-theme-change'));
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

  return (
    <header id="site-header" className="fixed top-0 inset-x-0 z-40 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-[1360px] h-16 rounded-full segue-nav-pill px-4 sm:px-5 flex items-center justify-between gap-3">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-full pl-1"
        >
          <span className="inline-flex" data-entrance-logo-target><Logo /></span>
        </Link>

        <nav data-entrance-nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = item.match !== '' && pathname === item.match;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`text-sm whitespace-nowrap segue-nav-link ${
                  active ? 'segue-nav-link-active' : 'font-medium'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div data-entrance-nav className="flex items-center gap-2">
          <a
            href={SITE.parentUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="hidden xl:inline-flex items-center gap-1 rounded-full border border-brand-100 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:text-brand-500 hover:border-brand-500 whitespace-nowrap transition-colors"
          >
            SegueIT <ArrowUpRight className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title="Switch light or dark theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-brand-100 bg-surface-50 text-ink-800 hover:border-brand-500 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            href="/demo"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full btn-primary-segue px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider whitespace-nowrap"
          >
            Book Demo
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-brand-100 text-ink-800 hover:bg-surface-100"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="pointer-events-auto lg:hidden mx-auto max-w-[1360px] mt-2 rounded-3xl segue-nav-pill px-4 py-4 space-y-1.5 pop-in">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-800 hover:bg-surface-100"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2.5 mt-1 flex flex-col gap-2 border-t border-gray-200">
            <Link
              href="/demo"
              onClick={() => setOpen(false)}
              className="w-full text-center rounded-xl btn-primary-segue px-4 py-2.5 text-sm font-semibold"
            >
              Book a Free Demo
            </Link>
            <a
              href={SITE.parentUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="w-full text-center rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-ink-800 hover:bg-surface-100"
            >
              Visit SegueIT
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
