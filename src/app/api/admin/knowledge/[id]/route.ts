import { authorizeAdminRequest } from '@/lib/ai/admin-route-auth';
import {
  deleteDocumentRecord,
  loadDocuments,
  loadDocumentSections,
  setDocumentStatus,
} from '@/lib/ai/knowledge-store';

export const runtime = 'nodejs';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const doc = loadDocuments().find((d) => d.id === id);
  if (!doc) {
    return Response.json({ error: 'Document not found.' }, { status: 404 });
  }

  const sections = loadDocumentSections(id);
  return Response.json({ document: doc, sections });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  let body: { action?: string } = {};
  try {
    body = (await request.json()) as { action?: string };
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const action = body.action;
  if (action !== 'publish' && action !== 'unpublish') {
    return Response.json({ error: 'Action must be "publish" or "unpublish".' }, { status: 400 });
  }

  try {
    const updated = setDocumentStatus(id, action === 'publish' ? 'published' : 'draft');
    if (!updated) {
      return Response.json({ error: 'Document not found.' }, { status: 404 });
    }
    return Response.json({ document: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update document status.';
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const deleted = deleteDocumentRecord(id);
  if (!deleted) {
    return Response.json({ error: 'Document not found.' }, { status: 404 });
  }
  return Response.json({ ok: true });
}
