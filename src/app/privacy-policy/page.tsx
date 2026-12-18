import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'Privacy Policy (Draft Template)',
  description:
    'Draft Privacy Policy template for SegueVisit covering website demo inquiries, visitor check-in records, and staff attendance data.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8 page-enter">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p>
            <strong>Draft template — legal review required:</strong> Replace all bracketed placeholders below and have qualified counsel review alignment with the Digital Personal Data Protection (DPDP) Act, 2023 (India) and the Privacy Act 1988 (Australia) before publishing.
          </p>
        </div>

        <header className="space-y-2 border-b border-gray-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Legal</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-ink-950">Privacy Policy</h1>
          <p className="text-xs text-ink-500">
            Effective date: [Insert Effective Date] · Entity: [SegueIT LLP / SegueIT India PPL.]
          </p>
        </header>

        <div className="rounded-3xl bg-white border border-gray-200 p-6 sm:p-8 space-y-6 text-sm text-ink-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">1. Who we are</h2>
            <p>
              This policy explains how [SegueIT LLP / SegueIT India PPL.] (&ldquo;we&rdquo;, &ldquo;us&rdquo;) handles personal information on the SegueVisit marketing website ({SITE.name}) and in connection with the SegueVisit Staff &amp; Visitor Management System.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">2. Information collected</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Demo &amp; inquiry forms:</strong> Full name, work email, and optional phone number, company name, office count, address, and message.</li>
              <li><strong>Visitor records (processed on behalf of customer organizations):</strong> Name, email, organisation, reason of visit, selected host, check-in photograph, QR pass identifier, host approval notes, and check-in/check-out timestamps.</li>
              <li><strong>Staff attendance records (processed on behalf of customer organizations):</strong> Employee ID or registered email, assigned QR code, punch-in/out and break timestamps, and late punch-out requests.</li>
              <li><strong>Authentication &amp; security data:</strong> Six-digit email OTP verification logs and trusted-device tokens (up to 180 days where enabled).</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">3. Purpose &amp; lawful basis</h2>
            <p>
              Website inquiry data is used solely to respond to demo, pricing, and support requests. For customer deployments, the subscribing organization acts as Data Fiduciary / Controller and determines the notice, consent, and retention rules governing visitors and staff at its premises. [Insert specific lawful basis details per jurisdiction.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">4. Data retention &amp; photos</h2>
            <p>
              Website lead records are retained for [Insert Lead Retention Period]. Visitor photographs, entry logs, and staff attendance records are retained for [Insert Retention Period or Customer-Configured Policy] unless deleted earlier by the customer&apos;s Super Admin or upon contract termination.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">5. Security &amp; access controls</h2>
            <p>
              SegueVisit applies HTTPS transport, role-based access control (Root, Super Admin, Admin, Staff, System Account), email OTP two-factor authentication, one-login-per-device kiosk restrictions, and a 4-digit secret code for reception app Settings and Logout. [Insert hosting region and sub-processor list.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">6. Cross-border transfers &amp; rights</h2>
            <p>
              Because SegueVisit serves organizations in India and Australia, data may be processed in [Insert Primary Cloud Region(s)]. Depending on your jurisdiction, you may have rights to access, correct, erase, or withdraw consent regarding your personal data under the DPDP Act, 2023 (India) or the Australian Privacy Principles (APPs).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">7. Contact &amp; grievance officer</h2>
            <p>
              Grievance Officer / Privacy Contact: [Insert Name &amp; Title] · Email:{' '}
              <a href={`mailto:${SITE.email}`} className="text-brand-700 underline">{SITE.email}</a> · [Insert Dedicated Privacy Email if different].
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
