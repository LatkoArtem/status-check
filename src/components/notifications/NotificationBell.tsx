"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, BellOff, Clock, RefreshCw, UserPlus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { api } from "~/trpc/react";
import { useRealtimeNotifications } from "~/hooks/use-realtime-notifications";
import { cn } from "~/lib/utils";
import { useCard } from "~/store/card";

const TYPE_ICONS: Record<string, React.ReactNode> = {
  deadline_approaching: <Clock className="size-4" />,
  status_changed: <RefreshCw className="size-4" />,
  assigned: <UserPlus className="size-4" />,
};

export function NotificationBell({ userId }: { userId?: string }) {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const dateLocale = locale === "uk" ? uk : enUS;
  const openCard = useCard((s) => s.open);
  const menu = useRef<HTMLDivElement>(null);

  // Supabase Realtime — falls back to polling gracefully
  useRealtimeNotifications(userId);

  const { data: count = 0, refetch: refetchCount } =
    api.notification.unreadCount.useQuery(undefined, {
      refetchInterval: 30_000,
    });

  // Fetch the list eagerly so opening the dropdown doesn't go through a
  // visible "loading → data" flicker. We also keep the previous data on
  // background refetches (`placeholderData`) so the list never collapses
  // back to a skeleton.
  const { data: notifs, refetch: refetchList } =
    api.notification.list.useQuery(undefined, {
      refetchInterval: 60_000,
      placeholderData: (prev) => prev,
      staleTime: 30_000,
    });

  const markRead = api.notification.markRead.useMutation({
    onSuccess: () => {
      void refetchCount();
      void refetchList();
    },
  });

  const markAllRead = api.notification.markAllRead.useMutation({
    onSuccess: () => {
      void refetchCount();
      void refetchList();
    },
  });

  return (
    <>
      <button
        popoverTarget="notifications"
        aria-label={count > 0 ? `${t("title")}: ${count}` : t("title")}
        title={t("title")}
        className="btn-icon relative"
      >
        <Bell className="size-5" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-(--destructive-solid) px-1 text-xs font-semibold leading-none text-(--destructive-foreground) ring-2 ring-background">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      <div ref={menu} id="notifications" popover="auto" className="header-menu">
        <div className="sticky top-0 flex min-h-13 items-center justify-between gap-2 border-b border-border bg-popover py-2 pl-4 pr-2">
          <h2 className="font-semibold">{t("title")}</h2>
          {count > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="btn btn-subtle text-selected-foreground"
            >
              {t("markAllAsRead")}
            </button>
          )}
        </div>

        {!notifs ? (
          <div className="m-4 h-32 animate-pulse rounded-md bg-neutral" />
        ) : notifs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-muted-foreground">
            <BellOff className="size-8 text-subtle" strokeWidth={1.25} aria-hidden="true" />
            <p>{t("noNotifications")}</p>
          </div>
        ) : (
          notifs.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                if (!n.isRead) markRead.mutate({ id: n.id });
                menu.current?.hidePopover();
                if (n.commitment) openCard({ id: n.commitment.id });
              }}
              className="flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left text-sm last:border-0 hover:bg-hover"
            >
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral text-muted-foreground"
                aria-hidden="true"
              >
                {TYPE_ICONS[n.type] ?? <Bell className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block [overflow-wrap:anywhere]", !n.isRead && "font-semibold")}>
                  {n.commitment?.title ?? "—"}
                </span>
                <span className="block text-muted-foreground">
                  {t(`types.${n.type}`)},{" "}
                  {formatDistanceToNow(new Date(n.createdAt), {
                    addSuffix: true,
                    locale: dateLocale,
                  })}
                </span>
              </span>
              {!n.isRead && (
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" role="img" aria-label={t("unread")} />
              )}
            </button>
          ))
        )}
      </div>
    </>
  );
}
