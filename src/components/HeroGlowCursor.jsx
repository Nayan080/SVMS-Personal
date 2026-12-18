'use client';

import { useSyncExternalStore } from 'react';
import GlowCursor from './GlowCursor';

const cursorMediaQuery = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function subscribeToCursorPreference(onChange) {
  const media = window.matchMedia(cursorMediaQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function shouldShowCursor() {
  return window.matchMedia(cursorMediaQuery).matches;
}

export function HeroGlowCursor() {
  const showCursor = useSyncExternalStore(subscribeToCursorPreference, shouldShowCursor, () => false);

  if (!showCursor) return null;

  return (
    <GlowCursor
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      color="#3f72af"
      secondaryColor="#0891b2"
      intensity={0.7}
      quality="low"
      maxDevicePixelRatio={1}
      clickBurst={false}
      theme="light"
    />
  );
}
