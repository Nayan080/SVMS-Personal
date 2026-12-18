import { AnimatedPage } from '@/components/AnimatedPage';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <AnimatedPage className="flex-1 flex items-center justify-center bg-surface-50 px-4 pt-32 pb-24">
      <div className="max-w-md text-center space-y-5">
        <p className="font-display text-sm font-bold uppercase tracking-wider text-brand-700">Error 404</p>
        <h1 className="text-4xl font-bold text-ink-950">Page not found</h1>
        <p className="text-sm text-ink-600 leading-relaxed">
          Double-check the address or return to the SegueVisit homepage to explore visitor management, pricing, and user guides.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full btn-primary-segue px-6 py-3 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Homepage
        </Link>
      </div>
    </AnimatedPage>
  );
}
