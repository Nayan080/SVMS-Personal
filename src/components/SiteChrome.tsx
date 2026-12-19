'use client';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Footer } from './Footer';
import { MotionController } from './MotionController';
import { SiteParticles } from './SiteParticles';
import { SiteGlowCursor } from './SiteGlowCursor';

export function SiteChrome({ part }: { part: 'before' | 'after' }) {
  const pathname = usePathname();
  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/segueit-admin-org' || pathname.startsWith('/segueit-admin-org/')) return null;
  if (part === 'after') return <Footer />;
  return <><SiteParticles /><SiteGlowCursor /><MotionController /><Header /></>;
}
