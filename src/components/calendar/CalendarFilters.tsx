"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal, X } from "lucide-react";
import { useFiltersStore } from "~/store/filters";
import { api } from "~/trpc/react";
import { type CommitmentStatus } from "~/server/db/schema";
import { ALL_STATUSES, Dot, STATUS_COLORS } from "~/components/commitment/StatusBadge";
import { cn } from "~/lib/utils";

export function CalendarFilters() {
  const t = useTranslations();
  const {
    projectIds,
    checkerIds,
    statuses,
    setProjectIds,
    setCheckerIds,
    setStatuses,
    clearAll,
  } = useFiltersStore();
  // A phone shows one button instead of three rows of filters.
  const [open, setOpen] = useState(false);

  const { data: projects } = api.project.list.useQuery();
  const { data: users } = api.user.listAll.useQuery();

  // Counted from the values above. The first render in the browser must match the
  // page from the server, and only these values wait for the saved filters.
  const active = projectIds.length + checkerIds.length + statuses.length;

  const toggleStatus = (s: CommitmentStatus) =>
    setStatuses(statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s]);

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="btn w-full md:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        {t("filters.title")}
        {active > 0 && ` (${active})`}
      </button>

      <div className={cn("flex-wrap items-center gap-2 max-md:mt-2 md:flex", open ? "flex" : "hidden")}>
        {/* The width of the lists is fixed: their options load later and must not
            move the buttons next to them. */}
        <select
          value={projectIds[0] ?? ""}
          onChange={(e) => setProjectIds(e.target.value ? [e.target.value] : [])}
          aria-label={t("filters.byProject")}
          className="input w-full text-[0.9375rem] md:w-44"
        >
          <option value="">{t("filters.allProjects")}</option>
          {projects?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={checkerIds[0] ?? ""}
          onChange={(e) => setCheckerIds(e.target.value ? [e.target.value] : [])}
          aria-label={t("filters.byChecker")}
          className="input w-full text-[0.9375rem] md:w-44"
        >
          <option value="">{t("filters.allCheckers")}</option>
          {users?.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>

        <div role="group" aria-label={t("filters.byStatus")} className="flex flex-wrap gap-2">
          {ALL_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => toggleStatus(s)}
              aria-pressed={statuses.includes(s)}
              className={cn(
                "btn text-sm",
                statuses.includes(s) ? "border-foreground bg-primary/10" : "text-muted-foreground",
              )}
            >
              <Dot color={STATUS_COLORS[s]} />
              {t(`commitment.statuses.${s}`)}
            </button>
          ))}
        </div>

        {active > 0 && (
          <button onClick={clearAll} className="btn border-transparent text-sm">
            <X className="h-4 w-4" aria-hidden="true" />
            {t("common.clearFilters")}
          </button>
        )}
      </div>
    </div>
  );
}
