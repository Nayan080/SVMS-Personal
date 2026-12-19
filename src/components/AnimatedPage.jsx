'use client';

import AnimatedContent from './AnimatedContent';
import { useHomepageEntranceActive } from './animation/useHomepageEntranceActive';

export function AnimatedPage({ children, className }) {
  const entranceActive = useHomepageEntranceActive();

  return (
    <AnimatedContent
      as="main"
      enabled={!entranceActive}
      className={className}
      data-animated-content="page"
      trigger="scroll"
      once={false}
      distance={12}
      duration={0.55}
      initialOpacity={0.94}
    >
      {children}
    </AnimatedContent>
  );
}
