import { Fragment } from 'react';
import { DEFAULT_TESTIMONIALS } from '@/data/testimonials';
import { getPublishedContent } from '@/lib/admin/published-content';
import CardSwap, { Card } from '@/components/CardSwap';
import { HeroCardImage, HeroCardImagesProvider } from '@/components/HeroCardImages';
import { ReviewCarousel } from '@/components/ReviewCarousel';
import { HomepageEntrance } from '@/components/animation/HomepageEntrance';
import { AnimatedPage } from '@/components/AnimatedPage';
import { SegueEcosystemRadar } from '@/components/SegueEcosystemRadar';
import LogoLoop from '@/components/LogoLoop';
import type { CSSProperties } from 'react';
import { MediaImage } from '@/components/MediaImage';
import { WalkthroughVideo } from '@/components/WalkthroughVideo';
import { mediaSource } from '@/lib/media';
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
import { HERO_HEADLINE, HOME_HERO } from '@/data/home-hero';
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



const CAPABILITIES = [
  { title: 'Reception', detail: 'Android reception app · QR visitor passes · Brother QL-810W badge printing' },
  { title: 'Access & reporting', detail: '6-digit email OTP · 5-tier role access · Excel exports · Bulk CSV/XLS import · 4-digit kiosk lock · 180-day trusted device' },
  { title: 'Trial & support', detail: '7-day free trial · India and Australia support' },
];

