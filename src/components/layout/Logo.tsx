import { cn } from "~/lib/utils";

/** An hourglass on a tile, the same as the icon of the tab. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <rect width="32" height="32" rx="6" fill="#0c66e4" />
      <path d="M9 7.5h14M9 24.5h14" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M10.5 7.5h11L16 16l5.5 8.5h-11L16 16z"
        fill="#fff"
        stroke="#fff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
