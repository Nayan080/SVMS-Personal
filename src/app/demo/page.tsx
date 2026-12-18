import { AnimatedPage } from '@/components/AnimatedPage';
import type { Metadata } from 'next';
import { Mail, MapPin, Phone } from 'lucide-react';
import { LeadForm } from '@/components/LeadForm';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'Book a Demo',
  description:
    'Schedule a live walkthrough of SegueVisit for your office, campus, factory, or healthcare reception across India and Australia.',
  alternates: { canonical: '/demo' },
};

const NEXT_STEPS = [
  { num: '01', title: 'Discovery reply', desc: 'Our team reviews your location, office count, and whether you need Visitor, Staff, or Combined workflows.' },
  { num: '02', title: 'Live portal & kiosk walkthrough', desc: 'See tablet check-in, host approvals, QR checkout, attendance states, and Excel reporting.' },
  { num: '03', title: 'Hardware & deployment check', desc: 'Confirm tablet counts, Brother QL-810W printer setup over local Wi-Fi, and System Account limits.' },
  { num: '04', title: 'Trial or onboarding', desc: 'Start with a 7-day software trial or request a custom subscription and hardware quote.' },
];

interface DemoPageProps {
  searchParams: Promise<{ plan?: string | string[] }>;
}

export default async function DemoPage({ searchParams }: DemoPageProps) {
  const { plan: rawPlan } = await searchParams;
  const initialPlan = (typeof rawPlan === 'string' ? rawPlan : Array.isArray(rawPlan) ? rawPlan[0] ?? '' : '')
    .trim()
    .slice(0, 80);

  return (
    <AnimatedPage className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Book a Demo</p>
              <h1 className="text-4xl font-bold text-ink-950">See how SegueVisit fits your front desk</h1>
              <p className="text-sm sm:text-base text-ink-600 leading-relaxed">
                Request a personalized walkthrough for your organization. Required fields are marked so we can reach back with accurate scheduling options.
              </p>
            </div>

            <div className="rounded-3xl bg-white border border-gray-200 p-6 space-y-4 shadow-sm">
              <h2 className="text-base font-bold text-ink-950">What happens after booking?</h2>
              <ol className="space-y-4">
                {NEXT_STEPS.map((step) => (
                  <li key={step.num} className="flex items-start gap-3">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 font-display text-xs font-bold">
                      {step.num}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink-950">{step.title}</p>
                      <p className="text-xs text-ink-600 leading-relaxed mt-0.5">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-3xl bg-ink-950 text-white p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-brand-200">Direct Contact</h2>
              <div className="space-y-2.5 text-sm text-gray-200">
                {SITE.phones.map((p) => (
                  <a key={p.href} href={p.href} className="flex items-center gap-2.5 hover:text-white">
                    <Phone className="w-4 h-4 text-brand-500 shrink-0" />
                    <span>{p.label}</span>
                    <span className="text-xs text-gray-400">({p.region})</span>
                  </a>
                ))}
                <a href={`mailto:${SITE.email}`} className="flex items-center gap-2.5 hover:text-white">
                  <Mail className="w-4 h-4 text-brand-500 shrink-0" />
                  <span>{SITE.email}</span>
                </a>
              </div>
              <div className="pt-3 border-t border-white/10 space-y-3 text-xs text-gray-300">
                {SITE.addresses.map((addr) => (
                  <div key={addr.region} className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">{addr.region}</p>
                      <p className="text-gray-400 leading-relaxed">{addr.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-3xl bg-white border border-gray-200 p-6 sm:p-8 lg:p-10 shadow-sm">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-ink-950">Request your demo</h2>
              {initialPlan && (
                <p className="mt-1 text-xs font-medium text-brand-700">
                  Selected plan context: {initialPlan}
                </p>
              )}
            </div>
            <LeadForm variant="demo" initialPlan={initialPlan} />
          </div>
        </div>
      </div>
    </AnimatedPage>
  );
}
