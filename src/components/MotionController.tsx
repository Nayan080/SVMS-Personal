'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return (
    document.documentElement.getAttribute('data-motion') === 'reduce' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function MotionController() {
  const pathname = usePathname();

  useEffect(() => {
    const updateHeaderScroll = () => {
      const header = document.getElementById('site-header');
      if (!header) return;
      if (window.scrollY > 4) header.setAttribute('data-scrolled', 'true');
      else header.removeAttribute('data-scrolled');
    };

    updateHeaderScroll();
    window.addEventListener('scroll', updateHeaderScroll, { passive: true });

    const reduced = prefersReducedMotion();
    const revealNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    let observer: IntersectionObserver | null = null;

    if (reduced || typeof IntersectionObserver === 'undefined') {
      revealNodes.forEach((el) => el.setAttribute('data-revealed', 'true'));
    } else {
      document.documentElement.classList.add('motion-ready');
      const pending: HTMLElement[] = [];
      revealNodes.forEach((el) => {
        const delay = el.getAttribute('data-delay');
        if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`);
        if (el.getBoundingClientRect().top < window.innerHeight * 0.94) {
          el.setAttribute('data-revealed', 'true');
        } else {
          pending.push(el);
        }
      });

      if (pending.length > 0) {
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.setAttribute('data-revealed', 'true');
                observer?.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
        );
        pending.forEach((el) => observer?.observe(el));
      }
    }

    const cleanups: Array<() => void> = [];
    const finePointer = !reduced && window.matchMedia('(pointer: fine)').matches;

    if (finePointer) {
      document.querySelectorAll<HTMLElement>('.tilt-console').forEach((card) => {
        let rafId = 0;
        let tx = 0;
        let ty = 0;
        let cx = 0;
        let cy = 0;

        const step = () => {
          cx += (tx - cx) * 0.14;
          cy += (ty - cy) * 0.14;
          if (Math.abs(tx - cx) < 0.02 && Math.abs(ty - cy) < 0.02 && tx === 0 && ty === 0) {
            card.style.transform = '';
            rafId = 0;
            return;
          }
          card.style.transform = `perspective(1100px) rotateX(${cx.toFixed(2)}deg) rotateY(${cy.toFixed(2)}deg)`;
          rafId = window.requestAnimationFrame(step);
        };

        const onMove = (e: PointerEvent) => {
          const rect = card.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width;
          const py = (e.clientY - rect.top) / rect.height;
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          ty = (px - 0.5) * 6.5;
          tx = (0.5 - py) * 5.5;
          if (!rafId) rafId = window.requestAnimationFrame(step);
        };

        const onLeave = () => {
          tx = 0;
          ty = 0;
          if (!rafId) rafId = window.requestAnimationFrame(step);
        };

        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerleave', onLeave);
        cleanups.push(() => {
          if (rafId) window.cancelAnimationFrame(rafId);
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', onLeave);
          card.style.transform = '';
        });
      });

      const onSpecularMove = (e: PointerEvent) => {
        if (!(e.target instanceof Element)) return;
        const card = e.target.closest<HTMLElement>('.specular-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
        card.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
      };

      document.addEventListener('pointermove', onSpecularMove, { passive: true });
      cleanups.push(() => document.removeEventListener('pointermove', onSpecularMove));
    }

    return () => {
      window.removeEventListener('scroll', updateHeaderScroll);
      observer?.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, [pathname]);

  return null;
}
