import { AdminShell } from '@/components/admin/AdminShell';
import { requireAdmin } from '@/lib/admin/access';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  await requireAdmin();
  return <AdminShell shared />;
}
