'use client';

import { useRef, useState, type FormEvent } from 'react';

export function AdminSignIn({ destination }: { destination: string }) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const sending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = new FormData(event.currentTarget);
    sending.current = true;
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/auth/login?next=' + encodeURIComponent(destination), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
        signal: AbortSignal.timeout(20000),
      });
      if (response.ok) {
        window.location.assign(destination);
        return;
      }
      setMessage(response.status === 429 ? 'Too many attempts. Try again later.'
        : response.status === 401 ? 'Invalid credentials' : 'Sign-in unavailable. Try again.');
    } catch {
      setMessage('Sign-in unavailable. Try again.');
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return <main className="admin-root grid min-h-screen place-items-center p-4">
    <form action="/api/admin/auth/login" method="post" onSubmit={submit} className="admin-card admin-stack w-full max-w-sm" aria-busy={pending}>
      <h1 className="text-xl font-bold">Sign in to the Marketing Site CMS</h1>
      <label className="admin-stack">Work email<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label className="admin-stack">Password<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
      {message && <p role="alert">{message}</p>}
      <button type="submit" className="admin-primary" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </main>;
}
