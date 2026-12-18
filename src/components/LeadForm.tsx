'use client';

import { FormEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { leadFields } from '@/lib/lead-schema';

type FieldErrors = Partial<Record<keyof ReturnType<typeof leadFields.parse>, string[]>>;

interface LeadFormProps {
  variant: 'home' | 'demo';
  initialPlan?: string;
}

export function LeadForm({ variant, initialPlan = '' }: LeadFormProps) {
  const isHome = variant === 'home';
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const pending = useRef(false);
  const previousRequest = useRef<{ details: string; id: string } | null>(null);

  function fieldProps(name: keyof FieldErrors) {
    const message = fieldErrors[name]?.[0];
    return {
      'aria-invalid': message ? true : undefined,
      'aria-describedby': message ? `${name}-error-${variant}` : undefined,
    };
  }

  function fieldError(name: keyof FieldErrors) {
    const message = fieldErrors[name]?.[0];
    return message && <p id={`${name}-error-${variant}`} className="mt-1 text-xs text-red-700">{message}</p>;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending.current) return;
    setError(null);
    setReference(null);
    setFieldErrors({});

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

    const parsed = leadFields.safeParse(body);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setError('Please check the highlighted fields.');
      return;
    }

    const details = JSON.stringify(parsed.data);
    if (previousRequest.current?.details !== details) {
      previousRequest.current = { details, id: crypto.randomUUID() };
    }
    pending.current = true;
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...parsed.data, sourcePage: body.sourcePage, requestId: previousRequest.current.id }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await res.json();
      if (!res.ok || data?.ok !== true || typeof data.id !== 'string') {
        setFieldErrors(data?.fieldErrors ?? {});
        setError(data?.error || 'Could not submit your request. Please check your details.');
        return;
      }
      setReference(data.id);
      previousRequest.current = null;
      form.reset();
    } catch {
      setError('Network error while submitting. Please try again or email info@segueit.com.');
    } finally {
      pending.current = false;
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

      {reference && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>Your enquiry was accepted. Reference {reference}.</span>
        </div>
      )}

      <fieldset disabled={submitting} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`fullName-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
              Full name <span className="text-brand-600">*</span>
            </label>
            <input
              id={`fullName-${variant}`}
              name="fullName"
              {...fieldProps('fullName')}
              type="text"
              required
              placeholder="Enter your full name"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
            />
            {fieldError('fullName')}
          </div>
          <div>
            <label htmlFor={`workEmail-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
              {isHome ? 'Official work email' : 'Work email'} <span className="text-brand-600">*</span>
            </label>
            <input
              id={`workEmail-${variant}`}
              name="workEmail"
              {...fieldProps('workEmail')}
              type="email"
              required
              placeholder="name@company.com"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
            />
            {fieldError('workEmail')}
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
              {...fieldProps('phone')}
              type="tel"
              placeholder="+91 / +61 phone number"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
            />
            {fieldError('phone')}
          </div>
          <div>
            <label htmlFor={`companyName-${variant}`} className="block text-xs font-semibold text-ink-800 mb-1.5">
              {isHome ? 'Company name' : 'Organization'}
            </label>
            <input
              id={`companyName-${variant}`}
              name="companyName"
              {...fieldProps('companyName')}
              type="text"
              placeholder="Your organization"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
            />
            {fieldError('companyName')}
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
              {...fieldProps('totalOffices')}
              type="number"
              min={1}
              step={1}
              placeholder="e.g. 2"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
            />
            {fieldError('totalOffices')}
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
                {...fieldProps('address')}
                type="text"
                placeholder="City, state, country"
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
              />
              {fieldError('address')}
            </div>
            <div>
              <label htmlFor="message-demo" className="block text-xs font-semibold text-ink-800 mb-1.5">
                Message
              </label>
              <textarea
                id="message-demo"
                name="message"
                {...fieldProps('message')}
                rows={3}
                defaultValue={initialPlan ? `Interested in the ${initialPlan}.` : ''}
                placeholder="Tell us about your reception or attendance requirements"
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
              />
              {fieldError('message')}
            </div>
          </div>
        )}

      </fieldset>

      <p className="text-[11px] text-ink-500">
        By submitting, you acknowledge our{' '}
        <Link href="/privacy-policy" className="underline hover:text-ink-950">Privacy Policy</Link> and{' '}
        <Link href="/terms-and-conditions" className="underline hover:text-ink-950">Terms</Link>.
      </p>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl btn-primary-segue py-3 text-sm font-semibold disabled:opacity-60 transition-colors shadow-sm"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        {isHome ? 'Request Demo' : 'Book a Demo'}
      </button>
    </form>
  );
}
