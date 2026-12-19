'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { adminStorageEvent, adminStorageKey, defaultLanyard, lanyardFace } from '@/data/lanyard';

const Lanyard = dynamic(() => import('./Lanyard'), { ssr: false });

export function VisitorBadgeLanyard() {
  const [workspace, setWorkspace] = useState({ settings: defaultLanyard, assets: [] });
  useEffect(() => {
    function read() {
      try {
        const saved = JSON.parse(localStorage.getItem(adminStorageKey) ?? '{}');
        setWorkspace({ settings: { ...defaultLanyard, ...saved.lanyard }, assets: saved.assets ?? [] });
      } catch {
        setWorkspace({ settings: defaultLanyard, assets: [] });
      }
    }
    read();
    window.addEventListener('storage', read);
    window.addEventListener(adminStorageEvent, read);
    return () => {
      window.removeEventListener('storage', read);
      window.removeEventListener(adminStorageEvent, read);
    };
  }, []);
  if (!workspace.settings.visible) return null;
  return <BadgeScene {...workspace} />;
}

function BadgeScene({ settings, assets }) {
  const front = lanyardFace(settings, assets, 'front');
  const back = lanyardFace(settings, assets, 'back');
  const strapColor = settings.strapColor;
  const scene = useRef(null);
  const drag = useRef(null);
  const [position, setPosition] = useState(null);
  const [offset, setOffset] = useState(0);
  const [enabled, setEnabled] = useState(false);

  function rail() {
    const bounds = document.querySelector('#site-header > div')?.getBoundingClientRect();
    const badge = scene.current?.getBoundingClientRect();
    if (!bounds || !badge) return null;
    const inset = Math.min(badge.width * 0.27, bounds.width / 2);
    const left = bounds.left + inset;
    const width = Math.max(1, bounds.width - inset * 2);
    return { left, width, center: badge.left + badge.width / 2 };
  }

  useEffect(() => {
    if (position === null) return;
    function align() {
      const bounds = rail();
      if (!bounds) return;
      // offsetLeft is unaffected by the visual translation.
      const item = scene.current;
      const parent = item.offsetParent;
      if (!parent) return;
      const baseCenter = parent.getBoundingClientRect().left + item.offsetLeft + item.offsetWidth / 2;
      setOffset(bounds.left + position * bounds.width - baseCenter);
    }
    align();
    const observer = new ResizeObserver(align);
    observer.observe(scene.current);
    const nav = document.getElementById('site-header');
    if (nav) observer.observe(nav);
    window.addEventListener('resize', align);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', align);
    };
  }, [position]);

  useEffect(() => {
    const target = scene.current;
    if (!target || !window.WebGL2RenderingContext || !window.IntersectionObserver) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let nearby = false;
    const update = () => setEnabled(nearby && !motion.matches &&
      document.documentElement.dataset.motion !== 'reduce');
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        nearby = true;
        update();
        observer.disconnect();
      }
    }, { rootMargin: '150px' });
    const preferenceObserver = new MutationObserver(update);
    preferenceObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    observer.observe(target);
    motion.addEventListener('change', update);
    return () => {
      observer.disconnect();
      preferenceObserver.disconnect();
      motion.removeEventListener('change', update);
    };
  }, []);

  return (
    <div
      ref={scene}
      style={{ translate: `${offset}px 0` }}
      className="pointer-events-none absolute right-1 top-1 z-20 h-[160px] w-[174px] sm:right-3 sm:h-[216px] sm:w-[240px] lg:-top-12 lg:right-3 lg:h-[270px] lg:w-[290px] xl:-top-16 xl:right-8 xl:h-[308px] xl:w-[330px] [&:has(canvas)_.lanyard-fallback]:opacity-0"
    >
      <button
        type="button"
        aria-label="Move lanyard horizontally. Drag the clasp or use the left and right arrow keys."
        title="Drag to move lanyard"
        className="pointer-events-auto absolute left-1/2 top-0 z-10 grid h-6 w-10 -translate-x-1/2 -translate-y-1/3 touch-none cursor-grab place-items-center rounded active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          const bounds = rail();
          if (!bounds) return;
          drag.current = { id: event.pointerId, grabOffset: event.clientX - bounds.center };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (drag.current?.id !== event.pointerId) return;
          const bounds = rail();
          if (bounds) setPosition(Math.max(0, Math.min(1,
            (event.clientX - drag.current.grabOffset - bounds.left) / bounds.width)));
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          const bounds = rail();
          if (!bounds) return;
          event.preventDefault();
          const current = (bounds.center - bounds.left) / bounds.width;
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 :
            current + (event.key === 'ArrowLeft' ? -24 : 24) / bounds.width;
          setPosition(Math.max(0, Math.min(1, next)));
        }}
      >
        <span aria-hidden="true" className="h-2 w-7 rounded-b-md bg-ink-600 shadow-sm sm:w-9" />
      </button>
      <div className="lanyard-fallback absolute inset-x-0 top-0 flex flex-col items-center">
        <span className="h-11 w-1.5 rounded-b sm:h-14 lg:h-20 xl:h-24" style={{ backgroundColor: strapColor }} aria-hidden="true" />
        <Image unoptimized src={front.url} width={200} height={142} alt={front.alt}
          className="h-auto w-[48%] rotate-6 rounded-md shadow-lg" />
      </div>
      {enabled && (
        <div className="pointer-events-auto absolute -inset-x-10 -bottom-20 top-0 sm:-inset-x-20 lg:-inset-x-28 lg:-bottom-24" aria-hidden="true">
          <Lanyard frontImage={front.url} backImage={back.url} orientation="landscape" size={0.32}
            strapLength={0.43} strapColor={strapColor} finish="matte"
            gravity={0.78} damping={0.24} elasticity={0.64} breeze={0.22} />
        </div>
      )}
    </div>
  );
}
