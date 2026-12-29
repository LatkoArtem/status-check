"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useTranslations, useLocale } from "next-intl";
import { format } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { Plus } from "lucide-react";
import { api } from "~/trpc/react";
import { useFiltersStore } from "~/store/filters";
import { useToast } from "~/store/toast";
import { STATUS_COLORS } from "~/components/commitment/StatusBadge";
import { CommitmentModal } from "~/components/commitment/CommitmentModal";
import { NoCommitments } from "~/components/commitment/NoCommitments";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { LoadError } from "~/components/ui/Notice";
import { groupOf, type Group } from "~/lib/deadline";
import { CalendarFilters } from "./CalendarFilters";
import type { EventClickArg, EventDropArg } from "@fullcalendar/core";
import type { DateClickArg } from "@fullcalendar/interaction";

// FullCalendar must be dynamically imported to prevent SSR issues
const FullCalendarComponent = dynamic(
  () => import("./_FullCalendarInner"),
  { ssr: false, loading: () => <CalendarSkeleton /> },
);

function CalendarSkeleton() {
  return (
    <div className="min-h-96 flex-1 animate-pulse rounded-lg bg-muted" />
  );
}

interface PendingDrop {
  id: string;
  title: string;
  oldDeadline: Date;
  newDeadline: Date;
  revert: () => void;
}

