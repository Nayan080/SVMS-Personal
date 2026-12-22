'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage, ChatStatus } from '@/lib/ai/contract';

const endpoint = '/api/ai/chat';
const fallback = 'Unable to get a response. Please try again.';
const defaultLimits = { maxMessageLength: 2000, maxHistory: 12, maxBodyBytes: 32768 };

export function truncateHistoryMessage(content: string, maxLength: number): string {
  // The server still enforces a UTF-16 length limit. Stop at a whole code point.
  let end = 0;
  for (const point of content) {
    if (end + point.length > maxLength) break;
    end += point.length;
  }
  return content.slice(0, end);
}

export function useAIChat() {
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<ChatStatus | 'checking'>('checking');
  const [limits, setLimits] = useState(defaultLimits);
  const active = useRef<AbortController | null>(null);
  const health = useRef<AbortController | null>(null);

  useEffect(() => () => {
    active.current?.abort();
    health.current?.abort();
  }, []);

  useEffect(() => {
    if (status !== 'online') return;
    const expiry = window.setTimeout(() => setStatus('ready'), 60_000);
    return () => window.clearTimeout(expiry);
  }, [status]);

  const refreshStatus = useCallback(async () => {
    health.current?.abort();
    const controller = new AbortController();
    health.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error();
      const { status, maxMessageLength, maxHistory, maxBodyBytes } = await response.json();
      if (health.current !== controller) return;
      if (!['unavailable', 'ready', 'online'].includes(status) ||
          ![maxMessageLength, maxHistory, maxBodyBytes].every(value => Number.isSafeInteger(value) && value > 0)) {
        throw new Error();
      }
      setStatus(status);
      setLimits({ maxMessageLength, maxHistory, maxBodyBytes });
    } catch {
      if (health.current === controller) setStatus('unavailable');
    } finally {
      window.clearTimeout(timeout);
    }
  }, []);

  function stop() {
    if (!active.current) return;
    active.current.abort();
    active.current = null;
    setBusy(false);
    setNotice('Response stopped.');
  }

  function reset() {
    stop();
    setHistory([]);
    setQuestion('');
    setAnswer('');
    setNotice('');
  }

  async function send(input: string) {
    const content = input.trim();
    if (!content || content.length > limits.maxMessageLength || active.current) return;
    health.current?.abort();
    health.current = null;
    const controller = new AbortController();
    active.current = controller;
    setQuestion(content);
    setAnswer('');
    setNotice('');
    setBusy(true);

    const user: ChatMessage = { role: 'user', content };
    const context: ChatMessage[] = [];
    const encoder = new TextEncoder();
    const body = () => JSON.stringify({ messages: [...context, user] });
    for (let index = history.length - 2; index >= 0 && context.length + 3 <= limits.maxHistory; index -= 2) {
      const previous = history.slice(index, index + 2);
      context.unshift(...previous.map((message) => ({
        ...message, content: truncateHistoryMessage(message.content, limits.maxMessageLength),
      })));
      if (encoder.encode(body()).byteLength > limits.maxBodyBytes) {
        context.splice(0, 2);
        break;
      }
    }

    let result = '';
    let message = fallback;
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 35_000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body(),
        signal: controller.signal,
      });
      if (active.current !== controller) return;
      if (!response.ok) {
        if (response.status === 503) setStatus('unavailable');
        const error = await response.json().catch(() => null);
        if (typeof error?.error === 'string') message = error.error;
        throw new Error(message);
      }
      if (!response.body) throw new Error(fallback);
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = '';
      let completed = false;
      try {
        while (!completed) {
          const { value, done } = await reader.read();
          if (active.current !== controller) return;
          if (done) break;
          pending += value;
          const lines = pending.split('\n');
          pending = lines.pop() ?? '';
          for (const line of lines) {
            const event: unknown = JSON.parse(line);
            if (!event || typeof event !== 'object') throw new Error(fallback);
            if ('error' in event && typeof event.error === 'string') {
              setStatus('unavailable');
              message = event.error;
              throw new Error(message);
            }
            if ('done' in event && event.done === true) {
              completed = true;
              break;
            }
            if (!('text' in event) || typeof event.text !== 'string') throw new Error(fallback);
            result += event.text;
          }
          setAnswer(result);
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      if (!completed || !result.trim()) throw new Error(fallback);
      if (active.current !== controller) return;
      setHistory((messages) => [...messages, user, { role: 'assistant', content: result }]);
      setQuestion('');
      setAnswer('');
      setStatus('online');
    } catch {
      if (active.current !== controller) return;
      setNotice(timedOut ? 'The request timed out. Please try again.' : message);
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  return { history, question, answer, notice, busy, status, limits, refreshStatus, stop, reset, send };
}
