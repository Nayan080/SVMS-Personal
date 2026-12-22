import { cache } from 'react';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { adminConfig, adminCookieName } from './config.ts';
import { inspectSession } from './sessions.ts';

export { adminConfig };

export const adminAccess = cache(async () => {
  const config = adminConfig();
  if (!config) return { status: 'disabled' } as const;
  const token = (await cookies()).get(adminCookieName(config))?.value;
  return inspectSession(config, token);
});

export async function requireAdmin() {
  const access = await adminAccess().catch(() => ({ status: 'unavailable' } as const));
  if (access.status === 'anonymous') redirect('/admin/login');
  if (access.status !== 'authorized') notFound();
  return access.user;
}
