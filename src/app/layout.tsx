import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { getIndexingConfig } from '@/lib/indexing.mjs';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { MotionController } from '@/components/MotionController';
import { SITE } from '@/data/site';
import { socialImage } from '@/lib/site-metadata';

const { indexable, origin } = getIndexingConfig();

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  robots: indexable ? undefined : { index: false, follow: false },
  metadataBase: new URL(origin),
  title: {
    default: `${SITE.tagline} | ${SITE.name}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    url: origin,
    title: `${SITE.tagline} | ${SITE.name}`,
    description: SITE.description,
    images: [socialImage],
  },
  twitter: {
    card: 'summary_large_image',
    images: [socialImage.url],
    title: `${SITE.tagline} | ${SITE.name}`,
    description: SITE.description,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    url: origin,
  };

  const themeInitScript =
    "try{var t=window.localStorage.getItem('seguevisit-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}";

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans min-h-screen flex flex-col selection:bg-brand-100 selection:text-brand-700">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, '\\u003c') }}
        />
        <MotionController />
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
