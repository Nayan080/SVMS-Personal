import { Pool } from 'pg';
import { adminContent, type AdminContent, type Workspace, type WorkspaceMutation } from './content';

type WorkspaceRow = Omit<Workspace, 'role'>;
const fields = 'revision, draft, published, published_at';

let pool: Pool | undefined;

export function localPool(url: string) {
  if (process.env.NODE_ENV !== 'development') throw new Error('Local workspace is development-only');
  if (pool) return pool;
  pool = new Pool({
    connectionString: url,
    options: '-c role=service_role',
    connectionTimeoutMillis: 3000,
    statement_timeout: 8000,
    idleTimeoutMillis: 10000,
    max: 4,
    allowExitOnIdle: true,
  });
  pool.on('error', () => console.warn('Local Admin PostgreSQL connection closed'));
  return pool;
}

export async function loadLocalWorkspace(url: string, seed: () => AdminContent) {
  const db = localPool(url);
  const select = 'SELECT ' + fields + ' FROM public.admin_workspace WHERE id = 1';
  const existing = (await db.query<WorkspaceRow>(select)).rows[0];
  if (existing) return existing;

  await db.query('INSERT INTO public.admin_workspace (id, draft) VALUES (1, $1) ON CONFLICT (id) DO NOTHING', [seed()]);
  return (await db.query<WorkspaceRow>(select)).rows[0];
}

export async function changeLocalWorkspace(url: string, input: WorkspaceMutation, userId: string) {
  const db = localPool(url);
  if (input.action === 'save') {
    const result = await db.query<WorkspaceRow>(
      'UPDATE public.admin_workspace SET draft = $3, revision = revision + 1, updated_at = now(), updated_by = $2'
       + ' WHERE id = 1 AND revision = $1 RETURNING ' + fields,
      [input.revision, userId, input.content],
    );
    return result.rows[0] ? { status: 'ok' as const, data: result.rows[0] } : { status: 'conflict' as const };
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const current = (await client.query<Pick<WorkspaceRow, 'draft'>>(
      'SELECT draft FROM public.admin_workspace WHERE id = 1 AND revision = $1 FOR UPDATE', [input.revision],
    )).rows[0];
    if (!current) {
      await client.query('ROLLBACK');
      return { status: 'conflict' as const };
    }

    let content = current.draft;
    if (input.action === 'restore') {
      const previous = (await client.query<{ content: AdminContent }>(
        'SELECT content FROM public.admin_publications ORDER BY revision DESC OFFSET 1 LIMIT 1',
      )).rows[0];
      if (!previous) {
        await client.query('ROLLBACK');
        return { status: 'no-history' as const };
      }
      content = previous.content;
    }

    const result = await client.query<WorkspaceRow>(
      'UPDATE public.admin_workspace SET published = $2, published_at = now(), published_revision = revision + 1,'
       + ' revision = revision + 1, updated_at = now(), updated_by = $1 WHERE id = 1 RETURNING ' + fields,
      [userId, adminContent.parse(content)],
    );
    await client.query('COMMIT');
    return { status: 'ok' as const, data: result.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function loadLocalPublication(url: string) {
  const result = await localPool(url).query<Pick<WorkspaceRow, 'published'>>(
    'SELECT published FROM public.admin_workspace WHERE id = 1',
  );
  return result.rows[0]?.published;
}
