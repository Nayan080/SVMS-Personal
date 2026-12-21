import { HomepageEntrance } from '@/components/animation/HomepageEntrance';
import { AnimatedPage } from '@/components/AnimatedPage';
import LogoLoop from '@/components/LogoLoop';
import { VisitorBadgeLanyard } from '@/components/VisitorBadgeLanyard';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  Check,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  Film,
  IdCard,
  Layers,
  LayoutDashboard,
  ListChecks,
  Lock,
  MapPin,
  MoveDownRight,
  Monitor,
  PieChart,
  Printer,
  QrCode,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  TabletSmartphone,
  Upload,
  Users,
  Zap,
} from 'lucide-react';
import { KioskSimulator } from '@/components/KioskSimulator';
import { LeadForm } from '@/components/LeadForm';
import { VerticalsSection } from '@/components/VerticalsSection';
import { GrowthChart } from '@/components/GrowthChart';
import { WorkflowTabs } from '@/components/WorkflowTabs';
import { BENEFITS, KEY_FEATURES } from '@/data/content';
import { SITE } from '@/data/site';

const FEATURE_ICONS = {
  'layout-dashboard': LayoutDashboard,
  'id-card': IdCard,
  bell: Bell,
  'qr-code': QrCode,
  'building-2': Building2,
  'list-checks': ListChecks,
  'shield-check': ShieldCheck,
  'settings-2': Settings2,
};

const BENEFIT_ICONS = {
  layers: Layers,
  lock: Lock,
  sparkles: Sparkles,
  'pie-chart': PieChart,
  'clipboard-check': ClipboardCheck,
  award: Award,
  zap: Zap,
};

const TICKER_ITEMS = [
  { icon: Smartphone, label: 'Android Reception App' },
  { icon: Printer, label: 'Brother QL-810W Badges' },
  { icon: QrCode, label: 'QR Visitor Passes' },
  { icon: Lock, label: '6-Digit Email OTP (2FA)' },
  { icon: ShieldCheck, label: '5-Tier Role Access' },
  { icon: FileSpreadsheet, label: 'Excel Report Exports' },
  { icon: Upload, label: 'Bulk CSV / XLS Import' },
  { icon: Building2, label: 'India & Australia Support' },
];

const HERO_HEADLINE = [
  ['Visitor', 'Management', '&'],
  ['Staff', 'Attendance.'],
  ['Simplified.'],
] as const;

const CAPABILITIES = [
  { title: 'Reception', detail: 'Android reception app · QR visitor passes · Brother QL-810W badge printing' },
  { title: 'Access & reporting', detail: '6-digit email OTP · 5-tier role access · Excel exports · Bulk CSV/XLS import · 4-digit kiosk lock · 180-day trusted device' },
  { title: 'Trial & support', detail: '7-day free trial · India and Australia support' },
];

