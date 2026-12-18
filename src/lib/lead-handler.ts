import { createHash, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { leadRequest } from './lead-schema.ts';

const windowMs = 10 * 60 * 1000;
const maxBodyBytes = 16 * 1024;
const maxEntries = 1000;
const deliveryError = 'Unable to confirm delivery. Please try again or email info@segueit.com.';

function getMockEndpoint(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV === 'production' || env.LEAD_DELIVERY_MODE !== 'local-mock') return;
  try {
    const url = new URL(env.CRM_WEBHOOK_URL ?? '');
    if (url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.port &&
        !url.username && !url.password) return url;
  } catch {
    return;
  }
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 as const };
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let body = '';
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return { status: 413 as const };
      }
      body += decoder.decode(value, { stream: true });
    }
    return { data: JSON.parse(body + decoder.decode()) as unknown };
  } catch {
    return { status: 400 as const };
  } finally {
    reader.releaseLock();
  }
}

type DeliveryResult = { id: string } | { error: string };

export function createLeadHandler({
  env = process.env,
  timeoutMs = 8000,
  takeRateLimit,
}: {
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  takeRateLimit?: (key: string) => boolean | Promise<boolean>;
} = {}) {
  const buckets = new Map<string, { expires: number; count: number }>();
  const deliveries = new Map<string, {
    expires: number;
    fingerprint: string;
    reference: string;
    pending?: Promise<DeliveryResult>;
    accepted?: boolean;
  }>();

  function takeLocalRateLimit(key: string) {
    const now = Date.now();
    for (const [ip, bucket] of buckets) {
      if (bucket.expires <= now) buckets.delete(ip);
    }
    const bucket = buckets.get(key);
    if (bucket) {
      if (bucket.count >= 10) return false;
      bucket.count += 1;
      return true;
    }
    if (buckets.size >= maxEntries) return false;
    buckets.set(key, { expires: now + windowMs, count: 1 });
    return true;
  }

  return async function POST(request: Request) {
    const endpoint = getMockEndpoint(env);
    if (!endpoint) {
      return Response.json({ error: 'Online enquiries are unavailable. Please email info@segueit.com.' }, { status: 503 });
    }

    const ingressIp = env.LEAD_TRUST_INGRESS === 'true' ? request.headers.get('x-seguevisit-client-ip') : null;
    const rateKey = ingressIp && isIP(ingressIp) ? ingressIp : 'shared';
    if (!(await (takeRateLimit ?? takeLocalRateLimit)(rateKey))) {
      return Response.json({ error: 'Too many requests. Please try again in a few minutes.' }, { status: 429 });
    }

    if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
      return Response.json({ error: 'Send an application/json request.' }, { status: 415 });
    }
    if (Number(request.headers.get('content-length')) > maxBodyBytes) {
      return Response.json({ error: 'The submission is too large.' }, { status: 413 });
    }
    const body = await readBody(request);
    if ('status' in body) {
      return Response.json(
        { error: body.status === 413 ? 'The submission is too large.' : 'Invalid JSON request.' },
        { status: body.status },
      );
    }
    const parsed = leadRequest.safeParse(body.data);
    if (!parsed.success) {
      return Response.json({
        error: 'Please check your submitted details.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      }, { status: 400 });
    }

    const { requestId, ...fields } = parsed.data;
    const fingerprint = createHash('sha256').update(JSON.stringify(fields)).digest('hex');
    const now = Date.now();
    for (const [key, delivery] of deliveries) {
      if (!delivery.pending && delivery.expires <= now) deliveries.delete(key);
    }

    let delivery = deliveries.get(requestId);
    if (delivery && delivery.fingerprint !== fingerprint) {
      return Response.json({ error: 'This submission reference belongs to different details.' }, { status: 409 });
    }
    if (!delivery) {
      if (deliveries.size >= maxEntries) {
        return Response.json({ error: 'Online enquiries are busy. Please try again later.' }, { status: 503 });
      }
      delivery = { fingerprint, reference: randomUUID(), expires: now + windowMs };
      deliveries.set(requestId, delivery);
    }
    if (delivery.accepted) {
      return Response.json({ ok: true, id: delivery.reference }, { status: 200 });
    }

    const reference = delivery.reference;
    delivery.pending ??= (async (): Promise<DeliveryResult> => {
      try {
        // Local test contract. Production mapping and acknowledgement require approval.
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': requestId },
          body: JSON.stringify({ reference, ...fields }),
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!response.ok) {
          await response.body?.cancel();
          return { error: deliveryError };
        }
        const acknowledgement: unknown = await response.json();
        if (typeof acknowledgement === 'object' && acknowledgement !== null &&
            'accepted' in acknowledgement && acknowledgement.accepted === true &&
            'reference' in acknowledgement && acknowledgement.reference === reference) {
          return { id: reference };
        }
      } catch {
        return { error: deliveryError };
      }
      return { error: deliveryError };
    })();
    const result = await delivery.pending;
    delivery.accepted = 'id' in result;
    delivery.pending = undefined;
    delivery.expires = Date.now() + windowMs;

    if ('error' in result) return Response.json(result, { status: 502 });
    return Response.json({ ok: true, ...result }, { status: 201 });
  };
}
