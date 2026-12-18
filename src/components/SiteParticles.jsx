'use client';

import { useSyncExternalStore } from 'react';
import Particles from './Particles';

const motionQuery = '(prefers-reduced-motion: no-preference)';
const colors = ['#3f72af', '#0891b2', '#7eb4e8'];

function subscribeToMotionPreference(onChange) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function canShowParticles() {
  return window.matchMedia(motionQuery).matches && Boolean(window.WebGL2RenderingContext);
}

export function SiteParticles() {
  const showParticles = useSyncExternalStore(subscribeToMotionPreference, canShowParticles, () => false);

  if (!showParticles) return null;

  return (
    <div className="site-particles" aria-hidden="true">
      <Particles
        particleColors={colors}
        particleCount={180}
        particleSpread={12}
        particleBaseSize={3}
        sizeRandomness={0}
        speed={0.08}
        glow={0.25}
        twinkle={0.16}
        hoverEffect="parallax"
        particleHoverFactor={0.35}
        connections
        connectionDistance={90}
        clickBurst={false}
        intro={false}
        pixelRatio={1}
      />
    </div>
  );
}
