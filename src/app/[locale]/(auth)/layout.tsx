import { getTranslations, setRequestLocale } from "next-intl/server";
import { Controls } from "~/components/layout/Controls";
import { LanguageSwitcher } from "~/components/layout/LanguageSwitcher";
import { Logo } from "~/components/layout/Logo";
import { ThemeToggle } from "~/components/layout/ThemeToggle";

export default async function AuthLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  setRequestLocale((await params).locale);
  const t = await getTranslations();
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center bg-muted px-4 py-16 dark:bg-background">
      <div className="month-grid absolute inset-0 -z-10" aria-hidden="true" />
      <div className="absolute right-3 top-3 flex">
        <Controls>
          <ThemeToggle />
          <LanguageSwitcher />
        </Controls>
      </div>
      <div className="w-full max-w-[26rem] rounded-lg bg-card p-6 shadow-overlay sm:p-8">
        <div className="mb-6 text-center">
          <Logo className="mx-auto mb-3 size-10" />
          <h1 className="text-2xl font-semibold tracking-tight">Status Check</h1>
          <p className="mt-1 text-muted-foreground">{t("auth.lead")}</p>
        </div>
        {children}
      </div>
      <a href="https://github.com/LatkoArtem/status-check" className="link mt-6 text-sm">
        {t("layout.code")}
      </a>
    </main>
  );
}
