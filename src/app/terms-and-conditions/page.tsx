import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'Terms & Conditions (Draft Template)',
  description:
    'Draft Terms & Conditions template for SegueVisit software subscriptions, 7-day trials, and reception hardware kits.',
  alternates: { canonical: '/terms-and-conditions' },
};

export default function TermsPage() {
  return (
    <main className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8 page-enter">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            <strong>Draft template — legal review required:</strong> Replace all bracketed placeholders and confirm billing, warranty, and governing-law clauses with legal counsel before publishing.
          </p>
        </div>

        <header className="space-y-2 border-b border-gray-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Legal</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-ink-950">Terms &amp; Conditions</h1>
          <p className="text-xs text-ink-500">
            Effective date: [Insert Effective Date] · Entity: [SegueIT LLP / SegueIT India PPL.]
          </p>
        </header>

        <div className="rounded-3xl bg-white border border-gray-200 p-6 sm:p-8 space-y-6 text-sm text-ink-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">1. Scope of service</h2>
            <p>
              These terms govern access to the SegueVisit website and, where incorporated by an executed order form, the SegueVisit cloud portal and Android reception application provided by [SegueIT LLP / SegueIT India PPL.].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">2. Free 7-day trial</h2>
            <p>
              The Free 7-Day Trial grants software-only access for evaluation with no payment required to start. Hardware devices are not included. [Insert trial data deletion timeline upon expiry.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">3. Subscriptions &amp; hardware setup fee</h2>
            <p>
              Paid subscriptions (Staff Attendance Plan, VMS Plan, and Combined Plan) are billed monthly or annually and exclude applicable taxes (such as GST). Paid plans require a mandatory one-time hardware setup fee (tablets, printer, cartridge, and stand — ₹15,000 in India; [Insert USD/AUD fee or quote terms]). [Insert renewal, refund, and hardware warranty terms.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">4. Customer responsibilities</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Maintain confidentiality of Super Admin, Admin, Staff, and System Account credentials as well as the 4-digit kiosk secret code.</li>
              <li>Provide appropriate privacy notices and obtain required consent from visitors and employees before collecting photos or attendance logs.</li>
              <li>Use each System Account on a single authorized reception device within your contracted plan limit.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">5. Intellectual property &amp; availability</h2>
            <p>
              All SegueVisit software, branding, and documentation remain the property of [SegueIT LLP / SegueIT India PPL.] or its licensors. [Insert uptime SLA, maintenance window, and limitation of liability terms.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">6. Governing law &amp; contact</h2>
            <p>
              These terms are governed by the laws of [Insert Governing Jurisdiction &amp; Courts]. Questions may be directed to{' '}
              <a href={`mailto:${SITE.email}`} className="text-brand-700 underline">{SITE.email}</a>.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
