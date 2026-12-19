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
  return <>{!entranceActive && <><SiteParticles /><SiteGlowCursor /></>}<MotionController /><Header /></>;
}
