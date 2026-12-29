"use client";

import { useLocale, useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { Controls } from "./Controls";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NotificationBell } from "~/components/notifications/NotificationBell";
import { api } from "~/trpc/react";
import { useRouter } from "~/i18n/navigation";
import { Logo } from "./Logo";

export function Header() {
  const locale = useLocale();
  const t = useTranslations();
  const { data: user } = api.user.me.useQuery();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-4">
      <div className="min-w-0 flex-1 md:invisible">
        <Logo />
      </div>

      <div className="flex items-center">
        {/* Left of the buttons: it loads later and must not move them. */}
        {user && (
          <div className="mr-3 hidden max-w-60 flex-col items-end leading-tight sm:flex">
            <span className="max-w-full truncate text-sm">{user.name}</span>
            <span className="text-xs text-muted-foreground">
              {t(`settings.role.${user.role}`)}
            </span>
          </div>
        )}
        <Controls>
          <LanguageSwitcher />
          <ThemeToggle />
          <NotificationBell userId={user?.id} />
        </Controls>
        {/*
          Server-side signout: posts to /api/signout which clears cookies via
          @supabase/ssr and returns a 303 redirect to /login. Doing it on the
          server is the only reliable way — client-side signOut() can leave
          stale auth cookies that the middleware then accepts as valid,
          causing /login to bounce right back to /calendar.
          Outside <Controls>: it works before the page is ready.
        */}
        <form
          action={`/api/signout?locale=${locale}`}
          method="post"
          onSubmit={(e) => {
            if (process.env.NEXT_PUBLIC_DEMO !== "1") return;
            e.preventDefault();
            router.push("/login");
          }}
        >
          <button
            type="submit"
            aria-label={t("auth.logout")}
            className="btn-icon"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </form>
      </div>
    </header>
  );
}
