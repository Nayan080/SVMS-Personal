import type { PricingPlan, PlanMatrixRow } from '@/data/pricing';

export const statuses = ['New', 'Contacted', 'Scheduled', 'Converted', 'Closed'] as const;
export const regions = ['India', 'Australia', 'Unassigned'] as const;
export const categories = ['Images', 'Videos', 'PDF Guides', 'Logos'] as const;
export const templates = ['Hero Banner', 'Image + Text', 'Highlights Strip', 'Testimonial / Quote', 'Demo CTA Banner'] as const;
export const backgrounds = ['White', 'Soft Grey', 'Soft Blue', 'Charcoal Dark', 'Segue Orange'] as const;
export type Region = typeof regions[number];
export type Status = typeof statuses[number];
export type Category = typeof categories[number];
export type Template = typeof templates[number];
export interface Lead { id: string; name: string; email: string; company: string; region: Region; source: string; status: Status; notes: string; created: string; phone?: string; message?: string; address?: string; totalOffices?: number | null }
export interface Asset { id: string; name: string; url: string; category: Category; usage: string; alt: string }
export interface Section { id: string; template: Template; name: string; badge: string; heading: string; body: string; cta: string; assetId: string; background: typeof backgrounds[number]; align: 'Left' | 'Center'; padding: number; visible: boolean }
export type Plan = PricingPlan;
export interface Testimonial { id: string; name: string; company: string; quote: string; visible: boolean }
export interface Faq { id: string; q: string; a: string; cat?: import('@/data/faq').FaqItem['cat'] }
export interface LanyardSettings {
  visible: boolean;
  strapColor: string;
  frontAssetId: string;
  backAssetId: string;
  frontTitle: string;
  frontCopy: string;
  backTitle: string;
  backCopy: string;
}
export interface AdminState {
  lanyard: LanyardSettings;
  leads: Lead[]; assets: Asset[]; sections: Section[]; publishedSections: Section[]; publishedAt: string;
  plans: Plan[]; planMatrix: PlanMatrixRow[]; testimonials: Testimonial[]; faqs: Faq[];
  hero: { promo: boolean; message: string; headline: string; subheadline: string; primary: string; secondary: string; video: string; guide: string; cardImages?: Partial<Record<"reception" | "visitor" | "staff", string>> };
  seo: { title: string; description: string; email: string; pixel: string; ga: string; emailAlert: boolean; autoReply: boolean; whatsapp: boolean };
}
