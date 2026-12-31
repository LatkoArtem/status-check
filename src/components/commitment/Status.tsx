"use client";

import { startTransition, useOptimistic } from "react";
import { useTranslations } from "next-intl";
import { useCommitmentChanges } from "~/hooks/use-commitments";
import { cn } from "~/lib/utils";
import { type CommitmentStatus } from "~/server/db/schema";

export const ALL_STATUSES: CommitmentStatus[] = ["to_check", "expired", "done", "not_actual", "ideas_backlog"];

/** The word carries the meaning, the colour repeats it. The values are in globals.css. */
export function Lozenge({ status, className }: { status: CommitmentStatus; className?: string }) {
  const t = useTranslations("commitment.statuses");
  return (
    <span data-status={status} title={t(status)} className={cn("lozenge", className)}>
      {t(status)}
    </span>
  );
}

/** The same label as a menu. Shows the new status at once, before the server has answered. */
export function StatusSelect({
  commitment,
  label,
  className,
}: {
  commitment: { id: string; status: CommitmentStatus };
  label: string;
  className?: string;
}) {
  const t = useTranslations("commitment.statuses");
  const { setStatus } = useCommitmentChanges();
  const [status, show] = useOptimistic(commitment.status);

  return (
    <select
      value={status}
      data-status={status}
      aria-label={label}
      onChange={(e) => {
        const next = e.target.value as CommitmentStatus;
        startTransition(async () => {
          show(next);
          await setStatus(commitment, next);
        });
      }}
      className={cn("lozenge", className)}
    >
      {ALL_STATUSES.map((s) => (
        <option key={s} value={s} data-status={s}>
          {t(s)}
        </option>
      ))}
    </select>
  );
}
