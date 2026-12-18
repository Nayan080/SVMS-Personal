const productionOrigin = 'https://www.seguevisit.com';

export function getIndexingConfig(env = process.env) {
  const configuredOrigin = env.NEXT_PUBLIC_SITE_URL?.trim();
  const origin = new URL(configuredOrigin || productionOrigin);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password ||
      origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error('NEXT_PUBLIC_SITE_URL must be an HTTP(S) origin without credentials or a path.');
  }

  if (env.SITE_INDEXING !== undefined && !['', 'enabled', 'disabled'].includes(env.SITE_INDEXING)) {
    throw new Error('SITE_INDEXING must be enabled or disabled.');
  }

  const indexable = env.NODE_ENV === 'production' &&
    env.SITE_INDEXING === 'enabled' &&
    configuredOrigin !== undefined &&
    origin.origin === productionOrigin &&
    (!env.VERCEL_ENV || env.VERCEL_ENV === 'production');

  return { origin: origin.origin, indexable };
}
