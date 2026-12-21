'use client';
import { useState } from 'react';
import { CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { regions, statuses, type Lead, type Region, type Status } from '@/types/admin';
import { useAdmin } from './Store';
import { Dialog, Field, Input, Lines, Pills } from './UI';

export function LeadDialog({ lead, close }: { lead?: Lead; close: () => void }) {
  const { update, notify } = useAdmin();
  const [draft, setDraft] = useState(() => lead ?? { id: '', name: '', email: '', company: '', source: 'Manual', region: 'India' as Region, status: 'New' as Status, notes: '', created: '' });
  function field<K extends keyof Lead>(key: K, value: Lead[K]) { setDraft(previous => ({ ...previous, [key]: value })); }
  return <Dialog title={lead ? 'Lead details' : 'Add lead'} close={close}>
    <form className="admin-stack" onSubmit={event => {
      event.preventDefault();
      if (!draft.name.trim() || !draft.email.trim()) {
        notify('Enter the name and email before saving.');
        return;
      }
      const next = { ...draft, name: draft.name.trim(), email: draft.email.trim(), id: lead?.id ?? crypto.randomUUID(), created: lead?.created ?? new Date().toISOString() };
      if (update(state => ({ ...state, leads: lead ? state.leads.map(item => item.id === lead.id ? next : item) : [next, ...state.leads] }), 'Lead saved')) close();
    }}>
      <Input label="Name" value={draft.name} change={v => field('name', v)} required />
      <Input label="Email" value={draft.email} change={v => field('email', v)} type="email" required />
      <Input label="Company" value={draft.company} change={v => field('company', v)} />
      <Input label="Lead source" value={draft.source} change={v => field('source', v)} />
      <Field label="Region"><select value={draft.region} onChange={e => field('region', e.target.value as Region)}>{regions.map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Status"><select value={draft.status} onChange={e => field('status', e.target.value as Status)}>{statuses.map(x => <option key={x}>{x}</option>)}</select></Field>
      <Lines label="Internal follow-up notes" value={draft.notes} change={v => field('notes', v)} />
      <button className="admin-primary" type="submit">Save lead</button>
    </form>
  </Dialog>;
}

function exportLeads(leads: Lead[]) {
  const quote = (input: string) => {
    const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(input) ? "'" + input : input;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  const rows = [['Name', 'Email', 'Company', 'Region', 'Source', 'Status', 'Notes', 'Created'],
    ...leads.map(l => [l.name, l.email, l.company, l.region, l.source, l.status, l.notes, l.created])];
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'seguevisit-demo-leads.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Leads({ region, overview }: { region: Region | 'All Regions'; overview: boolean }) {
  const { state, update } = useAdmin();
  const [filter, setFilter] = useState<Status | 'All'>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelected] = useState<string>();
  const selected = state.leads.find(lead => lead.id === selectedId);
  const regional = state.leads.filter(l => region === 'All Regions' || l.region === region);
  const filtered = regional.filter(l => (filter === 'All' || l.status === filter) &&
    [l.name, l.email, l.company, l.source].some(value => value.toLowerCase().includes(search.trim().toLowerCase())));
  const status = (id: string, value: Status) => update(s => ({ ...s, leads: s.leads.map(l => l.id === id ? { ...l, status: value } : l) }), 'Status updated');
  const shown = overview ? regional.slice(0, 5) : filtered;
  const trend = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() + i - 6);
    const leads = regional.filter(l => new Date(l.created).toDateString() === day.toDateString());
    return { day: day.toLocaleDateString(undefined, { weekday: 'short' }), India: leads.filter(l => l.region === 'India').length, Australia: leads.filter(l => l.region === 'Australia').length };
  });
  const colors = ['#c94001', '#1a6aff', '#ffb002', '#5e97ff'];
  const sources = Array.from(new Set(regional.map(l => l.source || 'Unspecified'))).map((name, i) => ({ name, value: regional.filter(l => (l.source || 'Unspecified') === name).length, fill: colors[i % colors.length] }));
  return <div className="admin-stack">
    {overview && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[['New Demo Requests', regional.filter(l => l.status === 'New').length], ['Demos Scheduled', regional.filter(l => l.status === 'Scheduled').length], ['Converted to Trial', regional.filter(l => l.status === 'Converted').length], ['Promo Banner', state.hero.promo ? 'Active' : 'Off']].map(([label, value]) =>
        <article className="admin-card" key={label}><p className="admin-muted text-sm">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></article>)}</div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <article className="admin-card min-w-0"><h2>Demo requests · last 7 days</h2><p className="admin-muted text-sm">India · orange / Australia · blue</p><div className="h-56"><ResponsiveContainer width="100%" height="100%"><LineChart data={trend}><CartesianGrid stroke="var(--color-border-light)" vertical={false} /><XAxis dataKey="day" tick={{ fill: 'var(--color-text-muted)' }} /><YAxis allowDecimals={false} width={30} tick={{ fill: 'var(--color-text-muted)' }} /><Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-primary)' }} /><Line dataKey="India" stroke="#fc6a02" strokeWidth={2} /><Line dataKey="Australia" stroke="#1a6aff" strokeWidth={2} /></LineChart></ResponsiveContainer></div></article>
        <article className="admin-card min-w-0"><h2>Lead sources</h2><div className="h-56">{sources.length ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={sources} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="78%" label /><Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-primary)' }} /></PieChart></ResponsiveContainer> : <p className="admin-muted pt-8">Lead sources appear after you add bookings.</p>}</div></article>
      </div>
      <article className="admin-card"><h2>Follow Up Needed</h2>{regional.filter(l => l.status === 'New' || l.status === 'Contacted').slice(0, 5).map(l => <div className="flex flex-wrap items-center gap-2 border-t py-2" key={l.id}><span className="mr-auto min-w-0 break-all">{l.name} · {l.region}</span>{l.status === 'New' && <button onClick={() => status(l.id, 'Contacted')}>Mark Contacted</button>}<button onClick={() => status(l.id, 'Scheduled')}>Mark Scheduled</button></div>)}{!regional.some(l => l.status === 'New' || l.status === 'Contacted') && <p className="admin-muted">No leads need follow-up.</p>}</article>
    </>}
    <section className="admin-card admin-stack">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2>{overview ? 'Recent Demo Bookings' : 'Demo Bookings'}</h2><button disabled={!regional.length || (!overview && !filtered.length)} onClick={() => exportLeads(overview ? regional : filtered)}>Export CSV</button></div>
      {!overview && <><Input label="Search leads" value={search} change={setSearch} /><Pills label="Lead status" options={['All', ...statuses]} value={filter} onChange={setFilter} /></>}
      {shown.length ? <div className="min-w-0 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Name', 'Company', 'Region', 'Source', 'Status'].map(x => <th className="p-2" key={x}>{x}</th>)}</tr></thead><tbody>{shown.map(l => <tr className="border-t" key={l.id}><td className="max-w-[220px] break-words p-2"><button className="min-w-0 break-all" onClick={() => setSelected(l.id)}>{l.name}</button><div className="admin-muted">{l.email}</div></td><td className="max-w-[220px] break-words p-2">{l.company}</td><td className="max-w-[220px] break-words p-2">{l.region}</td><td className="max-w-[220px] break-words p-2">{l.source}</td><td className="max-w-[220px] break-words p-2"><select aria-label={'Status for ' + l.name} value={l.status} onChange={e => status(l.id, e.target.value as Status)}>{statuses.map(x => <option key={x}>{x}</option>)}</select></td></tr>)}</tbody></table></div> : <p className="admin-muted">No bookings match this view.</p>}
    </section>
    {selected && <LeadDialog key={JSON.stringify(selected)} lead={selected} close={() => setSelected(undefined)} />}
  </div>;
}
