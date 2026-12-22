import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';

export type SupportedDocType = 'pdf' | 'md' | 'txt';

export interface ExtractedSection {
  id: string;
  title: string;
  text: string;
  page?: number;
}

export interface ParsedDocumentResult {
  docType: SupportedDocType;
  sha256: string;
  pageCount: number;
  sections: ExtractedSection[];
  rawTextPreview: string;
}

export const MAX_KNOWLEDGE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.md', '.markdown', '.txt']);

export function detectDocType(fileName: string, mimeType?: string): SupportedDocType | null {
  const lower = fileName.trim().toLowerCase();
  const ext = lower.slice(lower.lastIndexOf('.'));
  if (!ALLOWED_EXTENSIONS.has(ext)) return null;

  if (ext === '.pdf') {
    if (mimeType && mimeType !== 'application/pdf' && mimeType !== 'application/octet-stream') {
      return null;
    }
    return 'pdf';
  }
  if (ext === '.md' || ext === '.markdown') return 'md';
  if (ext === '.txt') return 'txt';
  return null;
}

export function sanitizeUntrustedText(input: string): string {
  // Strip null bytes and non-printable control characters except newline/tab
  return input
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

function splitIntoSections(text: string, defaultTitle: string, page?: number): ExtractedSection[] {
  const cleaned = sanitizeUntrustedText(text);
  if (!cleaned) return [];

  const lines = cleaned.split('\n');
  const sections: ExtractedSection[] = [];
  let currentTitle = defaultTitle;
  let buffer: string[] = [];

  const flush = () => {
    const body = buffer.join('\n').trim();
    if (body.length >= 20) {
      sections.push({
        id: `sec-${sections.length + 1}`,
        title: currentTitle,
        text: body,
        ...(page !== undefined ? { page } : {}),
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      flush();
      currentTitle = headingMatch[1].trim().slice(0, 120);
    } else {
      buffer.push(line);
      if (buffer.join('\n').length >= 1200 && line.trim() === '') {
        flush();
      }
    }
  }
  flush();

  if (sections.length === 0 && cleaned.length > 0) {
    sections.push({
      id: 'sec-1',
      title: defaultTitle,
      text: cleaned.slice(0, 2000),
      ...(page !== undefined ? { page } : {}),
    });
  }

  return sections;
}

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

function extractTextFromPdfStream(streamText: string): string {
  const chunks: string[] = [];
  // Match Tj and TJ operators inside BT ... ET blocks or standalone
  const tjMatches = streamText.matchAll(/\(([^()]*|\\[()\\nrt])*\)\s*Tj/g);
  for (const match of tjMatches) {
    const inner = match[0].replace(/\)\s*Tj$/, '').slice(1);
    chunks.push(decodePdfLiteralString(inner));
  }

  const tjArrayMatches = streamText.matchAll(/\[([^\]]*)\]\s*TJ/g);
  for (const match of tjArrayMatches) {
    const inner = match[1];
    const parts = inner.matchAll(/\(([^()]*|\\[()\\nrt])*\)/g);
    const line: string[] = [];
    for (const part of parts) {
      line.push(decodePdfLiteralString(part[0].slice(1, -1)));
    }
    if (line.length > 0) chunks.push(line.join(''));
  }

  return chunks.join(' ').replace(/\s+/g, ' ').trim();
}

function extractPdfPages(buffer: Buffer): { pages: string[]; pageCount: number } {
  const header = buffer.subarray(0, 8).toString('latin1');
  if (!header.startsWith('%PDF-')) {
    throw new Error('Invalid PDF file: missing %PDF- header.');
  }

  const latin = buffer.toString('latin1');
  if (/\/Encrypt\b/.test(latin)) {
    throw new Error('Encrypted or password-protected PDFs are not supported.');
  }

  const pageMatches = latin.match(/\/Type\s*\/Page\b/g);
  const estimatedPageCount = Math.max(1, pageMatches ? pageMatches.length : 1);

  const pages: string[] = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRegex.exec(latin)) !== null) {
    const rawStream = Buffer.from(match[1], 'latin1');
    let decoded = '';
    try {
      decoded = inflateSync(rawStream).toString('latin1');
    } catch {
      decoded = rawStream.toString('latin1');
    }

    if (decoded.includes('Tj') || decoded.includes('TJ')) {
      const text = extractTextFromPdfStream(decoded);
      if (text.length >= 10) {
        pages.push(text);
      }
    }
  }

  return { pages, pageCount: estimatedPageCount };
}

export function parseDocumentBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType?: string,
): ParsedDocumentResult {
  if (buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > MAX_KNOWLEDGE_FILE_BYTES) {
    throw new Error(`File exceeds maximum allowed size of ${MAX_KNOWLEDGE_FILE_BYTES / (1024 * 1024)} MB.`);
  }

  const docType = detectDocType(fileName, mimeType);
  if (!docType) {
    throw new Error('Unsupported file type. Only PDF, Markdown (.md), and TXT (.txt) files are allowed.');
  }

  const sha256 = createHash('sha256').update(buffer).digest('hex');

  if (docType === 'pdf') {
    const { pages, pageCount } = extractPdfPages(buffer);
    const sections: ExtractedSection[] = [];
    pages.forEach((pageText, idx) => {
      const pageNum = idx + 1;
      const pageSections = splitIntoSections(pageText, `${fileName} (Page ${pageNum})`, pageNum);
      sections.push(...pageSections);
    });

    if (sections.length === 0) {
      throw new Error(
        'No readable text could be extracted from this PDF. It may be a scanned image-only PDF or use unsupported encoding.',
      );
    }

    return {
      docType,
      sha256,
      pageCount,
      sections,
      rawTextPreview: sections
        .slice(0, 5)
        .map((s) => `[Page ${s.page ?? 1}] ${s.text}`)
        .join('\n\n')
        .slice(0, 4000),
    };
  }

  const text = sanitizeUntrustedText(buffer.toString('utf8'));
  if (!text || text.length < 10) {
    throw new Error('Document contains no readable text content.');
  }

  const sections = splitIntoSections(text, fileName.replace(/\.(md|markdown|txt)$/i, ''));
  return {
    docType,
    sha256,
    pageCount: 1,
    sections,
    rawTextPreview: text.slice(0, 4000),
  };
}
