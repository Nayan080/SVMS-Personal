import { z } from 'zod';

export const adminHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

const allowlist = (value: string | undefined) => (value ?? '').split(',').map(id => id.trim()).filter(Boolean);
const headerName = /^[a-z0-9-]+$/;

function endpoint(value: string | undefined, development: boolean) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const loopback = development && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
    if (!(url.protocol === 'https:' || loopback) || url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    return url;
  } catch { return null; }
}

function localUrl(value: string | undefined, protocols: readonly string[]) {
  try {
    const url = new URL(value ?? '');
    if (protocols.includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
      && !url.search && !url.hash) return url;
  } catch { /* An invalid local URL disables the Admin. */ }
  return null;
}

function localConfig(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV !== 'development' || env.ENABLE_ADMIN_PANEL !== 'true') return null;
  const site = localUrl(env.ADMIN_ALLOWED_ORIGIN, ['http:', 'https:']);
  const database = localUrl(env.DATABASE_URL, ['postgres:', 'postgresql:']);
  const redis = localUrl(env.REDIS_URL, ['redis:']);
  if (!site || site.username || site.password || site.pathname !== '/' || !database || !redis) return null;

  const publisher = adminCredentials.safeParse({
    email: env.ADMIN_LOCAL_PUBLISHER_EMAIL, password: env.ADMIN_LOCAL_PUBLISHER_PASSWORD,
  });
  const editor = adminCredentials.safeParse({
    email: env.ADMIN_LOCAL_EDITOR_EMAIL, password: env.ADMIN_LOCAL_EDITOR_PASSWORD,
  });
  if (!publisher.success || publisher.data.password.length < 12) return null;
  if ((env.ADMIN_LOCAL_EDITOR_EMAIL || env.ADMIN_LOCAL_EDITOR_PASSWORD)
    && (!editor.success || editor.data.password.length < 12
      || editor.data.email.toLowerCase() === publisher.data.email.toLowerCase())) return null;

  return { mode: 'docker-local' as const, origin: site.origin, database: database.href, redis: redis.href,
    publisher: publisher.data, editor: editor.success ? editor.data : undefined,
    secure: site.protocol === 'https:', ipHeader: undefined };
}

export function adminConfig(env = process.env) {
  if (env.ADMIN_BACKEND_MODE === 'docker-local') return localConfig(env);
  if (env.ENABLE_ADMIN_PANEL !== 'true' || env.SVMS_ADMIN_STORAGE !== 'amplify') return null;
  const development = env.NODE_ENV === 'development';
  const site = endpoint(env.SVMS_ADMIN_ORIGIN?.trim(), development);
  const backend = endpoint(env.AMPLIFY_BACKEND_URL?.trim(), development);
  const redis = endpoint(env.UPSTASH_REDIS_REST_URL?.trim(), development);
  const key = env.AMPLIFY_BACKEND_PUBLISHABLE_KEY?.trim();
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const ipHeader = env.SVMS_ADMIN_TRUSTED_IP_HEADER?.trim().toLowerCase();
  const editors = allowlist(env.SVMS_ADMIN_EDITOR_IDS);
  const publishers = allowlist(env.SVMS_ADMIN_PUBLISHER_IDS);
  if (!site || !backend || !redis || !key || key.length < 32 || !redisToken || redisToken.length < 32 ||
      (!editors.length && !publishers.length) || (!development && !ipHeader) || (ipHeader && !headerName.test(ipHeader))) return null;
  return { mode: 'amplify' as const, origin: site.origin, backend: backend.origin, key, redis: redis.href, redisToken, ipHeader, editors, publishers,
    secure: !development || site.protocol === 'https:', providerSecure: backend.protocol === 'https:' };
}

export type AdminConfig = NonNullable<ReturnType<typeof adminConfig>>;

export const adminCredentials = z.strictObject({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(256),
});

export function adminSameOrigin(headers: Headers, config: AdminConfig) {
  return headers.get('origin') === config.origin && headers.get('sec-fetch-site') !== 'cross-site';
}

export function adminDestination(value: string | null | undefined): string {
  if (!value || !/^\/(?!\/)[^\\\s?#]*$/.test(value)) return '/admin';
  return '/admin';
}

export const adminCookieName = (config: AdminConfig) => config.secure ? '__Host-svms-admin' : 'svms-admin';
export const adminTokenFormat = /^[0-9a-f]{64}$/;
export const adminJson = (body: object, status = 200, headers?: Record<string, string>) =>
  Response.json(body, { status, headers: { ...adminHeaders, ...headers } });
