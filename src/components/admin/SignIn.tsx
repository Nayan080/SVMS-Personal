'use client';

import { useActionState } from 'react';
import { signIn } from '@/app/admin/session';

export function AdminSignIn() {
  const [message, action, pending] = useActionState(signIn, '');
  return <main className="admin-root grid min-h-screen place-items-center p-4">
    <form action={action} className="admin-card admin-stack w-full max-w-sm">
      <h1 className="text-xl font-bold">Sign in to the Marketing Site CMS</h1>
      <label className="admin-stack">Work email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label className="admin-stack">Password<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
      {message && <p role="alert">{message}</p>}
      <button type="submit" className="admin-primary" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </main>;
}
