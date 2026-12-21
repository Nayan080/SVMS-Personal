'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useAdmin } from './Store';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="admin-field"><span>{label}</span>{children}</label>;
}
export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const { notice } = useAdmin();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className="admin-dialog" aria-labelledby={id} onCancel={event => { event.preventDefault(); close(); }}>
    <div className="flex items-center justify-between gap-4 mb-5"><h2 id={id} className="text-xl font-bold">{title}</h2><button type="button" onClick={close} aria-label="Close dialog"><X size={18} /></button></div>
    {children}
    <div role="status" className={notice ? 'admin-muted mt-3 text-sm' : 'sr-only'}>{notice}</div>
  </dialog>;
}
export function Pills<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return <div className="flex flex-wrap gap-2" role="group" aria-label={label}>{options.map(option =>
    <button type="button" key={option} aria-pressed={option === value} onClick={() => onChange(option)}>{option}</button>
  )}</div>;
}
export function Lines({ value, change, label }: { value: string; change: (next: string) => void; label: string }) {
  return <Field label={label}><textarea value={value} onChange={event => change(event.target.value)} rows={3} /></Field>;
}
export function Input({ label, value, change, type = 'text', required = false }: { label: string; value: string; change: (next: string) => void; type?: string; required?: boolean }) {
  return <Field label={label}><input required={required} type={type} value={value} onChange={event => change(event.target.value)} /></Field>;
}
export function Check({ label, value, change }: { label: string; value: boolean; change: (next: boolean) => void }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value} onChange={event => change(event.target.checked)} />{label}</label>;
}
