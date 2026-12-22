import { createHash, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';
import { createServerAuth } from '@aws-amplifygen3/auth-js/server';
import { adminTokenFormat, type AdminConfig } from './config.ts';

const sessionSeconds = 8 * 60 * 60;
const windowSeconds = 15 * 60;
const providerCookie = (config: AdminConfig) => config.providerSecure
  ? '__Host-amplifygen3.session_token' : 'amplifygen3.session_token';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const namespace = (config: AdminConfig) => 'seguevisit:admin:v1:' + sha256(config.origin);
const sessionKey = (config: AdminConfig, token: string) => namespace(config) + ':session:' + sha256(token);
const upstreamOptions = { cache: 'no-store', redirect: 'error' } as const;

type User = { id: string; role: 'editor' | 'publisher' };
type StoredSession = { providerToken: string; expiresAt: number };
export type AdminSession = { status: 'anonymous' } | { status: 'forbidden' } | { status: 'authorized'; user: User };

async function redis(config: AdminConfig, command: (string | number)[]) {
  const response = await fetch(config.redis, {
    ...upstreamOptions, method: 'POST', signal: AbortSignal.timeout(3000),
    headers: { Authorization: 'Bearer ' + config.redisToken, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  if (!response.ok) throw new Error('Admin session store unavailable');
  const payload = await response.json();
  if (!payload || !Object.hasOwn(payload, 'result') || payload.error) throw new Error('Invalid session store response');
  return payload.result as unknown;
}

const rateScript = `
local wait = 0
for i, key in ipairs(KEYS) do
  local count = redis.call('INCR', key)
  if count == 1 then redis.call('EXPIRE', key, ARGV[1]) end
  if count > tonumber(ARGV[i + 1]) then wait = math.max(wait, redis.call('TTL', key), 1) end
end
return wait
`;

export async function loginRetryAfter(config: AdminConfig, headers: Headers, email: string) {
  const ip = config.ipHeader && headers.get(config.ipHeader)?.trim();
  if (config.secure && (!ip || !isIP(ip))) throw new Error('Trusted client address unavailable');
  const ns = namespace(config) + ':login:';
  const result = await redis(config, ['EVAL', rateScript, 3, ns + 'global', ns + 'ip:' + sha256(ip || 'local'),
    ns + 'account:' + sha256(email.toLowerCase()), windowSeconds, 100, 20, 10]);
  if (typeof result !== 'number' || !Number.isSafeInteger(result) || result < 0 || result > windowSeconds) throw new Error('Invalid login rate limit response');
  return result;
}

function providerHeaders(config: AdminConfig, providerToken?: string): Record<string, string> {
  return { apikey: config.key, Origin: config.origin, 'Content-Type': 'application/json',
    ...(providerToken ? { Cookie: providerCookie(config) + '=' + providerToken } : {}) };
}

// The provider owns password hashing and verifies its session token server-side.
async function providerUser(config: AdminConfig, providerToken: string): Promise<AdminSession> {
  const auth = createServerAuth({
    baseUrl: config.backend + '/auth', publishableKey: config.key,
    cookies: providerCookie(config) + '=' + providerToken,
    secureCookies: config.providerSecure,
    fetch: (input, init) => fetch(input, { ...init, ...upstreamOptions, signal: AbortSignal.timeout(5000) }),
  });
  const { data, error } = await auth.getUser();
  if (error && error.status !== 401 && error.status !== 403) throw new Error('Admin auth provider unavailable');
  const id = data?.user?.id;
  if (!id) return { status: 'anonymous' };
  if (config.publishers.includes(id)) return { status: 'authorized', user: { id, role: 'publisher' } };
  if (config.editors.includes(id)) return { status: 'authorized', user: { id, role: 'editor' } };
  return { status: 'forbidden' };
}

async function revokeProvider(config: AdminConfig, providerToken: string) {
  const response = await fetch(config.backend + '/auth/sign-out', {
    ...upstreamOptions, method: 'POST', signal: AbortSignal.timeout(5000),
    headers: providerHeaders(config, providerToken), body: '{}',
  });
  if (!response.ok && response.status !== 401) throw new Error('Provider logout unavailable');
}

export async function openSession(config: AdminConfig, credentials: { email: string; password: string }) {
  const response = await fetch(config.backend + '/auth/sign-in/email', {
    ...upstreamOptions, method: 'POST', signal: AbortSignal.timeout(8000),
    headers: providerHeaders(config), body: JSON.stringify(credentials),
  });
  if (response.status === 429) return { status: 'limited' } as const;
  if ([400, 401, 403, 422].includes(response.status)) return { status: 'invalid' } as const;
  if (!response.ok) throw new Error('Admin auth provider unavailable');
  const name = providerCookie(config) + '=';
  const cookie = response.headers.getSetCookie().find(value => value.startsWith(name));
  const providerToken = cookie?.slice(name.length).split(';')[0];
  if (!providerToken || !/^[\x21-\x7E]{1,4096}$/.test(providerToken) || /[,;"]/.test(providerToken)) throw new Error('Missing provider session');
  try {
    if ((await providerUser(config, providerToken)).status !== 'authorized') {
      await revokeProvider(config, providerToken);
      return { status: 'invalid' } as const;
    }
    const token = randomBytes(32).toString('hex');
    const providerAge = /;\s*Max-Age=(\d+)/i.exec(cookie ?? '')?.[1];
    const maxAge = Math.min(sessionSeconds, providerAge === undefined ? sessionSeconds : Number(providerAge));
    if (maxAge < 1) throw new Error('Provider session already expired');
    const record: StoredSession = { providerToken, expiresAt: Date.now() + maxAge * 1000 };
    if (await redis(config, ['SET', sessionKey(config, token), JSON.stringify(record), 'EX', maxAge, 'NX']) !== 'OK') {
      throw new Error('Could not create admin session');
    }
    return { status: 'authorized', token, maxAge } as const;
  } catch (error) {
    await revokeProvider(config, providerToken).catch(() => {});
    throw error;
  }
}

function readRecord(value: unknown): StoredSession | null {
  if (typeof value !== 'string') return null;
  const parsed = JSON.parse(value) as Partial<StoredSession> | null;
  if (!parsed || typeof parsed.providerToken !== 'string' || !Number.isSafeInteger(parsed.expiresAt) || parsed.expiresAt! <= Date.now()) return null;
  return { providerToken: parsed.providerToken, expiresAt: parsed.expiresAt! };
}

export async function inspectSession(config: AdminConfig, token: string | undefined): Promise<AdminSession> {
  if (!token || !adminTokenFormat.test(token)) return { status: 'anonymous' };
  const session = readRecord(await redis(config, ['GET', sessionKey(config, token)]));
  return session ? providerUser(config, session.providerToken) : { status: 'anonymous' };
}

export async function closeSession(config: AdminConfig, token: string | undefined) {
  if (!token || !adminTokenFormat.test(token)) return false;
  const value = await redis(config, ['GETDEL', sessionKey(config, token)]);
  const session = readRecord(value);
  if (!session) return false;
  // Redis deletion already blocks replay through the app even if Amplify is down.
  await revokeProvider(config, session.providerToken).catch(() => auditAdmin('provider_logout_unavailable'));
  return true;
}

export function auditAdmin(event: 'login_success' | 'login_failure' | 'logout' | 'rate_limit' | 'provider_logout_unavailable' | 'auth_unavailable') {
  console.info(JSON.stringify({ component: 'admin_auth', event }));
}
