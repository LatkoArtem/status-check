"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { format } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { Plus } from "lucide-react";
import { api, type RouterOutputs } from "~/trpc/react";
import { useFiltersStore } from "~/store/filters";
import { CalendarFilters } from "~/components/calendar/CalendarFilters";
import { CommitmentModal } from "~/components/commitment/CommitmentModal";
import { NoCommitments } from "~/components/commitment/NoCommitments";
import { Dot, StatusBadge } from "~/components/commitment/StatusBadge";
import { LoadError } from "~/components/ui/Notice";
import { groupOf, type Group } from "~/lib/deadline";

type Commitment = RouterOutputs["commitment"]["list"][number];

const GROUPS: Group[] = ["overdue", "soon", "later", "ideas", "closed"];

export default function CommitmentsPage() {
  const t = useTranslations();
  const [card, setCard] = useState<{ id?: string } | null>(null);

  const { projectIds, checkerIds, statuses } = useFiltersStore();
  const filtered = projectIds.length + checkerIds.length + statuses.length > 0;
  const { data: commitments, isError, refetch } = api.commitment.list.useQuery(
    filtered
      ? {
          projectId: projectIds[0],
          checkerId: checkerIds[0],
          status: statuses.length ? statuses : undefined,
        }
      : undefined,
  );

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("nav.commitments")}</h1>
        <button onClick={() => setCard({})} className="btn btn-primary max-sm:w-full">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("calendar.newCommitment")}
        </button>
      </div>

      <CalendarFilters />

      {isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : !commitments ? (
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
      ) : commitments.length === 0 ? (
        <NoCommitments />
      ) : (
        <table className="block overflow-hidden rounded-lg border border-border bg-card lg:table lg:w-full">
          <thead className="hidden text-left text-sm text-muted-foreground lg:table-header-group">
            <tr>
              {(["title", "deadline", "status", "executor", "checker", "project"] as const).map((key) => (
                <th key={key} scope="col" className="px-4 py-3 font-medium">
                  {t(`commitment.${key}`)}
                </th>
              ))}
            </tr>
          </thead>
          {GROUPS.map((group) => (
            <GroupRows
              key={group}
              group={group}
              items={commitments.filter((c) => groupOf(c) === group)}
              onOpen={(id) => setCard({ id })}
            />
          ))}
        </table>
      )}

      {card && (
        <CommitmentModal key={card.id} commitmentId={card.id} onClose={() => setCard(null)} />
      )}
    </div>
  );
}

/** One row on a wide screen, one block of a few lines on a phone. */
function GroupRows({
  group,
  items,
  onOpen,
}: {
  group: Group;
  items: Commitment[];
  onOpen: (id: string) => void;
}) {
  const t = useTranslations("commitment");
  const locale = useLocale() === "uk" ? uk : enUS;
  if (!items.length) return null;
  const cell = "block lg:table-cell lg:px-4 lg:py-3";
  const thisYear = new Date().getFullYear();

  return (
    <tbody className="block lg:table-row-group">
      <tr className="block border-t border-border bg-muted first:border-t-0 lg:table-row">
        <th colSpan={6} scope="rowgroup" className="block px-4 py-2 text-left font-semibold lg:table-cell">
          {t(`groups.${group}`)} <span className="font-normal text-muted-foreground">{items.length}</span>
        </th>
      </tr>
      {/* What has been closed last is on top, everything else goes by the deadline. */}
      {(group === "closed" ? items.toReversed() : items).map((c) => (
        <tr
          key={c.id}
          onClick={() => onOpen(c.id)}
          className="grid cursor-pointer grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border px-4 py-3 transition-colors hover:bg-accent lg:table-row"
        >
          <td className={`${cell} col-span-2 font-medium [overflow-wrap:anywhere]`}>
            {/* The click reaches the row. The button is for the keyboard. */}
            <button type="button" className="text-left max-lg:min-h-10">
              {c.title}
            </button>
          </td>
          <td className={`${cell} tabular-nums lg:whitespace-nowrap`}>
            {format(c.deadline, c.deadline.getFullYear() === thisYear ? "EEE d MMM, HH:mm" : "d MMM yyyy", { locale })}
          </td>
          <td className={`${cell} lg:whitespace-nowrap`}>
            <StatusBadge status={c.status} />
          </td>
          <td className={`${cell} text-muted-foreground`}>
            <span className="lg:hidden">{t("executor")}: </span>
            {c.executorName ?? t("noExecutor")}
          </td>
          <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">
            {c.checkerName ?? t("noChecker")}
          </td>
          <td className={`${cell} text-muted-foreground`}>
            {c.projectName && (
              <span className="inline-flex items-center gap-2">
                <Dot color={c.projectColor!} />
                {c.projectName}
              </span>
            )}
          </td>
        </tr>
      ))}
    </tbody>
  );
}
