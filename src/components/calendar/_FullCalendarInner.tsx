"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import ukLocale from "@fullcalendar/core/locales/uk";
import enGbLocale from "@fullcalendar/core/locales/en-gb";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type {
  EventClickArg,
  EventDropArg,
  EventInput,
} from "@fullcalendar/core";
import type { DateClickArg } from "@fullcalendar/interaction";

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
  const [phone] = useState(() => window.matchMedia("(max-width: 767px)").matches);

  // Half an hour long, so that the week view has something to draw. It ends on the
  // same day: a deadline at 23:50 must not appear on the next one too.
  const eventsWithDuration: EventInput[] = events.map((e) => {
    const start = e.start as Date;
    const midnight = new Date(start).setHours(24, 0, 0, 0);
    return { ...e, end: new Date(Math.min(start.getTime() + 30 * 60 * 1000, midnight)) };
  });

  return (
    <div className="p-3 md:h-full [&_.fc]:h-full">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
        initialView={phone ? "listWeek" : "dayGridMonth"}
        locale={fcLocale}
        firstDay={1}
        headerToolbar={{
          left: phone ? "title" : "prev,next today",
          center: phone ? "" : "title",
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
        height={phone ? "auto" : "100%"}
        eventContent={(arg) => (
          <span className="block min-w-0">
            {/* The list has its own column for the time. */}
            {!arg.view.type.startsWith("list") && <span className="when">{arg.timeText} </span>}
            <span className="what" title={arg.event.title}>{arg.event.title}</span>
            <span className="who">{arg.event.extendedProps.who}</span>
          </span>
        )}
        // Month view — keep 2 inline; the rest collapse into the +more popover
        // (which scrolls if there are more than ~5).
        dayMaxEvents={2}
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
        // Only the weeks of this month, so that they are taller.
        fixedWeekCount={false}
        // What the markup of FullCalendar lacks for a screen reader.
        datesSet={() =>
          document.querySelectorAll(".fc-icon").forEach((icon) => {
            icon.removeAttribute("role");
            icon.setAttribute("aria-hidden", "true");
          })
        }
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
        scrollTime="08:00:00"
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
