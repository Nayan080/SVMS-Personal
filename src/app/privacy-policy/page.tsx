import { AnimatedPage } from '@/components/AnimatedPage';
import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Privacy Policy (Draft Template)',
  description:
    'Draft Privacy Policy template for SegueVisit covering website demo inquiries, visitor check-in records, and staff attendance data.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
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
          <h1 className="text-3xl sm:text-4xl font-bold text-ink-950">Privacy Policy</h1>
          <p className="text-xs text-ink-500">
            Effective date [Confirm date] · Operated by SegueIT [Confirm: Full registered legal name and registered address]
          </p>
        </header>

        <div className="rounded-3xl bg-white border border-gray-200 p-6 sm:p-8 space-y-6 text-sm text-ink-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">1. About this policy</h2>
            <p>
              SegueVisit is SegueIT&rsquo;s Staff &amp; Visitor Management System. This policy explains how SegueIT handles personal information through the SegueVisit marketing website and when providing the SegueVisit service to customer organizations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">2. Information we handle</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Website inquiries.</strong> When you request a demo or contact us, we receive your name, work email, and any details you choose to provide, such as your phone number, organization, office count, address, or message. We use this information to respond to your request and follow up about the inquiry.</li>
              <li><strong>Form security.</strong> The website uses Cloudflare Turnstile to check submissions and a shared rate limiter to prevent abuse. Verified inquiries are sent to our CRM. [Confirm: Production hosting, CRM and rate-limiting providers, the information each receives, and any analytics or marketing tools that need disclosure.]</li>
              <li><strong>Visitor and staff records.</strong> Depending on the customer&rsquo;s deployment, SegueVisit may process visitor contact and check-in details, photographs, host decisions, staff identifiers, and attendance records. [Confirm: The live product&rsquo;s data categories, including authentication logs and device tokens.]</li>
              <li><strong>Website simulator.</strong> The public kiosk simulator keeps demonstration entries in browser memory and resets on reload. Please use sample information when trying it.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">3. How we use information and who is responsible</h2>
            <p>
              SegueIT uses website inquiry information to answer questions and arrange demos, and uses form security information to protect submissions. When an organization uses SegueVisit for its premises, the organization determines how it uses visitor and staff records. SegueIT handles those records in line with the applicable service agreement and data-processing terms. [Legal approval: The parties&rsquo; roles, applicable processing grounds, and country-specific wording.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">4. Retention and deletion</h2>
            <p>
              We keep website inquiry records for [Confirm: Duration and when it starts], then delete or anonymize them under our retention policy. For visitor photographs, visitor logs, and staff attendance records, [Confirm: Default retention periods, customer-configurable settings, deletion rights, and what happens to active data and backups after termination]. [Confirm: Retention exceptions.]
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">5. Service providers, hosting, and transfers</h2>
            <p>
              We use service providers for functions such as hosting, inquiry handling, and form security. [Confirm: Provider names, services, and processing locations for the website and live SVMS, including backup locations and support access.] Where information is processed across borders, [Legal approval: Transfer wording and applicable safeguards].
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">6. Privacy requests and complaints</h2>
            <p>
              To ask about this policy or submit a privacy request or complaint, contact SegueIT at <a href={`mailto:${SITE.email}`} className="text-brand-700 underline">{SITE.email}</a>. [Confirm: Whether this inbox is monitored for SegueVisit privacy requests or a dedicated inbox is needed, and the public name and title or approved role of the privacy contact.] [Legal approval: Rights and complaint handling wording.]
            </p>
          </section>
        </div>
      </article>
    </AnimatedPage>
  );
}
