import { AnimatedPage } from '@/components/AnimatedPage';
import type { Metadata } from 'next';
import { ArrowDown, ArrowUpRight, FileText, ShieldCheck } from 'lucide-react';
import { FaqExplorer } from '@/components/FaqExplorer';
import { RBAC_ROWS } from '@/data/content';
import { getPublishedContent } from '@/lib/admin/published-content';
import { SITE } from '@/data/site';

export const metadata: Metadata = {
  title: 'FAQ & User Guides',
  description:
    'Search frequently asked questions on SegueVisit visitor check-in, staff attendance, roles, and download official Web Portal and App user guides.',
  alternates: { canonical: '/faq' },
};

const DOC_CARDS = [
  {
    num: '01',
    role: 'Super Admin & Admin',
    desc: 'Configure Organisation Profile, time zone, working hours, 4-digit kiosk Settings Code, departments, visit reasons, bulk CSV/XLS uploads, and Excel exports.',
  },
  {
    num: '02',
    role: 'Staff & Hosts',
    desc: 'Receive email and in-app notifications for arriving guests, accept or reject pending visits with an optional note (up to 500 characters), and track attendance.',
  },
  {
    num: '03',
    role: 'Reception System Account',
    desc: 'Operate the Android tablet kiosk in Visitor or Staff mode (one login per device), capture visitor photos, scan QR passes, and print badges on Brother QL-810W.',
  },
];

export default async function FaqPage() {
  const { faqs } = await getPublishedContent();
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <AnimatedPage className="flex-1 bg-surface-50 pt-28 pb-16 sm:pt-32 sm:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Help Center</p>
          <h1 className="text-4xl sm:text-5xl font-bold text-ink-950">Frequently asked questions &amp; user guides</h1>
          <p className="text-base text-ink-600">
            Browse all {faqs.length} answers covering Staff Attendance, the Tablet-Reception App, and portal permissions, or jump directly to the downloadable PDF manuals.
          </p>
          <div className="pt-2">
            <a
              href="#guides"
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-5 py-2.5 text-xs font-semibold text-ink-900 hover:bg-surface-100 transition-colors"
            >
              View User Guides <ArrowDown className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <FaqExplorer faqs={faqs} />

        {/* Guides & Role Docs */}
        <section id="guides" data-reveal="rise" className="pt-8 scroll-mt-24 space-y-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Documentation</p>
            <h2 className="text-3xl font-bold text-ink-950">Official user guides &amp; role documentation</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <a
              href={SITE.webGuideUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="group rounded-3xl bg-white border border-gray-200 p-6 flex items-start justify-between gap-4 hover:border-brand-200 hover:shadow-md transition-all"
            >
              <div className="flex items-start gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <FileText className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-ink-950 group-hover:text-brand-700 transition-colors">
                    Web Portal User Guide
                  </h3>
                  <p className="text-xs text-ink-600 mt-1">
                    Dashboard KPIs, staff &amp; department setup, bulk uploads, roles, and All Visits exports.
                  </p>
                  <p className="text-[11px] font-medium text-ink-500 mt-2">PDF · 29 pages · March 2026</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-ink-400 group-hover:text-brand-600 shrink-0 mt-1" />
            </a>

            <a
              href={SITE.appGuideUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="group rounded-3xl bg-white border border-gray-200 p-6 flex items-start justify-between gap-4 hover:border-trust-500/40 hover:shadow-md transition-all"
            >
              <div className="flex items-start gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-trust-50 text-trust-600">
                  <FileText className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-ink-950 group-hover:text-trust-600 transition-colors">
                    Tablet / Reception App Guide
                  </h3>
                  <p className="text-xs text-ink-600 mt-1">
                    System Account login, visitor check-in/out, Brother QL-810W IP setup, and staff QR attendance.
                  </p>
                  <p className="text-[11px] font-medium text-ink-500 mt-2">PDF · 26 pages · March 2026</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-ink-400 group-hover:text-trust-600 shrink-0 mt-1" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {DOC_CARDS.map((card) => (
              <div key={card.num} className="rounded-2xl bg-white border border-gray-200 p-6 space-y-2">
                <span className="font-display text-sm font-bold text-brand-600">{card.num}</span>
                <h3 className="text-base font-bold text-ink-950">{card.role}</h3>
                <p className="text-xs text-ink-600 leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>

          <div className="rounded-3xl bg-white border border-gray-200 overflow-hidden shadow-sm">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-brand-600" />
              <h3 className="text-base font-bold text-ink-950">Role-based access control (RBAC) summary</h3>
            </div>
            <p className="px-6 pt-2 text-xs text-ink-600 sm:hidden">Scroll horizontally to see all roles.</p>
            <div tabIndex={0} role="region" aria-label="Role-based access control permissions table" className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-100 text-ink-800">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Capability</th>
                    <th className="px-3 py-3 font-semibold">Root</th>
                    <th className="px-3 py-3 font-semibold">Super Admin</th>
                    <th className="px-3 py-3 font-semibold">Admin</th>
                    <th className="px-3 py-3 font-semibold">Staff</th>
                    <th className="px-3 py-3 font-semibold">System</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {RBAC_ROWS.map((row) => (
                    <tr key={row.cap}>
                      <td className="px-5 py-3 font-medium text-ink-950">{row.cap}</td>
                      <td className="px-3 py-3 text-ink-600">{row.root}</td>
                      <td className="px-3 py-3 text-ink-600">{row.sa}</td>
                      <td className="px-3 py-3 text-ink-600">{row.adm}</td>
                      <td className="px-3 py-3 text-ink-600">{row.stf}</td>
                      <td className="px-3 py-3 text-ink-600">{row.sys}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-6 py-3 text-[11px] text-ink-500 bg-surface-50 border-t border-gray-100">
              *Admins can manage Staff, Departments, and Visit Reasons within their scope, but cannot edit Organisation Profile, change roles, or manage System Accounts. Each organization allows at most one Super Admin.
            </p>
          </div>
        </section>
      </div>
    </AnimatedPage>
  );
}
