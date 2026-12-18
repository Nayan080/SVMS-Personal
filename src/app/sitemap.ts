import type { MetadataRoute } from 'next';
import { getIndexingConfig } from '@/lib/indexing.mjs';

export default function sitemap(): MetadataRoute.Sitemap {
  const { indexable, origin } = getIndexingConfig();
  if (!indexable) return [];
  return [
    { url: `${origin}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${origin}/pricing`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${origin}/demo`, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${origin}/faq`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${origin}/privacy-policy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${origin}/terms-and-conditions`, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
