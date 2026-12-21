import type { HTMLAttributes } from 'react';

type SkeletonProps = HTMLAttributes<HTMLDivElement> & { label?: string };

export function Skeleton({ label, className = '', ...props }: SkeletonProps) {
  return (
    <div
      {...props}
      aria-hidden={label ? undefined : true}
      aria-busy={label ? true : undefined}
      aria-label={label}
      role={label ? 'status' : undefined}
      className={`svms-skeleton ${className}`}
    />
  );
}
