import { createServerAuth } from '@aws-amplifygen3/auth-js/server';
import { cookies } from 'next/headers';

export function adminMode() {
  if (process.env.SVMS_ADMIN_STORAGE === 'amplify') return 'amplify';
  return process.env.NODE_ENV === 'development' ? 'browser' : 'disabled';
}

export function adminConfig() {
  const backend = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  const origin = process.env.SVMS_ADMIN_ORIGIN;
  if (adminMode() !== 'amplify' || !backend || !key || !origin) return null;
  try {
    const site = new URL(origin);
    const auth = new URL(backend);
    const isHttpLoopback = process.env.NODE_ENV === 'development' && site.protocol === 'http:' && site.hostname === 'localhost';
    const backendIsHttpLoopback = isHttpLoopback && auth.protocol === 'http:' && auth.hostname === 'localhost';
    if (site.origin !== origin || (site.protocol !== 'https:' && !isHttpLoopback)) return null;
    if ((auth.protocol !== 'https:' && !backendIsHttpLoopback) || auth.username || auth.password || auth.search || auth.hash || auth.pathname !== '/') return null;
  } catch { return null; }
  return { backend: backend.replace(/\/$/, ''), key, origin };
}

export const adminCookieNames = ['__Host-amplifygen3.session_token', 'amplifygen3.session_token'] as const;

export async function adminUser() {
  const config = adminConfig();
  if (!config) return null;
  const jar = await cookies();
  if (!adminCookieNames.some(name => jar.has(name))) return null;
  const auth = createServerAuth({
    baseUrl: config.backend + '/auth',
    publishableKey: config.key,
    cookies: jar,
    secureCookies: config.origin.startsWith('https:'),
    fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', signal: AbortSignal.timeout(8000) }),
  });
  const { data } = await auth.getUser();
  const user = data?.user;
  if (!user) return null;
  const listed = (value: string | undefined) => value?.split(',').some(id => id.trim() === user.id);
  if (listed(process.env.SVMS_ADMIN_PUBLISHER_IDS)) return { id: user.id, role: 'publisher' as const };
  if (listed(process.env.SVMS_ADMIN_EDITOR_IDS)) return { id: user.id, role: 'editor' as const };
  return null;
}
