"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import ukLocale from "@fullcalendar/core/locales/uk";
import enGbLocale from "@fullcalendar/core/locales/en-gb";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Lozenge } from "~/components/commitment/Status";
import { type CommitmentStatus } from "~/server/db/schema";
import type {
  EventClickArg,
  EventDropArg,
  EventInput,
} from "@fullcalendar/core";
import type { DateClickArg } from "@fullcalendar/interaction";

const MORNING = "08:00:00";

interface FullCalendarInnerProps {
  events: EventInput[];
  onEventClick: (arg: EventClickArg) => void;
  onDateClick: (arg: DateClickArg) => void;
  onEventDrop: (arg: EventDropArg) => void;
}

export default function FullCalendarInner({
  events,
  onEventClick,
  onDateClick,
  onEventDrop,
}: FullCalendarInnerProps) {
  const locale = useLocale();
  const t = useTranslations("calendar");
  // Passing the FULL locale OBJECT (not just the code string) is what makes
  // FullCalendar localize "+ще N", "Увесь день", "Немає подій для
  // відображення", "Тиж", weekday names, etc.
  const fcLocale = locale === "uk" ? ukLocale : enGbLocale;
  // Seven columns do not fit names on a phone, so it starts with the list.
  const calendar = useRef<FullCalendar>(null);
  const [week, setWeek] = useState(false);
  // The week gets its height, and with it the scroll, only after its first render.
  useEffect(() => {
    if (week) calendar.current?.getApi().scrollToTime(MORNING);
  }, [week]);
  // FullCalendar measures itself again only when the window changes, but folding the
  // side menu changes its width too.
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(() => calendar.current?.getApi().updateSize());
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);
  const [phone] = useState(() => window.matchMedia("(max-width: 767px)").matches);

  // Half an hour long, so that the week view has something to draw. It ends on the
  // same day: a deadline at 23:50 must not appear on the next one too.
  const eventsWithDuration: EventInput[] = events.map((e) => {
    const start = e.start as Date;
    const midnight = new Date(start).setHours(24, 0, 0, 0);
    return { ...e, end: new Date(Math.min(start.getTime() + 30 * 60 * 1000, midnight)) };
  });

  return (
    <div>
      {/* Empty: only its width is watched, so a new height of the calendar starts no loop. */}
      <div ref={frame} />
      <FullCalendar
        ref={calendar}
        plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
        initialView={phone ? "listWeek" : "dayGridMonth"}
        locale={fcLocale}
        firstDay={1}
        headerToolbar={{
          left: phone ? "title" : "today prev,next title",
          center: "",
          right: phone
            ? "prev,next today listWeek,dayGridMonth"
            : "dayGridMonth,timeGridWeek,listWeek",
        }}
        buttonText={{
          today: t("today"),
          month: t("month"),
          week: t("week"),
          list: t("list"),
        }}
        events={eventsWithDuration}
        eventStartEditable
        eventDurationEditable={false}
        selectable
        eventClick={onEventClick}
        dateClick={onDateClick}
        eventDrop={onEventDrop}
        // The month is as tall as its weeks need. The week scrolls inside, to the morning.
        height={week ? "max(30rem, 100dvh - 18.5rem)" : "auto"}
        views={{ timeGridWeek: { dayHeaderFormat: { weekday: "short", day: "numeric" } } }}
        eventContent={(arg) => {
          const { status, who } = arg.event.extendedProps as { status: CommitmentStatus; who: string };
          const what = (
            <span className="what" title={arg.event.title}>
              {arg.event.title}
            </span>
          );
          // The list has its own column for the time.
          return arg.view.type.startsWith("list") ? (
            <span className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                {what}
                <span className="block text-muted-foreground">{who}</span>
              </span>
              <Lozenge status={status} />
            </span>
          ) : (
            <>
              {what}
              <span className="meta">
                <span className="when">{arg.timeText}</span>
                <Lozenge status={status} />
              </span>
            </>
          );
        }}
        // Month view — keep 3 inline; the rest collapse into the +more popover
        // (which scrolls if there are more than ~5).
        dayMaxEvents={3}
        moreLinkClick="popover"
        // Week / day timeGrid — side-by-side stacking, cap at 4 events per
        // slot; anything beyond collapses into the same "+more" popover the
        // month view uses.
        slotEventOverlap={false}
        eventMaxStack={4}
        // Tall enough for the time and a title.
        eventMinHeight={42}
        // A deadline is one moment: its end exists only for the height above.
        displayEventEnd={false}
        // Only the weeks of this month.
        fixedWeekCount={false}
        // What the markup of FullCalendar lacks for a screen reader.
        datesSet={({ view }) => {
          setWeek(view.type === "timeGridWeek");
          document.querySelectorAll(".fc-icon").forEach((icon) => {
            icon.removeAttribute("role");
            icon.setAttribute("aria-hidden", "true");
          });
        }}
        dayCellDidMount={({ el }) => el.removeAttribute("aria-labelledby")}
        moreLinkDidMount={({ el }) => el.setAttribute("role", "button")}
        nowIndicator
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        // Time grid — show the full 24h so nothing is hidden, but scroll to
        // a sensible morning anchor on first render so empty hours don't take
        // up the visible area.
        slotMinTime="00:00:00"
        slotMaxTime="24:00:00"
        scrollTime={MORNING}
        // Hide the "all-day" row — our model requires a concrete deadline
        // timestamp, so there is no all-day concept and the row is always
        // empty (and not droppable). Removing it declutters the week view.
        allDaySlot={false}
        expandRows
        stickyHeaderDates
      />
    </div>
  );
}
