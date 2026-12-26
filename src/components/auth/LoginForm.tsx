"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "~/i18n/navigation";
import { field, useHydrated } from "~/hooks/use-auth-form";
import { createClient } from "~/lib/supabase/client";

// Public accounts from supabase/seed.sql. They exist only where that file was
// loaded, and the page offers them only when DEMO_DATA=1.
const DEMO_PASSWORD = "demo-password";
const DEMO_ACCOUNTS = {
  admin: "admin@demo.example",
  member: "member@demo.example",
};

export function LoginForm({ demo = false }: { demo?: boolean }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const ready = useHydrated();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = field(form, "email").value;
    const password = field(form, "password").value;
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(t("errors.loginFailed"));
      setLoading(false);
      return;
    }

    router.push("/calendar");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {demo && (
        <div className="space-y-2 rounded-md border border-border bg-muted px-3 py-2.5 text-sm">
          <p className="font-medium text-foreground">{t("demo.title")}</p>
          <p className="text-muted-foreground">{t("demo.hint")}</p>
          <div className="flex gap-2">
            {(["admin", "member"] as const).map((role) => (
              <button
                key={role}
                type="button"
                disabled={!ready}
                onClick={(e) => {
                  const form = e.currentTarget.form!;
                  field(form, "email").value = DEMO_ACCOUNTS[role];
                  field(form, "password").value = DEMO_PASSWORD;
                }}
                className="flex-1 rounded-md border border-border bg-card px-3 py-1.5 text-foreground hover:bg-accent"
              >
                {t(`demo.${role}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-foreground"
        >
          {t("email")}
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-sm font-medium text-foreground"
        >
          {t("password")}
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <button
        type="submit"
        disabled={!ready || loading}
        aria-busy={loading}
        className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? t("login") + "…" : t("login")}
      </button>

      <p className="text-center text-sm text-muted-foreground">
        <Link
          href="/register"
          className="underline underline-offset-4 hover:text-foreground"
        >
          {t("noAccount")}
        </Link>
      </p>
    </form>
  );
}
