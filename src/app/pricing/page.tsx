import type { Metadata } from 'next';
import { PricingSection } from '@/components/PricingSection';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Explore SegueVisit subscription plans for visitor management and staff attendance, including the Free 7-Day Trial and one-time hardware kit details.',
  alternates: { canonical: '/pricing' },
};

export default function PricingPage() {
  return (
    <main className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <PricingSection />
    </main>
  );
}
