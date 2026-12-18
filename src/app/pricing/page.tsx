import { pageMetadata } from '@/lib/site-metadata';
import { PricingSection } from '@/components/PricingSection';

export const metadata = pageMetadata(
  '/pricing',
  'Pricing',
  'Explore SegueVisit subscription plans for visitor management and staff attendance, including the Free 7-Day Trial and one-time hardware kit details.',
);

export default function PricingPage() {
  return (
    <main className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <PricingSection />
    </main>
  );
}
