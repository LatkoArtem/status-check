"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { differenceInMonths } from "date-fns";
import { ArrowDown, ArrowUp, Rows3, TriangleAlert } from "lucide-react";
import { CalendarFilters } from "~/components/calendar/CalendarFilters";
import { Due, useDate } from "~/components/commitment/Due";
import { NoCommitments } from "~/components/commitment/NoCommitments";
import { ALL_STATUSES, Lozenge, StatusSelect } from "~/components/commitment/Status";
import { LoadError } from "~/components/ui/Notice";
import { Person } from "~/components/ui/Person";
import { ProjectName } from "~/components/ui/ProjectMark";
import { keyOf, useCommitments, type Commitment } from "~/hooks/use-commitments";
import { groupOf, type Group } from "~/lib/deadline";
import { cn } from "~/lib/utils";
import { useCard } from "~/store/card";
import { api } from "~/trpc/react";

const GROUPS: Group[] = ["overdue", "soon", "later", "ideas", "closed"];

const COLUMNS = {
  title: (c: Commitment) => c.title,
  status: (c: Commitment) => ALL_STATUSES.indexOf(c.status),
  executor: (c: Commitment) => c.executorName,
  checker: (c: Commitment) => c.checkerName,
  project: (c: Commitment) => c.projectName,
  deadline: (c: Commitment) => c.deadline.getTime(),
};
type Column = keyof typeof COLUMNS;
interface Sort {
  by: Column;
  down: boolean;
}

/** Empty values are last in both directions. */
function sorted(items: Commitment[], { by, down }: Sort) {
  const value = COLUMNS[by];
  return items.toSorted((a, b) => {
    const [x, y] = [value(a), value(b)];
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return (down ? -1 : 1) * (typeof x === "string" ? x.localeCompare(y as string) : x - (y as number));
  });
}

