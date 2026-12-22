import { z } from 'zod';
import { backgrounds, categories, regions, statuses, templates, type AdminState } from '../types/admin.ts';

const text = z.string();
const flag = z.boolean();
const id = text.min(1);
const url = text.refine(value => /^\/(?![/\\])[^\\\s]*$|^https?:\/\/[^\s]+$|^data:image\/(png|jpeg|webp|gif|avif);base64,[a-z0-9+/=]+$/i.test(value));
const asset = z.object({ id, name: text, url, category: z.enum(categories), usage: text, alt: text });
const section = z.object({ id, template: z.enum(templates), name: text, badge: text, heading: text, body: text, cta: text, assetId: text, background: z.enum(backgrounds), align: z.enum(['Left', 'Center']), padding: z.number().int().min(0).max(96), visible: flag });
const schema = z.object({
  assets: z.array(asset),
  lanyard: z.object({ visible: flag, strapColor: text.regex(/^#[a-f0-9]{6}$/i), frontAssetId: text, backAssetId: text, frontTitle: text, frontCopy: text, backTitle: text, backCopy: text }),
  leads: z.array(z.object({ id, name: text, email: text, company: text, region: z.enum(regions), source: text, status: z.enum(statuses), notes: text, created: text })),
  sections: z.array(section),
  publishedSections: z.array(section),
  publishedAt: text,
  plans: z.array(z.object({ id: z.enum(['trial', 'staff', 'vms', 'combined']), name: text, badge: text, desc: text, priceLabel: text, features: z.array(text), featured: flag, visible: flag })),
  planMatrix: z.array(z.object({ label: text, vals: z.tuple([text, text, text, text]) })),
  testimonials: z.array(z.object({ id, name: text, company: text, quote: text, visible: flag })),
  faqs: z.array(z.object({ id, q: text, a: text, cat: z.enum(['attendance', 'tablet', 'staff', 'admin', 'superadmin', 'general']).optional() })),
  hero: z.object({ promo: flag, message: text, headline: text, subheadline: text, primary: text, secondary: text, video: text, guide: text, cardImages: z.object({ reception: id.optional(), visitor: id.optional(), staff: id.optional() }).optional() }),
  seo: z.object({ title: text, description: text, email: text, pixel: text, ga: text, emailAlert: flag, autoReply: flag, whatsapp: flag }),
});

export function validateAdminStorage(raw: string | null): Partial<AdminState> {
  try {
    const parsed: unknown = JSON.parse(raw ?? 'null');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const saved = parsed as Record<string, unknown>;
    if (Array.isArray(saved.plans)) saved.plans = saved.plans.map(plan => plan && typeof plan === 'object'
      ? { ...plan, badge: plan.badge ?? '', desc: plan.desc ?? plan.tagline, priceLabel: plan.priceLabel ?? plan.price } : plan);
    if (saved.seo && typeof saved.seo === 'object' && !Array.isArray(saved.seo)) {
      const seo = saved.seo as Record<string, unknown>;
      saved.seo = { ...seo, email: seo.email ?? seo.india ?? seo.australia };
    }
    return Object.fromEntries(Object.entries(schema.shape).flatMap(([key, validator]) => {
      const field = validator.safeParse(saved[key]);
      return field.success ? [[key, field.data]] : [];
    }));
  } catch {
    return {};
  }
}

