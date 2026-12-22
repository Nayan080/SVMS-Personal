import { AnimatedPage } from '@/components/AnimatedPage';
import type { Metadata } from 'next';
import { getPublishedContent } from '@/lib/admin/published-content';
import { PricingSection } from '@/components/PricingSection';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'Compare the SegueVisit Free 7-Day Trial and paid plans for visitor management and staff attendance.',
  alternates: { canonical: '/pricing' },
};

export default async function PricingPage() {
  const { plans, planMatrix } = await getPublishedContent();
  return (
    <AnimatedPage className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <PricingSection plans={plans} planMatrix={planMatrix} />
    </AnimatedPage>
  );
}