export default function CommitmentsPage() {
  const t = useTranslations("commitment");
  const tNav = useTranslations("nav");
  const { commitments, isError, refetch } = useCommitments();
  // Without a chosen column the rows stand in groups: what needs attention goes first.
  const [sort, setSort] = useState<Sort | null>(null);

  return (
    <div className="flex flex-col gap-4 p-4 md:px-6 md:py-5">
      <h1 className="text-2xl font-semibold leading-8 tracking-tight">{tNav("commitments")}</h1>

      <CalendarFilters>
        <button onClick={() => setSort(null)} aria-pressed={!sort} className="btn btn-subtle">
          <Rows3 className="size-4" aria-hidden="true" />
          {t("grouped")}
        </button>
      </CalendarFilters>

      {isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : !commitments ? (
        <div className="h-[36rem] animate-pulse rounded-lg bg-neutral" />
      ) : commitments.length === 0 ? (
        <NoCommitments />
      ) : (
        <div className="@container overflow-hidden rounded-lg border border-border bg-card">
          <table className="block w-full text-sm @3xl:table">
            <thead className="hidden bg-muted text-left text-muted-foreground @3xl:table-header-group">
              <tr>
                <th scope="col" className="w-0 px-3 py-2 font-semibold">
                  {t("key")}
                </th>
                {(Object.keys(COLUMNS) as Column[]).map((by) => (
                  <th
                    key={by}
                    scope="col"
                    aria-sort={sort?.by === by ? (sort.down ? "descending" : "ascending") : undefined}
                    className={cn("px-1 py-1 font-semibold", by !== "title" && "w-0")}
                  >
                    <button
                      onClick={() => setSort({ by, down: sort?.by === by && !sort.down })}
                      className="flex min-h-8 items-center gap-1 rounded-sm px-2 font-semibold whitespace-nowrap hover:bg-hover hover:text-foreground"
                    >
                      {t(by)}
                      {sort?.by === by &&
                        (sort.down ? (
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        ))}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            {sort ? (
              <tbody className="block @3xl:table-row-group">
                {sorted(commitments, sort).map((c) => (
                  <CommitmentRow key={c.id} commitment={c} />
                ))}
              </tbody>
            ) : (
              GROUPS.map((group) => {
                const items = commitments.filter((c) => groupOf(c) === group);
                return (
                  items.length > 0 && (
                    <tbody key={group} className="group/set block @3xl:table-row-group">
                      <tr className="block border-t border-border @max-3xl:group-first-of-type/set:border-t-0 @3xl:table-row">
                        <th
                          colSpan={7}
                          scope="rowgroup"
                          className={cn(
                            "block bg-muted px-3 py-1.5 text-left font-semibold @3xl:table-cell @3xl:bg-transparent @3xl:pt-4",
                            group === "overdue" && "text-destructive",
                          )}
                        >
                          <span className="inline-flex items-center gap-2">
                            {group === "overdue" && <TriangleAlert className="size-4" aria-hidden="true" />}
                            {t(`groups.${group}`)}
                            <span className="rounded-full bg-neutral px-2 text-xs leading-5 text-muted-foreground tabular-nums">
                              {items.length}
                            </span>
                          </span>
                        </th>
                      </tr>
                      {/* What has been closed last is on top, everything else goes by the deadline. */}
                      {(group === "closed" ? items.toReversed() : items).map((c) => (
                        <CommitmentRow key={c.id} commitment={c} />
                      ))}
                    </tbody>
                  )
                );
              })
            )}
          </table>
        </div>
      )}
    </div>
  );
}

/** One row on a wide screen, one block of three lines on a phone. */
function CommitmentRow({ commitment: c }: { commitment: Commitment }) {
  const t = useTranslations("commitment");
  const date = useDate();
  const openCard = useCard((s) => s.open);
  const { data: me } = api.user.me.useQuery();
  const canEdit = me?.role === "admin" || me?.id === c.authorId;
  const closed = groupOf(c) === "closed";
  const cell = "block @3xl:table-cell @3xl:px-3 @3xl:py-2 @3xl:align-middle";
  // The columns are narrow until there is room for the names.
  const name = "@3xl:@max-5xl:sr-only";

  return (
    <tr
      onClick={() => openCard({ id: c.id })}
      className="grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-t md:gap-y-2 border-border px-4 py-3 hover:bg-hover @3xl:table-row"
    >
      <td className={cn(cell, "hidden whitespace-nowrap text-muted-foreground tabular-nums", closed && "line-through")}>
        {keyOf(c.id)}
      </td>
      <td className={cn(cell, "col-span-2 [overflow-wrap:anywhere]")}>
        {/* The click reaches the row. The button is for the keyboard. */}
        <button
          type="button"
          className={cn(
            "text-left hover:underline @max-3xl:min-h-10 @max-3xl:text-[0.9375rem]",
            closed ? "text-muted-foreground" : "font-medium",
          )}
        >
          {c.title}
        </button>
      </td>
      <td className={cn(cell, "whitespace-nowrap")}>
        {canEdit ? (
          <span onClick={(e) => e.stopPropagation()}>
            <StatusSelect commitment={c} label={`${t("changeStatus")}: ${c.title}`} />
          </span>
        ) : (
          <Lozenge status={c.status} />
        )}
      </td>
      <td className={cn(cell, "order-1 @3xl:max-w-44")}>
        <Person name={c.executorName} nobody={t("noExecutor")} nameClass={name} />
      </td>
      <td className={cn(cell, "hidden @3xl:max-w-44")}>
        <Person name={c.checkerName} nobody={t("noChecker")} nameClass={name} />
      </td>
      <td className={cn(cell, "order-2 min-w-0 text-muted-foreground @max-3xl:justify-self-end @3xl:max-w-44")}>
        {c.projectName && <ProjectName name={c.projectName} color={c.projectColor!} />}
      </td>
      <td className={cn(cell, "whitespace-nowrap text-right @3xl:text-left")}>
        <span className="flex items-center gap-3 @max-3xl:justify-end">
          <Due commitment={c} className="@5xl:min-w-32" />
          <span
            className={cn("text-muted-foreground tabular-nums", !closed && c.status !== "ideas_backlog" && "@max-5xl:hidden")}
          >
            {date(c.deadline, Math.abs(differenceInMonths(c.deadline, new Date())) < 6 ? "d MMM, HH:mm" : "d MMM yyyy")}
          </span>
        </span>
      </td>
    </tr>
  );
}
