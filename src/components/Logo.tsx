export function Logo({ entrance = false }: { entrance?: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="9 12 100 31"
      className={entrance
        ? 'seguev-mark entrance-brand'
        : 'seguev-mark block h-7 w-auto shrink-0 object-contain sm:h-8'}
      role="img"
      aria-label="SegueVisit"
      focusable="false"
    >
      <g fill="currentColor" fillRule="evenodd">
        {/* Angled frame and outlined Segue lettering from the uploaded mark. */}
        <path pathLength={entrance ? 1 : undefined} d="M15 13h93L96 37h-3l10.8-21.5H11z" />
        <path pathLength={entrance ? 1 : undefined} d="m9.4 30.6 3.5-.4c.4 2.2 1.7 3.3 4 3.3 2 0 3.3-.9 3.3-2.2 0-1.1-1.1-1.6-4.2-2.4-3.8-.9-5.9-2.5-5.9-5.3 0-3.1 2.6-5.3 6.6-5.3 4.3 0 6.7 2 6.9 5.4l-3.6.2c-.3-1.8-1.3-2.6-3.4-2.6-1.8 0-3 .7-3 1.8 0 1 1.1 1.5 4 2.2 4.1 1 6.3 2.4 6.3 5.7 0 3.5-2.7 5.6-7.1 5.6-4.4 0-6.9-2.1-7.4-6z" />
        <path pathLength={entrance ? 1 : undefined} d="M37.4 31H29c.1 1.9 1.1 3 2.8 3 1.1 0 1.9-.6 2.2-1.7l3.3.6c-.8 2.4-2.7 3.7-5.5 3.7-4 0-6.2-2.6-6.2-6.6 0-4.1 2.4-6.8 5.9-6.8 4 0 6.1 2.8 5.9 7.8zm-8.3-2.1h5c-.1-1.8-1-3-2.5-3s-2.4 1.1-2.5 3z" />
        <path pathLength={entrance ? 1 : undefined} d="M48.2 23.5h3.1v11.8c0 4-1.8 5.7-6.1 5.7-3.6 0-5.5-1.3-5.6-3.9l3.8.5c.2.7.8 1 1.9 1 2 0 2.7-.8 2.7-2.6v-1.4c-.9 1.2-2.1 1.8-3.5 1.8-3.2 0-5.3-2.6-5.3-6.5 0-4 2.1-6.7 5.4-6.7 1.5 0 2.7.7 3.6 1.9zm-5.5 6.2c0 2.4.9 3.9 2.6 3.9 1.8 0 2.8-1.4 2.8-3.8 0-2.5-1-3.9-2.8-3.9-1.7 0-2.6 1.4-2.6 3.8z" />
        <path pathLength={entrance ? 1 : undefined} d="M54.1 23.5h3.4v6.8c0 2.7.4 3.7 2 3.7 1.9 0 2.7-1.4 2.7-3.9v-6.6h3.4v12.9h-3.2v-1.9c-.9 1.4-2.3 2.1-4 2.1-3 0-4.3-1.7-4.3-5z" />
        <path pathLength={entrance ? 1 : undefined} d="M79.3 31h-8.4c.1 1.9 1.1 3 2.8 3 1.1 0 1.9-.6 2.2-1.7l3.3.6c-.8 2.4-2.7 3.7-5.5 3.7-4 0-6.2-2.6-6.2-6.6 0-4.1 2.4-6.8 5.9-6.8 4 0 6.1 2.8 5.9 7.8zM71 28.9h5c-.1-1.8-1-3-2.5-3s-2.4 1.1-2.5 3z" />
      </g>
      <path pathLength={entrance ? 1 : undefined} className="seguev-mark-accent" d="M79.5 18.4h4l4.6 13.3 4.4-13.3h3.9l-6.6 18h-3.8zM59 40h46l-3 2.2H56z" />
    </svg>
  );
}
