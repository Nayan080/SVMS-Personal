import { mediaSource } from '@/lib/media';
import { FAQS } from './faq';
import { HOME_HERO, HERO_HEADLINE } from './home-hero';
import { PLAN_MATRIX, PLANS } from './pricing';
import { SITE } from './site';
import type { AdminState, Asset, Section, Template } from '@/types/admin';
import { defaultLanyard } from './lanyard';

export function newSection(template: Template, id: string): Section {
  return { id, template, name: template, heading: template, badge: '', body: '', cta: '', assetId: '', background: 'White', align: 'Left', padding: 32, visible: true };
}

const assets: Asset[] = [
  { id: 'growthScreenshot1', name: 'Dashboard overview and visit analytics', url: mediaSource('growthScreenshot1').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Dashboard overview and visit analytics' },
  { id: 'growthScreenshot2', name: 'Staff directory, roles, and attendance export', url: mediaSource('growthScreenshot2').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Staff directory, roles, and attendance export' },
  { id: 'growthScreenshot3', name: 'Department directory and staff counts', url: mediaSource('growthScreenshot3').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Department directory and staff counts' },
  { id: 'growthScreenshot4', name: 'Reception device system accounts', url: mediaSource('growthScreenshot4').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Reception device system accounts' },
  { id: 'growthScreenshot5', name: 'Visitor management sign-in', url: mediaSource('growthScreenshot5').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Visitor management sign-in' },
  { id: 'growthScreenshot6', name: 'Staff attendance and safety logs sign-in', url: mediaSource('growthScreenshot6').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Staff attendance and safety logs sign-in' },
  { id: 'growthScreenshot7', name: 'Staff and HR management sign-in', url: mediaSource('growthScreenshot7').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Staff and HR management sign-in' },
  { id: 'growthScreenshot8', name: 'Performance review cycle workspace', url: mediaSource('growthScreenshot8').src, category: 'Images', usage: 'Product Progress Tree', alt: 'Performance review cycle workspace' },
  { id: 'hero', name: 'hero-reception.jpg', url: mediaSource('hero').src, category: 'Images', usage: 'Hero', alt: 'Modern reception kiosk' },
  { id: 'hardware', name: 'kiosk-hardware.jpg', url: mediaSource('hardware').src, category: 'Images', usage: 'Hardware', alt: 'Reception kiosk hardware' },
  { id: 'campus', name: 'campus-atrium.jpg', url: mediaSource('campus').src, category: 'Images', usage: 'Case study', alt: 'Illustrative campus atrium' },
  { id: 'video', name: 'Walkthrough MP4', url: SITE.videoUrl, category: 'Videos', usage: 'Walkthrough', alt: 'SegueVisit walkthrough' },
  { id: 'web', name: 'Web Portal User Guide', url: SITE.webGuideUrl, category: 'PDF Guides', usage: 'Guides', alt: 'Web Portal User Guide' },
  { id: 'tablet', name: 'Tablet Reception App Guide', url: SITE.appGuideUrl, category: 'PDF Guides', usage: 'Guides', alt: 'Tablet Reception App Guide' },
  { id: 'logo', name: 'SegueV original SVG', url: '/images/seguev-logo.svg', category: 'Logos', usage: 'Brand reference', alt: 'SegueVisit' },
  { id: 'brand-light', name: 'SegueV light SVG', url: '/images/seguev-light.svg', category: 'Logos', usage: 'Header and footer', alt: 'SegueVisit' },
  { id: 'brand-dark', name: 'SegueV dark SVG', url: '/images/seguev-dark.svg', category: 'Logos', usage: 'Header and footer', alt: 'SegueVisit' }
];
const hero = { promo: false, message: '', headline: HERO_HEADLINE.flat().join(' '), ...HOME_HERO, video: mediaSource('walkthrough').src, guide: 'Web Portal User Guide' };

export const adminSeed: AdminState = {
  lanyard: defaultLanyard,
  leads: [], assets, publishedSections: [], publishedAt: '', hero,
  sections: [
    { ...newSection('Hero Banner', 'home-hero'), heading: hero.headline, body: hero.subheadline, cta: hero.primary, assetId: 'hero' },
    { ...newSection('Demo CTA Banner', 'home-cta'), heading: 'Book a Free Demo', cta: 'Book a Free Demo', background: 'Charcoal Dark', align: 'Center' }
  ],
  plans: PLANS, planMatrix: PLAN_MATRIX,
  testimonials: [{ id: 'cbtc', name: 'Kartik', company: 'CBTC College, Australia', quote: "Segue Visit replaced our manual visitor register with a digital system that's fast, secure, and easy to use. It has significantly improved the experience for both our staff and visitors.", visible: true }],
  faqs: FAQS.map(({ id, q, a }) => ({ id, q, a })),
  seo: { title: SITE.tagline + ' | ' + SITE.name, description: SITE.description, email: SITE.email, pixel: '', ga: '', emailAlert: false, autoReply: false, whatsapp: false }
};
