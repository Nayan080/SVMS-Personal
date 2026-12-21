// @ts-check

/** @param {string} value */
export function normalizeMediaPath(value) {
  const segments = value.split('/').filter(Boolean);
  if (segments.some(segment => !/^[A-Za-z0-9._-]+$/.test(segment) || segment === '.' || segment === '..')) {
    throw new Error('Media paths may contain only letters, numbers, dots, underscores and hyphens in each segment.');
  }
  return segments.join('/');
}

/** @param {string} [provider] @param {string} [baseUrl] */
export function getMediaConfig(provider, baseUrl) {
  const mode = provider?.trim() || 'local';
  if (mode === 'local') return { base: null };
  if (mode !== 'remote') throw new Error('NEXT_PUBLIC_MEDIA_PROVIDER must be local or remote.');

  const match = /^https:\/\/([a-z0-9.-]+(?::[0-9]+)?)(\/[A-Za-z0-9._/-]*)?$/i.exec(baseUrl?.trim() || '');
  if (!match) throw new Error('NEXT_PUBLIC_MEDIA_BASE_URL must be an HTTPS origin with an optional media path.');
  const path = normalizeMediaPath(match[2] || '');
  const base = new URL('https://' + match[1]);
  base.pathname = path ? '/' + path + '/' : '/';
  return { base };
}

/** @param {string} path @param {ReturnType<typeof getMediaConfig>} config */
export function resolveMediaUrl(path, { base }) {
  const key = normalizeMediaPath(path);
  if (!key) throw new Error('A media object key is required.');
  return base ? new URL(key, base).href : '/' + key;
}

/** @param {ReturnType<typeof getMediaConfig>} config */
export function mediaImagePatterns({ base }) {
  return base ? [{ protocol: /** @type {const} */ ('https'), hostname: base.hostname, port: base.port, pathname: base.pathname + 'images/**', search: '' }] : [];
}
