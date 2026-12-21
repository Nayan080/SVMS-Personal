'use server';

import { cookies } from 'next/headers';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { adminConfig, adminCookieNames, adminUser } from '@/lib/admin/access';

const credentials = z.object({ email: z.email().max(254), password: z.string().min(1).max(256) });

export async function signIn(_previous: string, form: FormData): Promise<string> {
  const config = adminConfig();
  if (!config || (await headers()).get('origin') !== config.origin) return 'Sign-in is unavailable.';
  const input = credentials.safeParse({ email: form.get('email'), password: form.get('password') });
  if (!input.success) return 'Enter a valid work email and password.';
  const jar = await cookies();
  const expected = config.origin.startsWith('https:') ? adminCookieNames[0] : adminCookieNames[1];
  let cookieSet = false;

  try {
    const response = await fetch(config.backend + '/auth/sign-in/email', {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { apikey: config.key, Origin: config.origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(input.data),
    });
    if (response.status === 429) return 'Too many sign-in attempts. Try again later.';
    if (!response.ok) return 'Sign-in failed. Check your credentials or contact an administrator.';
    const session = response.headers.getSetCookie().find(cookie => cookie.startsWith(expected + '=') && !cookie.startsWith(expected + '=;'));
    if (!session) return 'The sign-in provider did not return a session.';
    const value = session.slice(expected.length + 1).split(';')[0];
    const maxAge = /;\s*Max-Age=(\d+)/i.exec(session)?.[1];
    jar.set(expected, decodeURIComponent(value), {
      httpOnly: true, secure: config.origin.startsWith('https:'), sameSite: 'lax', path: '/',
      maxAge: maxAge ? Number(maxAge) : undefined,
    });
    cookieSet = true;
    if (!await adminUser()) {
      jar.delete(expected);
      return 'This account does not have CMS access.';
    }
  } catch {
    if (cookieSet) jar.delete(expected);
    return 'Sign-in is temporarily unavailable.';
  }
  redirect('/segueit-admin-org');
}

export async function signOut() {
  const config = adminConfig();
  if (!config || (await headers()).get('origin') !== config.origin) return;
  const jar = await cookies();
  const sessions = adminCookieNames.flatMap(name => {
    const value = jar.get(name)?.value;
    jar.delete(name);
    return value ? [name + '=' + encodeURIComponent(value)] : [];
  });
  if (sessions.length) {
    try {
      await fetch(config.backend + '/auth/sign-out', {
        method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
        headers: { apikey: config.key, Origin: config.origin, Cookie: sessions.join('; '), 'Content-Type': 'application/json' },
        body: '{}',
      });
    } catch {
      // The browser session has already been cleared.
    }
  }
  redirect('/segueit-admin-org');
}
