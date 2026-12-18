'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

type Turnstile = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    size: 'flexible';
    'response-field': false;
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => void;
  }) => string;
  remove: (id: string) => void;
};

export function LeadChallenge({ onToken }: { onToken: (token: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const turnstile = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!ready || !turnstile || !container.current || !siteKey) return;

    const id = turnstile.render(container.current, {
      sitekey: siteKey,
      size: 'flexible',
      'response-field': false,
      callback: (token) => {
        setFailed(false);
        onToken(token);
      },
      'expired-callback': () => onToken(''),
      'error-callback': () => {
        onToken('');
        setFailed(true);
      },
    });
    return () => turnstile.remove(id);
  }, [ready, onToken]);

  if (!siteKey) {
    return <p role="status">The demo request form is temporarily unavailable. Please email info@segueit.com.</p>;
  }

  return (
    <>
      <Script
        id="lead-turnstile"
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setFailed(true)}
      />
      <div ref={container} />
      {failed && <p role="status">Verification could not complete. Please try again or email info@segueit.com.</p>}
    </>
  );
}
