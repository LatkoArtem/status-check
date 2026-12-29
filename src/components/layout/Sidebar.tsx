"use client";

import { useTranslations } from "next-intl";
import { Calendar, ListTodo, Settings } from "lucide-react";
import { Link, usePathname } from "~/i18n/navigation";
import { cn } from "~/lib/utils";
import { Logo } from "./Logo";

const NAV_ITEMS = [
  { key: "calendar", icon: Calendar },
  { key: "commitments", icon: ListTodo },
  { key: "settings", icon: Settings },
] as const;

/** On the left of a wide screen, at the bottom of a phone, close to the thumb. */
export function Sidebar() {
  const t = useTranslations();
  const pathname = usePathname();

  return (
    <aside className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:border-r md:border-t-0 md:pb-0">
      <div className="hidden h-14 items-center px-5 md:flex">
        <Logo />
      </div>

      <nav aria-label={t("layout.menu")} className="flex md:flex-col md:gap-1 md:p-2">
        {NAV_ITEMS.map(({ key, icon: Icon }) => {
          const isActive = pathname.startsWith(`/${key}`);
          return (
            <Link
              key={key}
              href={`/${key}`}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors",
                "md:min-h-10 md:flex-none md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3 md:text-[0.9375rem]",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Icon className={cn("h-5 w-5 shrink-0", isActive && "text-dust")} aria-hidden="true" />
              {t(`nav.${key}`)}
            </Link>
          );
        })}
      </nav>

      {process.env.NEXT_PUBLIC_DEMO === "1" && (
        <p className="mt-auto hidden p-5 text-sm text-muted-foreground md:block">
          {t("auth.demo.inTab")}
        </p>
      )}
    </aside>
  );
}
