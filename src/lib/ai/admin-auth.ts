import { timingSafeEqual } from 'node:crypto';

export function authorizeAdminRequest(
  request: Request,
  env = process.env,
): { ok: true } | { ok: false; status: number; error: string } {
  const isProd = env.NODE_ENV === 'production';
  const secret = env.ADMIN_API_SECRET?.trim();

  if (isProd && (!secret || secret.length < 16)) {
    return {
      ok: false,
      status: 503,
      error: 'Admin knowledge management endpoints are disabled in production until secure authentication (ADMIN_API_SECRET) is configured.',
    };
  }

  if (!secret) {
    return { ok: true };
  }

  const authHeader = request.headers.get('authorization');
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const headerSecret = request.headers.get('x-admin-secret')?.trim();
  const provided = bearer || headerSecret;

  if (!provided) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(secret, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, status: 403, error: 'Invalid admin credentials.' };
  }

  return { ok: true };
}
