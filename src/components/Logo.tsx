export function Logo({ forceDark = false, entrance = false }: { forceDark?: boolean; entrance?: boolean }) {
  return (
    <span className={entrance ? "inline-flex items-center gap-2.5 entrance-brand" : "inline-flex items-center gap-2.5"}>
      <span
        className="entrance-brand-badge inline-flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-sm"
        style={entrance ? undefined : { background: 'linear-gradient(135deg, #3f72af, #112d4e)' }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect pathLength="1" x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="2.2" />
          <circle className={entrance ? "entrance-brand-dot" : undefined} pathLength="1" cx="9.5" cy="10.5" r="2" fill="currentColor" />
          <path pathLength="1" d="M6.5 16c.7-1.6 1.8-2.3 3-2.3s2.3.7 3 2.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path pathLength="1" d="M14.8 11.5l1.6 1.6 2.8-3.1" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className={`entrance-brand-wordmark text-lg font-extrabold tracking-tight ${forceDark ? 'text-white' : 'segue-wordmark'}`}>
        <span data-entrance-lettering={entrance ? 'Segue' : undefined}>Segue</span><span data-entrance-lettering={entrance ? 'Visit' : undefined} className={forceDark ? 'text-[#7eb4e8]' : 'segue-wordmark-accent'}>Visit</span>
      </span>
    </span>
  );
}
