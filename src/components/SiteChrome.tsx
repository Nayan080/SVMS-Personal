'use client';
import { usePathname } from 'next/navigation';
import { Header, type HeaderLanyardConfig } from './Header';
import { AskSegueAI } from './ai-chat/AskSegueAI';
import { MotionController } from './MotionController';
import { SiteParticles } from './SiteParticles';
import { SiteGlowCursor } from './SiteGlowCursor';
import { useHomepageEntranceActive } from './animation/useHomepageEntranceActive';

function isAdminPath(pathname: string) {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function SiteEffects() {
  const pathname = usePathname();
  const entranceActive = useHomepageEntranceActive();
  if (isAdminPath(pathname) || entranceActive) return null;
  return <><SiteParticles /><SiteGlowCursor /></>;
}

export function SiteChrome({ part, children, lanyardConfig }: { part: 'before' | 'after'; children?: React.ReactNode; lanyardConfig?: HeaderLanyardConfig }) {
  const pathname = usePathname();
  if (isAdminPath(pathname)) return null;
  if (part === 'after') return <>{children}<AskSegueAI /></>;
  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink-950 focus:px-4 focus:py-3 focus:font-semibold focus:text-white">
      Skip to main content
    </a>
    <MotionController /><Header lanyardConfig={lanyardConfig} /></>;
}
