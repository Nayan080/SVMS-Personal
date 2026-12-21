import type { ReactNode } from 'react';
import AdminLayout from '../admin/layout';
import { requireAdmin } from '@/lib/admin/access';

export { metadata } from '../admin/layout';

export default async function AdminAliasLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <AdminLayout>{children}</AdminLayout>;
}
