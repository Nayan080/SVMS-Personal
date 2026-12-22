'use client';

import { Children, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import './CardSwap.css';

type CardSwapProps = {
  children: ReactNode;
  theme?: 'dark';
  width?: string;
  height?: string;
  cardDistance?: number;
  verticalDistance?: number;
  skewAmount?: number;
  delay?: number;
  autoplay?: boolean;
  pauseOnHover?: boolean;
  draggable?: boolean;
};

export function Card({ children }: { children: ReactNode }) {
  return <article className="card-swap-card">{children}</article>;
}

export default function CardSwap({
  children, theme = 'dark', width = '100%', height = 'clamp(22rem, 62vw, 29rem)',
  cardDistance = 18, verticalDistance = 15, skewAmount = 4, delay = 4000,
  autoplay = true, pauseOnHover = true, draggable = true,
}: CardSwapProps) {
  const cards = Children.toArray(children);
  const count = cards.length;
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(true);
  const dragStart = useRef<number | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (count < 2 || !autoplay || reducedMotion || focused || (pauseOnHover && hovered) || dragOffset !== null) return;
    const timer = window.setTimeout(() => setActive(index => (index + 1) % count), delay);
    return () => window.clearTimeout(timer);
  }, [active, autoplay, count, delay, dragOffset, focused, hovered, pauseOnHover, reducedMotion]);

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const start = dragStart.current;
    dragStart.current = null;
    setDragOffset(null);
    if (start === null || event.type !== 'pointerup') return;
    const distance = event.clientX - start;
    if (Math.abs(distance) < 48) return;
    setActive(index => (index + (distance < 0 ? 1 : count - 1)) % count);
  }

  const deckStyle = {
    '--deck-width': width,
    '--deck-height': height,
    '--deck-gap-x': cardDistance + 'px',
    '--deck-gap-y': verticalDistance + 'px',
    '--deck-skew': skewAmount + 'deg',
    '--deck-depth': Math.max(0, count - 1),
  } as CSSProperties;

  return (
    <section aria-label="SegueVisit product preview" className="card-swap" data-theme-card={theme} style={deckStyle}
      tabIndex={count > 1 ? 0 : undefined}
      aria-describedby={count > 1 ? 'hero-deck-instructions' : undefined}
      onKeyDown={event => {
        if (count < 2 || event.target !== event.currentTarget) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        setActive(index => (index + (event.key === 'ArrowRight' ? 1 : count - 1)) % count);
      }}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    >
      {count > 1 && (
        <p id="hero-deck-instructions" className="sr-only">
          Use the left and right arrow keys to browse product cards.
        </p>
      )}
      <div className="card-swap-stage">
        {cards.map((card, index) => {
          const depth = (index - active + count) % count;
          const front = depth === 0;
          return (
            <div key={index} className="card-swap-slot" data-front={front}
              data-dragging={front && dragOffset !== null}
              aria-hidden={!front} inert={!front}
              style={{ '--depth': depth, '--drag-x': (front ? dragOffset ?? 0 : 0) + 'px', zIndex: count - depth } as CSSProperties}
              onPointerDown={event => {
                if (!front || !draggable || count < 2 || !event.isPrimary || event.button !== 0) return;
                dragStart.current = event.clientX;
                setDragOffset(0);
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={event => {
                if (dragStart.current === null) return;
                const offset = event.clientX - dragStart.current;
                setDragOffset(Math.max(-24, Math.min(24, offset)));
              }}
              onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
            >
              {card}
            </div>
          );
        })}
      </div>
    </section>
  );
}