export default async function HomePage() {
  const published = await getPublishedContent();
  const heroSection = published.sections?.find(section => section.id === 'home-hero');
  const ctaSection = published.sections?.find(section => section.id === 'home-cta');
  const defaultHeadline = HERO_HEADLINE.flat().join(' ');
  const headline = (heroSection?.heading.trim() !== defaultHeadline && heroSection?.heading.trim())
    || published.hero?.headline.trim() || defaultHeadline;
  const headlineLines = headline === defaultHeadline ? HERO_HEADLINE : [headline.split(/\s+/)];
  const subheadline = (heroSection?.body.trim() !== HOME_HERO.subheadline && heroSection?.body.trim())
    || published.hero?.subheadline.trim() || HOME_HERO.subheadline;
  const primary = (heroSection?.cta.trim() !== HOME_HERO.primary && heroSection?.cta.trim())
    || published.hero?.primary.trim() || HOME_HERO.primary;
  const secondary = published.hero?.secondary.trim() || HOME_HERO.secondary;
  const heroBlock = (
      <section aria-labelledby="home-hero-title" className="home-hero relative overflow-hidden">
        {published.hero?.promo && published.hero.message.trim() && (
          <p className="relative z-10 border-b border-brand-100 bg-brand-50 px-4 py-2 text-center text-sm font-semibold text-brand-700">{published.hero.message}</p>
        )}
        <div className="hero-orb-1 glow-wander-a absolute -top-20 left-[8%] w-[520px] h-[520px] rounded-full pointer-events-none" aria-hidden="true" />
        <div className="hero-orb-2 glow-wander-b absolute top-16 -right-12 w-[600px] h-[600px] rounded-full pointer-events-none" aria-hidden="true" />
        <div className="hero-orb-3 glow-wander-c absolute bottom-6 left-[34%] w-[460px] h-[460px] rounded-full pointer-events-none" aria-hidden="true" />
        <div className="home-hero-grid relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <h1
              id="home-hero-title"
              data-entrance-heading
              tabIndex={-1}
              aria-label={headline === defaultHeadline ? "Visitor Management & Staff Attendance. Simplified." : headline}
              className="home-hero-title"
            >
              <span aria-hidden="true">
                {headlineLines.map((line, lineIndex) => (
                  <span key={line[0]} className={lineIndex === 2 ? 'home-hero-accent' : 'block'}>
                    {line.map((word, wordIndex) => (
                      <span key={wordIndex}>
                        <span
                          className="split-word"
                          data-entrance-word
                          style={{ '--wi': ([0, 3, 5][lineIndex] ?? 0) + wordIndex } as CSSProperties}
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
              {subheadline}
            </p>
            <div data-entrance-group="2" className="home-hero-actions">
              <Link href="/demo" className="home-hero-action btn-primary-segue">
                {primary} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#kiosk-demo" className="home-hero-action btn-secondary-segue">
                {secondary} <MoveDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div data-entrance-group="4" className="relative min-w-0">
            <HeroCardImagesProvider images={published.heroImages}>
              <CardSwap theme="dark" width="100%" height="clamp(22rem, 62vw, 29rem)"
                delay={4000} autoplay pauseOnHover draggable cardDistance={18} verticalDistance={15} skewAmount={4}
              >
                <Card>
                  <div className="space-y-1 px-4 py-3 sm:px-5">
                    <h2 className="flex items-center gap-2 text-sm font-bold sm:text-base">
                      <Tablet className="h-5 w-5 shrink-0 text-[#7eb4e8]" aria-hidden="true" />
                      SegueVisit Reception Console
                    </h2>
                    <p className="text-sm text-[#dbe2ef]">Visitor and staff check-ins from one reception kiosk.</p>
                  </div>
                  <HeroCardImage slot="reception" />
                </Card>
                <Card>
                  <div className="flex shrink-0 flex-col gap-2.5 p-4 sm:p-5">
                    <IdCard className="h-7 w-7 text-[#7eb4e8]" aria-hidden="true" />
                    <div className="space-y-2">
                      <h2 className="text-xl font-bold sm:text-2xl">Visitor management</h2>
                      <p className="text-sm text-[#dbe2ef]">Check-in, host approval, photo badges and QR checkout</p>
                    </div>
                    <ul className="grid gap-2 text-sm text-[#dbe2ef]">
                      <li className="border-t border-white/15 pt-2">Register the visitor and notify the host.</li>
                      <li className="border-t border-white/15 pt-2">Issue a photo badge and scan the QR pass at checkout.</li>
                    </ul>
                  </div>
                  <HeroCardImage slot="visitor" />
                </Card>
                <Card>
                  <div className="flex shrink-0 flex-col gap-2.5 p-4 sm:p-5">
                    <Users className="h-7 w-7 text-[#7eb4e8]" aria-hidden="true" />
                    <div className="space-y-2">
                      <h2 className="text-xl font-bold sm:text-2xl">Staff attendance</h2>
                      <p className="text-sm text-[#dbe2ef]">QR or employee ID punch-in, breaks and late punch-out requests</p>
                    </div>
                    <ul className="grid gap-2 text-sm text-[#dbe2ef]">
                      <li className="border-t border-white/15 pt-2">Punch in using a QR code or employee ID.</li>
                      <li className="border-t border-white/15 pt-2">Record breaks and submit late punch-out requests.</li>
                    </ul>
                  </div>
                  <HeroCardImage slot="staff" />
                </Card>
              </CardSwap>
            </HeroCardImagesProvider>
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
  );
  const fixedSections = (
    <>
      <SegueEcosystemRadar />
      {/* Interactive Simulator */}
      <KioskSimulator />

      {/* How It Works */}
      <WorkflowTabs />

      {/* About & Hardware Kit */}
      <section className="py-16 sm:py-24 bg-surface-100 border-y border-gray-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div data-reveal="left" className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border border-brand-100 shadow-xl bg-white">
              <MediaImage
                {...mediaSource('hardware')}
                alt="Reception tablet paired with a compact thermal label printer on a stone counter"
                width={1200}
                height={900}
                className="w-full h-auto object-cover aspect-[4/3]"
              />
            </div>
          </div>

          <div data-reveal="right" className="home-reveal-inset lg:col-span-7 space-y-6">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand-700">About SegueVisit</span>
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
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand-700 mb-3">Key Features</span>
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
              <WalkthroughVideo />
            </div>
          </div>
        </div>
      </section>

      {/* Business Benefits */}
      <section id="benefits" className="py-16 sm:py-24 bg-surface-100 border-y border-gray-200/80 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div data-reveal="rise" className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-brand-700 mb-3">Business Benefits</span>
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

      {/* Reviews */}
      <section id="success-stories" aria-labelledby="reviews-heading" className="py-16 sm:py-24 bg-surface-100 border-y border-gray-200/80 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="reviews-heading" className="mb-5 text-xs font-semibold uppercase tracking-wider text-brand-700">Reviews</h2>
          <ReviewCarousel slides={[
            { id: 'cbtc-case-study', label: 'CBTC College, Australia', content: (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div data-reveal="left" className="lg:col-span-6 space-y-5">
                <h3 className="text-3xl sm:text-4xl font-extrabold text-ink-800 leading-tight">
                  CBTC College, Australia
                </h3>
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
                    src="/reviews/cbtc-reception-kiosk.png"
                    alt="SegueVisit visitor check-in tablet kiosk at Canberra Business & Technology College reception"
                    width={1200}
                    height={896}
                    sizes="(min-width: 1280px) 606px, (min-width: 1024px) 50vw, 100vw"
                    className="w-full h-auto object-cover aspect-[4/3] object-center"
                  />
                  <figcaption className="px-4 py-2.5 text-[11px] text-ink-500 bg-surface-50 border-t border-brand-100">
                    Illustration of a campus reception like those served by SegueVisit.
                  </figcaption>
                </figure>
              </div>
            </div>
            ) },
            ...(published.testimonials ?? DEFAULT_TESTIMONIALS).filter(review => review.visible).map(review => ({
              id: review.id,
              label: review.company || review.name,
              content: (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <h3 className="text-3xl sm:text-4xl font-extrabold text-ink-800 leading-tight">
                  {review.company}
                </h3>
                <figure className="space-y-2">
                  <blockquote className="text-base text-ink-600 leading-relaxed">
                    <p>&ldquo;{review.quote}&rdquo;</p>
                  </blockquote>
                  <figcaption className="text-sm font-semibold text-ink-800">{review.name}</figcaption>
                </figure>
                <div className="pt-1">
                  <Link
                    href="/demo"
                    className="inline-flex items-center gap-2 rounded-[14px] btn-primary-segue px-6 py-3 text-sm font-semibold"
                  >
                    Request a venue walkthrough <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {review.id === 'snow-turf' && <div className="home-reveal-inset lg:col-span-6">
                <figure className="rounded-3xl overflow-hidden border border-brand-100 bg-white shadow-xl">
                  <Image
                    src="/reviews/snowturf-segueit-kiosk.png"
                    alt="Wall-mounted SegueVisit visitor and staff check-in kiosk at SnowTurf & SegueIT office"
                    width={1440}
                    height={981}
                    sizes="(min-width: 1280px) 606px, (min-width: 1024px) 50vw, 100vw"
                    className="w-full h-auto object-cover aspect-[4/3] object-right"
                  />
                  <figcaption className="px-4 py-2.5 text-[11px] text-ink-500 bg-surface-50 border-t border-brand-100">
                    Illustrative reception with a visitor check-in kiosk.
                  </figcaption>
                </figure>
              </div>}
            </div>
              ),
            })),
          ]} />
        </div>
      </section>
    </>
  );
  const demoBlock = (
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
                  {(ctaSection?.heading.trim() !== 'Book a Free Demo' && ctaSection?.heading.trim()) || 'Reserve your SegueVisit demo slot'}
                </h2>
                <p className="text-sm sm:text-base text-[#cbdce9] leading-relaxed">
                  {ctaSection?.body.trim() || 'Talk directly with our India or Australia team for a tailored walkthrough of the web dashboard, Android kiosk app, and hardware setup.'}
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
  );

  // An absent built-in keeps its default position. Interactive sections stay together.
  const order = published.sections ?? [];
  const ordered: (typeof order[number] | { id: string; visible: boolean })[] = [...order];
  if (!heroSection) ordered.unshift({ id: 'home-hero', visible: true });
  if (!ctaSection) ordered.push({ id: 'home-cta', visible: true });
  const surfaces = {
    White: 'bg-white text-ink-800', 'Soft Grey': 'bg-surface-100 text-ink-800',
    'Soft Blue': 'bg-trust-50 text-ink-800', 'Charcoal Dark': 'bg-[#121215] text-white',
    'Segue Orange': 'bg-brand-700 text-[#0a0a0c]',
  };

  return (
    <AnimatedPage className="flex-1">
      <HomepageEntrance />
      {ordered.map(section => {
        if (section.id === 'home-hero') return <Fragment key={section.id}>{section.visible && heroBlock}{fixedSections}</Fragment>;
        if (section.id === 'home-cta') return section.visible && <Fragment key={section.id}>{demoBlock}</Fragment>;
        if (!section.visible || !('heading' in section)) return null;
        return (
          <section key={section.id} className={surfaces[section.background]} style={{ paddingBlock: section.padding }}>
            <div className={'mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8 ' + (section.align === 'Center' ? 'text-center' : 'text-left')}>
              {section.badge && <p className="text-xs font-semibold uppercase tracking-wider">{section.badge}</p>}
              {section.heading && <h2 className="text-3xl font-bold">{section.heading}</h2>}
              {section.body && <p className="whitespace-pre-line">{section.body}</p>}
              {section.image && <MediaImage unoptimized src={section.image.url} local={mediaSource('hero').local} alt={section.image.alt} width={1440} height={810} className="mx-auto max-h-96 w-auto rounded-2xl object-contain" />}
              {section.cta && <Link href="/demo" className="inline-flex rounded-xl btn-primary-segue px-5 py-3 font-semibold">{section.cta}</Link>}
            </div>
          </section>
        );
      })}
    </AnimatedPage>
  );
}
