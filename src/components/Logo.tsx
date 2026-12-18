export function Logo({ forceDark = false }: { forceDark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-sm"
        style={{ background: 'linear-gradient(135deg, #3f72af, #112d4e)' }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="9.5" cy="10.5" r="2" fill="currentColor" />
          <path d="M6.5 16c.7-1.6 1.8-2.3 3-2.3s2.3.7 3 2.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M14.8 11.5l1.6 1.6 2.8-3.1" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${forceDark ? 'text-white' : 'segue-wordmark'}`}>
        Segue<span className={forceDark ? 'text-[#7eb4e8]' : 'segue-wordmark-accent'}>Visit</span>
      </span>
    </span>
  );
}
