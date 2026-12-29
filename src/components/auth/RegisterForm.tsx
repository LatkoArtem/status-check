"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "~/i18n/navigation";
import { field, useHydrated } from "~/hooks/use-auth-form";
import { createClient } from "~/lib/supabase/client";
import { AuthField, FormError } from "./AuthField";

export function RegisterForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const ready = useHydrated();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const name = field(form, "name").value;
    const email = field(form, "email").value;
    const password = field(form, "password").value;
    const confirmPassword = field(form, "confirmPassword").value;
    setError(null);

    if (password !== confirmPassword) {
      setError(t("errors.passwordsDoNotMatch"));
      return;
    }
    if (password.length < 8) {
      setError(t("errors.passwordTooShort"));
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
      },
    });

    if (authError) {
      // GoTrue returns several different shapes for "email already in use"
      // depending on version. Match on code, status, and message text.
      const msg = authError.message?.toLowerCase() ?? "";
      const isDup =
        authError.status === 422 ||
        authError.code === "user_already_exists" ||
        authError.code === "email_exists" ||
        msg.includes("already registered") ||
        msg.includes("already exists") ||
        msg.includes("user already") ||
        msg.includes("duplicate");
      setError(
        isDup ? t("errors.emailAlreadyExists") : t("errors.registerFailed"),
      );
      setLoading(false);
      return;
    }

    // Some Supabase configurations return a 200 with `user.identities = []`
    // when the email is already taken (and "confirm email" is off). Treat
    // that as a duplicate too.
    if (data?.user && data.user.identities?.length === 0) {
      setError(t("errors.emailAlreadyExists"));
      setLoading(false);
      return;
    }

    router.push("/calendar");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <h2 className="text-xl font-semibold">{t("registerSubtitle")}</h2>
      {error && <FormError>{error}</FormError>}
      <AuthField id="name" type="text" label={t("name")} autoComplete="name" placeholder={t("namePlaceholder")} />
      <AuthField id="email" type="email" label={t("email")} autoComplete="email" placeholder="you@example.com" />
      <AuthField id="password" type="password" label={t("password")} autoComplete="new-password" />
      <AuthField id="confirmPassword" type="password" label={t("confirmPassword")} autoComplete="new-password" />
      <button
        type="submit"
        disabled={!ready || loading}
        aria-busy={loading}
        className="btn btn-primary min-h-12 w-full"
      >
        {loading ? t("register") + "…" : t("register")}
      </button>
      <Link href="/login" className="btn w-full">
        {t("hasAccount")}
      </Link>
    </form>
  );
}
