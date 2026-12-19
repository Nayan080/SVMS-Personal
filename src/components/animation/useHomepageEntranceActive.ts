'use client';

import { useSyncExternalStore } from 'react';
import { introAttribute } from './entranceConfig';

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [introAttribute] });
  return () => observer.disconnect();
}

function isActive() {
  return document.documentElement.hasAttribute(introAttribute);
}

export function useHomepageEntranceActive() {
  return useSyncExternalStore(subscribe, isActive, () => false);
}
