import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './workspace.css';

export const metadata: Metadata = { title: 'Marketing Site CMS', robots: { index: false, follow: false }, alternates: { canonical: null } };

export default function AdminLayout({ children }: { children: ReactNode }) { return children; }
