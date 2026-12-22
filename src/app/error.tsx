'use client';

import Link from 'next/link';

export default function RouteError({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" tabIndex={-1} className="flex-1 px-4 pb-16 pt-32">
      <section className="segue-card mx-auto max-w-xl rounded-2xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-ink-950">This page couldn’t load</h1>
        <p className="mt-3 text-ink-600">Try loading the page again, or return to the homepage.</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={reset} className="btn-primary-segue rounded-xl px-4 py-2.5 text-sm font-semibold">Try again</button>
          <Link href="/" className="btn-secondary-segue rounded-xl px-4 py-2.5 text-sm font-semibold">Go to homepage</Link>
        </div>
      </section>
    </main>
  );
}
