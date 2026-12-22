import 'server-only';
import type { ZodType } from 'zod';
import { adminSeed } from '@/data/adminSeed';
import { cache } from 'react';
import { connection } from 'next/server';
import { adminConfig } from './config';
import { adminContent, publicSeo } from './content';
import { loadPublishedWorkspace } from './database';
import { resolveHeroCardImages } from '@/lib/hero-card-images';
import { FAQS, type FaqItem } from '@/data/faq';
import { defaultLanyard, lanyardFace } from '@/data/lanyard';
import { SITE } from '@/data/site';

function field<T>(snapshot: Record<string, unknown>, key: string, schema: ZodType<T>): T | undefined {
  const parsed = schema.safeParse(snapshot[key]);
  return parsed.success ? parsed.data : undefined;
}

function text(value: string | undefined, fallback: string) {
  return value?.trim() || fallback;
}

const defaultCategories = new Map(FAQS.map(item => [item.id, item.cat]));

export const getPublishedContent = cache(async () => {
  let snapshot: Record<string, unknown> = {};
  if (adminConfig()) {
    await connection();
    try {
      const raw = await loadPublishedWorkspace();
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) snapshot = raw as Record<string, unknown>;
    } catch {
      // Public visitors keep the bundled defaults when the workspace is unavailable.
    }
  }

  const heroFields = field(snapshot, 'hero', adminContent.shape.hero.partial());
  const hero = heroFields && { ...adminSeed.hero, ...heroFields };
  const sections = field(snapshot, 'sections', adminContent.shape.sections);
  const assets = field(snapshot, 'assets', adminContent.shape.assets) ?? [];
  const seo = field(snapshot, 'seo', publicSeo);
  const lanyard = { ...defaultLanyard, ...field(snapshot, 'lanyard', adminContent.shape.lanyard.partial()) };
  const faqs = field(snapshot, 'faqs', adminContent.shape.faqs)?.map((item): FaqItem => ({
    ...item, cat: item.cat ?? defaultCategories.get(item.id) ?? 'general',
  })) ?? FAQS;
  const builtIn = new Set(['home-hero', 'home-cta']);
  return {
    hero: hero && {
      headline: hero.headline, subheadline: hero.subheadline, primary: hero.primary,
      secondary: hero.secondary, promo: hero.promo, message: hero.message,
    },
    heroImages: hero ? resolveHeroCardImages({ hero, assets }) : {},
    faqs,
    plans: field(snapshot, 'plans', adminContent.shape.plans),
    planMatrix: field(snapshot, 'planMatrix', adminContent.shape.planMatrix),
    testimonials: field(snapshot, 'testimonials', adminContent.shape.testimonials),
    sections: sections?.map(({ id, visible, badge, heading, body, cta, background, align, padding, assetId }) => ({
      id, visible, badge, heading, body, cta, background, align, padding,
      image: builtIn.has(id) ? undefined : assets.find(asset => asset.id === assetId && asset.category === 'Images'),
    })).map(({ image, ...section }) => ({ ...section, image: image && { url: image.url, alt: image.alt } })),
    lanyard: {
      visible: lanyard.visible, strapColor: lanyard.strapColor,
      front: lanyardFace(lanyard, assets, 'front'), back: lanyardFace(lanyard, assets, 'back'),
    },
    seo: {
      title: text(seo?.title, SITE.tagline + ' | ' + SITE.name),
      description: text(seo?.description, SITE.description),
      email: text(seo?.email, SITE.email),
    },
  };
});
