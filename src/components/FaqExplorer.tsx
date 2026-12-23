'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { areVisibleAnswersOpen, toggleVisibleAnswers } from '@/lib/faq-state';
import { FAQ_CATEGORIES, FaqCategoryId, type FaqItem } from '@/data/faq';

const PAGE_SIZE = 6;
const paginationButton = 'min-h-10 min-w-10 rounded-full border border-gray-200 bg-surface-50 px-3 text-sm font-semibold text-ink-800 hover:bg-surface-100 disabled:opacity-50';

export function FaqExplorer({ faqs }: { faqs: FaqItem[] }) {
  const [category, setCategory] = useState<FaqCategoryId>('all');
  const [query, setQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(['att-1']));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((item) => {
      if (category !== 'all' && item.cat !== category) return false;
      if (!q) return true;
      return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    });
  }, [category, faqs, query]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const showPagination = category === 'all' && pageCount > 1;
  const start = showPagination ? (currentPage - 1) * PAGE_SIZE : 0;
  const visible = showPagination ? filtered.slice(start, start + PAGE_SIZE) : filtered;
  const visibleIds = visible.map((item) => item.id);
  const allOpen = areVisibleAnswersOpen(openIds, visibleIds);

  function toggleOne(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setOpenIds((previous) => toggleVisibleAnswers(previous, visibleIds));
  }

  return (
    <div>
      <div className="rounded-2xl bg-white border border-gray-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search questions (e.g. QR code, secret code, Excel export, Super Admin)"
            aria-label="Search frequently asked questions"
            className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-2.5 text-base sm:text-sm focus:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(faqs.some(faq => faq.cat === 'general') ? [...FAQ_CATEGORIES, { id: 'general' as const, label: 'General' }] : FAQ_CATEGORIES).map((c) => {
              const count = c.id === 'all' ? faqs.length : faqs.filter((f) => f.cat === c.id).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    if (category === c.id) return;
                    setCategory(c.id);
                    setCurrentPage(1);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    category === c.id
                      ? 'bg-brand-600 text-[#0a0a0c] border-brand-600'
                      : 'bg-surface-50 text-ink-800 border-gray-200 hover:bg-surface-100'
                  }`}
                >
                  {c.label} ({count})
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-semibold text-ink-600 hover:text-ink-950 whitespace-nowrap"
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-gray-200 p-10 text-center text-sm text-ink-500">
            No matching questions found. Try clearing your search filter.
          </div>
        ) : (
          visible.map((item) => {
            const open = openIds.has(item.id);
            return (
              <div key={item.id} className="rounded-2xl bg-white border border-gray-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleOne(item.id)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left faq-question transition-colors"
                >
                  <span className="text-sm font-semibold text-ink-950">{item.q}</span>
                  {open ? (
                    <ChevronUp className="w-4 h-4 text-ink-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink-400 shrink-0" />
                  )}
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-ink-600 leading-relaxed border-t border-gray-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {showPagination && (
        <nav aria-label="FAQ pagination" className="mt-5 flex flex-col items-center gap-2">
          <p role="status" className="text-sm text-ink-600">
            Showing {start + 1}&ndash;{start + visible.length} of {filtered.length} questions
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}
              className={paginationButton}
            >
              Previous
            </button>
            {Array.from({ length: pageCount }, (_, index) => {
              const page = index + 1;
              const active = page === currentPage;
              return (
                <button
                  key={page}
                  type="button"
                  aria-label={'Page ' + page}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setCurrentPage(page)}
                  className={active
                    ? 'min-h-10 min-w-10 rounded-full border border-brand-600 bg-brand-700 text-sm font-semibold text-[#0a0a0c]'
                    : paginationButton}
                >
                  {page}
                </button>
              );
            })}
            <button
              type="button"
              disabled={currentPage === pageCount}
              onClick={() => setCurrentPage(currentPage + 1)}
              className={paginationButton}
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
