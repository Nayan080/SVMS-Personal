'use client';

import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Logo } from '../Logo';
import { entrance, introAttribute } from './entranceConfig';

type Stage = 'drawing' | 'gliding' | 'revealing' | 'complete';

export function IntroSequence() {
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = useRef<(focusHeading?: boolean) => void>(() => {});
  const [stage, setStage] = useState<Stage>('drawing');
  const [landing, setLanding] = useState<DOMRect | null>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const element = dialog.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const timers: number[] = [];
    let started = false;
    let complete = false;

    function close() {
      timers.forEach(window.clearTimeout);
      root.removeAttribute(introAttribute);
      root.removeAttribute('data-entrance-gutter');
      element?.close();
    }

    function finish(focusHeading = false) {
      if (complete) return;
      complete = true;
      close();
      setStage('complete');
      if (focusHeading) document.querySelector<HTMLElement>('[data-entrance-heading]')?.focus({ preventScroll: true });
    }

    dismiss.current = finish;
    const begin = window.requestAnimationFrame(() => {
      if (!element || root.getAttribute(introAttribute) !== 'idle' || preference.matches ||
          window.location.pathname !== '/' || window.location.href.includes('#') ||
          root.getAttribute('data-motion') === 'reduce' || !document.querySelector('[data-entrance-logo-target]') ||
          window.scrollY > 0) {
        finish();
        return;
      }

      try {
        if (window.innerWidth > root.clientWidth) root.setAttribute('data-entrance-gutter', '');
        element.showModal();
        started = true;
        root.setAttribute(introAttribute, 'drawing');
        const next = (value: Stage) => {
          root.setAttribute(introAttribute, value);
          setStage(value);
        };

        timers.push(window.setTimeout(() => {
          const target = document.querySelector('[data-entrance-logo-target]');
          if (!target) return finish();
          setLanding(target.getBoundingClientRect());
          next('gliding');
        }, entrance.glideStart));
        timers.push(window.setTimeout(() => next('revealing'), entrance.heroStart));
        timers.push(window.setTimeout(() => finish(), entrance.finish));
        timers.push(window.setTimeout(() => finish(), entrance.fallback));
      } catch {
        finish();
      }
    });

    const width = window.innerWidth;
    const height = window.innerHeight;
    function onResize() {
      if (started && (Math.abs(width - window.innerWidth) > 1 || Math.abs(height - window.innerHeight) > 60)) finish();
    }

    function onPreference() {
      if (preference.matches) finish();
    }

    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', finishWithoutFocus);
    window.addEventListener('pagehide', finishWithoutFocus);
    preference.addEventListener('change', onPreference);

    function finishWithoutFocus() {
      finish();
    }

    return () => {
      window.cancelAnimationFrame(begin);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', finishWithoutFocus);
      window.removeEventListener('pagehide', finishWithoutFocus);
      preference.removeEventListener('change', onPreference);
      if (started) close();
    };
  }, []);

  if (stage === 'complete') return null;
  const drawing = stage === 'drawing';
  const timing = {
    '--entrance-mark': `${entrance.markDraw}ms`,
    '--entrance-word-delay': `${entrance.wordDelay}ms`,
    '--entrance-word-draw': `${entrance.wordDraw}ms`,
    '--entrance-fill-start': `${entrance.fillStart}ms`,
    '--entrance-fill-duration': `${entrance.fillDuration}ms`,
    '--entrance-ease': `cubic-bezier(${entrance.ease.join(',')})`,
  } as React.CSSProperties;

  return (
    <motion.dialog
      layoutRoot
      ref={dialog}
      className="home-entrance"
      aria-label="SegueVisit introduction"
      data-entrance-stage={stage}
      onCancel={(event) => { event.preventDefault(); dismiss.current(true); }}
      style={timing}
    >
      <motion.div
        className="home-entrance-background"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: drawing ? 1 : 0 }}
        transition={{ duration: entrance.overlayFade / 1000, ease: [...entrance.ease] }}
      >
        <motion.div
          className="home-entrance-glow"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 0, 1, 0.6], scale: [0.4, 0.4, 1.1, 1] }}
          transition={{ duration: entrance.glideStart / 1000, times: [0, 0.634, 0.85, 1], ease: [...entrance.ease] }}
        />
      </motion.div>
      <LayoutGroup id="seguevisit-home-entrance">
        <AnimatePresence initial={false}>
          {drawing && (
            <motion.div
              className="home-entrance-logo-source"
              layoutId="seguevisit-home-logo"
              transition={{ layout: entrance.spring }}
              key="center"
              aria-hidden="true"
            >
              <Logo entrance />
            </motion.div>
          )}
          {!drawing && landing && (
            <motion.div
              className="home-entrance-logo-destination"
              layoutId="seguevisit-home-logo"
              transition={{ layout: entrance.spring, opacity: { duration: 0 } }}
              style={{ left: landing.left, top: landing.top, width: landing.width, height: landing.height }}
              key="header"
              aria-hidden="true"
            >
              <Logo />
            </motion.div>
          )}
        </AnimatePresence>
      </LayoutGroup>
      <button type="button" className="home-entrance-skip" onClick={() => dismiss.current(true)}>
        Skip introduction
      </button>
    </motion.dialog>
  );
}
