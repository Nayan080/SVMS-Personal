import { z } from 'zod';
import { backgrounds, categories, templates } from '../../types/admin.ts';

const text = z.string().max(8000);
const id = z.string().min(1).max(128);
const flag = z.boolean();
const assetUrl = z.string().max(2048).refine(value => {
  if (/^\/(?![/\\])[^\\\s]*$/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
});

export const adminContent = z.strictObject({
  assets: z.array(z.strictObject({ id, name: text, url: assetUrl, category: z.enum(categories), usage: text, alt: text })).max(150),
  sections: z.array(z.strictObject({
    id, template: z.enum(templates), name: text, badge: text, heading: text, body: text, cta: text,
    assetId: text, background: z.enum(backgrounds), align: z.enum(['Left', 'Center']), padding: z.number().int().min(0).max(96), visible: flag,
  })).max(100),
  plans: z.array(z.strictObject({ id: z.enum(['trial', 'staff', 'vms', 'combined']), name: text, badge: text, desc: text, priceLabel: text, features: z.array(text).max(50), visible: flag, featured: flag })).max(25),
  planMatrix: z.array(z.strictObject({ label: text, vals: z.tuple([text, text, text, text]).readonly() })).max(100),
  testimonials: z.array(z.strictObject({ id, name: text, company: text, quote: text, visible: flag })).max(150),
  faqs: z.array(z.strictObject({ id, q: text, a: text, cat: z.enum(['attendance', 'tablet', 'staff', 'admin', 'superadmin', 'general']).optional() })).max(150),
  hero: z.strictObject({ promo: flag, message: text, headline: text, subheadline: text, primary: text, secondary: text, video: assetUrl.or(z.literal('')), guide: text, cardImages: z.strictObject({ reception: id.optional(), visitor: id.optional(), staff: id.optional() }).optional() }),
  seo: z.strictObject({ title: text, description: text, email: text.email(), pixel: text, ga: text, emailAlert: flag, autoReply: flag, whatsapp: flag }),
  lanyard: z.strictObject({
    visible: flag, strapColor: z.string().regex(/^#[\da-f]{6}$/i), frontAssetId: text, backAssetId: text,
    frontTitle: text, frontCopy: text, backTitle: text, backCopy: text,
  }),
});

export const publicSeo = adminContent.shape.seo.pick({ title: true, description: true, email: true }).strip().partial();

export type AdminContent = z.infer<typeof adminContent>;

export function sharedContent({ assets, sections, plans, planMatrix, testimonials, faqs, hero, seo, lanyard }: AdminContent): AdminContent {
  return { assets, sections, plans, planMatrix, testimonials, faqs, hero, seo, lanyard };
}

const revision = z.number().int().min(0).max(2147483646);
export const workspaceMutation = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('save'), revision, content: adminContent }),
  z.strictObject({ action: z.literal('publish'), revision }),
  z.strictObject({ action: z.literal('restore'), revision }),
]);

export type WorkspaceMutation = z.infer<typeof workspaceMutation>;
export type Workspace = { revision: number; draft: AdminContent; published: AdminContent | null; published_at: string | null; role: 'editor' | 'publisher' };
