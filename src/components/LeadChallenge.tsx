'use client';

import { useEffect, useRef, useState } from 'react';

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
const scriptUrl = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type Turnstile = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    size: 'flexible';
    'response-field': false;
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => void;
    'timeout-callback': () => void;
  }) => string;
  remove: (id: string) => void;
};

function getTurnstile() {
  return (window as Window & { turnstile?: Turnstile }).turnstile;
}

let loading: Promise<Turnstile> | undefined;

function loadTurnstile(): Promise<Turnstile> {
  const available = getTurnstile();
  if (available) return Promise.resolve(available);
  if (!loading) {
    loading = new Promise<Turnstile>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = scriptUrl;
      script.async = true;
      function fail() {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error('Turnstile failed to load'));
      }
      const timeout = window.setTimeout(fail, 12000);
      script.onerror = fail;
      script.onload = () => {
        const turnstile = getTurnstile();
        if (!turnstile) { fail(); return; }
        window.clearTimeout(timeout);
        resolve(turnstile);
      };
      document.head.append(script);
    }).finally(() => { loading = undefined; });
  }
  return loading;
}

const messages = {
  loading: 'Loading security verification…',
  pending: 'Complete the security verification before submitting your request.',
  verified: 'Security verification complete.',
  failed: 'Security verification could not complete. Retry verification or use the email link below.',
};

export function LeadChallenge({ id, onToken }: { id: string; onToken: (token: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<keyof typeof messages>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = container.current;
    if (!element || !siteKey) return;
    const key = siteKey;
    let disposed = false;
    let remove: (() => void) | undefined;
    function fail() {
      if (disposed) return;
      onToken('');
      setStatus('failed');
    }
    void loadTurnstile().then(turnstile => {
      if (disposed) return;
      setStatus('pending');
      const widget = turnstile.render(element, {
        sitekey: key,
        size: 'flexible',
        'response-field': false,
        callback(token) {
          if (disposed) return;
          onToken(token);
          setStatus('verified');
        },
        'expired-callback': fail,
        'error-callback': fail,
        'timeout-callback': fail,
      });
      remove = () => turnstile.remove(widget);
    }).catch(fail);
    return () => {
      disposed = true;
      remove?.();
    };
  }, [attempt, onToken]);

  return (
    <div className="space-y-2">
      {siteKey && <div ref={container} />}
      <p id={id} role="status" className="text-xs text-ink-600">
        {siteKey ? messages[status] : 'Online verification is unavailable. Use the email link below to request a demo.'}
      </p>
      {siteKey && (status === 'pending' || status === 'failed') && (
        <button type="button" className="text-sm underline" onClick={() => {
          onToken('');
          setStatus('loading');
          setAttempt(value => value + 1);
        }}>Retry verification</button>
      )}
    </div>
  );
}
