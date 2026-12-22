import { createHash } from 'node:crypto';
import { z } from 'zod';
import { leadRequest } from '../../../lib/lead-schema.ts';
import { getZeptoMailConfig, sendZeptoMailEmail } from '../../../lib/email/zeptomail.ts';
import { buildCustomerConfirmationEmail, buildOwnerLeadNotificationEmail } from '../../../lib/email/templates.ts';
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

  const origin = request.headers.get('origin');
  if (origin !== null) {
    const allowedOrigin = (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '')) || new URL(request.url).origin;
    if (request.headers.get('sec-fetch-site') === 'cross-site' || origin !== allowedOrigin) {
      return error('Cross-origin requests are unavailable.', 403);
    }
  }

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const webhookUrl = process.env.CRM_WEBHOOK_URL?.trim();
  const crmEnabled = Boolean(webhookUrl);
  const zeptoState = getZeptoMailConfig();
  if (!secret || (!crmEnabled && !zeptoState.enabled) || (zeptoState.enabled && !zeptoState.valid)) {
    return error(unavailable, 503);
  }
  if (webhookUrl) {
    try {
      const parsedWebhook = new URL(webhookUrl);
      if (parsedWebhook.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && parsedWebhook.protocol === 'http:')) {
        return error(unavailable, 503);
      }
    } catch {
      return error(unavailable, 503);
    }
  }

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

  const submittedAt = new Date().toISOString();
  const enquiryReference = `SV-${requestId.slice(0, 8).toUpperCase()}`;

  let crmDelivered = false;
  if (webhookUrl) {
    const payload = {
      id: requestId,
      submittedAt,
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

    try {
      const upstream = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      });
      crmDelivered = upstream.ok;
      if (!crmDelivered) console.error('Lead CRM delivery rejected', { requestId, status: upstream.status });
      void upstream.body?.cancel().catch(() => {});
    } catch {
      console.error('Lead CRM delivery uncertain', { requestId, code: 'timeout_or_transport' });
    }
  }

  let ownerEmailDelivered = false;
  if (zeptoState.enabled && zeptoState.valid) {
    const ownerTemplate = buildOwnerLeadNotificationEmail({
      enquiryReference,
      submittedAt,
      sourcePage: data.sourcePage,
      fullName: data.fullName,
      workEmail: data.workEmail,
      phone: data.phone,
      companyName: data.companyName,
      totalOffices: data.totalOffices,
      address: data.address,
      message: data.message,
    });
    const ownerResult = await sendZeptoMailEmail(zeptoState.config, {
      to: { address: zeptoState.config.ownerTo },
      replyTo: { address: data.workEmail, name: data.fullName },
      subject: ownerTemplate.subject,
      htmlBody: ownerTemplate.htmlBody,
      textBody: ownerTemplate.textBody,
    });
    ownerEmailDelivered = ownerResult.ok;
    if (!ownerResult.ok) {
      console.error('Lead owner notification email failed', { requestId, code: ownerResult.code, status: ownerResult.status });
    }
  }

  const primaryAccepted = crmDelivered || ownerEmailDelivered;
  if (primaryAccepted && zeptoState.enabled && zeptoState.valid && zeptoState.config.customerConfirmationEnabled) {
    const customerTemplate = buildCustomerConfirmationEmail({
      fullName: data.fullName,
      enquiryReference,
    });
    const confirmationResult = await sendZeptoMailEmail(zeptoState.config, {
      to: { address: data.workEmail, name: data.fullName },
      replyTo: { address: zeptoState.config.customerReplyTo, name: zeptoState.config.fromName },
      subject: customerTemplate.subject,
      htmlBody: customerTemplate.htmlBody,
      textBody: customerTemplate.textBody,
    });
    if (!confirmationResult.ok) {
      console.error('Lead customer confirmation email failed', {
        requestId, code: confirmationResult.code,
        status: confirmationResult.status,
      });
    }
  }

  try {
    await finishLead(requestId, fingerprint, primaryAccepted ? 'accepted' : 'uncertain');
  } catch {
    console.error('Lead reservation finalization failed', { requestId, primaryAccepted });
  }
  return primaryAccepted ? accepted(requestId, 201) : error(deliveryError, 502);
}
