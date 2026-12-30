"use client";

import { useLocale, useTranslations } from "next-intl";
import { Code, LogOut } from "lucide-react";
import { Avatar } from "~/components/ui/Person";
import { useRouter } from "~/i18n/navigation";
import { type RouterOutputs } from "~/trpc/react";
import { Controls } from "./Controls";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";

const ROW = "flex min-h-10 w-full items-center gap-3 px-4 text-left text-sm hover:bg-hover";

export function AccountMenu({ user }: { user?: RouterOutputs["user"]["me"] }) {
  const locale = useLocale();
  const t = useTranslations();
  const router = useRouter();

  return (
    <>
      <button
        popoverTarget="account-menu"
        title={t("layout.account")}
        className="btn-icon rounded-full"
      >
        <span className="sr-only">
          {t("layout.account")}
          {user && `: ${user.name}`}
        </span>
        <Avatar name={user?.name} className="size-7" />
      </button>
      <div id="account-menu" popover="auto" className="header-menu !w-72 py-2">
        <div className="flex items-center gap-3 px-4 pb-3 pt-2">
          <Avatar name={user?.name} className="size-10 text-sm" />
          <div className="min-w-0 text-sm">
            <p className="font-semibold [overflow-wrap:anywhere]">{user?.name}</p>
            <p className="text-muted-foreground">{user && t(`settings.role.${user.role}`)}</p>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-sm md:hidden">
          {t("layout.look")}
          <Controls>
            <span className="flex gap-1">
              <ThemeToggle />
              <LanguageSwitcher />
            </span>
          </Controls>
        </div>
        <div className="border-t border-border pt-2">
          {process.env.NEXT_PUBLIC_DEMO === "1" && (
            <a href="https://github.com/LatkoArtem/status-check" className={ROW}>
              <Code className="size-4 text-muted-foreground" aria-hidden="true" />
              {t("layout.code")}
            </a>
          )}
          {/*
            Server-side signout: posts to /api/signout which clears cookies via
            @supabase/ssr and returns a 303 redirect to /login. Doing it on the
            server is the only reliable way — client-side signOut() can leave
            stale auth cookies that the middleware then accepts as valid,
            causing /login to bounce right back to /calendar.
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
            <button type="submit" className={ROW}>
              <LogOut className="size-4 text-muted-foreground" aria-hidden="true" />
              {t("auth.logout")}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
