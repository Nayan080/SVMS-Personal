import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { ExtractedSection, SupportedDocType } from './document-parser.ts';

export type DocumentStatus = 'draft' | 'published' | 'error';

export interface KnowledgeDocument {
  id: string;
  name: string;
  docType: SupportedDocType;
  sizeBytes: number;
  sha256: string;
  version: number;
  replacesId?: string;
  status: DocumentStatus;
  uploadDate: string;
  updatedAt: string;
  pageCount: number;
  sectionCount: number;
  rawTextPreview: string;
  storagePath: string;
  error?: string;
  duplicateOf?: string;
}

export interface IndexedChunk {
  id: string;
  docId: string;
  source: string;
  title: string;
  text: string;
  page?: number;
  version: number;
  updatedAt: string;
}

export interface KnowledgeIndex {
  version: number;
  rebuiltAt: string;
  chunks: IndexedChunk[];
}

export interface S3KnowledgeConfig {
  bucket: string;
  region: string;
  prefix: string;
}

export function getS3KnowledgeConfig(env = process.env): S3KnowledgeConfig | null {
  const bucket = env.AWS_S3_KNOWLEDGE_BUCKET?.trim();
  const region = env.AWS_REGION?.trim();
  if (!bucket || !region) return null;
  const prefix = (env.AWS_S3_KNOWLEDGE_PREFIX?.trim() || 'knowledge-base').replace(/^\/+|\/+$/g, '');
  return { bucket, region, prefix };
}

function getBaseDir(): string {
  const dir = resolve(process.cwd(), '.data', 'knowledge-base');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

function getDocsDir(): string {
  const dir = join(getBaseDir(), 'documents');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

function getMetadataPath(): string {
  return join(getBaseDir(), 'metadata.json');
}

function getIndexPath(): string {
  return join(getBaseDir(), 'index.json');
}

function getSectionsPath(docId: string): string {
  return join(getDocsDir(), `${docId}.sections.json`);
}

export function loadDocuments(): KnowledgeDocument[] {
  const path = getMetadataPath();
  if (!existsSync(path)) return [];
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as unknown;
    return Array.isArray(raw) ? (raw as KnowledgeDocument[]) : [];
  } catch {
    return [];
  }
}

export function saveDocuments(docs: KnowledgeDocument[]): void {
  writeFileSync(getMetadataPath(), JSON.stringify(docs, null, 2), 'utf8');
}

export function loadDocumentSections(docId: string): ExtractedSection[] {
  const path = getSectionsPath(docId);
  if (!existsSync(path)) return [];
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as unknown;
    return Array.isArray(raw) ? (raw as ExtractedSection[]) : [];
  } catch {
    return [];
  }
}

export function saveDocumentSections(docId: string, sections: ExtractedSection[]): void {
  writeFileSync(getSectionsPath(docId), JSON.stringify(sections, null, 2), 'utf8');
}

export function saveRawDocument(docId: string, ext: string, buffer: Buffer): string {
  const safeExt = ext.replace(/[^a-z0-9.]/gi, '');
  const filePath = join(getDocsDir(), `${docId}${safeExt}`);
  writeFileSync(filePath, buffer);
  return filePath;
}

export function loadKnowledgeIndex(): KnowledgeIndex {
  const path = getIndexPath();
  if (!existsSync(path)) {
    return { version: 1, rebuiltAt: new Date(0).toISOString(), chunks: [] };
  }
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as KnowledgeIndex;
    if (raw && Array.isArray(raw.chunks)) return raw;
  } catch {
    // fall through
  }
  return { version: 1, rebuiltAt: new Date(0).toISOString(), chunks: [] };
}

export function rebuildKnowledgeIndex(): KnowledgeIndex {
  const docs = loadDocuments();
  const publishedDocs = docs.filter((d) => d.status === 'published');
  const chunks: IndexedChunk[] = [];

  for (const doc of publishedDocs) {
    const sections = loadDocumentSections(doc.id);
    for (const sec of sections) {
      chunks.push({
        id: `${doc.id}:${sec.id}`,
        docId: doc.id,
        source: doc.name,
        title: sec.title,
        text: sec.text,
        page: sec.page,
        version: doc.version,
        updatedAt: doc.updatedAt,
      });
    }
  }

  const prev = loadKnowledgeIndex();
  const next: KnowledgeIndex = {
    version: (prev.version || 0) + 1,
    rebuiltAt: new Date().toISOString(),
    chunks,
  };
  writeFileSync(getIndexPath(), JSON.stringify(next, null, 2), 'utf8');
  return next;
}

export function createDocumentRecord(params: {
  name: string;
  docType: SupportedDocType;
  sizeBytes: number;
  sha256: string;
  pageCount: number;
  sections: ExtractedSection[];
  rawTextPreview: string;
  buffer: Buffer;
  replacesId?: string;
}): { doc: KnowledgeDocument; duplicateWarning?: string } {
  const docs = loadDocuments();
  const duplicate = docs.find((d) => d.sha256 === params.sha256 && d.id !== params.replacesId);
  const now = new Date().toISOString();
  const id = randomUUID();

  let version = 1;
  if (params.replacesId) {
    const oldDoc = docs.find((d) => d.id === params.replacesId);
    if (oldDoc) {
      version = oldDoc.version + 1;
      // Unpublish old version so outdated indexed content is removed
      oldDoc.status = 'draft';
      oldDoc.updatedAt = now;
    }
  }

  const ext = params.docType === 'pdf' ? '.pdf' : params.docType === 'md' ? '.md' : '.txt';
  const storagePath = saveRawDocument(id, ext, params.buffer);
  saveDocumentSections(id, params.sections);

  const doc: KnowledgeDocument = {
    id,
    name: params.name,
    docType: params.docType,
    sizeBytes: params.sizeBytes,
    sha256: params.sha256,
    version,
    ...(params.replacesId ? { replacesId: params.replacesId } : {}),
    status: 'draft',
    uploadDate: now,
    updatedAt: now,
    pageCount: params.pageCount,
    sectionCount: params.sections.length,
    rawTextPreview: params.rawTextPreview,
    storagePath,
    ...(duplicate ? { duplicateOf: duplicate.name } : {}),
  };

  docs.unshift(doc);
  saveDocuments(docs);
  if (params.replacesId) {
    rebuildKnowledgeIndex();
  }

  return {
    doc,
    duplicateWarning: duplicate
      ? `This file has the same content hash as existing document "${duplicate.name}".`
      : undefined,
  };
}

export function setDocumentStatus(id: string, status: DocumentStatus, error?: string): KnowledgeDocument | null {
  const docs = loadDocuments();
  const doc = docs.find((d) => d.id === id);
  if (!doc) return null;

  if (status === 'published' && doc.sectionCount === 0) {
    throw new Error('Cannot publish an empty document with no extracted sections.');
  }

  doc.status = status;
  doc.updatedAt = new Date().toISOString();
  if (error !== undefined) doc.error = error;
  else delete doc.error;

  saveDocuments(docs);
  rebuildKnowledgeIndex();
  return doc;
}

export function deleteDocumentRecord(id: string): boolean {
  const docs = loadDocuments();
  const idx = docs.findIndex((d) => d.id === id);
  if (idx === -1) return false;

  const [removed] = docs.splice(idx, 1);
  saveDocuments(docs);

  try {
    if (removed.storagePath && existsSync(removed.storagePath)) {
      unlinkSync(removed.storagePath);
    }
    const secPath = getSectionsPath(id);
    if (existsSync(secPath)) unlinkSync(secPath);
  } catch {
    // ignore cleanup errors
  }

  rebuildKnowledgeIndex();
  return true;
}
