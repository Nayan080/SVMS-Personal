import type { AdminState } from '../types/admin.ts';

export const heroCardSlots = ['reception', 'visitor', 'staff'] as const;
export type HeroCardSlot = typeof heroCardSlots[number];

export type HeroCardImages = Partial<Record<HeroCardSlot, { src: string; alt: string }>>;

export function resolveHeroCardImages({ hero, assets }: Pick<AdminState, 'hero' | 'assets'>): HeroCardImages {
  const images: HeroCardImages = {};
  for (const slot of heroCardSlots) {
    const id = hero.cardImages?.[slot];
    const asset = id && assets.find(asset => asset.id === id && asset.category === 'Images');
    if (asset) images[slot] = { src: asset.url, alt: asset.alt };
  }
  return images;
}
