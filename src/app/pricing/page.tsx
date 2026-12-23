import { AnimatedPage } from '@/components/AnimatedPage';
import { pageMetadata } from '@/lib/site-metadata';
import { getPublishedContent } from '@/lib/admin/published-content';
import { PricingSection } from '@/components/PricingSection';

export const metadata = pageMetadata('/pricing', 'Pricing',
  'Compare the SegueVisit Free 7-Day Trial and paid plans for visitor management and staff attendance.', 'pricing');

export default async function PricingPage() {
  const { plans, planMatrix } = await getPublishedContent();
  return (
    <AnimatedPage className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <PricingSection plans={plans} planMatrix={planMatrix} />
    </AnimatedPage>
  );
}
