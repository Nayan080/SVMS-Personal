import { adminConfig, adminCookieName, adminHeaders, adminTokenFormat } from './lib/admin/config.ts';
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const settings = adminConfig();
  if (!settings) return new NextResponse('Not found', { status: 404, headers: { ...adminHeaders, 'Content-Type': 'text/plain; charset=utf-8' } });
  const path = request.nextUrl.pathname;
  if (path !== '/admin/login' && !adminTokenFormat.test(request.cookies.get(adminCookieName(settings))?.value ?? '')) {
    return NextResponse.redirect(new URL('/admin/login', settings.origin), { headers: adminHeaders });
  }
  return NextResponse.next({ headers: adminHeaders });
}

export const config = { matcher: ['/admin/:path*', '/segueit-admin-org/:path*'] };
