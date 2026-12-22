import { isIP, SocketAddress } from 'node:net';
import { z } from 'zod';
import type { ChatEvent } from './contract.ts';
import { groqProvider, type ChatProvider } from './provider.ts';
import { knowledgeProvider } from './knowledge-engine.ts';

const environment = z.object({
  AI_CHAT_ENABLED: z.literal('true'),
  GROQ_API_KEY: z.string().trim().min(1),
  GROQ_MODEL: z.string().trim().regex(/^[a-zA-Z0-9._-]+$/).default('llama-3.3-70b-versatile'),
  AI_MAX_MESSAGE_LENGTH: z.coerce.number().int().min(100).max(4000).default(2000),
  AI_MAX_HISTORY_MESSAGES: z.coerce.number().int().min(1).max(30).default(12),
  AI_MAX_BODY_BYTES: z.coerce.number().int().min(1024).max(65536).default(32768),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(64).max(2048).default(768),
  AI_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(60).default(10),
  AI_GLOBAL_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(60),
  AI_RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().min(1).max(3600).default(60),
  AI_MAX_CONCURRENT: z.coerce.number().int().min(1).max(32).default(4),
  AI_MAX_CLIENT_CONCURRENT: z.coerce.number().int().min(1).max(8).default(1),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(10).max(60000).default(30000),
});

const headers = { 'Cache-Control': 'no-store' };
const MAX_RATE_BUCKETS = 2000;
const unavailable = 'Ask SegueAI is currently unavailable. You can still browse FAQs or book a demo.';
const failed = 'The assistant could not finish responding. Please try again.';
const timedOut = 'The assistant took too long to respond. Please try again.';
const jsonError = (status: number, error: string) => Response.json({ error }, { status, headers });

async function readBody(request: Request, limit: number, signal: AbortSignal) {
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 as const };
  const stop = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', stop, { once: true });
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        stop();
        return { status: 413 as const };
      }
      text += decoder.decode(value, { stream: true });
    }
    signal.throwIfAborted();
    return { data: JSON.parse(text + decoder.decode()) as unknown };
  } catch {
    return { status: 400 as const };
  } finally {
    signal.removeEventListener('abort', stop);
    reader.releaseLock();
  }
}

