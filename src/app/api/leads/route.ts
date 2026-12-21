import { createHash } from 'node:crypto';
import { z } from 'zod';
import { leadRequest } from '../../../lib/lead-schema.ts';
import { claimLead, finishLead, leadClientIp, leadRetryAfter, verifyLeadChallenge } from './protection.ts';

const schema = leadRequest.extend({
  turnstileToken: z.string().trim().min(1, 'Please complete the verification check.').max(2048),
}).strict();
const maxBodyBytes = 16 * 1024;
const unavailable = 'The demo request form is temporarily unavailable. Please email info@segueit.com.';
const deliveryError = 'Unable to confirm delivery. Please email info@segueit.com if you need assistance.';

const error = (message: string, status: number, headers?: HeadersInit) =>
  Response.json({ error: message }, { status, headers });
const accepted = (id: string, status: number) => Response.json({ ok: true, id, forwarded: true }, { status });

async function readLeadBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 } as const;

  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) return { status: 413 } as const;
      text += decoder.decode(value, { stream: true });
    }
    return { data: JSON.parse(text + decoder.decode()) as unknown };
  } catch {
    return { status: 400 } as const;
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    return error('Send an application/json request.', 415);
  }
  if (Number(request.headers.get('content-length')) > maxBodyBytes) {
    return error('The submission is too large.', 413);
  }

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const webhookUrl = process.env.CRM_WEBHOOK_URL?.trim();
  if (!secret || !webhookUrl) return error(unavailable, 503);

  try {
    const retryAfter = await leadRetryAfter(leadClientIp(request.headers));
    if (retryAfter > 0) {
      return error('Too many requests. Please wait a few minutes and try again.', 429, { 'Retry-After': String(retryAfter) });
    }
  } catch {
    return error(unavailable, 503);
  }

  const body = await readLeadBody(request);
  if ('status' in body) {
    return body.status === 413 ? error('The submission is too large.', 413) : error('Invalid JSON request body.', 400);
  }
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) {
    return Response.json({
      error: parsed.error.issues[0]?.message || 'Please check your submitted details.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }, { status: 400 });
  }

  const { requestId, turnstileToken, ...data } = parsed.data;
  const fingerprint = createHash('sha256').update(JSON.stringify(data)).digest('hex');
  try {
    if (!await verifyLeadChallenge(secret, turnstileToken)) {
      return error('Verification failed or expired. Please complete the new check and try again.', 400);
    }
    const state = await claimLead(requestId, fingerprint);
    if (state === 'accepted') return accepted(requestId, 200);
    if (state === 'conflict') return error('This submission reference belongs to different details.', 409);
    if (state === 'pending') return error('This submission is being checked. Please try again shortly.', 409);
    if (state === 'uncertain') return error(deliveryError, 502);
  } catch {
    return error(unavailable, 503);
  }

  const payload = {
    id: requestId,
    submittedAt: new Date().toISOString(),
    sourcePage: data.sourcePage,
    crmContact: {
      FIRST_NAME: data.fullName,
      EMAIL: data.workEmail,
      PHONE: data.phone ?? null,
      COMPANY: data.companyName ?? null,
      ADDRESS: data.address ?? null,
    },
    customFields: {
      totalOffices: data.totalOffices ?? null,
      message: data.message ?? null,
    },
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Idempotency-Key': requestId };
  const token = process.env.CRM_WEBHOOK_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  let delivered = false;
  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    delivered = upstream.ok;
    void upstream.body?.cancel().catch(() => {});
  } catch {
    // A timeout or disconnect can occur after the CRM accepted the request.
  }
  try {
    await finishLead(requestId, fingerprint, delivered ? 'accepted' : 'uncertain');
  } catch {
    // Keep the existing reservation to prevent automatically sending a duplicate.
  }
  return delivered ? accepted(requestId, 201) : error(deliveryError, 502);
}
