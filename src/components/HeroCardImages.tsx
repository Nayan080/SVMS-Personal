'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { mediaSource } from '@/lib/media';
import { type HeroCardImages, type HeroCardSlot } from '@/lib/hero-card-images';
import { MediaImage } from './MediaImage';

const defaults = {
  reception: { asset: 'hero', alt: 'Tablet visitor check-in kiosk on a stand in a modern office reception' },
  visitor: { asset: 'hardware', alt: 'Visitor check-in and badge printing equipment' },
  staff: { asset: 'campus', alt: 'Illustrative workplace reception atrium' },
} as const;

const Images = createContext<HeroCardImages>({});

export function HeroCardImagesProvider({ children, images }: { children: ReactNode; images: HeroCardImages }) {
  return <Images.Provider value={images}>{children}</Images.Provider>;
}

export function HeroCardImage({ slot }: { slot: HeroCardSlot }) {
  const selected = useContext(Images)[slot];
  const fallback = defaults[slot];
  const source = mediaSource(fallback.asset);

  return (
    <MediaImage
      src={selected?.src ?? source.src}
      local={source.local}
      alt={selected ? selected.alt : fallback.alt}
      width={1440}
      height={810}
      preload={slot === 'reception'}
      unoptimized={!!selected}
      sizes="(min-width: 1280px) 510px, (min-width: 1024px) 42vw, (min-width: 768px) 650px, 85vw"
    />
  );
}
