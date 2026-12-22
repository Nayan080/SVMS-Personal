import { GrowthTree } from './GrowthTree';

export function GrowthChart() {
  return (
    <section id="growth-chart" aria-labelledby="growth-title" className="scroll-mt-24 bg-surface-50 py-16 text-ink-950 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand-700 mb-3">Product evolution</span>
        <h2 id="growth-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Product Progress Tree</h2>
        <p className="mt-3 max-w-xl text-ink-600">Follow SegueVisit from reception check-ins to the V2 workplace platform.</p>
        <GrowthTree />
      </div>
    </section>
  );
}
