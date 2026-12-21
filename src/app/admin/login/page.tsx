import { notFound, redirect } from 'next/navigation';
import { AdminSignIn } from '@/components/admin/SignIn';
import { adminAccess } from '@/lib/admin/access';
import { adminDestination } from '@/lib/admin/config';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const access = await adminAccess().catch(() => ({ status: 'unavailable' } as const));
  if (access.status === 'disabled') notFound();
  if (access.status === 'authorized') redirect('/admin');
  const { next } = await searchParams;
  return <AdminSignIn destination={adminDestination(typeof next === 'string' ? next : undefined)} />;
}
