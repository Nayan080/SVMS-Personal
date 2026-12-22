import { adminAccess, adminConfig } from '@/lib/admin/access';
import { adminSameOrigin } from '@/lib/admin/config';
import { authorizeAdminRequest as authorizeSecret } from './admin-auth';

export async function authorizeAdminRequest(request: Request): Promise<ReturnType<typeof authorizeSecret>> {
  if (request.headers.has('authorization') || request.headers.has('x-admin-secret')) {
    return authorizeSecret(request);
  }

  const config = adminConfig();
  if (!config) return { ok: false, status: 404, error: 'Knowledge management is unavailable.' };

  if (request.method !== 'GET' && !adminSameOrigin(request.headers, config)) {
    return { ok: false, status: 403, error: 'Request origin is not allowed.' };
  }

  const access = await adminAccess().catch(() => ({ status: 'unavailable' } as const));
  if (access.status === 'authorized') return { ok: true };
  if (access.status === 'forbidden') return { ok: false, status: 403, error: 'CMS access required.' };
  if (access.status === 'unavailable') return { ok: false, status: 503, error: 'Admin session is unavailable.' };
  return { ok: false, status: 401, error: 'Sign in required.' };
}
