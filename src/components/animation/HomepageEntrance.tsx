'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { introAttribute } from './entranceConfig';

export function HomepageEntrance() {
  const [Intro, setIntro] = useState<ComponentType | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.getAttribute(introAttribute) !== 'idle') return;
    let disposed = false;

    function dismissBoot() {
      if (root.getAttribute(introAttribute) === 'idle') root.removeAttribute(introAttribute);
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') dismissBoot();
    }

    window.addEventListener('keydown', onKey);
    void import('./IntroSequence').then(({ IntroSequence }) => {
      if (!disposed && root.getAttribute(introAttribute) === 'idle') setIntro(() => IntroSequence);
    }).catch(dismissBoot);

    return () => {
      disposed = true;
      window.removeEventListener('keydown', onKey);
      // Strict Mode re-subscribes synchronously. Real unmounts must clear the boot cover.
      queueMicrotask(() => {
        if (!document.querySelector('[data-home-intro-mount]')) dismissBoot();
      });
    };
  }, []);

  return <div data-home-intro-mount hidden={!Intro}>{Intro && <Intro />}</div>;
}
