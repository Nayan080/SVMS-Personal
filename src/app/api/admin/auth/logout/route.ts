import { NextResponse, type NextRequest } from 'next/server';
import { adminConfig, adminCookieName, adminHeaders, adminJson, adminSameOrigin } from '@/lib/admin/config';
import { auditAdmin, closeSession } from '@/lib/admin/sessions';

export async function POST(request: NextRequest) {
  const config = adminConfig();
  if (!config) return adminJson({ error: 'Sign-out unavailable' }, 503);
  if (!adminSameOrigin(request.headers, config)) return adminJson({ error: 'Request origin is not allowed' }, 403);
  const name = adminCookieName(config);
  try {
    const closed = await closeSession(config, request.cookies.get(name)?.value);
    const response = closed
      ? NextResponse.redirect(new URL('/admin/login', config.origin), { status: 303, headers: adminHeaders })
      : NextResponse.json({ error: 'Sign in required' }, { status: 401, headers: adminHeaders });
    response.cookies.set(name, '', { httpOnly: true, secure: config.secure, sameSite: 'lax', path: '/', maxAge: 0 });
    if (closed) auditAdmin('logout');
    return response;
  } catch {
    auditAdmin('auth_unavailable');
    return adminJson({ error: 'Sign-out unavailable. Try again.' }, 503);
  }
}