export default function HomePage() {
  return (
    <AnimatedPage className="flex-1">
      <HomepageEntrance />
      <section aria-labelledby="home-hero-title" className="home-hero relative overflow-hidden">
        <div className="hero-orb-1 glow-wander-a absolute -top-20 left-[8%] w-[520px] h-[520px] rounded-full pointer-events-none" aria-hidden="true" />
        <div className="hero-orb-2 glow-wander-b absolute top-16 -right-12 w-[600px] h-[600px] rounded-full pointer-events-none" aria-hidden="true" />
        <div className="hero-orb-3 glow-wander-c absolute bottom-6 left-[34%] w-[460px] h-[460px] rounded-full pointer-events-none" aria-hidden="true" />
        <div className="home-hero-grid relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <h1
              id="home-hero-title"
              data-entrance-heading
              tabIndex={-1}
              aria-label="Visitor Management & Staff Attendance. Simplified."
              className="home-hero-title"
            >
              <span aria-hidden="true">
                {HERO_HEADLINE.map((line, lineIndex) => (
                  <span key={line[0]} className={lineIndex === 2 ? 'home-hero-accent' : 'block'}>
                    {line.map((word, wordIndex) => (
                      <span key={word}>
                        <span
                          className="split-word"
                          data-entrance-word
                          style={{ '--wi': [0, 3, 5][lineIndex] + wordIndex } as CSSProperties}
                        >
                          {word}
                        </span>
                        {wordIndex < line.length - 1 ? ' ' : ''}
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            </h1>
            <p data-entrance-group="1" className="home-hero-summary">
              Streamline visitor check-ins, manage staff attendance and simplify everyday workplace operations with SegueVisit.
            </p>
            <div data-entrance-group="2" className="home-hero-actions">
              <Link href="/demo" className="home-hero-action btn-primary-segue">
                Book a Demo <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#kiosk-demo" className="home-hero-action btn-secondary-segue">
                Explore How It Works <MoveDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div data-entrance-group="4" className="relative min-w-0">
          <figure className="home-product-preview">
            <figcaption className="home-product-caption">
              <Tablet className="h-4 w-4 shrink-0" aria-hidden="true" />
              SegueVisit Reception Console
            </figcaption>
            <Image
              src="/images/hero-reception.jpg"
              alt="Tablet visitor check-in kiosk on a stand in a modern office reception"
              width={1440}
              height={810}
              preload
              sizes="(min-width: 1280px) 590px, (min-width: 1024px) 48vw, (min-width: 768px) 704px, 100vw"
              className="home-product-image"
            />
            <div className="home-product-modes">
              <div>
                <IdCard className="h-5 w-5" aria-hidden="true" />
                <h2>Visitor management</h2>
                <p>Check-in, host approval, photo badges and QR checkout</p>
              </div>
              <div>
                <Users className="h-5 w-5" aria-hidden="true" />
                <h2>Staff attendance</h2>
                <p>QR or employee ID punch-in, breaks and late punch-out requests</p>
              </div>
            </div>
          </figure>
          <VisitorBadgeLanyard />
          </div>
        </div>

        <div data-entrance-group="3" className="home-capabilities relative z-10">
          <dl className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-[1fr_1.6fr_1fr] sm:gap-7 sm:px-6 lg:px-8">
            {CAPABILITIES.map(({ title, detail }) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
        {/* Capability Ticker Band */}
        <div className="relative z-10 segue-ticker-band py-5">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-center text-[10px] font-bold uppercase tracking-[0.18em] text-ink-500 mb-3">
              Platform Capabilities &amp; Verified Ecosystem
            </p>
            <LogoLoop
              logos={TICKER_ITEMS.map((t) => {
                const Icon = t.icon;
                return (
                  {
                    node: (
                      <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-800 shadow-sm">
                        <Icon className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
                        {t.label}
                      </span>
                    ),
                    title: t.label,
                    ariaLabel: t.label,
                  }
                );
              })}
              speed={32}
              direction="left"
              logoHeight={38}
              gap={12}
              hoverSpeed={0}
              draggable={false}
              intro
              fadeOut
              fadeOutWidth={0.06}
              className="segue-capability-loop"
              ariaLabel="Platform capabilities and verified ecosystem"
            />
          </div>
        </div>
      </section>

      {/* Interactive Simulator */}
      <KioskSimulator />

      {/* How It Works */}
      <WorkflowTabs />

      {/* About & Hardware Kit */}
      <section className="py-16 sm:py-24 bg-surface-100 border-y border-gray-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div data-reveal="left" className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border border-brand-100 shadow-xl bg-white">
              <Image
                src="/images/kiosk-hardware.jpg"
                alt="Reception tablet paired with a compact thermal label printer on a stone counter"
                width={1200}
                height={900}
                className="w-full h-auto object-cover aspect-[4/3]"
              />
            </div>
          </div>

          <div data-reveal="right" className="home-reveal-inset lg:col-span-7 space-y-6">
            <span className="segue-eyebrow">About SegueVisit</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-800">
              Built for real-world reception &amp; security operations
            </h2>
            <p className="text-base text-ink-600 leading-relaxed">
              Developed by SegueIT, SegueVisit pairs an Android reception app with a centralized web portal so visitors and staff check in on the same counter while Super Admins, Admins, and Hosts stay in sync across departments.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="segue-card specular-card rounded-2xl p-4 flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
                  <Monitor className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-ink-800">Web Dashboard</h3>
                  <p className="text-xs text-ink-600 mt-0.5">Role-based portal for Super Admins, Admins, and Staff.</p>
                </div>
              </div>
              <div className="segue-card specular-card rounded-2xl p-4 flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-trust-50 text-trust-500">
                  <TabletSmartphone className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-ink-800">Tablet &amp; Phone App</h3>
                  <p className="text-xs text-ink-600 mt-0.5">Dedicated Android reception app for check-ins and gates.</p>
                </div>
              </div>
              <div className="segue-card specular-card rounded-2xl p-4 flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
                  <Printer className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-ink-800">Brother QL-810W Printing</h3>
                  <p className="text-xs text-ink-600 mt-0.5">Pairs over local Wi-Fi IP via Brother iPrint&amp;Label.</p>
                </div>
              </div>
              <div className="segue-card specular-card rounded-2xl p-4 flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-trust-50 text-trust-500">
                  <Database className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-ink-800">Cloud Audit Logs</h3>
                  <p className="text-xs text-ink-600 mt-0.5">Searchable visit &amp; attendance history with Excel export.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/faq#guides"
                className="inline-flex items-center gap-1.5 rounded-[14px] btn-primary-segue px-5 py-2.5 text-xs font-semibold"
              >
                Read User Guides <BookOpen className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-[14px] btn-secondary-segue px-5 py-2.5 text-xs font-semibold"
              >
                View Pricing
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="py-16 sm:py-24 bg-surface-50 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div data-reveal="rise" className="max-w-2xl mb-12">
            <span className="segue-eyebrow mb-3">Key Features</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-800">
              Everything required to govern every entry
            </h2>
            <p className="mt-3 text-base text-ink-600">
              From dashboard KPIs and CSV bulk imports to 4-digit secret-code device locks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {KEY_FEATURES.map((feat, idx) => {
              const Icon = FEATURE_ICONS[feat.icon];
              const isBrand = feat.accent === 'brand';
              return (
                <div
                  key={feat.title}
                  data-reveal="rise"
                  data-delay={(idx % 4) * 65}
                  className="segue-card specular-card rounded-2xl p-6"
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl mb-4 ${
                      isBrand ? 'bg-brand-50 text-brand-500' : 'bg-trust-50 text-trust-500'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="text-base font-bold text-ink-800">{feat.title}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-ink-600 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Product Walkthrough Video */}
          <div data-reveal="scale" className="mt-12 rounded-3xl segue-console dark-grid p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-white">
            <div className="lg:col-span-5 space-y-3">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[#5e97ff]"
                style={{ background: 'rgba(126,180,232,0.16)', border: '1px solid rgba(126,180,232,0.34)' }}
              >
                <Film className="w-3.5 h-3.5" /> Product Walkthrough &middot; 1:24
              </span>
              <h3 className="text-2xl font-bold text-white">See SegueVisit in action</h3>
              <p className="text-sm text-[#cbdce9] leading-relaxed">
                Watch the 84-second overview of visitor check-in, host notifications, printed badges, and digital visit records.
              </p>
            </div>
            <div className="lg:col-span-7">
              <video
                controls
                preload="metadata"
                poster="/images/hero-reception.jpg"
                title="SegueVisit product walkthrough video"
                className="w-full rounded-2xl border bg-black aspect-video"
                style={{ borderColor: 'rgba(219,226,239,0.2)' }}
              >
                <source src={SITE.videoUrl} type="video/mp4" />
                <track kind="captions" src="/video/seguevisit-walkthrough.en.vtt" srcLang="en" label="English" />
                Your browser does not support embedded MP4 playback.
              </video>
            </div>
          </div>
        </div>
      </section>

      {/* Business Benefits */}
      <section id="benefits" className="py-16 sm:py-24 bg-surface-100 border-y border-gray-200/80 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div data-reveal="rise" className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <span className="segue-eyebrow mb-3">Business Benefits</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-800">
                Efficiency. Security. Transparency.
              </h2>
            </div>
            <p className="text-sm text-ink-600 max-w-md">
              What teams gain after replacing manual sign-in books with SegueVisit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {BENEFITS.map((b, idx) => {
              const Icon = BENEFIT_ICONS[b.icon];
              return (
                <div
                  key={b.title}
                  data-reveal="rise"
                  data-delay={(idx % 3) * 65}
                  className={`segue-card specular-card rounded-2xl p-6 flex items-start gap-4 ${
                    idx === 6 ? 'md:col-span-2 lg:col-span-3' : ''
                  }`}
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-ink-800">{b.title}</h3>
                    <p className="mt-1.5 text-sm text-ink-600 leading-relaxed">{b.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Verticals */}
      <VerticalsSection />
      <GrowthChart />

      {/* Case Study: CBTC + Verified Testimonial */}
      <section id="success-stories" className="py-16 sm:py-24 bg-surface-100 border-y border-gray-200/80 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div data-reveal="left" className="lg:col-span-6 space-y-5">
              <span className="segue-eyebrow">
                <MapPin className="w-3.5 h-3.5" /> Success Story
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-ink-800 leading-tight">
                CBTC College, Australia
              </h2>
              <p className="text-base text-ink-600 leading-relaxed">
                CBTC adopted SegueVisit to modernize campus reception operations—replacing paper visitor sign-in sheets with structured digital entry records, host notifications, and centralized oversight for daily campus guests and staff activity.
              </p>
              <div className="pt-1">
                <Link
                  href="/demo"
                  className="inline-flex items-center gap-2 rounded-[14px] btn-primary-segue px-6 py-3 text-sm font-semibold"
                >
                  Request a campus walkthrough <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div data-reveal="right" className="home-reveal-inset lg:col-span-6">
              <figure className="rounded-3xl overflow-hidden border border-brand-100 bg-white shadow-xl">
                <Image
                  src="/images/campus-atrium.jpg"
                  alt="Sunlit modern college reception atrium (illustrative visual)"
                  width={1440}
                  height={810}
                  className="w-full h-auto object-cover aspect-[16/10]"
                />
                <figcaption className="px-4 py-2.5 text-[11px] text-ink-500 bg-surface-50 border-t border-brand-100">
                  Illustrative campus reception visual — swap in approved CBTC photography in public/images/ before production launch.
                </figcaption>
              </figure>
            </div>
          </div>

          <div
            data-reveal="scale"
            className="mx-auto max-w-3xl segue-card specular-card rounded-[20px] p-7 sm:p-9 text-center"
            style={{ borderColor: 'rgba(63,114,175,0.28)' }}
          >
            <p className="text-4xl leading-none font-serif text-brand-500/40 select-none" aria-hidden="true">
              &ldquo;
            </p>
            <blockquote className="mt-2 text-base sm:text-lg font-medium text-ink-800 leading-relaxed">
              &ldquo;Segue Visit replaced our manual visitor register with a digital system that&apos;s fast, secure, and easy to use. It has significantly improved the experience for both our staff and visitors.&rdquo;
            </blockquote>
            <div className="mt-6 flex items-center justify-center gap-3.5">
              <span
                className="inline-flex h-12 w-12 items-center justify-center rounded-full text-white font-bold text-lg shadow-md"
                style={{ background: 'linear-gradient(135deg, #fc6a02, #2a2829)' }}
              >
                K
              </span>
              <div className="text-left">
                <p className="text-sm font-bold text-ink-800">Kartik</p>
                <p className="text-xs text-ink-500">CBTC College (cbtc.edu.au) &middot; Published on segueit.com</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Lead Form inside Dark Navy Rounded CTA Box */}
      <section id="request-demo" className="py-16 sm:py-24 bg-surface-50 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div data-reveal="scale" className="relative overflow-hidden segue-cta-box rounded-[28px] p-6 sm:p-10 lg:p-14">
            <div
              className="glow-wander-b absolute -top-28 -right-12 w-[500px] h-[500px] rounded-full pointer-events-none"
              style={{
                background: 'radial-gradient(circle, rgba(56,189,248,0.2) 0%, transparent 70%)',
                filter: 'blur(70px)',
              }}
              aria-hidden="true"
            />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5 space-y-5 text-white">
                <span
                  className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5e97ff]"
                  style={{ background: 'rgba(126,180,232,0.15)', border: '1px solid rgba(126,180,232,0.35)' }}
                >
                  <Zap className="w-3.5 h-3.5" /> Ready to Modernize
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                  Reserve your SegueVisit demo slot
                </h2>
                <p className="text-sm sm:text-base text-[#cbdce9] leading-relaxed">
                  Talk directly with our India or Australia team for a tailored walkthrough of the web dashboard, Android kiosk app, and hardware setup.
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-[#cbdce9]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#4ade80]" /> Free 7-day trial
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#4ade80]" /> India &amp; Australia teams
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#4ade80]" /> No hidden charges
                  </span>
                </div>
                <div className="space-y-2.5 pt-2">
                  {SITE.addresses.map((a) => (
                    <div
                      key={a.region}
                      className="rounded-2xl p-3.5 border"
                      style={{ background: 'rgba(7,17,30,0.45)', borderColor: 'rgba(219,226,239,0.16)' }}
                    >
                      <p className="text-xs font-bold text-[#5e97ff]">{a.region}</p>
                      <p className="text-xs text-[#cbdce9] mt-0.5 leading-relaxed">{a.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 rounded-3xl border border-brand-100 bg-white p-6 sm:p-8 shadow-2xl text-ink-800">
                <LeadForm variant="home" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </AnimatedPage>
  );
}
