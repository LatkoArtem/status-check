"use client";

import { useLocale, useTranslations } from "next-intl";
import { format } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { TriangleAlert } from "lucide-react";
import { dueIn, groupOf } from "~/lib/deadline";
import { cn } from "~/lib/utils";
import { type CommitmentStatus } from "~/server/db/schema";

export function useDate() {
  const locale = useLocale() === "uk" ? uk : enUS;
  return (date: Date, pattern = "d MMM yyyy, HH:mm") => format(date, pattern, { locale });
}

/** "in 2 days", or "3 days overdue" with a sign. Nothing for what is closed or only an idea. */
export function Due({
  commitment,
  className,
}: {
  commitment: { status: CommitmentStatus; deadline: Date };
  className?: string;
}) {
  const t = useTranslations("commitment.due");
  const group = groupOf(commitment);
  if (group === "closed" || group === "ideas") return null;
  const { key, days } = dueIn(commitment.deadline);
  const late = key === "overdue" || key === "overdueToday";
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap", late && "font-medium text-destructive", className)}>
      {late && <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />}
      {t(key, { days })}
    </span>
  );
}
