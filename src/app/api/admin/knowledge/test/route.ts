import { authorizeAdminRequest } from '@/lib/ai/admin-route-auth';
import { answerFromKnowledgeBase } from '@/lib/ai/knowledge-engine';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  let body: { query?: string } = {};
  try {
    body = (await request.json()) as { query?: string };
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) {
    return Response.json({ error: 'Query is required.' }, { status: 400 });
  }

  const result = answerFromKnowledgeBase(query);
  return Response.json(result);
}
