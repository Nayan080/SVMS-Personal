import { randomUUID } from 'node:crypto';
import type { Lead } from '../../types/admin.ts';
import type { LeadCreate, LeadFilters, LeadPatch } from './lead-input.ts';
import { adminConfig } from './config.ts';

type Delivery = 'pending' | 'accepted' | 'uncertain';
type PublicReservation = Delivery | 'claimed' | 'conflict';
type Row = Omit<Lead, 'created' | 'totalOffices'> & {
  created_at: string | Date;
  total_offices: number | null;
};
type Insert = LeadCreate & {
  id: string;
  address?: string;
  total_offices?: number | null;
  submission_fingerprint?: string;
  delivery_state?: Delivery;
};

const fields = 'id,name,email,phone,company,region,message,address,total_offices,status,notes,source,created_at';
const fingerprintFields = 'submission_fingerprint,delivery_state';
type ReservationRow = { submission_fingerprint: string | null; delivery_state: Delivery | null };

async function backend() {
  const config = adminConfig();
  if (!config) throw new Error('Lead storage unavailable');
  if (config.mode === 'docker-local') {
    const { localPool } = await import('./local-database.ts');
    return { mode: config.mode, pool: localPool(config.database) };
  }
  const { adminDataClient } = await import('./database.ts');
  return { mode: config.mode, table: adminDataClient().from('admin_leads') };
}

function fromRow({ created_at, total_offices, ...record }: Row): Lead {
  return { ...record, created: new Date(created_at).toISOString(), totalOffices: total_offices };
}

export async function listLeads(filters: LeadFilters) {
  const db = await backend();
  let rows: Row[] = [];
  if (db.mode === 'docker-local') {
    rows = (await db.pool.query<Row>(
      'SELECT ' + fields + ' FROM public.admin_leads WHERE ($1::text IS NULL OR status = $1) AND ($2::text IS NULL OR region = $2) ORDER BY created_at DESC, id DESC',
      [filters.status ?? null, filters.region ?? null],
    )).rows;
  } else {
    const size = 500;
    for (let offset = 0; ; offset += size) {
      let query = db.table.select(fields).order('created_at', { ascending: false }).order('id', { ascending: false });
      if (filters.status) query = query.eq('status', filters.status);
      if (filters.region) query = query.eq('region', filters.region);
      const result = await query.range(offset, offset + size - 1);
      if (result.error) throw result.error;
      const batch = result.data as Row[];
      rows.push(...batch);
      if (batch.length < size) break;
    }
  }
  const search = filters.search?.toLowerCase();
  const leads = rows.map(fromRow).filter(lead => !search || [lead.name, lead.email, lead.company, lead.source, lead.phone]
    .some(value => value?.toLowerCase().includes(search)));
  return { leads, summary: { total: leads.length, new: leads.filter(lead => lead.status === 'New').length } };
}

async function localInsert(pool: Extract<Awaited<ReturnType<typeof backend>>, { mode: 'docker-local' }>['pool'], row: Insert) {
  return (await pool.query<Row>(
    'INSERT INTO public.admin_leads (id,name,email,phone,company,region,message,address,total_offices,status,notes,source,submission_fingerprint,delivery_state)'
      + ' VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO NOTHING RETURNING ' + fields,
    [row.id, row.name, row.email, row.phone, row.company, row.region, row.message, row.address ?? '', row.total_offices ?? null,
      row.status, row.notes, row.source, row.submission_fingerprint ?? null, row.delivery_state ?? null],
  )).rows[0];
}

export async function createLead(input: LeadCreate) {
  const db = await backend();
  const row = { ...input, id: randomUUID() };
  if (db.mode === 'docker-local') {
    const inserted = await localInsert(db.pool, row);
    if (!inserted) throw new Error('Could not create lead');
    return fromRow(inserted);
  }
  const result = await db.table.insert(row).select(fields).single();
  if (result.error) throw result.error;
  return fromRow(result.data as Row);
}

export async function updateLead({ id, ...patch }: LeadPatch) {
  const db = await backend();
  if (db.mode === 'docker-local') {
    const result = await db.pool.query<Row>(
      'UPDATE public.admin_leads SET status = COALESCE($2, status), region = COALESCE($3, region), notes = COALESCE($4, notes), updated_at = now() WHERE id = $1 RETURNING ' + fields,
      [id, patch.status ?? null, patch.region ?? null, patch.notes ?? null],
    );
    return result.rows[0] ? fromRow(result.rows[0]) : null;
  }
  const result = await db.table.update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id).select(fields).maybeSingle();
  if (result.error) throw result.error;
  return result.data ? fromRow(result.data as Row) : null;
}

export async function reservePublicLead(row: Insert & { submission_fingerprint: string }): Promise<PublicReservation> {
  const db = await backend();
  const insert = { ...row, delivery_state: 'pending' as const };
  let existing: ReservationRow | undefined;
  if (db.mode === 'docker-local') {
    if (await localInsert(db.pool, insert)) return 'claimed';
    existing = (await db.pool.query<ReservationRow>(
      'SELECT ' + fingerprintFields + ' FROM public.admin_leads WHERE id = $1', [row.id],
    )).rows[0];
  } else {
    const created = await db.table.upsert(insert, { onConflict: 'id', ignoreDuplicates: true }).select('id').maybeSingle();
    if (created.error) throw created.error;
    if (created.data) return 'claimed';
    const result = await db.table.select(fingerprintFields).eq('id', row.id).single();
    if (result.error) throw result.error;
    existing = result.data as ReservationRow;
  }
  return existing?.submission_fingerprint === row.submission_fingerprint && existing.delivery_state
    ? existing.delivery_state : 'conflict';
}

export async function finalizePublicLead(id: string, fingerprint: string, delivery: Exclude<Delivery, 'pending'>) {
  const db = await backend();
  if (db.mode === 'docker-local') {
    const result = await db.pool.query(
      'UPDATE public.admin_leads SET delivery_state = $3, updated_at = now() WHERE id = $1 AND submission_fingerprint = $2',
      [id, fingerprint, delivery],
    );
    if (!result.rowCount) throw new Error('Lead reservation unavailable');
    return;
  }
  const result = await db.table.update({ delivery_state: delivery, updated_at: new Date().toISOString() })
    .eq('id', id).eq('submission_fingerprint', fingerprint).select('id').single();
  if (result.error) throw result.error;
}
