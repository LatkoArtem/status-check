"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal, X } from "lucide-react";
import { useFiltersStore } from "~/store/filters";
import { api } from "~/trpc/react";
import { type CommitmentStatus } from "~/server/db/schema";
import { ALL_STATUSES } from "~/components/commitment/Status";
import { Search } from "~/components/layout/Search";
import { cn } from "~/lib/utils";

/** Filters on the left, what belongs to the page itself (`children`) on the right. */
export function CalendarFilters({ children }: { children?: React.ReactNode }) {
  const t = useTranslations();
  const {
    projectIds,
    checkerIds,
    statuses,
    query,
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
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex w-full gap-2 md:hidden">
        <Search className="min-w-0 flex-1" />
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="btn aria-expanded:bg-selected aria-expanded:text-selected-foreground">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          {t("filters.title")}
          {active > 0 && ` (${active})`}
        </button>
      </div>

      <div className={cn("flex-wrap items-center gap-2 max-md:w-full md:flex", open ? "flex" : "hidden")}>
        {/* The width of the lists is fixed: their options load later and must not
            move the buttons next to them. */}
        <select
          value={projectIds[0] ?? ""}
          onChange={(e) => setProjectIds(e.target.value ? [e.target.value] : [])}
          aria-label={t("filters.byProject")}
          className="input w-full md:w-40"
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
          className="input w-full md:w-44"
        >
          <option value="">{t("filters.allCheckers")}</option>
          {users?.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>

        <div role="group" aria-label={t("filters.byStatus")} className="flex flex-wrap gap-1">
          {ALL_STATUSES.map((s) => (
            <button
              key={s}
              data-status={s}
              onClick={() => toggleStatus(s)}
              aria-pressed={statuses.includes(s)}
              className="btn btn-subtle px-2 md:px-2.5"
            >
              <span className="size-2.5 rounded-[3px] bg-(--s-line)" aria-hidden="true" />
              {t(`commitment.statuses.${s}`)}
            </button>
          ))}
        </div>

        {active + query.trim().length > 0 && (
          <button onClick={clearAll} className="btn btn-subtle text-selected-foreground">
            <X className="size-4" aria-hidden="true" />
            {t("common.clearFilters")}
          </button>
        )}
      </div>
      {children && <div className="ml-auto max-md:hidden">{children}</div>}
    </div>
  );
}
