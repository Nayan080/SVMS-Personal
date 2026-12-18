import type { Metadata } from 'next';
import { PricingSection } from '@/components/PricingSection';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Compare the SegueVisit Free 7-Day Trial and paid plans for visitor management and staff attendance.',
  alternates: { canonical: '/pricing' },
};

export default function PricingPage() {
  return (
    <main className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <PricingSection />
    </main>
  );
}
