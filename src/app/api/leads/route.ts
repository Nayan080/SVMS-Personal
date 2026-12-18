import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { leadClientIp, leadRetryAfter, verifyLeadChallenge } from './protection';

const leadSchema = z.object({
  turnstileToken: z.string().trim().min(1, 'Please complete the verification check.').max(2048),
  sourcePage: z.enum(['/', '/demo']).default('/'),
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  workEmail: z.string().trim().email('Please provide a valid work email.').max(180),
  phone: z.string().trim().max(40).optional(),
  companyName: z.string().trim().max(160).optional(),
  totalOffices: z.number().int().min(1).max(10000).optional(),
  address: z.string().trim().max(300).optional(),
  message: z.string().trim().max(2000).optional(),
});

function protectionUnavailable() {
  return NextResponse.json(
    { error: 'The demo request form is temporarily unavailable. Please email info@segueit.com.' },
    { status: 503 },
  );
}

export async function POST(req: NextRequest) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return protectionUnavailable();

  try {
    const retryAfter = await leadRetryAfter(leadClientIp(req.headers));
    if (retryAfter > 0) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } },
      );
    }
  } catch {
    return protectionUnavailable();
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Please check your submitted details.';
    return NextResponse.json(
      { error: firstIssue, fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    if (!await verifyLeadChallenge(secret, parsed.data.turnstileToken)) {
      return NextResponse.json(
        { error: 'Verification failed or expired. Please complete the new check and try again.' },
        { status: 400 },
      );
    }
  } catch {
    return protectionUnavailable();
  }

  const data = parsed.data;
  const submissionId = crypto.randomUUID();

  // Normalized CRM payload correcting the original Wix Studio field mappings
  const payload = {
    id: submissionId,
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

  const webhookUrl = process.env.CRM_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return NextResponse.json(
      { error: 'The demo request form is temporarily unavailable. Please email info@segueit.com.' },
      { status: 503 },
    );
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = process.env.CRM_WEBHOOK_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  const deliveryError = 'Unable to deliver your request right now. Please email info@segueit.com.';
  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) {
      return NextResponse.json({ error: deliveryError }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: deliveryError }, { status: 502 });
  }

  return NextResponse.json({ ok: true, id: submissionId, forwarded: true }, { status: 201 });
}
