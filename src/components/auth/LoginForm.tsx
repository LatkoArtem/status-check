"use client";

import { useTranslations } from "next-intl";
import { Link } from "~/i18n/navigation";
import { field, useHydrated } from "~/hooks/use-auth-form";
import { useSignIn } from "~/hooks/use-sign-in";
import { AuthField, FormError } from "./AuthField";

export function LoginForm() {
  const t = useTranslations("auth");
  const ready = useHydrated();
  const { status, signIn } = useSignIn();
  const loading = status === "loading";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        void signIn(field(form, "email").value, field(form, "password").value);
      }}
      className="space-y-4"
      noValidate
    >
      <h2 className="font-semibold">{t("loginSubtitle")}</h2>
      {status === "error" && <FormError>{t("errors.loginFailed")}</FormError>}
      <AuthField id="email" type="email" label={t("email")} autoComplete="email" placeholder="you@example.com" />
      <AuthField id="password" type="password" label={t("password")} autoComplete="current-password" />
      <button
        type="submit"
        disabled={!ready || loading}
        aria-busy={loading}
        className="btn btn-primary min-h-10 w-full"
      >
        {loading ? t("login") + "…" : t("login")}
      </button>
      <Link href="/register" className="link block py-2 text-center text-sm font-medium">
        {t("noAccount")}
      </Link>
    </form>
  );
}
