'use client';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { AskSegueAI } from './ai-chat/AskSegueAI';
import { Footer } from './Footer';
import { MotionController } from './MotionController';
import { SiteParticles } from './SiteParticles';
import { SiteGlowCursor } from './SiteGlowCursor';
import { useHomepageEntranceActive } from './animation/useHomepageEntranceActive';

export function SiteChrome({ part }: { part: 'before' | 'after' }) {
  const pathname = usePathname();
  const entranceActive = useHomepageEntranceActive();
  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/segueit-admin-org' || pathname.startsWith('/segueit-admin-org/')) return null;
  if (part === 'after') return <><Footer /><AskSegueAI /></>;
  return <>{!entranceActive && <><SiteParticles /><SiteGlowCursor /></>}
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink-950 focus:px-4 focus:py-3 focus:font-semibold focus:text-white">
      Skip to main content
    </a>
    <MotionController /><Header /></>;
}
