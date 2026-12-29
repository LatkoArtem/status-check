/** The hourglass of the project, small enough for a menu. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" aria-hidden="true">
        <path d="M6.5 6h11L12 12zM12 12l5.5 6.5h-11z" className="fill-dust" />
        <path
          d="M5 2.5h14M5 21.5h14M6.5 2.5v3.8L12 12l5.5-5.7V2.5M6.5 21.5v-3.8L12 12l5.5 5.7v3.8"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Status Check
    </span>
  );
}