export function createChatHandler(env = process.env, testProvider?: ChatProvider) {
  const knowledgeMode = env.AI_KNOWLEDGE_MODE === 'true' || (!env.GROQ_API_KEY && env.NODE_ENV !== 'test');
  const parsed = environment.safeParse(
    knowledgeMode
      ? {
          ...env,
          AI_CHAT_ENABLED: env.AI_CHAT_ENABLED || 'true',
          GROQ_API_KEY: env.GROQ_API_KEY || 'knowledge-mode',
          GROQ_MODEL: env.GROQ_MODEL || undefined,
        }
      : env,
  );
  const config = parsed.success ? parsed.data : undefined;
  const production = env.NODE_ENV === 'production';
  const trustIngress = env.AI_TRUST_INGRESS === 'true';
  const publicOrigin = z.url().refine((value) => {
    const url = new URL(value);
    return url.protocol === 'https:' && url.origin === value;
  }).safeParse(env.NEXT_PUBLIC_SITE_URL);
  const productionApproved = trustIngress && publicOrigin.success && env.AI_PRODUCTION_APPROVED === 'true';
  const provider = config && (!production || productionApproved || knowledgeMode) &&
    (!testProvider || env.NODE_ENV === 'test')
    ? testProvider ?? (knowledgeMode ? knowledgeProvider : groqProvider(config.GROQ_API_KEY, config.GROQ_MODEL))
    : undefined;
  const buckets = new Map<string, number>();
  const active = new Map<string, number>();
  let total = 0;
  let concurrent = 0;
  let expires = 0;
  let confirmedUntil = 0;

  function clientKey(request: Request) {
    const ip = trustIngress ? request.headers.get('x-seguevisit-client-ip') : null;
    const family = ip ? isIP(ip) : 0;
    if (!ip || !family) return 'shared';
    const normalized = new SocketAddress({ address: ip, family: family === 6 ? 'ipv6' : 'ipv4' }).address.replace(/^::ffff:/, '');
    if (isIP(normalized) !== 6) return normalized;
    const expanded = normalized.split('::');
    const left = expanded[0] ? expanded[0].split(':') : [];
    const right = expanded.length === 2 && expanded[1] ? expanded[1].split(':') : [];
    const missing = Math.max(0, 8 - left.length - right.length);
    const groups = [...left, ...Array<string>(missing).fill('0'), ...right];
    return `${groups.slice(0, 4).map((g) => g.padStart(4, '0')).join(':')}::/64`;
  }

  function available(request: Request) {
    return Boolean(provider && (!production || clientKey(request) !== 'shared'));
  }

  function GET(request: Request) {
    return Response.json({
      status: !available(request) ? 'unavailable' : Date.now() < confirmedUntil ? 'online' : 'ready',
      maxMessageLength: config?.AI_MAX_MESSAGE_LENGTH ?? 2000,
      maxHistory: config?.AI_MAX_HISTORY_MESSAGES ?? 12,
      maxBodyBytes: config?.AI_MAX_BODY_BYTES ?? 32768,
    }, { headers });
  }

  async function POST(request: Request) {
    if (!config || !provider || !available(request)) return jsonError(503, unavailable);
    const { AI_MAX_OUTPUT_TOKENS: maxTokens } = config;
    const generate = provider;
    const origin = request.headers.get('origin');
    if (request.headers.get('sec-fetch-site') === 'cross-site' ||
        (origin && origin !== (production ? publicOrigin.data : new URL(request.url).origin))) {
      return jsonError(403, 'Cross-origin requests are unavailable.');
    }
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return jsonError(415, 'Send a JSON request.');
    }
    const key = clientKey(request);
    const clientActive = active.get(key) ?? 0;
    const now = Date.now();
    if (now >= expires) {
      total = 0;
      buckets.clear();
      expires = now + config.AI_RATE_LIMIT_WINDOW_SECONDS * 1000;
    }
    const count = buckets.get(key) ?? 0;
    if (total >= config.AI_GLOBAL_RATE_LIMIT_MAX || count >= config.AI_RATE_LIMIT_MAX ||
        concurrent >= config.AI_MAX_CONCURRENT || clientActive >= config.AI_MAX_CLIENT_CONCURRENT ||
        (!buckets.has(key) && buckets.size >= MAX_RATE_BUCKETS)) {
      return jsonError(429, 'Too many requests. Please wait and try again.');
    }
    total++;
    buckets.set(key, count + 1);
    concurrent++;
    active.set(key, clientActive + 1);

    const abort = new AbortController();
    const deadline = AbortSignal.timeout(config.AI_REQUEST_TIMEOUT_MS);
    const signal = AbortSignal.any([abort.signal, deadline, request.signal]);
    function release() {
      concurrent--;
      const remaining = (active.get(key) ?? 1) - 1;
      if (remaining) active.set(key, remaining);
      else active.delete(key);
    }

    const body = await readBody(request, config.AI_MAX_BODY_BYTES, signal);
    const schema = z.strictObject({
      messages: z.array(z.strictObject({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(config.AI_MAX_MESSAGE_LENGTH).trim().min(1),
      })).min(1).max(config.AI_MAX_HISTORY_MESSAGES),
    });
    const result = schema.safeParse(body.data);
    if (signal.aborted || !result.success ||
        result.data.messages.some(({ role }, index) => role !== (index % 2 ? 'assistant' : 'user')) ||
        result.data.messages.at(-1)?.role !== 'user') {
      release();
      if (deadline.aborted) return jsonError(408, timedOut);
      if (body.status === 413) return jsonError(413, 'The conversation is too large.');
      return jsonError(400, 'Invalid conversation or message length.');
    }

    const encoder = new TextEncoder();
    let iterator: AsyncIterator<string> | undefined;
    let finished = false;
    let receivedText = false;
    let onAbort: () => void;
    function finish() {
      if (finished) return;
      finished = true;
      signal.removeEventListener('abort', onAbort);
      release();
    }

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        onAbort = () => {
          if (deadline.aborted) {
            confirmedUntil = 0;
            controller.enqueue(encoder.encode(JSON.stringify({ error: timedOut }) + '\n'));
          }
          finish();
          controller.close();
          void iterator?.return?.().catch(() => {});
        };
        signal.addEventListener('abort', onAbort, { once: true });
        if (signal.aborted) onAbort();
      },
      async pull(controller) {
        const write = (event: ChatEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        try {
          iterator ??= generate(result.data.messages, signal, maxTokens)[Symbol.asyncIterator]();
          const next = await iterator.next();
          if (finished) return;
          if (!next.done) {
            receivedText ||= Boolean(next.value.trim());
            write({ text: next.value });
            return;
          }
          if (!receivedText) throw new Error('Empty provider response');
          confirmedUntil = Date.now() + 60_000;
          write({ done: true });
        } catch {
          if (finished) return;
          confirmedUntil = 0;
          write({ error: failed });
        }
        finish();
        controller.close();
      },
      cancel() {
        finish();
        abort.abort();
        void iterator?.return?.().catch(() => {});
      },
    });
    return new Response(stream, {
      headers: { 'Cache-Control': 'no-store, no-cache, no-transform', 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Accel-Buffering': 'no' },
    });
  }

  return { GET, POST };
}
