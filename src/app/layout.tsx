import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { entrance, introBootstrap } from '@/components/animation/entranceConfig';
import '@/components/animation/entrance.css';
import { SiteChrome, SiteEffects } from '@/components/SiteChrome';
import { Footer } from '@/components/Footer';
import { socialImage } from '@/lib/site-metadata';
import { SITE, SITE_URL } from '@/data/site';
import { getIndexingConfig } from '@/lib/indexing.mjs';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  robots: getIndexingConfig().indexable ? undefined : { index: false, follow: false },
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE.tagline} | ${SITE.name}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    url: SITE_URL,
    title: `${SITE.tagline} | ${SITE.name}`,
    description: SITE.description,
    images: [socialImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.tagline} | ${SITE.name}`,
    description: SITE.description,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    url: SITE_URL,
  };

  const themeInitScript =
    "try{var t=window.localStorage.getItem('seguevisit-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}";

  const entranceStyles = {
    '--home-ease': `cubic-bezier(${entrance.ease.join(',')})`,
    '--home-nav-delay': `${entrance.navDelay}ms`,
    '--home-nav-duration': `${entrance.navDuration}ms`,
    '--home-hero-duration': `${entrance.heroDuration}ms`,
    '--home-word-stagger': `${entrance.wordStagger}ms`,
    '--home-group-stagger': `${entrance.groupStagger}ms`,
  } as React.CSSProperties;

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body style={entranceStyles} className="site-shell font-sans min-h-screen selection:bg-brand-100 selection:text-brand-700">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript + introBootstrap }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, '\\u003c') }}
        />
        <SiteEffects />
        <div className="site-content relative z-[1] flex min-h-screen min-w-0 flex-col">
          <SiteChrome part="before" />
          {children}
          <SiteChrome part="after"><Footer /></SiteChrome>
        </div>
      </body>
    </html>
  );
}
