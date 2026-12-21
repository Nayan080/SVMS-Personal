import { NextResponse, type NextRequest } from 'next/server';
import { adminConfig, adminCookieName, adminCredentials, adminDestination, adminHeaders, adminJson, adminSameOrigin } from '@/lib/admin/config';
import { auditAdmin, closeSession, loginRetryAfter, openSession } from '@/lib/admin/sessions';

const maxBytes = 4096;

async function readCredentials(request: Request): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return null;
  if (Number(request.headers.get('content-length')) > maxBytes) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      bytes += value.byteLength;
      if (bytes > maxBytes) return null;
      text += decoder.decode(value, { stream: true });
    }
  } catch { return null; }
  finally { void reader.cancel().catch(() => {}); reader.releaseLock(); }
}

const invalid = () => {
  auditAdmin('login_failure');
  return adminJson({ error: 'Invalid credentials' }, 401);
};

export async function POST(request: NextRequest) {
  const config = adminConfig();
  if (!config) return adminJson({ error: 'Sign-in unavailable' }, 503);
  if (!adminSameOrigin(request.headers, config)) {
    auditAdmin('login_failure');
    return adminJson({ error: 'Request origin is not allowed' }, 403);
  }
  const input = adminCredentials.safeParse(await readCredentials(request));
  try {
    const retryAfter = await loginRetryAfter(config, request.headers, input.success ? input.data.email : '');
    if (retryAfter > 0) {
      auditAdmin('rate_limit');
      return adminJson({ error: 'Invalid credentials' }, 429, { 'Retry-After': String(retryAfter) });
    }
    if (!input.success) return invalid();
    const result = await openSession(config, input.data);
    if (result.status === 'limited') {
      auditAdmin('rate_limit');
      return adminJson({ error: 'Invalid credentials' }, 429);
    }
    if (result.status !== 'authorized') return invalid();
    const name = adminCookieName(config);
    try {
      await closeSession(config, request.cookies.get(name)?.value);
    } catch {
      await closeSession(config, result.token).catch(() => {});
      throw new Error('Cannot rotate admin session');
    }
    const response = NextResponse.json({ ok: true, destination: adminDestination(request.nextUrl.searchParams.get('next')) }, { headers: adminHeaders });
    response.cookies.set(name, result.token, { httpOnly: true, secure: config.secure, sameSite: 'lax', path: '/', maxAge: result.maxAge });
    auditAdmin('login_success');
    return response;
  } catch {
    auditAdmin('auth_unavailable');
    return adminJson({ error: 'Sign-in unavailable' }, 503);
  }
}
