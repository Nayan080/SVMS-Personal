'use client';

import AnimatedContent from './AnimatedContent';

export function AnimatedPage({ children, className }) {
  return (
    <AnimatedContent
      as="main"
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
