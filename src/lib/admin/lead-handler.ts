import { adminJson, adminSameOrigin, type AdminConfig } from './config.ts';
import { createLeadInput, leadFilters, patchLeadInput } from './lead-input.ts';
import type { AdminSession } from './sessions.ts';
import type { createLead, listLeads, updateLead } from './leads-db.ts';

const maxBytes = 32_768;

async function readBody(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return { status: 415 } as const;
  if (Number(request.headers.get('content-length')) > maxBytes) return { status: 413 } as const;
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 } as const;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return { data: JSON.parse(text + decoder.decode()) as unknown };
      bytes += value.byteLength;
      if (bytes > maxBytes) return { status: 413 } as const;
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return { status: 400 } as const;
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function makeAdminLeadHandler(deps: {
  config: () => AdminConfig | null;
  access: () => Promise<AdminSession | { status: 'disabled' }>;
  list: typeof listLeads;
  create: typeof createLead;
  update: typeof updateLead;
}) {
  return async (request: Request) => {
    const config = deps.config();
    if (!config) return adminJson({ error: 'Lead storage unavailable.' }, 503);
    const read = request.method === 'GET' || request.method === 'HEAD';
    if (!read && !adminSameOrigin(request.headers, config)) return adminJson({ error: 'Request origin is not allowed.' }, 403);

    try {
      const access = await deps.access();
      if (access.status === 'forbidden') return adminJson({ error: 'CMS access required.' }, 403);
      if (access.status !== 'authorized') return adminJson({ error: 'Sign in required.' }, 401);

      if (read) {
        const filters = leadFilters.safeParse(Object.fromEntries(new URL(request.url).searchParams));
        if (!filters.success) return adminJson({ error: 'Invalid lead filters.' }, 422);
        return adminJson(await deps.list(filters.data));
      }

      const body = await readBody(request);
      if ('status' in body) return adminJson({ error: 'Expected a JSON lead payload of at most 32 KB.' }, body.status);
      if (request.method === 'POST') {
        const input = createLeadInput.safeParse(body.data);
        if (!input.success) return adminJson({ error: 'Check the lead fields.', fieldErrors: input.error.flatten().fieldErrors }, 422);
        return adminJson({ lead: await deps.create(input.data) }, 201);
      }

      const input = patchLeadInput.safeParse(body.data);
      if (!input.success) return adminJson({ error: 'Supply a lead ID and a valid status, region, or notes.' }, 422);
      const lead = await deps.update(input.data);
      return lead ? adminJson({ lead }) : adminJson({ error: 'Lead not found.' }, 404);
    } catch {
      return adminJson({ error: 'Unable to access lead storage. Try again.' }, 503);
    }
  };
}
