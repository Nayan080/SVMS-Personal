import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { productKnowledge } from '../../data/ai-knowledge.ts';
import { loadKnowledgeIndex } from './knowledge-store.ts';
import type { ChatProvider } from './provider.ts';

export interface KnowledgeEntry {
  id: string;
  source: string;
  title: string;
  text: string;
  page?: number;
  version: number;
  isBuiltin: boolean;
}

export interface KnowledgeAnswer {
  answer: string;
  matched: boolean;
  sources: Array<{ source: string; title: string; page?: number }>;
  confidence: number;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'can', 'to', 'of', 'in', 'for', 'on', 'with',
  'at', 'by', 'from', 'as', 'into', 'about', 'like', 'through', 'after',
  'over', 'between', 'out', 'against', 'during', 'without', 'before',
  'under', 'around', 'among', 'and', 'or', 'but', 'if', 'then', 'else',
  'when', 'up', 'down', 'what', 'which', 'who', 'whom', 'this', 'that',
  'these', 'those', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'it', 'its',
  'how', 'why', 'where', 'tell', 'please', 'explain',
]);

const EXPIRED_OR_CONFLICT_PATTERNS = [
  /\bexpired\s+promotion\b/i,
  /\bunresolved\s+conflict\b/i,
  /\bdeprecated\s+offer\b/i,
  /\binternal[- ]only\b/i,
];

function isSafeKnowledgeText(text: string): boolean {
  return !EXPIRED_OR_CONFLICT_PATTERNS.some((re) => re.test(text));
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function bigrams(word: string): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < word.length - 1; i++) {
    set.add(word.slice(i, i + 2));
  }
  return set;
}

function fuzzyWordMatch(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) return 0.85;
  if (a.length < 4 || b.length < 4) return 0;
  const bgA = bigrams(a);
  const bgB = bigrams(b);
  let overlap = 0;
  for (const g of bgA) {
    if (bgB.has(g)) overlap++;
  }
  const dice = (2 * overlap) / (bgA.size + bgB.size);
  return dice >= 0.72 ? dice * 0.8 : 0;
}

