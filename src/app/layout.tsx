import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { MotionController } from '@/components/MotionController';
import { SiteParticles } from '@/components/SiteParticles';
import { SiteGlowCursor } from '@/components/SiteGlowCursor';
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
    images: [{ url: '/images/hero-reception.jpg', width: 1440, height: 810, alt: 'SegueVisit modern reception kiosk' }],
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

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="site-shell font-sans min-h-screen flex flex-col selection:bg-brand-100 selection:text-brand-700">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, '\\u003c') }}
        />
        <SiteParticles />
        <SiteGlowCursor />
        <MotionController />
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
