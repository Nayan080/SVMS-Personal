import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './workspace.css';

export const metadata: Metadata = { title: 'Marketing Site CMS', robots: { index: false, follow: false }, alternates: { canonical: null } };

export const dynamic = 'force-dynamic';

export default function AdminLayout({ children }: { children: ReactNode }) { if (process.env.NODE_ENV === 'production' && process.env.ENABLE_ADMIN_PANEL !== 'true') notFound(); return children; }