function loadBuiltinEntries(): KnowledgeEntry[] {
  const entries: KnowledgeEntry[] = [];

  entries.push({
    id: 'builtin-overview',
    source: 'SegueVisit Product Overview',
    title: 'Overview & Reception App',
    text: `${productKnowledge.overview} ${productKnowledge.reception}`,
    version: 1,
    isBuiltin: true,
  });

  if (productKnowledge.visitor.length > 0) {
    entries.push({
      id: 'builtin-visitor',
      source: 'SegueVisit Visitor Workflow',
      title: 'Visitor Management Steps',
      text: productKnowledge.visitor.map((s) => `${s.title}: ${s.desc}`).join(' '),
      version: 1,
      isBuiltin: true,
    });
  }

  if (productKnowledge.attendance.length > 0) {
    entries.push({
      id: 'builtin-attendance',
      source: 'SegueVisit Attendance Workflow',
      title: 'Staff Attendance Steps',
      text: productKnowledge.attendance.map((s) => `${s.title}: ${s.desc}`).join(' '),
      version: 1,
      isBuiltin: true,
    });
  }

  entries.push(
    {
      id: 'builtin-industries',
      source: 'SegueVisit Industries',
      title: 'Supported Industries',
      text: `SegueVisit supports: ${productKnowledge.industries.join(', ')}.`,
      version: 1,
      isBuiltin: true,
    },
    {
      id: 'builtin-hardware',
      source: 'SegueVisit Hardware',
      title: 'Hardware & Badge Printing',
      text: productKnowledge.hardware,
      version: 1,
      isBuiltin: true,
    },
    {
      id: 'builtin-commercial',
      source: 'SegueVisit Pricing & Trial',
      title: 'Pricing & Trial Information',
      text: productKnowledge.commercial,
      version: 1,
      isBuiltin: true,
    },
    {
      id: 'builtin-demo',
      source: 'SegueVisit Demo & Contact',
      title: 'Book a Demo & Contact',
      text: `${productKnowledge.demo} Contact email: ${productKnowledge.contact.email}. Regions: ${productKnowledge.contact.phones.map((p) => p.region).join(', ')}.`,
      version: 1,
      isBuiltin: true,
    },
  );

  productKnowledge.questions.forEach((qa, idx) => {
    if (isSafeKnowledgeText(qa.q) && isSafeKnowledgeText(qa.a)) {
      entries.push({
        id: `builtin-faq-${idx + 1}`,
        source: 'SegueVisit FAQ',
        title: qa.q,
        text: `${qa.q} ${qa.a}`,
        version: 1,
        isBuiltin: true,
      });
    }
  });

  // Optional external seguevisit_rag_knowledge_base.md if present in repo root
  const mdPath = join(process.cwd(), 'seguevisit_rag_knowledge_base.md');
  if (existsSync(mdPath)) {
    try {
      const md = readFileSync(mdPath, 'utf8');
      const blocks = md.split(/\n(?=#{1,3}\s+)/);
      blocks.forEach((block, idx) => {
        const trimmed = block.trim();
        if (trimmed.length >= 20 && isSafeKnowledgeText(trimmed)) {
          const firstLine = trimmed.split('\n')[0].replace(/^#+\s*/, '').trim();
          entries.push({
            id: `builtin-md-${idx + 1}`,
            source: 'seguevisit_rag_knowledge_base.md',
            title: firstLine || `Section ${idx + 1}`,
            text: trimmed,
            version: 1,
            isBuiltin: true,
          });
        }
      });
    } catch {
      // ignore if unreadable
    }
  }

  return entries;
}

export function getAllSearchableEntries(): KnowledgeEntry[] {
  const builtin = loadBuiltinEntries();
  const index = loadKnowledgeIndex();
  const dynamicEntries: KnowledgeEntry[] = index.chunks
    .filter((c) => isSafeKnowledgeText(c.text))
    .map((c) => ({
      id: c.id,
      source: c.source,
      title: c.title,
      text: c.text,
      page: c.page,
      version: c.version,
      isBuiltin: false,
    }));
  return [...dynamicEntries, ...builtin];
}

export function answerFromKnowledgeBase(query: string): KnowledgeAnswer {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      answer: 'Please enter a question about SegueVisit.',
      matched: false,
      sources: [],
      confidence: 0,
    };
  }

  const queryTokens = tokenize(trimmed);
  if (queryTokens.length === 0) {
    return {
      answer:
        'I could not identify specific keywords in your question. You can ask about visitor management, staff attendance, hardware requirements, pricing, or booking a demo.',
      matched: false,
      sources: [],
      confidence: 0,
    };
  }

  const entries = getAllSearchableEntries();
  const lowerQuery = trimmed.toLowerCase();

  const scored = entries
    .map((entry) => {
      const titleLower = entry.title.toLowerCase();
      const textLower = entry.text.toLowerCase();
      const entryTokens = tokenize(`${entry.title} ${entry.text}`);

      let score = 0;
      // Exact phrase boost
      if (titleLower.includes(lowerQuery) || textLower.includes(lowerQuery)) {
        score += 5;
      }

      for (const qt of queryTokens) {
        let best = 0;
        for (const et of entryTokens) {
          const m = fuzzyWordMatch(qt, et);
          if (m > best) best = m;
          if (best === 1) break;
        }
        if (titleLower.includes(qt)) best += 0.35;
        score += best;
      }

      // Normalize by query length and slightly prefer newer published versions
      const normalized = score / queryTokens.length + (entry.isBuiltin ? 0 : 0.05 * entry.version);
      return { entry, score: normalized };
    })
    .filter((item) => item.score >= 0.45)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      answer:
        "I don't have verified information on that in the current knowledge base. Please check our [Pricing](/pricing) or [Book a demo](/book-a-demo) pages, or contact our team directly for accurate details.",
      matched: false,
      sources: [],
      confidence: 0,
    };
  }

  const top = scored.slice(0, 3);
  const primary = top[0];
  const sources = top.map(({ entry }) => ({
    source: entry.source,
    title: entry.title,
    ...(entry.page !== undefined ? { page: entry.page } : {}),
  }));

  const formattedParts = top.map(({ entry }) => {
    const ref = `${entry.source}${entry.page ? `, p.${entry.page}` : ''}`;
    const snippet = entry.text.length > 500 ? `${entry.text.slice(0, 497).trim()}...` : entry.text;
    return `**${entry.title}**\n${snippet}\n_Source: ${ref}_`;
  });

  return {
    answer: formattedParts.join('\n\n'),
    matched: true,
    sources,
    confidence: Math.min(1, Number((primary.score / 2).toFixed(2))),
  };
}

export const knowledgeProvider: ChatProvider = async function* (messages, signal) {
  if (signal.aborted) return;
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const query = lastUser?.content ?? '';
  const result = answerFromKnowledgeBase(query);
  // Stream in small chunks to preserve the existing SSE streaming contract
  const words = result.answer.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 6) {
    if (signal.aborted) return;
    yield words.slice(i, i + 6).join('');
  }
};
