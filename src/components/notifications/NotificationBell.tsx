"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bell, Clock, RefreshCw, UserPlus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { api } from "~/trpc/react";
import { useRealtimeNotifications } from "~/hooks/use-realtime-notifications";
import { cn } from "~/lib/utils";

const TYPE_ICONS: Record<string, React.ReactNode> = {
  deadline_approaching: <Clock className="h-4 w-4" />,
  status_changed: <RefreshCw className="h-4 w-4" />,
  assigned: <UserPlus className="h-4 w-4" />,
};

export function NotificationBell({ userId }: { userId?: string }) {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const dateLocale = locale === "uk" ? uk : enUS;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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

  // Closes on a click outside and on Escape, wherever the focus is.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={count > 0 ? `${t("title")}: ${count}` : t("title")}
        aria-expanded={open}
        className={cn("btn-icon", open && "bg-accent text-accent-foreground")}
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-dust px-1 text-xs font-bold text-background">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 z-50 overflow-hidden rounded-xl border border-input bg-popover shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex min-h-14 items-center justify-between gap-2 border-b border-border py-2 pl-4 pr-2">
            <h2 className="font-semibold">{t("title")}</h2>
            {count > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="btn border-transparent text-sm"
              >
                {t("markAllAsRead")}
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {!notifs ? (
              <div className="h-40 animate-pulse bg-muted" />
            ) : notifs.length === 0 ? (
              <p className="px-4 py-8 text-muted-foreground">{t("noNotifications")}</p>
            ) : (
              notifs.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    if (!n.isRead) markRead.mutate({ id: n.id });
                  }}
                  className="flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-accent"
                >
                  <span className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true">
                    {TYPE_ICONS[n.type] ?? <Bell className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block [overflow-wrap:anywhere]", !n.isRead && "font-semibold")}>
                      {n.commitment?.title ?? "—"}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {t(`types.${n.type}`)},{" "}
                      {formatDistanceToNow(new Date(n.createdAt), {
                        addSuffix: true,
                        locale: dateLocale,
                      })}
                    </span>
                  </span>
                  {!n.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-dust" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
