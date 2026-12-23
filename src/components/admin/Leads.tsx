'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '../Skeleton';
import { regions, statuses, type Lead, type Region, type Status } from '@/types/admin';
import { useAdmin } from './Store';
import { Dialog, Field, Input, Lines, Pills } from './UI';

const TrendChart = dynamic(() => import('./LeadCharts').then(module => module.TrendChart), {
  loading: () => <Skeleton label="Loading demo request chart" className="h-full rounded-lg" />,
});
const SourcesChart = dynamic(() => import('./LeadCharts').then(module => module.SourcesChart), {
  loading: () => <Skeleton label="Loading lead sources chart" className="h-full rounded-lg" />,
});

export function LeadDialog({ lead, close }: { lead?: Lead; close: () => void }) {
  const { update, notify, shared, leadStore } = useAdmin();
  const [draft, setDraft] = useState(() => lead ?? { id: '', name: '', email: '', company: '', source: 'Manual', region: 'Unassigned' as Region, status: 'New' as Status, notes: '', created: '' });
  function field<K extends keyof Lead>(key: K, value: Lead[K]) { setDraft(previous => ({ ...previous, [key]: value })); }
  return <Dialog title={lead ? 'Lead details' : 'Add lead'} close={close}>
    <form className="admin-stack" onSubmit={async event => {
      event.preventDefault();
      if (!draft.name.trim() || !draft.email.trim()) {
        notify('Enter the name and email before saving.');
        return;
      }
      if (shared) {
        const saved = await leadStore.save(lead
          ? { id: lead.id, status: draft.status, region: draft.region, notes: draft.notes }
          : { name: draft.name, email: draft.email, phone: draft.phone ?? '', company: draft.company,
            message: draft.message ?? '', source: draft.source, region: draft.region, status: draft.status, notes: draft.notes });
        if (saved) close();
        return;
      }
      const next = { ...draft, name: draft.name.trim(), email: draft.email.trim(), id: lead?.id ?? crypto.randomUUID(), created: lead?.created ?? new Date().toISOString() };
      if (update(state => ({ ...state, leads: lead ? state.leads.map(item => item.id === lead.id ? next : item) : [next, ...state.leads] }), 'Lead saved')) close();
    }}>
      {lead && shared ? <dl className="admin-stack break-words">
        <div><dt>Name</dt><dd>{lead.name}</dd></div>
        <div><dt>Email</dt><dd>{lead.email}</dd></div>
        <div><dt>Company</dt><dd>{lead.company || '—'}</dd></div>
        <div><dt>Phone</dt><dd>{lead.phone || '—'}</dd></div>
        <div><dt>Source</dt><dd>{lead.source}</dd></div>
        {lead.address && <div><dt>Address</dt><dd>{lead.address}</dd></div>}
        {lead.totalOffices && <div><dt>Offices</dt><dd>{lead.totalOffices}</dd></div>}
        {lead.message && <div><dt>Request details</dt><dd className="whitespace-pre-wrap">{lead.message}</dd></div>}
      </dl> : <>
      <Input label="Name" value={draft.name} change={v => field('name', v)} required />
      <Input label="Email" value={draft.email} change={v => field('email', v)} type="email" required />
      <Input label="Company" value={draft.company} change={v => field('company', v)} />
      <Input label="Lead source" value={draft.source} change={v => field('source', v)} />
        <Input label="Phone" value={draft.phone ?? ''} change={v => field('phone', v)} />
        <Lines label="Request details" value={draft.message ?? ''} change={v => field('message', v)} />
      </>}
      <Field label="Region"><select value={draft.region} onChange={e => field('region', e.target.value as Region)}>{regions.map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Status"><select value={draft.status} onChange={e => field('status', e.target.value as Status)}>{statuses.map(x => <option key={x}>{x}</option>)}</select></Field>
      <Lines label="Internal follow-up notes" value={draft.notes} change={v => field('notes', v)} />
      <button className="admin-primary" type="submit" disabled={leadStore.pending}>{leadStore.pending ? 'Saving lead…' : 'Save lead'}</button>
    </form>
  </Dialog>;
}

export function quoteLeadCsvCell(input: string): string {
  const safe = /^[\s\u200B-\u200D\u2060\uFEFF]*[=+@%\uFF1D\uFF0B\uFF20\uFF05\uFF0D\u2212-]|^[\t\r\n]/.test(input) ? "'" + input : input;
  return '"' + safe.replace(/"/g, '""') + '"';
}

function exportLeads(leads: Lead[]) {
  const rows = [['Name', 'Email', 'Phone', 'Company', 'Region', 'Source', 'Status', 'Request details', 'Notes', 'Created'],
    ...leads.map(l => [l.name, l.email, l.phone ?? '', l.company, l.region, l.source, l.status, l.message ?? '', l.notes, l.created])];
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(quoteLeadCsvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'seguevisit-demo-leads.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Leads({ region, resetRegion, overview }: { region: Region | 'All Regions'; resetRegion: () => void; overview: boolean }) {
  const { state, update, shared, leadStore } = useAdmin();
  const [filter, setFilter] = useState<Status | 'All'>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelected] = useState<string>();
  const leads = shared ? leadStore.data?.leads ?? [] : state.leads;
  const selected = leads.find(lead => lead.id === selectedId);
  const regional = leads.filter(l => region === 'All Regions' || l.region === region);
  const filtered = regional.filter(l => (filter === 'All' || l.status === filter) &&
    [l.name, l.email, l.company, l.source].some(value => value.toLowerCase().includes(search.trim().toLowerCase())));
  const status = (id: string, value: Status) => shared ? void leadStore.save({ id, status: value }) : update(s => ({ ...s, leads: s.leads.map(l => l.id === id ? { ...l, status: value } : l) }), 'Status updated');
  const shown = overview ? regional.slice(0, 5) : filtered;
  const trend = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() + i - 6);
    const leads = regional.filter(l => new Date(l.created).toDateString() === day.toDateString());
    return { day: day.toLocaleDateString(undefined, { weekday: 'short' }), India: leads.filter(l => l.region === 'India').length, Australia: leads.filter(l => l.region === 'Australia').length };
  });
  const colors = ['var(--brand-orange)', '#1a6aff', 'var(--brand-orange)', '#5e97ff'];
  const sources = Array.from(new Set(regional.map(l => l.source || 'Unspecified'))).map((name, i) => ({ name, value: regional.filter(l => (l.source || 'Unspecified') === name).length, fill: colors[i % colors.length] }));
  if (shared && leadStore.error) return <div className="admin-card"><p role="alert">{leadStore.error}</p><button onClick={() => void leadStore.reload()}>Retry loading leads</button></div>;
  if (shared && !leadStore.data) return <p role="status">Loading demo bookings…</p>;

  return <div className="admin-stack">
    {overview && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['New Demo Requests', regional.filter(l => l.status === 'New').length], ['Demos Scheduled', regional.filter(l => l.status === 'Scheduled').length], ['Converted to Trial', regional.filter(l => l.status === 'Converted').length], ['Promo Banner', state.hero.promo ? 'Active' : 'Off']].map(([label, value]) =>
        <article className="admin-card" key={label}><p className="admin-muted text-sm">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></article>)}</div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <article className="admin-card min-w-0"><h2>Demo requests · last 7 days</h2><p className="admin-muted text-sm">India · orange / Australia · blue</p><div className="h-56 w-full min-w-0"><TrendChart trend={trend} /></div></article>
        <article className="admin-card min-w-0"><h2>Lead sources</h2><div className="h-56 w-full min-w-0">{sources.length ? <SourcesChart sources={sources} /> : <p className="admin-muted pt-8">Lead sources appear after you add bookings.</p>}</div></article>
      </div>
      <article className="admin-card"><h2>Follow Up Needed</h2>{regional.filter(l => l.status === 'New' || l.status === 'Contacted').slice(0, 5).map(l => <div className="flex flex-wrap items-center gap-2 border-t py-2" key={l.id}><span className="mr-auto min-w-0 break-all">{l.name} · {l.region}</span>{l.status === 'New' && <button disabled={leadStore.pending} onClick={() => status(l.id, 'Contacted')}>Mark Contacted</button>}<button disabled={leadStore.pending} onClick={() => status(l.id, 'Scheduled')}>Mark Scheduled</button></div>)}{!regional.some(l => l.status === 'New' || l.status === 'Contacted') && <p className="admin-muted">No leads need follow-up.</p>}</article>
    </>}
    <section className="admin-card admin-stack">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2>{overview ? 'Recent Demo Bookings' : 'Demo Bookings'}</h2><button disabled={!regional.length || (!overview && !filtered.length)} onClick={() => exportLeads(overview ? regional : filtered)}>Export CSV</button></div>
      {!overview && <><Input label="Search leads" value={search} change={setSearch} /><Pills label="Lead status" options={['All', ...statuses]} value={filter} onChange={setFilter} /></>}
      {shown.length ? <div className="min-w-0 overflow-x-auto" tabIndex={0} role="region" aria-label={overview ? 'Recent demo bookings table' : 'Demo bookings table'}><table className="w-full text-left text-sm"><thead><tr>{['Name', 'Company', 'Region', 'Source', 'Status'].map(x => <th className="p-2" key={x}>{x}</th>)}</tr></thead><tbody>{shown.map(l => <tr className="border-t" key={l.id}><td className="max-w-[220px] break-words p-2"><button className="min-w-0 break-all" onClick={() => setSelected(l.id)}>{l.name}</button><div className="admin-muted">{l.email}</div></td><td className="max-w-[220px] break-words p-2">{l.company}</td><td className="max-w-[220px] break-words p-2">{l.region}</td><td className="max-w-[220px] break-words p-2">{l.source}</td><td className="max-w-[220px] break-words p-2"><select disabled={leadStore.pending} aria-label={'Status for ' + l.name} value={l.status} onChange={e => status(l.id, e.target.value as Status)}>{statuses.map(x => <option key={x}>{x}</option>)}</select></td></tr>)}</tbody></table></div> : <div className="flex flex-wrap items-center gap-2"><p className="admin-muted">No bookings match this view.</p>{(region !== 'All Regions' || (!overview && (filter !== 'All' || search.trim()))) && <button type="button" onClick={() => { setFilter('All'); setSearch(''); resetRegion(); }}>Reset filters</button>}</div>}
    </section>
    {selected && <LeadDialog key={JSON.stringify(selected)} lead={selected} close={() => setSelected(undefined)} />}
  </div>;
}
