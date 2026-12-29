"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "~/i18n/navigation";
import { createClient } from "~/lib/supabase/client";

/** Signs in and opens the calendar. `status` stays "loading" until the page changes. */
export function useSignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  const signIn = async (email: string, password: string) => {
    setStatus("loading");
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) return setStatus("error");
    // What the person before has seen must not be shown to the next one.
    queryClient.clear();
    router.push("/calendar");
    router.refresh();
  };

  return { status, signIn };
}