export function CalendarView() {
  const t = useTranslations();
  const locale = useLocale();
  const dateFnsLocale = locale === "uk" ? uk : enUS;
  const toast = useToast();
  const { projectIds, checkerIds, statuses } = useFiltersStore();
  // Which card is open: an existing commitment or a new one, on a chosen day or not.
  const [card, setCard] = useState<{ id?: string; date?: Date } | null>(null);
  const [pendingDrop, setPendingDrop] = useState<PendingDrop | null>(null);
  // Cache the rendered commitments so we can look up the original deadline
  // (with original time-of-day) when the user drags to a new date.
  const commitmentMapRef = useRef<Map<string, Date>>(new Map());

  // FullCalendar mounts the "+more" popover inside `.fc-view-harness` with
  // absolute top/left positions tied to the source cell. Near the right or
  // bottom edge of the viewport it spills off-screen.
  //
  // Strategy:
  //   1. Observe body subtree for popover mount (FullCalendar appends it
  //      deep inside the calendar tree, not on body directly).
  //   2. On every reposition cycle, FIRST clamp max-height so the popover
  //      can never be taller than the viewport (otherwise we'd squeeze it
  //      against the top edge after a downward overflow correction).
  //   3. Then nudge left/top so the bounding rect fits inside the viewport
  //      with a small margin.
  //   4. Re-run on size changes via ResizeObserver (the popover's content
  //      loads in async ticks; the first measurement is often stale).
  useEffect(() => {
    const MARGIN = 8;

    const reposition = (popover: HTMLElement) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Don't allow popover taller than viewport.
      popover.style.maxHeight = `${vh - 2 * MARGIN}px`;

      const rect = popover.getBoundingClientRect();
      let left = parseFloat(popover.style.left || "0");
      let top = parseFloat(popover.style.top || "0");
      const newRight = rect.right;
      const newBottom = rect.bottom;
      let newLeft = rect.left;
      let newTop = rect.top;

      if (newRight > vw - MARGIN) {
        const dx = newRight - (vw - MARGIN);
        left -= dx;
        newLeft -= dx;
      }
      if (newBottom > vh - MARGIN) {
        const dy = newBottom - (vh - MARGIN);
        top -= dy;
        newTop -= dy;
      }
      if (newLeft < MARGIN) left += MARGIN - newLeft;
      if (newTop < MARGIN) top += MARGIN - newTop;

      popover.style.left = `${left}px`;
      popover.style.top = `${top}px`;
    };

    let sizeObserver: ResizeObserver | null = null;

    const onPopoverMounted = (popover: HTMLElement) => {
      // FullCalendar appends the popover inside `.fc-view-harness`, which has
      // `overflow: hidden` — so the popover can't render outside the calendar
      // box no matter how we reposition it. Move it to <body> first; then it
      // sits in the viewport's coordinate system and our clamp logic works.
      if (popover.parentElement !== document.body) {
        const rect = popover.getBoundingClientRect();
        document.body.appendChild(popover);
        // Switch to viewport-relative (fixed) so scrolling the calendar
        // doesn't move the popover.
        popover.style.position = "fixed";
        popover.style.left = `${rect.left}px`;
        popover.style.top = `${rect.top}px`;
      }
      requestAnimationFrame(() => reposition(popover));
      sizeObserver?.disconnect();
      sizeObserver = new ResizeObserver(() => reposition(popover));
      sizeObserver.observe(popover);
      const body = popover.querySelector(".fc-popover-body");
      if (body) sizeObserver.observe(body);
    };

    const mutationObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.classList.contains("fc-popover")) {
            onPopoverMounted(n);
          }
        });
        m.removedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.classList.contains("fc-popover")) {
            sizeObserver?.disconnect();
            sizeObserver = null;
          }
        });
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutationObserver.disconnect();
      sizeObserver?.disconnect();
    };
  }, []);

  const filters = {
    projectId: projectIds[0],
    checkerId: checkerIds[0],
    status: statuses.length ? statuses : undefined,
  };

  const { data: me } = api.user.me.useQuery();
  const { data: commitments, isError, refetch } = api.commitment.list.useQuery(
    Object.keys(filters).some(
      (k) => filters[k as keyof typeof filters] !== undefined,
    )
      ? filters
      : undefined,
  );

  // Refresh the lookup map whenever the list updates.
  useEffect(() => {
    commitmentMapRef.current = new Map(
      commitments?.map((c) => [c.id, new Date(c.deadline)]),
    );
  }, [commitments]);

  const utils = api.useUtils();
  const updateDeadline = api.commitment.update.useMutation({
    onSuccess: () => {
      toast.success(t("commitment.updated"));
      void utils.commitment.invalidate();
    },
    onError: () => toast.error(t("errors.generic")),
  });

  const events = (commitments ?? []).map((c) => ({
    id: c.id,
    title: c.title,
    start: new Date(c.deadline),
    allDay: false,
    display: "block",
    // The server refuses to move what someone else added, so it cannot be dragged.
    editable: me?.role === "admin" || me?.id === c.authorId,
    backgroundColor: `color-mix(in srgb, ${STATUS_COLORS[c.status]} 16%, var(--card))`,
    borderColor: STATUS_COLORS[c.status],
    textColor: "var(--foreground)",
    classNames: groupOf(c) === "closed" ? ["closed"] : [],
    extendedProps: { who: [c.executorName, c.projectName].filter(Boolean).join(" · ") },
  }));
  const count = (group: Group) => commitments?.filter((c) => groupOf(c) === group).length ?? 0;

  // Preserve the original time-of-day when a drag changes only the date.
  // FullCalendar's `event.start` reflects the day the user dropped on; we
  // graft the hours/minutes from the cached original deadline onto it.
  const composeNewDeadline = (id: string, droppedAt: Date) => {
    const original = commitmentMapRef.current.get(id) ?? droppedAt;
    const out = new Date(droppedAt);
    out.setHours(
      original.getHours(),
      original.getMinutes(),
      original.getSeconds(),
      original.getMilliseconds(),
    );
    return out;
  };

  const handleEventClick = useCallback((arg: EventClickArg) => {
    // FullCalendar keeps the "+more" popover open when you click an event
    // inside, then internally re-renders it — so simply removing the DOM
    // node is overwritten on the next tick. Click its close button instead:
    // FullCalendar treats that as a real close and clears its own state.
    document
      .querySelectorAll<HTMLElement>(".fc-popover .fc-popover-close")
      .forEach((btn) => btn.click());
    setCard({ id: arg.event.id });
  }, []);

  const handleDateClick = useCallback((arg: DateClickArg) => {
    setCard({ date: arg.date });
  }, []);

  const handleEventDrop = useCallback(
    (arg: EventDropArg) => {
      if (!arg.event.start) {
        arg.revert();
        return;
      }
      const id = arg.event.id;
      const oldDeadline = commitmentMapRef.current.get(id) ?? arg.event.start;
      const newDeadline = composeNewDeadline(id, arg.event.start);
      // Same calendar day → nothing to confirm.
      if (oldDeadline.toDateString() === newDeadline.toDateString()) {
        arg.revert();
        return;
      }
      setPendingDrop({
        id,
        title: arg.event.title,
        oldDeadline,
        newDeadline,
        revert: () => arg.revert(),
      });
    },
    // composeNewDeadline only reads from a ref, no deps needed
    [],
  );

  const acceptDrop = () => {
    if (!pendingDrop) return;
    updateDeadline.mutate(
      { id: pendingDrop.id, deadline: pendingDrop.newDeadline },
      {
        onSettled: () => setPendingDrop(null),
        onError: () => pendingDrop.revert(),
      },
    );
  };

  const cancelDrop = () => {
    pendingDrop?.revert();
    setPendingDrop(null);
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:h-[calc(100dvh-3.5rem)] md:min-h-[52rem] md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("calendar.title")}</h1>
          <p className="min-h-6 text-muted-foreground">
            {commitments && t("calendar.summary", { overdue: count("overdue"), soon: count("soon") })}
          </p>
        </div>
        <button onClick={() => setCard({})} className="btn btn-primary max-sm:w-full">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("calendar.newCommitment")}
        </button>
      </div>

      <CalendarFilters />

      {/* The calendar stays under the message: a day can be clicked at any time. */}
      {commitments?.length === 0 && <NoCommitments />}

      {isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card">
          <FullCalendarComponent
            events={events}
            onEventClick={handleEventClick}
            onDateClick={handleDateClick}
            onEventDrop={handleEventDrop}
          />
        </div>
      )}
      <p className="hidden text-sm text-muted-foreground md:block">{t("commitment.hint")}</p>

      {/* Drag&drop deadline confirmation */}
      <ConfirmDialog
        open={!!pendingDrop}
        title={t("calendar.dropConfirmTitle")}
        description={
          pendingDrop
            ? `${pendingDrop.title}\n${format(pendingDrop.oldDeadline, "d MMM yyyy", { locale: dateFnsLocale })} → ${format(pendingDrop.newDeadline, "d MMM yyyy", { locale: dateFnsLocale })}`
            : undefined
        }
        isPending={updateDeadline.isPending}
        onConfirm={acceptDrop}
        onCancel={cancelDrop}
      />

      {card && (
        <CommitmentModal
          key={card.id}
          commitmentId={card.id}
          defaultDate={card.date}
          onClose={() => setCard(null)}
        />
      )}
    </div>
  );
}
