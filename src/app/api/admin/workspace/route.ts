import { adminAccess, adminConfig } from '@/lib/admin/access';
import { adminJson as json, adminSameOrigin } from '@/lib/admin/config';
import { changeWorkspace, loadWorkspace } from '@/lib/admin/database';
import { workspaceMutation } from '@/lib/admin/content';

import { revalidatePath } from 'next/cache';

export async function GET() {
  if (!adminConfig()) return json({ error: 'Workspace unavailable.' }, 404);
  try {
    const access = await adminAccess();
    if (access.status === 'forbidden') return json({ error: 'CMS access required.' }, 403);
    if (access.status !== 'authorized') return json({ error: 'Sign in required.' }, 401);
    const { user } = access;
    return json({ ...await loadWorkspace(), role: user.role });
  } catch {
    return json({ error: 'Unable to load the shared workspace. Try again.' }, 503);
  }
}

export async function PUT(request: Request) {
  const config = adminConfig();
  if (!config) return json({ error: 'Workspace unavailable.' }, 404);
  if (!adminSameOrigin(request.headers, config)) return json({ error: 'Request origin is not allowed.' }, 403);
  try {
    const access = await adminAccess();
    if (access.status === 'forbidden') return json({ error: 'CMS access required.' }, 403);
    if (access.status !== 'authorized') return json({ error: 'Sign in required.' }, 401);
    const { user } = access;
    const reader = request.body?.getReader();
    if (!reader || request.headers.get('content-type')?.split(';')[0] !== 'application/json') return json({ error: 'Expected JSON.' }, 415);
    const decoder = new TextDecoder();
    let length = 0;
    let body = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 256_000) {
        await reader.cancel();
        return json({ error: 'Workspace exceeds the 256 KB save limit.' }, 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    let parsed: unknown;
    try { parsed = JSON.parse(body + decoder.decode()); } catch { return json({ error: 'Invalid JSON.' }, 400); }
    const input = workspaceMutation.safeParse(parsed);
    if (!input.success) return json({ error: 'Check workspace fields and use HTTPS or site-relative media URLs.' }, 422);
    if (input.data.action !== 'save' && user.role !== 'publisher') return json({ error: 'Publisher access required.' }, 403);
    const result = await changeWorkspace(input.data, user.id);
    if (result.status === 'conflict') return json({ error: 'The workspace changed elsewhere. Reload it before saving.', code: 'revision_conflict' }, 409);
    if (result.status === 'no-history') return json({ error: 'There is no earlier publication to restore.' }, 409);
    if (input.data.action !== 'save') revalidatePath('/', 'layout');
    return json({ ...result.data, role: user.role });
  } catch {
    return json({ error: 'Unable to update the shared workspace. Try again.' }, 503);
  }
}
