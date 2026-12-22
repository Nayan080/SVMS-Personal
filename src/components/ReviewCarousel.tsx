'use client';

import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
const controlClass = 'inline-flex size-11 items-center justify-center rounded-full border border-gray-200 bg-white text-ink-800 hover:bg-surface-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 aria-disabled:cursor-default aria-disabled:opacity-50';

export function ReviewCarousel({ children, snowTurf }: { children: ReactNode; snowTurf: ReactNode }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const slides = [
    { id: 'cbtc', label: 'CBTC College, Australia', content: children },
    { id: 'snow-turf', label: 'Snow Turf, India', content: snowTurf },
  ];

  return (
    <div className="min-w-0">
      <div className="overflow-x-clip">
        <div
          id="review-slides"
          className="grid auto-cols-[100%] grid-flow-col transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: 'translateX(-' + activeIndex * 100 + '%)' }}
        >
          {slides.map((slide, index) => (
            <div key={slide.id} role="group" aria-label={slide.label} aria-hidden={index !== activeIndex} inert={index !== activeIndex} className="grid min-w-0 items-center">
              {slide.content}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-center justify-center gap-3 sm:justify-end">
        <button
          type="button"
          aria-label="Previous review"
          aria-controls="review-slides"
          aria-disabled={activeIndex === 0}
          className={controlClass}
          onClick={() => setActiveIndex(index => Math.max(0, index - 1))}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p role="status" className="text-xs font-semibold text-ink-600">
          <span className="sr-only">{slides[activeIndex].label}, review </span>
          {activeIndex + 1} of {slides.length}
        </p>
        <button
          type="button"
          aria-label="Next review"
          aria-controls="review-slides"
          aria-disabled={activeIndex === slides.length - 1}
          className={controlClass}
          onClick={() => setActiveIndex(index => Math.min(slides.length - 1, index + 1))}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
