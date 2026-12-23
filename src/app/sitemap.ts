import type { MetadataRoute } from 'next';
import { getIndexingConfig } from '@/lib/indexing.mjs';

export default function sitemap(): MetadataRoute.Sitemap {
  const { indexable, origin } = getIndexingConfig();
  if (!indexable) return [];

  return [
    { url: `${origin}/`, images: [`${origin}/images/social/home.png`] },
    { url: `${origin}/pricing`, images: [`${origin}/images/social/pricing.png`] },
    { url: `${origin}/demo`, images: [`${origin}/images/social/demo.png`] },
    { url: `${origin}/faq`, images: [`${origin}/images/social/faq.png`] },
  ];
}
