import { createHash } from 'node:crypto';
import { z } from 'zod';
import { adminConfig } from '../../../lib/admin/config.ts';
import { leadRequest } from '../../../lib/lead-schema.ts';
import { getZeptoMailConfig, sendZeptoMailEmail } from '../../../lib/email/zeptomail.ts';
import { buildCustomerConfirmationEmail, buildOwnerLeadNotificationEmail } from '../../../lib/email/templates.ts';
import { claimLead, finishLead, leadClientIp, leadRetryAfter, releaseLead, verifyLeadChallenge } from './protection.ts';

const schema = leadRequest.extend({
  website: z.literal('', 'Invalid submission.').optional(),
  turnstileToken: z.string().trim().min(1).max(2048).optional(),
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

  const storage = adminConfig();
  const origin = request.headers.get('origin');
  if (origin !== null) {
    const allowedOrigin = (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '')) || (storage?.mode === 'docker-local' ? storage.origin : new URL(request.url).origin);
    if (request.headers.get('sec-fetch-site') === 'cross-site' || origin !== allowedOrigin) {
      return error('Cross-origin requests are unavailable.', 403);
    }
  }

  if (!storage && (process.env.ENABLE_ADMIN_PANEL === 'true'
    || process.env.ADMIN_BACKEND_MODE === 'docker-local')) return error(unavailable, 503);

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && !secret) return error(unavailable, 503);

  const webhookUrl = process.env.CRM_WEBHOOK_URL?.trim();
  const crmEnabled = Boolean(webhookUrl);
  const zeptoState = getZeptoMailConfig();
  if ((!crmEnabled && !zeptoState.enabled) || (zeptoState.enabled && !zeptoState.valid)) {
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
  const { requestId, website: _website, turnstileToken, ...data } = parsed.data;
  const fingerprint = createHash('sha256').update(JSON.stringify(data)).digest('hex');
  try {
    if (secret && (!turnstileToken || !await verifyLeadChallenge(secret, turnstileToken))) {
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

  let leadDb: typeof import('../../../lib/admin/leads-db.ts') | undefined;
  if (storage) {
    try {
      leadDb = await import('../../../lib/admin/leads-db.ts');
      const state = await leadDb.reservePublicLead({
        id: requestId, submission_fingerprint: fingerprint, name: data.fullName, email: data.workEmail,
        phone: data.phone ?? '', company: data.companyName ?? '', address: data.address ?? '',
        message: data.message ?? '', total_offices: data.totalOffices ?? null, source: data.sourcePage,
        region: 'Unassigned', status: 'New', notes: '',
      });
      if (state === 'accepted') {
        await finishLead(requestId, fingerprint, 'accepted').catch(() => {});
        return accepted(requestId, 200);
      }
      if (state === 'uncertain') {
        await finishLead(requestId, fingerprint, 'uncertain').catch(() => {});
        return error(deliveryError, 502);
      }
      if (state === 'conflict') {
        await releaseLead(requestId, fingerprint).catch(() => {});
        return error('This submission reference belongs to different details.', 409);
      }
      if (state === 'pending') return error('This submission is being checked. Please try again shortly.', 409);
    } catch {
      await releaseLead(requestId, fingerprint).catch(() => {});
      console.error('Lead storage unavailable', { requestId });
      return error(unavailable, 503);
    }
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
    await leadDb?.finalizePublicLead(requestId, fingerprint, primaryAccepted ? 'accepted' : 'uncertain');
  } catch {
    console.error('Lead database delivery status update failed', { requestId, primaryAccepted });
  }

  try {
    await finishLead(requestId, fingerprint, primaryAccepted ? 'accepted' : 'uncertain');
  } catch {
    console.error('Lead reservation finalization failed', { requestId, primaryAccepted });
  }
  return primaryAccepted ? accepted(requestId, 201) : error(deliveryError, 502);
}
