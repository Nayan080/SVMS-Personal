'use client';

import { useState } from 'react';
import { Briefcase, Check, Factory, GraduationCap, HeartPulse, Landmark } from 'lucide-react';
import { VERTICALS } from '@/data/content';

const VERTICAL_ICONS = {
  corporates: Briefcase,
  factories: Factory,
  schools: GraduationCap,
  hospitals: HeartPulse,
  communities: Landmark,
};

export function VerticalsSection() {
  const [active, setActive] = useState<string>('all');
  const shown = active === 'all' ? VERTICALS : VERTICALS.filter((v) => v.group === active);

  return (
    <section className="py-16 sm:py-24 bg-surface-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-reveal="rise" className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 mb-2">Industries Served</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink-950">Adaptable to every type of premises</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {[{ id: 'all', label: 'All' }, ...VERTICALS.map((v) => ({ id: v.group, label: v.label }))].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActive(pill.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active === pill.id
                    ? 'btn-primary-segue border-transparent'
                    : 'bg-white text-ink-600 border-gray-200 hover:bg-surface-100'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map((v, idx) => {
            const Icon = VERTICAL_ICONS[v.group];
            return (
              <div
                key={`${active}-${v.id}`}
                className="segue-card specular-card rise-in rounded-2xl p-6"
                style={{ animationDelay: `${idx * 55}ms` }}
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-gray-200 text-ink-950 mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-ink-950">{v.title}</h3>
                <ul className="mt-3 space-y-2 text-sm text-ink-600">
                  {v.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
