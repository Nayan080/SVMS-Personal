'use client';

import { CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export function TrendChart({ trend }: { trend: { day: string; India: number; Australia: number }[] }) {
  return <ResponsiveContainer width="100%" height="100%"><LineChart data={trend}><CartesianGrid stroke="var(--color-border-light)" vertical={false} /><XAxis dataKey="day" tick={{ fill: 'var(--color-text-muted)' }} /><YAxis allowDecimals={false} width={30} tick={{ fill: 'var(--color-text-muted)' }} /><Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-primary)' }} /><Line dataKey="India" stroke="var(--brand-orange)" strokeWidth={2} /><Line dataKey="Australia" stroke="#1a6aff" strokeWidth={2} /></LineChart></ResponsiveContainer>;
}

export function SourcesChart({ sources }: { sources: { name: string; value: number; fill: string }[] }) {
  return <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={sources} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="78%" label /><Tooltip contentStyle={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-primary)' }} /></PieChart></ResponsiveContainer>;
}
