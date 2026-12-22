'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Check, Layers3, Monitor, Network, PanelsTopLeft } from 'lucide-react';
import AgentRelay from './AgentRelay';
import './PinCluster.css';
import { Skeleton } from './Skeleton';

function GallerySkeleton() {
  return (
    <div className="pin-cluster growth-pin-gallery" aria-busy="true" aria-label="Loading screenshot gallery" role="status">
      <div className="pin-map grid grid-cols-2 grid-rows-2 gap-2">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="rounded-xl" />)}
      </div>
    </div>
  );
}

const PinCluster = dynamic(() => import('./PinCluster'), { ssr: false, loading: GallerySkeleton });

const stages = [
  { id: 'v1-foundation', name: 'V1 Foundation', date: 'Aug–Dec 2025', color: '#5e97ff', badge: '1 → 4 Core Flows', icon: <Layers3 size={19} />, subtitle: 'Started as a focused reception form for check-ins, host meetings, and basic staff attendance.', highlights: ['Digital visitor check-in/check-out API', 'Organization, Department & Staff directories', 'Staff attendance & remote punch-ins', 'Bulk CSV imports & Excel exports'] },
  { id: 'v1-ui', name: 'V1 UI', date: 'Mar 2026 · V1 Live', color: '#10b981', badge: 'V1 Product Views', icon: <Monitor size={19} />, subtitle: 'The V1 product brought organization analytics, staff roles, departments, and reception device accounts together.', highlights: ['Dashboard with departments, employees, visits and pending counts', 'Staff directory with roles, filters and Excel attendance export', 'Departments and standardized Reasons of Visit setup', 'Reception device accounts secured with a secret code'] },
  { id: 'v2', name: 'V2', date: 'Aug–Nov 2026', color: '#fc6a02', badge: '121 App Pages', icon: <Network size={19} />, subtitle: 'Complete architectural rebuild into a multi-tenant platform with self-service kiosks and workforce time tracking.', highlights: ['Multi-tenant Org, Location & RBAC architecture', 'Modern Web V2 portal with audit logs & self-cancel', 'Self-service QR, PIN & badge kiosk check-ins', 'Shift scheduling, holidays & payroll locks'] },
  { id: 'v2-ui', name: 'V2 UI', date: 'Dec 2026', color: '#a855f7', badge: '39 V2 Modules', icon: <PanelsTopLeft size={19} />, subtitle: 'Expanded beyond the front desk into a unified modern UI covering employee lifecycle, assets, and talent.', highlights: ['HR Profiles, Leave & Shift Change approvals', 'New Joiner Onboarding & Offboarding exits', 'QR-tracked Company Assets & audits', 'Recruitment, KRAs, 360° feedback & PIPs'] },
] as const;

type Stage = typeof stages[number];
type Screenshot = { src: string; caption: string };
const v1Screenshots: Screenshot[] = [
  { src: '/images/v1-ss/dashboard.jpg', caption: 'Dashboard overview and visit analytics' },
  { src: '/images/v1-ss/staff.jpg', caption: 'Staff directory, roles, and attendance export' },
  { src: '/images/v1-ss/department.jpg', caption: 'Department directory and staff counts' },
  { src: '/images/v1-ss/accounts.jpg', caption: 'Reception device system accounts' },
];
const v2Screenshots: Screenshot[] = [
  { src: '/images/v2-ss/visitor-management-sign-in.png', caption: 'Visitor management sign-in' },
  { src: '/images/v2-ss/staff-attendance-sign-in.png', caption: 'Staff attendance and safety logs sign-in' },
  { src: '/images/v2-ss/hrms-sign-in.png', caption: 'Staff and HR management sign-in' },
  { src: '/images/v2-ss/performance-review-cycle.png', caption: 'Performance review cycle workspace' },
];

function ScreenshotPreview({ image }: { image: Screenshot }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <>
      {!loaded && !failed && <Skeleton className="absolute inset-0 rounded-xl" label="Loading screenshot" />}
      {failed && <p role="status" className="absolute inset-0 grid place-items-center px-4 text-center text-sm">Screenshot preview unavailable. Use the full screenshot link below.</p>}
      <Image src={image.src} alt={image.caption} fill loading="lazy"
        sizes="(max-width: 639px) calc(100vw - 4rem), (max-width: 1023px) calc(100vw - 6rem), (max-width: 1279px) calc(100vw - 33rem), 760px"
        onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
        className={`object-contain transition-opacity motion-reduce:transition-none ${loaded ? 'opacity-100' : 'opacity-0'}`} />
    </>
  );
}

function Gallery({ images, active }: { images: Screenshot[]; active: boolean }) {
  const figure = useRef<HTMLElement>(null);
  const [nearby, setNearby] = useState(false);
  useEffect(() => {
    if (!active) return;
    if (!figure.current || !window.IntersectionObserver) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: '500px' });
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, [active]);
  const [selected, setSelected] = useState(images[0].src);
  const [expanded, setExpanded] = useState(false);
  const image = images.find(item => item.src === selected) ?? images[0];
  const pins = images.map(item => ({
    id: item.src,
    title: item.caption,
    detail: '',
    color: '#17171c',
    icon: <Image src={item.src} alt="" width={42} height={42} className="h-[42px] w-[42px] rounded-full object-cover" />,
  }));

  const Frame = active ? 'figure' : 'div';
  const Caption = active ? 'figcaption' : 'div';
  return <Frame ref={(node: HTMLElement | null) => { figure.current = node; }}>
    {!active ? <div className="growth-gallery-reserve" aria-hidden="true" /> : nearby ? <PinCluster pins={pins} value={image.src} defaultValue={image.src} onChange={setSelected}
      open={expanded} onOpenChange={setExpanded} radius={68} pinSize={44}
      ariaLabel="Product screenshots" className="growth-pin-gallery" showLines={false} showDetails={false}
      surfaceColor="#19191b" inkColor="#fafafa">
      <ScreenshotPreview key={image.src} image={image} />
    </PinCluster> : <GallerySkeleton />}
    <Caption className="mt-3 grid items-start gap-2 text-sm text-zinc-300 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="grid min-w-0" aria-live="polite">
        {images.map(item => (
          <span key={item.src} aria-hidden={item !== image} className={`col-start-1 row-start-1 ${item === image ? '' : 'invisible'}`}>{item.caption}</span>
        ))}
      </div>
      <a href={image.src} target="_blank" rel="noreferrer" className="w-fit text-blue-300 underline underline-offset-4">Open full screenshot</a>
    </Caption>
  </Frame>;
}

