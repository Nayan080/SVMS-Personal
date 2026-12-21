import { GrowthTree } from './GrowthTree';

export function GrowthChart() {
  return (
    <section id="growth-chart" aria-labelledby="growth-title" style={{ colorScheme: 'dark' }} className="scroll-mt-24 bg-[#0a0a0c] py-16 text-zinc-100 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="growth-title" className="text-3xl font-bold tracking-tight sm:text-4xl">Product Progress Tree</h2>
        <p className="mt-3 max-w-xl text-zinc-300">Follow SegueVisit from reception check-ins to the V2 workplace platform.</p>
        <GrowthTree />
      </div>
    </section>
  );
}
