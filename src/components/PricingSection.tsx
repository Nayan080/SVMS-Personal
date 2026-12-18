'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Package } from 'lucide-react';
import { Currency, formatPlanPrice, PLAN_MATRIX, PLANS } from '@/data/pricing';

export function PricingSection() {
  const [currency, setCurrency] = useState<Currency>('INR');
  const isInr = currency === 'INR';

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 page-enter">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Pricing · India &amp; Australia</p>
        <h1 className="text-4xl sm:text-5xl font-bold text-ink-950">Simple, flexible pricing with no hidden charges</h1>
        <p className="text-base text-ink-600">
          Choose the plan that matches your visitor and staff attendance needs. All subscription plans are billed monthly or annually and exclude applicable taxes.
        </p>
        <div className="pt-3 flex items-center justify-center">
          <div className="inline-flex rounded-full bg-white p-1 border border-gray-200 shadow-sm">
            {(['INR', 'USD'] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={`rounded-full px-5 py-2 text-xs font-semibold transition-colors ${
                  currency === cur ? 'bg-ink-950 text-white' : 'text-ink-600 hover:text-ink-950'
                }`}
              >
                {cur === 'INR' ? 'INR (₹)' : 'USD ($)'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-3xl border p-6 flex flex-col justify-between ${
              plan.featured
                ? 'segue-cta-box text-white ring-2 ring-brand-500/25'
                : 'segue-card specular-card text-ink-800'
            }`}
          >
            <div>
              <span
                className={`inline-flex rounded-full px-3 py-1 text-[11px] font-semibold ${
                  plan.featured ? 'bg-brand-500 text-white' : 'bg-surface-100 text-ink-800 border border-gray-200'
                }`}
              >
                {plan.badge}
              </span>
              <h2 className="mt-4 text-xl font-bold">{plan.name}</h2>
              <p className={`mt-2 text-xs leading-relaxed ${plan.featured ? 'text-gray-300' : 'text-ink-600'}`}>{plan.desc}</p>
              <div className={`mt-6 pb-6 border-b ${plan.featured ? 'border-white/10' : 'border-gray-100'}`}>
                <p className={`text-[11px] uppercase tracking-wider ${plan.featured ? 'text-gray-300' : 'text-ink-600'}`}>
                  Starts at ({currency})
                </p>
                <p className="mt-1 font-display text-2xl font-bold">{formatPlanPrice(plan, currency)}</p>
                <p className={`mt-1 text-[11px] ${plan.featured ? 'text-gray-300' : 'text-ink-600'}`}>{plan.priceNote}</p>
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
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white">
            <Package className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-ink-950">One-Time Hardware Setup Fee</h3>
            <p className="text-xs text-ink-800 mt-1">
              {isInr
                ? 'A mandatory one-time hardware setup fee of ₹15,000 applies to paid plans (includes tablets, printer, cartridge, and stand; excludes taxes).'
                : 'Paid plans require a one-time hardware kit setup (tablets, printer, cartridge, and stand). Contact our team for USD/AUD hardware pricing.'}
            </p>
          </div>
        </div>
        <Link
          href="/demo"
          className="shrink-0 rounded-full bg-white border border-brand-200 px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors"
        >
          Request Custom Quote
        </Link>
      </div>

      <div className="mt-14 rounded-3xl bg-white border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-6 py-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-ink-950">Plan comparison</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-surface-100 text-ink-800">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Capability</th>
                <th className="px-4 py-3.5 font-semibold">7-Day Trial</th>
                <th className="px-4 py-3.5 font-semibold">Staff</th>
                <th className="px-4 py-3.5 font-semibold">VMS</th>
                <th className="px-4 py-3.5 font-semibold text-brand-700">Combined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {PLAN_MATRIX.map((row) => (
                <tr key={row.label}>
                  <td className="px-6 py-3.5 font-medium text-ink-950">{row.label}</td>
                  {row.vals.map((val, i) => (
                    <td key={`${row.label}-${i}`} className="px-4 py-3.5 text-ink-600">{val}</td>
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
