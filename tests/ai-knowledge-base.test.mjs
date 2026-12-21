import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { parseDocumentBuffer } from '../src/lib/ai/document-parser.ts';
import {
  createDocumentRecord,
  deleteDocumentRecord,
  loadKnowledgeIndex,
  setDocumentStatus,
} from '../src/lib/ai/knowledge-store.ts';
import { answerFromKnowledgeBase } from '../src/lib/ai/knowledge-engine.ts';
import { authorizeAdminRequest } from '../src/lib/ai/admin-auth.ts';

function buildMinimalPdf(text) {
  const streamContent = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
  const compressed = deflateSync(Buffer.from(streamContent, 'latin1'));
  const header = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Page >>\nendobj\n2 0 obj\n<< /Length ' + compressed.length + ' >>\nstream\n', 'latin1');
  const footer = Buffer.from('\nendstream\nendobj\n%%EOF', 'latin1');
  return Buffer.concat([header, compressed, footer]);
}

test('parses markdown and PDF with page references, rejects scanned/empty PDFs', () => {
  const md = parseDocumentBuffer(Buffer.from('# Kiosk Setup\nInstall the Android app on a tablet.'), 'kiosk.md', 'text/markdown');
  assert.equal(md.docType, 'md');
  assert.equal(md.sections.length, 1);
  assert.equal(md.sections[0].title, 'Kiosk Setup');

  const pdfBuf = buildMinimalPdf('Brother QL-810W badge printer setup guide');
  const pdf = parseDocumentBuffer(pdfBuf, 'printer.pdf', 'application/pdf');
  assert.equal(pdf.docType, 'pdf');
  assert.equal(pdf.sections[0].page, 1);
  assert.match(pdf.sections[0].text, /Brother QL-810W/);

  const scannedPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Page >>\nendobj\n%%EOF', 'latin1');
  assert.throws(() => parseDocumentBuffer(scannedPdf, 'scanned.pdf', 'application/pdf'), /No readable text/);
  assert.throws(() => parseDocumentBuffer(Buffer.from('hello'), 'bad.exe'), /Unsupported file type/);
});

test('knowledge store versioning, publishing, duplicate detection, and search engine', () => {
  const buf = Buffer.from('# Visitor Badge\nVisitors receive a printed badge at reception.', 'utf8');
  const parsed = parseDocumentBuffer(buf, 'badge-guide.md');

  const { doc } = createDocumentRecord({
    name: 'badge-guide.md',
    docType: parsed.docType,
    sizeBytes: buf.length,
    sha256: parsed.sha256,
    pageCount: parsed.pageCount,
    sections: parsed.sections,
    rawTextPreview: parsed.rawTextPreview,
    buffer: buf,
  });

  // Duplicate detection
  const dup = createDocumentRecord({
    name: 'badge-guide-copy.md',
    docType: parsed.docType,
    sizeBytes: buf.length,
    sha256: parsed.sha256,
    pageCount: parsed.pageCount,
    sections: parsed.sections,
    rawTextPreview: parsed.rawTextPreview,
    buffer: buf,
  });
  assert.ok(dup.duplicateWarning);

  // Draft should not be in published index yet
  let idx = loadKnowledgeIndex();
  assert.equal(idx.chunks.some((c) => c.docId === doc.id), false);

  // Publish
  setDocumentStatus(doc.id, 'published');
  idx = loadKnowledgeIndex();
  assert.equal(idx.chunks.some((c) => c.docId === doc.id), true);

  // Search engine finds published content
  const res = answerFromKnowledgeBase('printed badge at reception');
  assert.equal(res.matched, true);
  assert.ok(res.sources.some((s) => s.source === 'badge-guide.md'));

  // Built-in knowledge works without API keys
  const builtinRes = answerFromKnowledgeBase('How does staff attendance work?');
  assert.equal(builtinRes.matched, true);

  // Fallback on unknown query
  const fallback = answerFromKnowledgeBase('quantum flux capacitor 9999');
  assert.equal(fallback.matched, false);

  // Cleanup
  deleteDocumentRecord(doc.id);
  deleteDocumentRecord(dup.doc.id);
});

test('admin auth fails closed in production without ADMIN_API_SECRET', () => {
  const req = new Request('http://localhost/api/admin/knowledge');
  const prodNoSecret = authorizeAdminRequest(req, { NODE_ENV: 'production' });
  assert.equal(prodNoSecret.ok, false);
  if (!prodNoSecret.ok) assert.equal(prodNoSecret.status, 503);

  const secret = 'super-secure-admin-secret-12345';
  const prodValid = authorizeAdminRequest(
    new Request('http://localhost/api/admin/knowledge', {
      headers: { Authorization: `Bearer ${secret}` },
    }),
    { NODE_ENV: 'production', ADMIN_API_SECRET: secret },
  );
  assert.equal(prodValid.ok, true);
});
