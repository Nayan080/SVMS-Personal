import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface PdfChunk {
  source: string;
  page?: number;
  text: string;
}

let cachedChunks: PdfChunk[] | null = null;

export function loadPdfChunks(): PdfChunk[] {
  if (cachedChunks !== null) return cachedChunks;
  const filePath = join(process.cwd(), 'src', 'data', 'pdf-knowledge.json');
  if (!existsSync(filePath)) {
    cachedChunks = [];
    return cachedChunks;
  }
  try {
    const raw = JSON.parse(readFileSync(filePath, 'utf8')) as unknown;
    cachedChunks = Array.isArray(raw)
      ? raw.filter(
          (item): item is PdfChunk =>
            Boolean(item && typeof item === 'object' && typeof (item as PdfChunk).source === 'string' && typeof (item as PdfChunk).text === 'string'),
        )
      : [];
  } catch {
    cachedChunks = [];
  }
  return cachedChunks;
}

export function getRelevantPdfContext(query: string, maxChunks = 4, maxChars = 4000): string {
  const chunks = loadPdfChunks();
  if (chunks.length === 0 || !query.trim()) return '';

  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  if (terms.length === 0) return '';

  const scored = chunks
    .map((chunk) => {
      const lower = chunk.text.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (lower.includes(term)) score += 1;
      }
      return { chunk, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxChunks);

  if (scored.length === 0) return '';

  let total = 0;
  const parts: string[] = [];
  for (const { chunk } of scored) {
    const entry = `[${chunk.source}${chunk.page ? ` p.${chunk.page}` : ''}]\n${chunk.text.trim()}`;
    if (total + entry.length > maxChars) break;
    parts.push(entry);
    total += entry.length;
  }
  return parts.join('\n\n');
}
