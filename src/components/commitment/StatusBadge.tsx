"use client";

import { useTranslations } from "next-intl";
import { type CommitmentStatus } from "~/server/db/schema";
import { cn } from "~/lib/utils";

const STATUS_CLASSES: Record<CommitmentStatus, string> = {
  to_check: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  expired: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  done: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  not_actual: "bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20",
  ideas_backlog: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
};

// White text on each of these has a contrast of at least 4.5:1 in the calendar.
export const STATUS_COLORS: Record<CommitmentStatus, string> = {
  to_check: "#2563eb",
  expired: "#dc2626",
  done: "#15803d",
  not_actual: "#6b7280",
  ideas_backlog: "#9333ea",
};

export function StatusBadge({
  status,
  className,
}: {
  status: CommitmentStatus;
  className?: string;
}) {
  const t = useTranslations("commitment.statuses");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        STATUS_CLASSES[status],
        className,
      )}
    >
      {t(status)}
    </span>
  );
}
