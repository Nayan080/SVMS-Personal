'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';

type Props = Omit<ImageProps, 'src' | 'onError'> & { src: string; local: string };

export function MediaImage({ src, local, alt, ...props }: Props) {
  const [failedSource, setFailedSource] = useState<string>();
  return (
    <Image
      {...props}
      alt={alt}
      src={failedSource === src ? local : src}
      onError={src === local || failedSource === src ? undefined : () => setFailedSource(src)}
    />
  );
}
