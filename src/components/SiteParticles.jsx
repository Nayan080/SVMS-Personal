'use client';

import { useSyncExternalStore } from 'react';
import Particles from './Particles';

const motionQuery = '(prefers-reduced-motion: no-preference)';
const nightColors = ['#ffffff'];

function subscribeToMotionPreference(onChange) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function canShowParticles() {
  return window.matchMedia(motionQuery).matches && Boolean(window.WebGL2RenderingContext);
}

function subscribeToTheme(onChange) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function readTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

export function SiteParticles() {
  const showParticles = useSyncExternalStore(subscribeToMotionPreference, canShowParticles, () => false);
  const theme = useSyncExternalStore(subscribeToTheme, readTheme, () => 'light');

  if (!showParticles) return null;

  return (
    <div className="site-particles" aria-hidden="true">
      <Particles
        particleColors={theme === 'dark' ? nightColors : [getComputedStyle(document.documentElement).getPropertyValue('--brand-orange').trim(), '#1a6aff', '#5e97ff']}
        particleCount={200}
        particleSpread={10}
        speed={0.1}
        particleBaseSize={100}
        glow={0.5}
        twinkle={0.3}
        moveParticlesOnHover
        hoverEffect="parallax"
        connections
        clickBurst={false}
        intro={false}
        pixelRatio={1}
      />
    </div>
  );
}
