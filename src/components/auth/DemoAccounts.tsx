"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useHydrated } from "~/hooks/use-auth-form";
import { useSignIn } from "~/hooks/use-sign-in";
import { cn } from "~/lib/utils";

// Public accounts from supabase/seed.sql. They exist only where that file was
// loaded, and the page offers them only there.
const DEMO_PASSWORD = "demo-password";
const DEMO_ACCOUNTS = {
  admin: "admin@demo.example",
  member: "member@demo.example",
};

export function DemoAccounts() {
  const t = useTranslations("auth");
  const ready = useHydrated();
  const { status, signIn } = useSignIn();
  const [chosen, setChosen] = useState<string>();

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5 md:p-6">
      <h2 className="text-xl font-semibold">{t("demo.title")}</h2>
      <p className="text-muted-foreground">{t("demo.hint")}</p>
      <div className="flex flex-col gap-2">
        {(["admin", "member"] as const).map((role) => (
          <button
            key={role}
            disabled={!ready || status === "loading"}
            aria-busy={status === "loading" && chosen === role}
            onClick={() => {
              setChosen(role);
              void signIn(DEMO_ACCOUNTS[role], DEMO_PASSWORD);
            }}
            className={cn("btn min-h-12", role === "admin" && "btn-primary")}
          >
            {status === "loading" && chosen === role ? t("demo.opening") : t(`demo.${role}`)}
          </button>
        ))}
      </div>
      {status === "error" && (
        <p role="alert" className="text-destructive">
          {t("demo.failed")}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        {t(process.env.NEXT_PUBLIC_DEMO === "1" ? "demo.inTab" : "demo.roles")}
      </p>
    </section>
  );
}
