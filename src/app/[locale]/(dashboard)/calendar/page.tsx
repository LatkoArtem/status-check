import { getTranslations } from "next-intl/server";
import { CalendarView } from "~/components/calendar/CalendarView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "calendar" });
  return { title: t("title") };
}

export default function CalendarPage() {
  return <CalendarView />;
}
