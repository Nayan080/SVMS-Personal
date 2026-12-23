import Link from 'next/link';
import { Check, Package } from 'lucide-react';
import { PLAN_MATRIX, PLANS } from '@/data/pricing';

export function PricingSection({ plans = PLANS, planMatrix = PLAN_MATRIX }: {
  plans?: typeof PLANS;
  planMatrix?: typeof PLAN_MATRIX;
}) {
  const visiblePlans = plans.filter(plan => plan.visible);
  const columns = PLANS.flatMap((plan, index) => {
    const published = visiblePlans.find(item => item.id === plan.id);
    return published ? [{ plan: published, index }] : [];
  });
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Pricing · India &amp; Australia</p>
        <h1 className="text-4xl sm:text-5xl font-bold text-ink-950">Choose a SegueVisit plan</h1>
        <p className="text-base text-ink-600">
          Compare options for visitor management, staff attendance, or both.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {visiblePlans.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-3xl border p-6 flex flex-col justify-between ${
              plan.featured
                ? 'segue-cta-box text-white ring-2 ring-brand-500/25'
                : 'segue-card specular-card text-ink-800'
            }`}
          >
            <div>
              <span className={plan.featured ? "text-xs font-semibold uppercase tracking-wider text-[var(--brand-orange)]" : "text-xs font-semibold uppercase tracking-wider text-brand-700"}>
                {plan.badge}
              </span>
              <h2 className="mt-4 text-xl font-bold">{plan.name}</h2>
              <p className={`mt-2 text-xs leading-relaxed ${plan.featured ? 'text-gray-300' : 'text-ink-600'}`}>{plan.desc}</p>
              <div className={`mt-6 pb-6 border-b ${plan.featured ? 'border-white/10' : 'border-gray-100'}`}>
                <p className="font-display text-2xl font-bold">{plan.priceLabel}</p>
              </div>
              <ul className={`mt-5 space-y-2.5 text-xs ${plan.featured ? 'text-gray-300' : 'text-ink-600'}`}>
                {plan.features.map((ft) => (
                  <li key={ft} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-brand-500 shrink-0" />
                    <span>{ft}</span>
                  </li>
                ))}
              </ul>
            </div>
            {plan.featured ? (
              <Link
                href={`/demo?plan=${encodeURIComponent(plan.name)}`}
                className="mt-8 w-full cta-glow text-xs font-semibold"
              >
                <span className="cta-glow-halo" aria-hidden="true" />
                <span className="cta-glow-face w-full py-2.5">
                  <span>Get Started</span>
                </span>
              </Link>
            ) : (
              <Link
                href={`/demo?plan=${encodeURIComponent(plan.name)}`}
                className="mt-8 w-full text-center rounded-xl py-2.5 text-xs font-semibold transition-colors bg-ink-950 text-white hover:bg-ink-800"
              >
                Get Started
              </Link>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl bg-brand-50 border border-brand-200/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-[#0a0a0c]">
            <Package className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink-950">Billing and hardware terms pending confirmation</h2>
            <p className="text-xs text-ink-800 mt-1">
              Contact SegueIT for a paid-plan quote and confirmation of billing periods, currency, taxes, and any hardware requirements or setup fees.
            </p>
          </div>
        </div>
        <Link
          href="/demo"
          className="inline-flex min-h-10 items-center sm:min-h-0 shrink-0 rounded-full bg-white border border-brand-200 px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors"
        >
          Request Custom Quote
        </Link>
      </div>

      <div className="mt-14 rounded-3xl bg-white border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-6 py-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-ink-950">Plan comparison</h2>
          <p className="mt-1 text-xs text-ink-600 sm:hidden">Scroll horizontally to compare all plans.</p>
        </div>
        <div tabIndex={0} role="region" aria-label="Plan comparison table" className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-surface-100 text-ink-800">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Capability</th>
                {columns.map(({ plan }) => <th key={plan.id} className="px-4 py-3.5 font-semibold">{plans === PLANS ? ({ trial: '7-Day Trial', staff: 'Staff', vms: 'VMS', combined: 'Combined' })[plan.id] : plan.name}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {planMatrix.map((row) => (
                <tr key={row.label}>
                  <td className="px-6 py-3.5 font-medium text-ink-950">{row.label}</td>
                  {columns.map(({ index: i }) => (
                    <td key={`${row.label}-${i}`} className="px-4 py-3.5 text-ink-600">{row.vals[i]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
