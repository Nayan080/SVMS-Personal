import { authorizeAdminRequest } from '@/lib/ai/admin-route-auth';
import { parseDocumentBuffer } from '@/lib/ai/document-parser';
import {
  createDocumentRecord,
  getS3KnowledgeConfig,
  loadDocuments,
  loadKnowledgeIndex,
} from '@/lib/ai/knowledge-store';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  const documents = loadDocuments();
  const index = loadKnowledgeIndex();
  const s3Config = getS3KnowledgeConfig();

  return Response.json({
    documents,
    indexStats: {
      version: index.version,
      rebuiltAt: index.rebuiltAt,
      chunkCount: index.chunks.length,
    },
    storageMode: s3Config ? 's3-configured' : 'local',
  });
}

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) {
    return Response.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const replacesId = formData.get('replacesId');

    if (!(file instanceof File)) {
      return Response.json({ error: 'No file provided.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const parsed = parseDocumentBuffer(buffer, file.name, file.type);

    const { doc, duplicateWarning } = createDocumentRecord({
      name: file.name,
      docType: parsed.docType,
      sizeBytes: buffer.length,
      sha256: parsed.sha256,
      pageCount: parsed.pageCount,
      sections: parsed.sections,
      rawTextPreview: parsed.rawTextPreview,
      buffer,
      replacesId: typeof replacesId === 'string' && replacesId.trim() ? replacesId.trim() : undefined,
    });

    return Response.json({ document: doc, duplicateWarning }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process uploaded document.';
    return Response.json({ error: message }, { status: 400 });
  }
}