function Preview({ stage, active }: { stage: Stage; active: boolean }) {
  const card = 'min-w-0 rounded-xl border border-zinc-700 bg-[#17171c] p-4';
  const tile = 'rounded-lg bg-[#111115] px-3 py-2 text-sm text-zinc-200';
  if (stage.id === 'v1-ui') return v1Screenshots.length ? <Gallery key={stage.id} images={v1Screenshots} active={active} /> : (
    <div className={card}>
      <h4 className="font-semibold">V1 product views</h4>
      <p className="mt-2 text-sm text-zinc-300">See the original dashboard, staff directory, department setup, and device accounts on the SegueVisit site.</p>
      <a className="mt-4 inline-block rounded-lg border border-zinc-600 px-3 py-2 text-sm font-semibold text-blue-300 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2" href="https://www.seguevisit.com/">View original V1 screenshots</a>
    </div>
  );
  if (stage.id === 'v2-ui') return v2Screenshots.length ? <Gallery key={stage.id} images={v2Screenshots} active={active} /> : (
    <div className={card}>
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">Module preview</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{['Visitor & Kiosks', 'Attendance & Shifts', 'Leave Management', 'Onboarding & Exits', 'QR Asset Audits', 'Talent & Perf'].map(label => <div className={tile} key={label}>{label}</div>)}</div>
      <p className="mt-3 rounded-lg border border-purple-400/30 p-3 text-sm text-purple-200">Careers Portal + 360° Performance Reviews — Live in V2</p>
    </div>
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {stage.id === 'v1-foundation' ? <>
        <div className={card}><h4 className="mb-3 font-semibold">V1 Reception Form</h4><div className="grid gap-2"><span className={tile}>Visitor Name</span><span className={tile}>Select Host</span><span className={tile}>Check In Visitor</span></div></div>
        <div className={card}><h4 className="mb-3 font-semibold">Attendance V1</h4><div className="grid gap-2"><span className={tile}>Staff attendance list</span><span className={tile}>Punch-in records</span><span className={tile}>CSV export</span></div></div>
      </> : <>
        <div className={card}><h4 className="mb-3 font-semibold">Lobby Kiosk Mode</h4><p className={tile}>QR · PIN · Printed Badge</p></div>
        <div className={card}><h4 className="mb-3 font-semibold">Web V2 Workspace</h4><div className="grid grid-cols-2 gap-2">{['Locations', 'Audit Logs', 'Shifts', 'Holidays', 'Self-Cancel', 'Payroll Lock'].map(label => <span key={label} className={tile}>{label}</span>)}</div></div>
      </>}
    </div>
  );
}

export function GrowthTree() {
  const [selectedId, setSelectedId] = useState<string>(v2Screenshots.length ? 'v2-ui' : 'v1-ui');
  const agents = stages.map(item => ({ id: item.id, name: item.name, task: item.date, icon: item.icon, color: item.color }));
  return (
    <div className="mt-8 grid min-w-0 grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[380px]"><AgentRelay agents={agents} label="SVMS Core" width={380} spacing={12} duration={720} value={selectedId} onChange={setSelectedId} /></div>
      <article className="grid min-w-0 rounded-2xl border border-zinc-700 bg-[#111115] p-4 sm:p-6" style={{ backgroundImage: 'radial-gradient(circle at 0 0, #1a6aff22, transparent 50%), radial-gradient(circle at 100% 100%, #fc6a021b, transparent 48%), radial-gradient(#ffffff16 1px, transparent 1px)', backgroundSize: 'auto, auto, 14px 14px' }}>
        <p className="sr-only" role="status">{stages.find(stage => stage.id === selectedId)?.name} preview selected</p>
        {/* The four previews share a grid cell sized by the tallest preview. */}
        {stages.map(stage => {
          const active = stage.id === selectedId;
          return (
            <div key={stage.id} aria-hidden={!active} inert={!active}
              className={`col-start-1 row-start-1 flex min-w-0 flex-col ${active ? '' : 'invisible'}`}>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold"><span className="text-zinc-300">{stage.date}</span><span className="text-xs font-semibold uppercase tracking-wider text-[#ff8a3d]">{stage.badge}</span></div>
                <h3 className="mt-3 text-2xl font-bold">{stage.name}</h3>
                <p className="mb-5 mt-2 text-sm text-zinc-300">{stage.subtitle}</p>
              </div>
              <div className={stage.id === 'v1-foundation' || stage.id === 'v2' ? 'my-auto' : undefined}>
                <Preview stage={stage} active={active} />
              </div>
              <ul className="mt-5 grid gap-3 text-sm text-zinc-200 sm:grid-cols-2">{stage.highlights.map(item => <li key={item} className="flex items-start gap-2"><Check size={16} className="mt-0.5 shrink-0" style={{ color: stage.color }} aria-hidden="true" />{item}</li>)}</ul>
            </div>
          );
        })}
      </article>
    </div>
  );
}
