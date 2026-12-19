import type { Metadata } from 'next';
import { SITE } from '@/data/site';

export const socialImage = {
  url: '/images/hero-reception.jpg',
  width: 1440,
  height: 810,
  alt: 'SegueVisit modern reception kiosk',
};

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE.name, url: path, title, description, images: [socialImage] },
    twitter: { card: 'summary_large_image', title, description, images: [socialImage.url] },
  };
}
