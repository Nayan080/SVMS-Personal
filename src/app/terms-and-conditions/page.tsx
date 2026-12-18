import { AnimatedPage } from '@/components/AnimatedPage';
import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Terms & Conditions (Draft Template)',
  description:
    'Draft Terms & Conditions template for SegueVisit software subscriptions, 7-day trials, and reception hardware kits.',
  alternates: { canonical: '/terms-and-conditions' },
};

export default function TermsPage() {
  return (
    <AnimatedPage className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            <strong>Draft for review.</strong> Bracketed notes identify confirmations and approvals required before publication.
          </p>
        </div>

        <header className="space-y-2 border-b border-gray-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Legal</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-ink-950">Terms &amp; Conditions</h1>
          <p className="text-xs text-ink-500">
            Effective date [Confirm date] · Service provider SegueIT [Confirm: Full registered contracting entity and any market-specific entity]
          </p>
        </header>

        <div className="rounded-3xl bg-white border border-gray-200 p-6 sm:p-8 space-y-6 text-sm text-ink-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">1. Scope</h2>
            <p>
              SegueVisit is SegueIT&rsquo;s Staff &amp; Visitor Management System. These Terms apply to use of the SegueVisit website. Access to the SegueVisit cloud portal, reception app, paid subscriptions, and hardware is governed by the applicable signed order form or service agreement. [Legal approval: How these documents are incorporated and which document controls if the terms conflict.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">2. Free trial</h2>
            <p>
              The free seven-day trial provides software access for evaluation. No payment is required to start, and reception hardware is excluded. [Confirm: Trial terms, export period, deletion deadlines for active data and backups, and what happens when the customer subscribes.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">3. Subscriptions and hardware</h2>
            <p>
              The applicable order form sets out the subscription, billing interval, price, taxes, and any one-time hardware setup charge. Hardware pricing and availability may vary by market. [Confirm: Whether the ₹15,000 India setup fee is approved and mandatory, what it covers, and approved AUD and USD amounts or quote-based pricing.] [Confirm and obtain legal approval: Renewal, cancellation, refund, and hardware warranty terms.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">4. Customer responsibilities</h2>
            <p>
              Customers are responsible for authorized use of their accounts and reception devices, protecting login credentials, and providing appropriate notices to visitors and staff whose details they collect through SegueVisit. [Legal approval: The allocation of privacy and security responsibilities, including notices and consent where applicable.] [Confirm: Contractual device limits.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">5. Intellectual property, availability, and liability</h2>
            <p>
              SegueVisit software, branding, and documentation are owned by SegueIT or its licensors. [Confirm and obtain legal approval: The registered rights holder and ownership wording.] Any service availability commitments, maintenance arrangements, and service credits are set out in the applicable service agreement or SLA. [Confirm: Whether these commitments are contract-specific.] [Legal approval: The liability cap, exclusions, and exceptions.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">6. Governing law and contact</h2>
            <p>
              [Legal approval: The governing law, court venue or agreed dispute process, and whether different terms apply in different markets.] For questions about SegueVisit or these Terms, contact <a href={`mailto:${SITE.email}`} className="text-brand-700 underline">{SITE.email}</a>.
            </p>
          </section>
        </div>
      </article>
    </AnimatedPage>
  );
}
