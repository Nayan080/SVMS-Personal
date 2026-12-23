'use client';

import { useState } from 'react';
import {
  Activity,
  BadgeCheck,
  BellRing,
  Clock,
  DoorOpen,
  FileCheck2,
  QrCode,
  ScanLine,
  Tablet,
  UserCheck,
} from 'lucide-react';
import { STAFF_STEPS, VISITOR_STEPS } from '@/data/content';

const ICONS = {
  'door-open': DoorOpen,
  tablet: Tablet,
  'bell-ring': BellRing,
  'badge-check': BadgeCheck,
  'qr-code': QrCode,
  'file-check-2': FileCheck2,
  'user-check': UserCheck,
  'scan-line': ScanLine,
  clock: Clock,
  activity: Activity,
};

export function WorkflowTabs() {
  const [tab, setTab] = useState<'visitor' | 'staff'>('visitor');
  const steps = tab === 'visitor' ? VISITOR_STEPS : STAFF_STEPS;

  return (
    <section id="interactive-preview" className="py-16 sm:py-24 bg-surface-50 scroll-mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-reveal="rise" className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 mb-2">How SegueVisit Works</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink-950">Clean, repeatable workflows from gate to dashboard</h2>
          </div>
          <div role="group" aria-label="Workflow type" className="inline-flex rounded-full bg-surface-100 p-1 border border-gray-200 self-start">
            <button
              type="button"
              aria-pressed={tab === 'visitor'}
              aria-controls="workflow-steps"
              onClick={() => setTab('visitor')}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                tab === 'visitor' ? 'btn-primary-segue' : 'text-ink-600 hover:text-ink-950'
              }`}
            >
              Visitor Workflow (6 Steps)
            </button>
            <button
              type="button"
              aria-pressed={tab === 'staff'}
              aria-controls="workflow-steps"
              onClick={() => setTab('staff')}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                tab === 'staff' ? 'btn-primary-segue' : 'text-ink-600 hover:text-ink-950'
              }`}
            >
              Staff Attendance (4 Steps)
            </button>
          </div>
        </div>

        <div id="workflow-steps" className={`grid grid-cols-1 sm:grid-cols-2 ${tab === 'visitor' ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-5`}>
          {steps.map((s, idx) => {
            const Icon = ICONS[s.icon];
            return (
              <div
                key={`${tab}-${s.num}-${s.title}`}
                className="segue-card specular-card rise-in rounded-2xl p-6"
                style={{ animationDelay: `${idx * 55}ms` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-gray-200 text-brand-600 shadow-sm">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="font-display text-sm font-bold text-ink-400">{s.num}</span>
                </div>
                <h3 className="text-lg font-bold text-ink-950">{s.title}</h3>
                <p className="mt-2 text-sm text-ink-600 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
