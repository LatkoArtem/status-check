/**
 * "28 грудня 2026 р. о 17:00 GMT+2". An email cannot know the time zone of its
 * reader, and the server runs in UTC, so the whole team shares APP_TIMEZONE.
 */
export const formatDeadline = (deadline: Date) =>
  new Intl.DateTimeFormat("uk", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: process.env.APP_TIMEZONE || "Europe/Kyiv",
  }).format(deadline);
