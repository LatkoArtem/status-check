"use client";

import { useEffect } from "react";
import { createClient } from "~/lib/supabase/client";
import { api } from "~/trpc/react";

export function useRealtimeNotifications(userId: string | undefined) {
  const utils = api.useUtils();

  useEffect(() => {
    if (!userId) return;

    // The shared client reads the session cookie. Without it the channel is
    // anonymous and row level security hides every notification.
    const supabase = createClient();

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void utils.notification.list.invalidate();
          void utils.notification.unreadCount.invalidate();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, utils]);
}
