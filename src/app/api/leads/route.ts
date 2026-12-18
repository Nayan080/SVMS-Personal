import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const leadSchema = z.object({
  sourcePage: z.enum(['/', '/demo']).default('/'),
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  workEmail: z.string().trim().email('Please provide a valid work email.').max(180),
  phone: z.string().trim().max(40).optional(),
  companyName: z.string().trim().max(160).optional(),
  totalOffices: z.number().int().min(1).max(10000).optional(),
  address: z.string().trim().max(300).optional(),
  message: z.string().trim().max(2000).optional(),
});

// Simple in-memory sliding-window rate limiter (use Redis/Upstash in multi-instance production)
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 10;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 1000) {
    rateBuckets.forEach((timestamps, key) => {
      const fresh = timestamps.filter((t) => now - t < WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, fresh);
    });
  }
  const existing = (rateBuckets.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (existing.length >= MAX_REQUESTS) {
    rateBuckets.set(ip, existing);
    return true;
  }
  existing.push(now);
  rateBuckets.set(ip, existing);
  return false;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip') || 'unknown';
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a few minutes and try again.' },
      { status: 429 },
    );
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
  let forwarded = false;

  if (webhookUrl) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = process.env.CRM_WEBHOOK_TOKEN?.trim();
    if (token) headers.Authorization = `Bearer ${token}`;

    try {
      const upstream = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      if (!upstream.ok) {
        return NextResponse.json(
          { error: 'Unable to deliver your request right now. Please email info@segueit.com.' },
          { status: 502 },
        );
      }
      forwarded = true;
    } catch {
      return NextResponse.json(
        { error: 'Unable to deliver your request right now. Please email info@segueit.com.' },
        { status: 502 },
      );
    }
  } else {
    console.info('[seguevisit/leads] Validated lead received (no CRM_WEBHOOK_URL configured):', submissionId);
  }

  return NextResponse.json({ ok: true, id: submissionId, forwarded }, { status: 201 });
}
