import type { MetadataRoute } from 'next';
import { getIndexingConfig } from '@/lib/indexing.mjs';

export default function robots(): MetadataRoute.Robots {
  const { indexable, origin } = getIndexingConfig();
  if (!indexable) {
    return { rules: { userAgent: '*', allow: '/', disallow: ['/api/'] } };
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/'],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
