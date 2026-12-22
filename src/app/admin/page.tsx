import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminSignIn } from '@/components/admin/SignIn';
import { adminConfig, adminMode, adminUser } from '@/lib/admin/access';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const mode = adminMode();
  if (mode === 'disabled') notFound();
  if (mode === 'browser') return <AdminShell />;

  if (!adminConfig()) return <main className="p-8"><h1>Shared Admin Panel unavailable</h1><p>Staging configuration is incomplete.</p></main>;
  let user;
  try {
    user = await adminUser();
  } catch {
    return <main className="p-8"><h1>Sign-in unavailable</h1><a href="/segueit-admin-org">Try again</a></main>;
  }
  return user ? <AdminShell shared /> : <AdminSignIn />;
}
