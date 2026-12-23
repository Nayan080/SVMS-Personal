import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { adminConfig } from '@/lib/admin/config';
import './workspace.css';

export const metadata: Metadata = { title: 'Marketing Site CMS', robots: { index: false, follow: false }, alternates: { canonical: null }, openGraph: null, twitter: null };
export const dynamic = 'force-dynamic';

export default function AdminLayout({ children }: { children: ReactNode }) {
  if (!adminConfig()) notFound();
  return children;
}
