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
  return (
    <section className="py-16 sm:py-24 bg-surface-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-reveal="rise" className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 mb-2">Industries Served</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-ink-950">Adaptable to every type of premises</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {VERTICALS.map((v, idx) => {
            const Icon = VERTICAL_ICONS[v.group];
            return (
              <div
                key={v.id}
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
