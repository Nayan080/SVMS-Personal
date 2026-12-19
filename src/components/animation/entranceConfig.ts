export const entrance = {
  bootTimeout: 5000,
  markDraw: 1300,
  wordDelay: 200,
  wordDraw: 1100,
  fillStart: 1150,
  fillDuration: 450,
  glideStart: 2050,
  overlayFade: 600,
  navDelay: 250,
  navDuration: 600,
  heroStart: 2390,
  heroDuration: 700,
  wordStagger: 70,
  groupStagger: 90,
  finish: 3670,
  fallback: 4500,
  ease: [0.23, 1, 0.32, 1] as const,
  spring: { type: 'spring', stiffness: 150, damping: 24, mass: 0.9 } as const,
};

export const introAttribute = 'data-home-entrance';

// Runs once in the full document, before the visible site markup is parsed.
export const introBootstrap = `
  (() => {
  const navigation = performance.getEntriesByType('navigation')[0];
  if (navigation?.type === 'reload' || navigation?.type === 'back_forward') return;
  if (location.pathname === '/' && !location.href.includes('#') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      document.documentElement.getAttribute('data-motion') !== 'reduce') {
    document.documentElement.setAttribute('${introAttribute}', 'idle');
    setTimeout(() => {
      if (document.documentElement.getAttribute('${introAttribute}') === 'idle') {
        document.documentElement.removeAttribute('${introAttribute}');
      }
    }, ${entrance.bootTimeout});
  }
  })();
`;
