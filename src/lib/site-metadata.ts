import type { Metadata } from 'next';
import { SITE } from '@/data/site';

const cards = {
  home: 'SegueVisit visitor management and staff attendance',
  demo: 'Book a SegueVisit demo',
  pricing: 'Compare SegueVisit pricing plans',
  faq: 'SegueVisit FAQs and user guides',
  privacy: 'SegueVisit Privacy Policy',
  terms: 'SegueVisit Terms and Conditions',
} as const;

type Card = keyof typeof cards;
type FeaturedImage = { src: string; alt?: string };

function featuredImage(image?: FeaturedImage) {
  const src = image?.src.trim();
  if (!src) return undefined;
  try {
    const url = new URL(src, 'https://local.invalid');
    const local = src.startsWith('/') && !/^[/\\][/\\]/.test(src) && url.origin === 'https://local.invalid';
    if (!local && (!src.startsWith('https://') || url.username || url.password)) return undefined;
    if (!/\.(png|jpe?g|webp|gif)$/i.test(url.pathname)) return undefined;
    return { url: local ? url.pathname + url.search : url.href, alt: image?.alt?.trim() || cards.home };
  } catch {
    return undefined;
  }
}

export function pageMetadata(path: string, title: string, description: string, card: Card, featured?: FeaturedImage): Metadata {
  const fallback = { url: `/images/social/${card}.png`, width: 1200, height: 630, alt: cards[card] };
  const primary = featuredImage(featured);
  const images = primary ? [primary, fallback] : [fallback];
  const socialTitle = card === 'home' ? title : `${title} | ${SITE.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE.name, url: path, title: socialTitle, description, images },
    twitter: { card: 'summary_large_image', title: socialTitle, description, images },
  };
}
