"use client";

import { useTranslations } from "next-intl";
import { PanelLeft, Plus } from "lucide-react";
import { NotificationBell } from "~/components/notifications/NotificationBell";
import { Link } from "~/i18n/navigation";
import { useCard } from "~/store/card";
import { useNav } from "~/store/nav";
import { api } from "~/trpc/react";
import { AccountMenu } from "./AccountMenu";
import { Controls } from "./Controls";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { Search } from "./Search";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const t = useTranslations();
  const { data: user } = api.user.me.useQuery();
  const openCard = useCard((s) => s.open);
  const { collapsed, toggle } = useNav();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-1 border-b border-border bg-background px-3 md:gap-2">
      {/* As wide as the side menu, so that the search starts where the page does. */}
      <div className="flex min-w-0 items-center gap-1 md:w-60">
        <Controls>
          <button
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-label={t("layout.toggleMenu")}
            title={t("layout.toggleMenu")}
            className="btn-icon aria-expanded:bg-transparent aria-expanded:text-muted-foreground max-md:hidden"
          >
            <PanelLeft className="size-5" />
          </button>
        </Controls>
        <Link href="/calendar" className="flex items-center gap-2 rounded-sm p-1 font-semibold whitespace-nowrap">
          <Logo />
          Status Check
        </Link>
      </div>

      <Controls>
        <Search className="max-w-md flex-1 max-md:hidden" hotkey />
        <button onClick={() => openCard({})} className="btn btn-primary max-md:ml-auto max-md:w-10 max-md:px-0">
          <Plus className="size-5 md:hidden" aria-hidden="true" />
          <span className="max-md:sr-only">{t("commitment.create")}</span>
        </button>
      </Controls>

      <div className="flex items-center gap-1 md:ml-auto">
        <Controls>
          <NotificationBell userId={user?.id} />
          {/* A phone has these two in the account menu. */}
          <ThemeToggle className="max-md:hidden" />
          <LanguageSwitcher className="max-md:hidden" />
        </Controls>
        {/* Outside <Controls>: signing out works before the page is ready. */}
        <AccountMenu user={user} />
      </div>
    </header>
  );
}
