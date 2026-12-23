'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SITE } from '@/data/site';
import { LeadChallenge } from './LeadChallenge';
import { leadFields } from '@/lib/lead-schema';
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
  const verificationEnabled = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const submission = useRef<{ fingerprint: string; id: string } | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const focusFeedback = useRef(false);

  useEffect(() => () => activeRequest.current?.abort(), []);
  useEffect(() => {
    if (!focusFeedback.current || submitting) return;
    focusFeedback.current = false;
    const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (invalid ?? feedback.current)?.focus();
  }, [fieldErrors, error, success, submitting]);

  function showFieldErrors(errors: Record<string, string[] | undefined>) {
    const messages = Object.fromEntries(Object.entries(errors)
      .filter((entry): entry is [string, string[]] => Array.isArray(entry[1]) && typeof entry[1][0] === 'string')
      .map(([key, messages]) => [key, messages[0]]));
    setFieldErrors(messages);
  }

  function fieldAttributes(name: string) {
    return {
      'aria-invalid': fieldErrors[name] ? true : undefined,
      'aria-describedby': fieldErrors[name] ? `${name}-${variant}-error` : undefined,
    } as const;
  }

  function fieldMessage(name: string) {
    return fieldErrors[name] && <p id={`${name}-${variant}-error`} className="mt-1 text-xs text-red-700">{fieldErrors[name]}</p>;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (activeRequest.current) return;
    setError(null);
    setSuccess(false);
    setFieldErrors({});

    const form = e.currentTarget;
    const offices = form.elements.namedItem('totalOffices');
    if (offices instanceof HTMLInputElement && offices.validity.badInput) {
      focusFeedback.current = true;
      showFieldErrors({ totalOffices: ['Enter a whole number from 1 to 10,000.'] });
      setError('Please correct the highlighted fields.');
      return;
    }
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

    const validation = leadFields.safeParse(body);
    if (!validation.success) {
      focusFeedback.current = true;
      showFieldErrors(validation.error.flatten().fieldErrors);
      setError('Please correct the highlighted fields.');
      return;
    }

    if (verificationEnabled && !turnstileToken) {
      focusFeedback.current = true;
      setError('Complete security verification below before submitting, or use the email link.');
      return;
    }

    const details = { ...validation.data, sourcePage: body.sourcePage };
    const fingerprint = JSON.stringify(details);
    if (submission.current?.fingerprint !== fingerprint) {
      submission.current = { fingerprint, id: crypto.randomUUID() };
    }
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 22000);
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...details, requestId: submission.current.id, website: String(fd.get('website') ?? ''), turnstileToken: turnstileToken || undefined }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      focusFeedback.current = true;
      if (!res.ok) {
        if (res.status === 400 && data?.fieldErrors && typeof data.fieldErrors === 'object') {
          showFieldErrors(data.fieldErrors);
        }
        setError(typeof data?.error === 'string' ? data.error : 'Could not submit your request. Try again or use the email link below.');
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
      focusFeedback.current = true;
      setError('Delivery could not be confirmed. Try again with the same details or use the email link below.');
    } finally {
      window.clearTimeout(timeout);
      activeRequest.current = null;
      setTurnstileToken('');
      setChallengeRevision((revision) => revision + 1);
      setSubmitting(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-4" aria-busy={submitting} noValidate>
      {error && (
        <div ref={feedback} tabIndex={-1} role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div ref={feedback} tabIndex={-1} role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>Thanks, we received your submission. Our team will reach out shortly.</span>
        </div>
      )}

      <fieldset disabled={submitting} className="min-w-0 space-y-4">
      <legend className="sr-only">Demo request details</legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`fullName-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
            Full name <span className="text-brand-600">*</span>
          </label>
          <input
            id={`fullName-${variant}`}
            name="fullName"
              {...fieldAttributes('fullName')}
            type="text"
            required
            placeholder="Enter your full name"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          />
          {fieldMessage('fullName')}
        </div>
        <div>
          <label htmlFor={`workEmail-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
            {isHome ? 'Official work email' : 'Work email'} <span className="text-brand-600">*</span>
          </label>
          <input
            id={`workEmail-${variant}`}
            name="workEmail"
            {...fieldAttributes('workEmail')}
            type="email"
            required
            placeholder="name@company.com"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          />
          {fieldMessage('workEmail')}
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
            {...fieldAttributes('phone')}
            type="tel"
            placeholder="+91 / +61 phone number"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          />
          {fieldMessage('phone')}
        </div>
        <div>
          <label htmlFor={`companyName-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
            {isHome ? 'Company name' : 'Organization'}
          </label>
          <input
            id={`companyName-${variant}`}
            name="companyName"
            {...fieldAttributes('companyName')}
            type="text"
            placeholder="Your organization"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          />
          {fieldMessage('companyName')}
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
            {...fieldAttributes('totalOffices')}
            type="number"
            min={1}
            max={10000}
            step={1}
            placeholder="e.g. 2"
            className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          />
          {fieldMessage('totalOffices')}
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
              {...fieldAttributes('address')}
              type="text"
              placeholder="City, state, country"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
            />
            {fieldMessage('address')}
          </div>
          <div>
            <label htmlFor="message-demo" className="block text-xs font-semibold text-ink-800 mb-1.5">
              Message
            </label>
            <textarea
              id="message-demo"
              name="message"
              {...fieldAttributes('message')}
              rows={3}
              defaultValue={initialPlan ? `Interested in the ${initialPlan}.` : ''}
              placeholder="Tell us about your reception or attendance requirements"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
            />
            {fieldMessage('message')}
          </div>
        </div>
      )}

      </fieldset>

      <p className="text-[11px] text-ink-500">
        By submitting, you acknowledge our{' '}
        <Link href="/privacy-policy" className="underline hover:text-ink-950">Privacy Policy</Link> and{' '}
        <Link href="/terms-and-conditions" className="underline hover:text-ink-950">Terms</Link>.
      </p>


      <div hidden>
        <label>Leave this field blank <input name="website" autoComplete="off" tabIndex={-1} /></label>
      </div>
      {verificationEnabled && <LeadChallenge key={challengeRevision} id={`lead-submit-help-${variant}`} onToken={setTurnstileToken} />}

      <button
        type="submit"
        disabled={submitting}
        aria-describedby={verificationEnabled ? `lead-submit-help-${variant}` : undefined}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl btn-primary-segue py-3 text-sm font-semibold disabled:opacity-60 transition-colors shadow-sm"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        {submitting ? 'Sending request…' : isHome ? 'Request Demo' : 'Book a Demo'}
      </button>
      <a href={demoEmail} className="inline-block text-sm underline">Email a demo request instead</a>
    </form>
  );
}
