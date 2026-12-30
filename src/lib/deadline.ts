import { differenceInCalendarDays } from "date-fns";

/** The same time of day, `days` after the deadline, or after today if it has passed. */
export function movedDeadline(deadline: Date, days: number, now = new Date()) {
  const moved = new Date(Math.max(deadline.getTime(), now.getTime()));
  moved.setDate(moved.getDate() + days);
  moved.setHours(deadline.getHours(), deadline.getMinutes(), 0, 0);
  return moved;
}

export type Group = "overdue" | "soon" | "later" | "ideas" | "closed";

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Where a commitment belongs when the question is "what needs attention now?" */
export function groupOf(
  { status, deadline }: { status: string; deadline: Date },
  now = new Date(),
): Group {
  if (status === "done" || status === "not_actual") return "closed";
  if (status === "ideas_backlog") return "ideas";
  if (status === "expired" || deadline < now) return "overdue";
  return deadline.getTime() - now.getTime() <= WEEK ? "soon" : "later";
}

/** How far the deadline is, as a message of `commitment.due` and its number of days. */
export function dueIn(deadline: Date, now = new Date()) {
  const days = differenceInCalendarDays(deadline, now);
  if (deadline < now) return { key: days ? "overdue" : "overdueToday", days: -days } as const;
  return { key: days > 1 ? "in" : days ? "tomorrow" : "today", days } as const;
}
