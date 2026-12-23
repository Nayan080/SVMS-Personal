import Link from 'next/link';
import { Instagram, Linkedin, Mail, Phone, Smartphone } from 'lucide-react';
import { Logo } from './Logo';
import { SITE } from '@/data/site';

export function Footer({ email = SITE.email }: { email?: string }) {
  return (
    <footer className="mt-auto segue-footer">
      <div className="segue-footer-border" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-20 sm:pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">
              <Logo />
            </Link>
            <p className="text-sm text-ink-600 leading-relaxed max-w-sm">
              Cloud-powered Staff and Visitor Management System by SegueIT. Replace manual logbooks with tablet check-ins, QR checkout, and role-based web dashboards.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={SITE.linkedinUrl}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="SegueIT on LinkedIn"
                className="inline-flex h-11 w-11 items-center sm:h-9 sm:w-9 justify-center rounded-full bg-white border border-brand-100 text-ink-800 hover:text-brand-500 hover:border-brand-500 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href={SITE.instagramUrl}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="SegueIT on Instagram"
                className="inline-flex h-11 w-11 items-center sm:h-9 sm:w-9 justify-center rounded-full bg-white border border-brand-100 text-ink-800 hover:text-brand-500 hover:border-brand-500 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={SITE.playStoreUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-brand-100 px-3.5 py-1.5 text-xs font-semibold text-ink-800 hover:text-brand-500 hover:border-brand-500 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5" /> Android App
              </a>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-800">Product</h3>
            <ul className="space-y-2.5 text-sm text-ink-600">
              <li><Link href="/#how-it-works" className="hover:text-brand-500 transition-colors">How It Works</Link></li>
              <li><Link href="/#benefits" className="hover:text-brand-500 transition-colors">Business Benefits</Link></li>
              <li><Link href="/pricing" className="hover:text-brand-500 transition-colors">Pricing</Link></li>
              <li><Link href="/faq" className="hover:text-brand-500 transition-colors">FAQ</Link></li>
              <li><Link href="/faq#guides" className="hover:text-brand-500 transition-colors">User Guides</Link></li>
              <li><Link href="/demo" className="hover:text-brand-500 transition-colors">Book a Demo</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-800">Contact</h3>
            <ul className="space-y-2.5 text-sm text-ink-600">
              {SITE.phones.map((p) => (
                <li key={p.href}>
                  <a href={p.href} className="inline-flex items-center gap-2 hover:text-brand-500 transition-colors">
                    <Phone className="w-3.5 h-3.5 text-brand-500" />
                    {p.label}
                  </a>
                </li>
              ))}
              <li className="pt-1">
                <a href={`mailto:${email}`} className="inline-flex items-center gap-2 hover:text-brand-500 transition-colors">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-brand-500" />
                  <span className="[overflow-wrap:anywhere]">{email}</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-4">
            {SITE.addresses.map((a) => (
              <div key={a.region}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink-800 mb-1">{a.region}</h3>
                <p className="text-xs text-ink-500 leading-relaxed">{a.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-brand-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-500">
          <div>
            <p>&copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span> SegueIT. All rights reserved.</p>
            <p>SegueVisit is a SegueIT product.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-trust-500 transition-colors">Privacy Policy</Link>
            <span aria-hidden="true">&middot;</span>
            <Link href="/terms-and-conditions" className="hover:text-trust-500 transition-colors">Terms &amp; Conditions</Link>
            <span aria-hidden="true">&middot;</span>
            <a href={SITE.parentUrl} target="_blank" rel="noreferrer noopener" className="hover:text-trust-500 transition-colors">segueit.com</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
