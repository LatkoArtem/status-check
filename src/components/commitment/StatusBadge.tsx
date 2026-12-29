"use client";

import { useTranslations } from "next-intl";
import { type CommitmentStatus } from "~/server/db/schema";
import { cn } from "~/lib/utils";

/** The values are in globals.css, for both themes. */
export const STATUS_COLORS: Record<CommitmentStatus, string> = {
  to_check: "var(--status-to-check)",
  expired: "var(--status-expired)",
  done: "var(--status-done)",
  not_actual: "var(--status-not-actual)",
  ideas_backlog: "var(--status-ideas-backlog)",
};

export const ALL_STATUSES = Object.keys(STATUS_COLORS) as CommitmentStatus[];

/** The word carries the meaning, the dot repeats it in colour. */
export function StatusBadge({
  status,
  className,
}: {
  status: CommitmentStatus;
  className?: string;
}) {
  const t = useTranslations("commitment.statuses");
  return (
    <span className={cn("inline-flex items-center gap-2 text-foreground", className)}>
      <Dot color={STATUS_COLORS[status]} />
      {t(status)}
    </span>
  );
}

export function Dot({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
}
