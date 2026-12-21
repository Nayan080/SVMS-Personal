import { mediaSource } from '@/lib/media';
import { FAQS } from './faq';
import { PLANS } from './pricing';
import { SITE } from './site';
import type { AdminState, Asset, Section, Template } from '@/types/admin';
import { defaultLanyard } from './lanyard';

export function newSection(template: Template, id: string): Section {
  return { id, template, name: template, heading: template, badge: '', body: '', cta: '', assetId: '', background: 'White', align: 'Left', padding: 32, visible: true };
}

const assets: Asset[] = [
  { id: 'hero', name: 'hero-reception.jpg', url: mediaSource('hero').local, category: 'Images', usage: 'Hero', alt: 'Modern reception kiosk' },
  { id: 'hardware', name: 'kiosk-hardware.jpg', url: mediaSource('hardware').local, category: 'Images', usage: 'Hardware', alt: 'Reception kiosk hardware' },
  { id: 'campus', name: 'campus-atrium.jpg', url: mediaSource('campus').local, category: 'Images', usage: 'Case study', alt: 'Illustrative campus atrium' },
  { id: 'video', name: 'Walkthrough MP4', url: SITE.videoUrl, category: 'Videos', usage: 'Walkthrough', alt: 'SegueVisit walkthrough' },
  { id: 'web', name: 'Web Portal User Guide', url: SITE.webGuideUrl, category: 'PDF Guides', usage: 'Guides', alt: 'Web Portal User Guide' },
  { id: 'tablet', name: 'Tablet Reception App Guide', url: SITE.appGuideUrl, category: 'PDF Guides', usage: 'Guides', alt: 'Tablet Reception App Guide' },
  { id: 'logo', name: 'SegueV original SVG', url: '/images/seguev-logo.svg', category: 'Logos', usage: 'Brand reference', alt: 'SegueVisit' },
  { id: 'brand-light', name: 'SegueV light SVG', url: '/images/seguev-light.svg', category: 'Logos', usage: 'Header and footer', alt: 'SegueVisit' },
  { id: 'brand-dark', name: 'SegueV dark SVG', url: '/images/seguev-dark.svg', category: 'Logos', usage: 'Header and footer', alt: 'SegueVisit' }
];
const hero = { promo: false, message: '', headline: 'Visitor & Staff Ops. Fast. Secure. Digital.', subheadline: 'Replace paper registers with secure Android tablet check-ins, instant email and in-app host approvals, QR checkout, printed photo badges, and role-based web dashboards.', primary: 'Book a Free Demo', secondary: 'Try the Kiosk Simulator', video: SITE.videoUrl, guide: 'Web Portal User Guide' };

export const adminSeed: AdminState = {
  lanyard: defaultLanyard,
  leads: [], assets, publishedSections: [], publishedAt: '', hero,
  sections: [
    { ...newSection('Hero Banner', 'home-hero'), heading: hero.headline, body: hero.subheadline, cta: hero.primary, assetId: 'hero' },
    { ...newSection('Demo CTA Banner', 'home-cta'), heading: 'Book a Free Demo', cta: 'Book a Free Demo', background: 'Charcoal Dark', align: 'Center' }
  ],
  plans: PLANS.map(plan => ({ id: plan.id, name: plan.name, price: plan.priceLabel, tagline: plan.desc, features: plan.features, featured: plan.featured, visible: true })),
  testimonials: [{ id: 'cbtc', name: 'Kartik', company: 'CBTC College, Australia', quote: "Segue Visit replaced our manual visitor register with a digital system that's fast, secure, and easy to use. It has significantly improved the experience for both our staff and visitors.", visible: true }],
  faqs: FAQS.map(({ id, q, a }) => ({ id, q, a })),
  seo: { title: SITE.name + ' | ' + SITE.tagline, description: SITE.description, india: SITE.email, australia: SITE.email, pixel: '', ga: '', emailAlert: false, autoReply: false, whatsapp: false }
};
