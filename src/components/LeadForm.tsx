'use client';

import { FormEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { SITE } from '@/data/site';
import { LeadChallenge } from './LeadChallenge';
import { CheckCircle2, Loader2 } from 'lucide-react';

const demoEmail = 'mailto:' + SITE.email + '?subject=SegueVisit%20demo%20request';

interface LeadFormProps {
  variant: 'home' | 'demo';
  initialPlan?: string;
}

export function LeadForm({ variant, initialPlan = '' }: LeadFormProps) {
  const isHome = variant === 'home';
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [challengeRevision, setChallengeRevision] = useState(0);
  const submission = useRef<{ fingerprint: string; id: string } | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const form = e.currentTarget;
    const fd = new FormData(form);
    const totalOfficesRaw = String(fd.get('totalOffices') || '').trim();

    const body = {
      sourcePage: isHome ? '/' : '/demo',
      fullName: String(fd.get('fullName') || '').trim(),
      workEmail: String(fd.get('workEmail') || '').trim(),
      phone: String(fd.get('phone') || '').trim() || undefined,
      companyName: String(fd.get('companyName') || '').trim() || undefined,
      totalOffices: totalOfficesRaw ? Number(totalOfficesRaw) : undefined,
      address: String(fd.get('address') || '').trim() || undefined,
      message: String(fd.get('message') || '').trim() || undefined,
    };

    if (!body.fullName || !body.workEmail) {
      setError('Please provide your full name and a valid work email.');
      return;
    }

    if (submitting || !turnstileToken) return;

    const fingerprint = JSON.stringify(body);
    if (submission.current?.fingerprint !== fingerprint) {
      submission.current = { fingerprint, id: crypto.randomUUID() };
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, requestId: submission.current.id, turnstileToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not submit your request. Please check your details.');
        return;
      }
      if (data?.ok !== true || data?.forwarded !== true) {
        setError('We could not confirm delivery of your request. Please email info@segueit.com.');
        return;
      }
      setSuccess(true);
      submission.current = null;
      form.reset();
    } catch {
      setError('Network error while submitting. Please try again or email info@segueit.com.');
    } finally {
      setTurnstileToken('');
      setChallengeRevision((revision) => revision + 1);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>Thanks, we received your submission. Our team will reach out shortly.</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`fullName-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
            Full name <span className="text-brand-600">*</span>
          </label>
          <input
            id={`fullName-${variant}`}
            name="fullName"
            type="text"
            required
            placeholder="Enter your full name"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor={`workEmail-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
            {isHome ? 'Official work email' : 'Work email'} <span className="text-brand-600">*</span>
          </label>
          <input
            id={`workEmail-${variant}`}
            name="workEmail"
            type="email"
            required
            placeholder="name@company.com"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`phone-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
            Phone
          </label>
          <input
            id={`phone-${variant}`}
            name="phone"
            type="tel"
            placeholder="+91 / +61 phone number"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor={`companyName-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
            {isHome ? 'Company name' : 'Organization'}
          </label>
          <input
            id={`companyName-${variant}`}
            name="companyName"
            type="text"
            placeholder="Your organization"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      {isHome ? (
        <div>
          <label htmlFor="totalOffices-home" className="block text-xs font-semibold text-ink-800 mb-1.5">
            Total offices
          </label>
          <input
            id="totalOffices-home"
            name="totalOffices"
            type="number"
            min={1}
            step={1}
            placeholder="e.g. 2"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label htmlFor="address-demo" className="block text-xs font-semibold text-ink-800 mb-1.5">
              Address
            </label>
            <input
              id="address-demo"
              name="address"
              type="text"
              placeholder="City, state, country"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="message-demo" className="block text-xs font-semibold text-ink-800 mb-1.5">
              Message
            </label>
            <textarea
              id="message-demo"
              name="message"
              rows={3}
              defaultValue={initialPlan ? `Interested in the ${initialPlan}.` : ''}
              placeholder="Tell us about your reception or attendance requirements"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>
      )}

      <p className="text-[11px] text-ink-500">
        By submitting, you acknowledge our{' '}
        <Link href="/privacy-policy" className="underline hover:text-ink-950">Privacy Policy</Link> and{' '}
        <Link href="/terms-and-conditions" className="underline hover:text-ink-950">Terms</Link>.
      </p>

      <LeadChallenge key={challengeRevision} onToken={setTurnstileToken} />

      <button
        type="submit"
        disabled={submitting || !turnstileToken}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl btn-primary-segue py-3 text-sm font-semibold disabled:opacity-60 transition-colors shadow-sm"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        {isHome ? 'Request Demo' : 'Book a Demo'}
      </button>
      <a href={demoEmail} className="inline-block text-sm underline">Email a demo request instead</a>
    </form>
  );
}
