"use client";

import { useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { api } from "~/trpc/react";
import { useCard } from "~/store/card";
import { NoCommitments } from "~/components/commitment/NoCommitments";
import { LoadError } from "~/components/ui/Notice";
import { useCommitmentChanges, useCommitments } from "~/hooks/use-commitments";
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
  return <div className="min-h-[36rem] flex-1 animate-pulse rounded-lg bg-neutral" />;
}

export function CalendarView() {
  const t = useTranslations();
  const openCard = useCard((s) => s.open);
  const { setDeadline } = useCommitmentChanges();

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

  const { data: me } = api.user.me.useQuery();
  const { commitments, isError, refetch } = useCommitments();

  const events = (commitments ?? []).map((c) => ({
    id: c.id,
    title: c.title,
    start: new Date(c.deadline),
    allDay: false,
    display: "block",
    // The server refuses to move what someone else added, so it cannot be dragged.
    editable: me?.role === "admin" || me?.id === c.authorId,
    classNames: [`status-${c.status}`, groupOf(c)],
    extendedProps: {
      status: c.status,
      who: [c.executorName, c.projectName].filter(Boolean).join(" · "),
    },
  }));
  const count = (group: Group) => commitments?.filter((c) => groupOf(c) === group).length ?? 0;

  const handleEventClick = useCallback(
    (arg: EventClickArg) => {
      // FullCalendar keeps the "+more" popover open when you click an event
      // inside, then internally re-renders it — so simply removing the DOM
      // node is overwritten on the next tick. Click its close button instead:
      // FullCalendar treats that as a real close and clears its own state.
      document
        .querySelectorAll<HTMLElement>(".fc-popover .fc-popover-close")
        .forEach((btn) => btn.click());
      openCard({ id: arg.event.id });
    },
    [openCard],
  );

  const handleDateClick = useCallback((arg: DateClickArg) => openCard({ date: arg.date }), [openCard]);

  // The message about the move has a way back, so there is no question before it.
  const handleEventDrop = async ({ event, oldEvent, revert }: EventDropArg) => {
    const before = oldEvent.start!;
    const after = new Date(event.start!);
    // In the week view a drag also changes the time. A deadline keeps its own.
    after.setHours(before.getHours(), before.getMinutes(), before.getSeconds(), before.getMilliseconds());
    if (after.getTime() === before.getTime()) return revert();
    if (!(await setDeadline({ id: event.id, deadline: before }, after))) revert();
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:px-6 md:py-5">
      <div>
        <h1 className="text-2xl font-semibold leading-8 tracking-tight">{t("calendar.title")}</h1>
        <p className="flex min-h-6 flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
          {commitments && (
            <>
              {count("overdue") > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-destructive">
                  <TriangleAlert className="size-3.5" aria-hidden="true" />
                  {t("calendar.overdue", { count: count("overdue") })}
                </span>
              )}
              <span>{t("calendar.soon", { count: count("soon") })}</span>
            </>
          )}
        </p>
      </div>

      <CalendarFilters />

      {/* The calendar stays under the message: a day can be clicked at any time. */}
      {commitments?.length === 0 && <NoCommitments />}

      {isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : (
        <FullCalendarComponent
          events={events}
          onEventClick={handleEventClick}
          onDateClick={handleDateClick}
          onEventDrop={handleEventDrop}
        />
      )}
      <p className="hidden text-sm text-muted-foreground md:block">{t("commitment.hint")}</p>
    </div>
  );
}
