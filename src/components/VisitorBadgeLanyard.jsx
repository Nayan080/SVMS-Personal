'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { introAttribute } from './animation/entranceConfig';
import { useCallback, useEffect, useRef, useState } from 'react';
import './Lanyard.css';

const Lanyard = dynamic(() => import('./Lanyard'), { ssr: false });

export function VisitorBadgeLanyard({ config }) {
  return config.visible ? <BadgeScene {...config} /> : null;
}

function BadgeScene({ front, back, strapColor }) {
  const scene = useRef(null);
  const drag = useRef(null);
  const position = useRef(null);
  const offset = useRef(0);
  const [enabled, setEnabled] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    const hero = document.getElementById('home-hero-title')?.closest('section');
    if (!hero || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) drag.current = null;
      setHeroVisible(entry.isIntersecting);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  const rail = useCallback(() => {
    const bounds = document.querySelector('[data-lanyard-rail]')?.getBoundingClientRect();
    const badge = scene.current?.getBoundingClientRect();
    if (!bounds || !badge) return null;
    const inset = Math.min(badge.width * 0.27, bounds.width / 2);
    const left = bounds.left + inset;
    const width = Math.max(1, bounds.width - inset * 2);
    return { left, width, center: badge.left + badge.width / 2 };
  }, []);

  const align = useCallback(() => {
    const bounds = rail();
    const item = scene.current;
    if (!bounds || !item) return;
    if (position.current !== null) {
      const baseCenter = bounds.center - offset.current;
      offset.current = bounds.left + position.current * bounds.width - baseCenter;
    }
    item.style.transform = `translate3d(${offset.current}px, 0, 0)`;
  }, [rail]);

  const moveTo = useCallback(next => {
    position.current = Math.max(0, Math.min(1, next));
    align();
  }, [align]);

  useEffect(() => {
    function move(event) {
      if (drag.current?.id !== event.pointerId) return;
      const bounds = rail();
      if (bounds) moveTo((event.clientX - drag.current.grabOffset - bounds.left) / bounds.width);
    }
    function stop(event) {
      if (drag.current?.id === event.pointerId) drag.current = null;
    }
    function blur() { drag.current = null; }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(align) : null;
    if (scene.current) observer?.observe(scene.current);
    const nav = document.querySelector('[data-lanyard-rail]');
    if (nav) observer?.observe(nav);
    align();
    window.addEventListener('resize', align);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    window.addEventListener('blur', blur);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', align);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      window.removeEventListener('blur', blur);
    };
  }, [align, moveTo, rail]);

  useEffect(() => {
    const target = scene.current;
    if (!target || !window.WebGL2RenderingContext || !window.IntersectionObserver) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let nearby = false;
    let cancelWarmup;
    const update = () => {
      cancelWarmup?.();
      cancelWarmup = undefined;
      if (motion.matches || document.documentElement.dataset.motion === 'reduce') {
        setEnabled(false);
        return;
      }
      if (!nearby || document.documentElement.hasAttribute(introAttribute)) return;
      // Keep the static badge usable while navigation and the hero finish loading.
      const timer = window.setTimeout(() => {
        if ('requestIdleCallback' in window) {
          const idle = window.requestIdleCallback(() => setEnabled(true), { timeout: 1500 });
          cancelWarmup = () => window.cancelIdleCallback(idle);
        } else {
          setEnabled(true);
        }
      }, 500);
      cancelWarmup = () => window.clearTimeout(timer);
    };
    const observer = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      update();
    }, { rootMargin: '150px' });
    const preferenceObserver = new MutationObserver(update);
    preferenceObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion', introAttribute] });
    observer.observe(target);
    motion.addEventListener('change', update);
    return () => {
      observer.disconnect();
      preferenceObserver.disconnect();
      cancelWarmup?.();
      motion.removeEventListener('change', update);
    };
  }, []);

  return (
    <div ref={scene} className="lanyard-anchor" hidden={!heroVisible}>
      <div className="lanyard-scale [&:has(canvas:not([hidden]))_.lanyard-fallback]:opacity-0">
        <button
          type="button"
          aria-label="Move lanyard horizontally. Drag the clasp or use the left and right arrow keys."
          title="Drag to move lanyard"
          className="pointer-events-auto absolute left-1/2 top-0 z-10 grid h-10 w-14 -translate-x-1/2 touch-none cursor-grab items-start justify-items-center rounded active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
          onPointerDown={event => {
            if (drag.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
            const bounds = rail();
            if (!bounds) return;
            drag.current = { id: event.pointerId, grabOffset: event.clientX - bounds.center };
          }}
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            const bounds = rail();
            if (!bounds) return;
            event.preventDefault();
            const current = (bounds.center - bounds.left) / bounds.width;
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 :
              current + (event.key === 'ArrowLeft' ? -24 : 24) / bounds.width;
            moveTo(next);
          }}
        >
          <span aria-hidden="true" className="h-2.5 w-9 rounded-b-md bg-ink-600 shadow-sm" />
        </button>
        <div className="lanyard-fallback absolute inset-x-0 top-0 flex flex-col items-center">
          <span className="h-24 w-1.5 rounded-b" style={{ backgroundColor: strapColor }} aria-hidden="true" />
          <Image unoptimized src={front.url} width={200} height={142} alt={front.alt}
            className="h-auto w-[48%] rotate-6 rounded-md shadow-lg" />
        </div>
        {enabled && heroVisible && (
          <div className="pointer-events-none absolute -inset-x-28 -bottom-24 top-0" aria-hidden="true">
            <Lanyard frontImage={front.url} backImage={back.url} orientation="landscape" size={0.32}
              strapLength={0.43} strapColor={strapColor} finish="matte"
              strapText="S PROJECTS • COMING SOON • SEGUEIT"
              gravity={0.78} damping={0.24} elasticity={0.64} breeze={0.22} />
          </div>
        )}
      </div>
    </div>
  );
}
