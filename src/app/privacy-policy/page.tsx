import { AnimatedPage } from '@/components/AnimatedPage';
import type { Metadata } from 'next';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Privacy Policy',
  description:
    'Privacy Policy for SegueVisit covering website demo inquiries, visitor check-in records, and staff attendance data.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <AnimatedPage className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">
        <header className="space-y-2 border-b border-gray-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Legal</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-ink-950">Privacy Policy</h1>
          <p className="text-xs text-ink-500">
            SegueVisit is a SegueIT product.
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
              <li><strong>Form security.</strong> The website uses Cloudflare Turnstile to check submissions and a shared rate limiter to prevent abuse. Verified inquiries are sent to our CRM.</li>
              <li><strong>Visitor and staff records.</strong> Depending on the customer&rsquo;s deployment, SegueVisit may process visitor contact and check-in details, photographs, host decisions, staff identifiers, and attendance records.</li>
              <li><strong>Website simulator.</strong> The public kiosk simulator keeps demonstration entries in browser memory and resets on reload. Please use sample information when trying it.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">3. How we use information and who is responsible</h2>
            <p>
              SegueIT uses website inquiry information to answer questions and arrange demos, and uses form security information to protect submissions. When an organization uses SegueVisit for its premises, the organization determines how it uses visitor and staff records. SegueIT handles those records in line with the applicable service agreement and data-processing terms.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">4. Retention and deletion</h2>
            <p>
              We keep website inquiry records only as long as needed for the purposes described here, including applicable legal and recordkeeping requirements. We then delete or anonymize them. The applicable customer agreement and data-processing terms govern retention and deletion of visitor and staff records.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">5. Service providers, hosting, and transfers</h2>
            <p>
              We use service providers for functions such as hosting, inquiry handling, and form security. Where information is transferred internationally, we apply safeguards required by applicable law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-ink-950">6. Privacy requests and complaints</h2>
            <p>
              To ask about this policy or submit a privacy request or complaint, contact SegueIT at <a href={`mailto:${SITE.email}`} className="text-brand-700 underline">{SITE.email}</a>. Subject to applicable law, you may have rights to access, correct, or delete your information. See the <a href="https://www.segueit.com/privacy-policy" className="text-brand-700 underline">SegueIT Privacy Policy</a> for further information.
            </p>
          </section>
        </div>
      </article>
    </AnimatedPage>
  );
}
