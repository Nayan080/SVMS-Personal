import { authorizeAdminRequest } from '@/lib/ai/admin-route-auth';
import { rebuildKnowledgeIndex } from '@/lib/ai/knowledge-store';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  const index = rebuildKnowledgeIndex();
  return Response.json({
    ok: true,
    indexStats: {
      version: index.version,
      rebuiltAt: index.rebuiltAt,
      chunkCount: index.chunks.length,
    },
  });
}
