import { createClient } from '@aws-amplifygen3/backend-client-js';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';
import { adminSeed } from '@/data/adminSeed';
import { adminConfig } from './access';
import { adminContent, sharedContent, type WorkspaceMutation } from './content';

export function adminDataClient() {

  const config = adminConfig();
  if (!config || config.mode !== 'amplify') throw new Error('Workspace configuration unavailable');
  return createClient(config.backend, {
    awsCredentialsProvider: fromNodeProviderChain(),
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', signal: AbortSignal.timeout(10000) }) },
  });
}
const fields = 'revision,draft,published,published_at';

export async function loadPublishedWorkspace() {
  const config = adminConfig();
  if (config?.mode === 'docker-local') {
    const { loadLocalPublication } = await import('./local-database');
    return loadLocalPublication(config.database);
  }
  const result = await adminDataClient().from('admin_workspace').select('published').eq('id', 1).maybeSingle();
  if (result.error) throw result.error;
  return result.data?.published;
}

export async function loadWorkspace() {
  const config = adminConfig();
  if (config?.mode === 'docker-local') {
    const { loadLocalWorkspace } = await import('./local-database');
    return loadLocalWorkspace(config.database, () => adminContent.parse(sharedContent(adminSeed)));
  }
  const db = adminDataClient();
  const workspace = db.from('admin_workspace');
  const current = await workspace.select(fields).eq('id', 1).maybeSingle();
  if (current.error) throw current.error;
  if (current.data) return current.data;

  const seed = await workspace.upsert({ id: 1, draft: adminContent.parse(sharedContent(adminSeed)) }, { onConflict: 'id', ignoreDuplicates: true });
  if (seed.error) throw seed.error;
  const loaded = await workspace.select(fields).eq('id', 1).single();
  if (loaded.error) throw loaded.error;
  return loaded.data;
}

export async function changeWorkspace(input: WorkspaceMutation, userId: string) {
  const config = adminConfig();
  if (config?.mode === 'docker-local') {
    const { changeLocalWorkspace } = await import('./local-database');
    return changeLocalWorkspace(config.database, input, userId);
  }
  const db = adminDataClient();
  const workspace = db.from('admin_workspace');
  const patch: Record<string, unknown> = {
    revision: input.revision + 1, updated_by: userId, updated_at: new Date().toISOString(),
  };
  if (input.action === 'save') {
    patch.draft = input.content;
  } else {
    const current = await workspace.select(fields).eq('id', 1).eq('revision', input.revision).maybeSingle();
    if (current.error) throw current.error;
    if (!current.data) return { status: 'conflict' as const };
    let content = current.data.draft;
    if (input.action === 'restore') {
      const history = await db.from('admin_publications').select('content').order('revision', { ascending: false }).range(1, 1).maybeSingle();
      if (history.error) throw history.error;
      if (!history.data) return { status: 'no-history' as const };
      content = history.data.content;
    }
    patch.published = adminContent.parse(content);
    patch.published_at = patch.updated_at;
    patch.published_revision = patch.revision;
  }
  const result = await workspace.update(patch).eq('id', 1).eq('revision', input.revision).select(fields).maybeSingle();
  if (result.error) throw result.error;
  return result.data ? { status: 'ok' as const, data: result.data } : { status: 'conflict' as const };
}
