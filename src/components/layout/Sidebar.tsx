"use client";

import { useLayoutEffect } from "react";
import { useTranslations } from "next-intl";
import { Calendar, ListTodo, Settings } from "lucide-react";
import { ProjectMark } from "~/components/ui/ProjectMark";
import { Link, usePathname, useRouter } from "~/i18n/navigation";
import { cn } from "~/lib/utils";
import { useFiltersStore } from "~/store/filters";
import { showNav, useNav } from "~/store/nav";
import { api } from "~/trpc/react";

const NAV_ITEMS = [
  { key: "calendar", icon: Calendar },
  { key: "commitments", icon: ListTodo },
  { key: "settings", icon: Settings },
] as const;

const ROW =
  "relative md:flex md:min-h-9 md:w-full md:flex-row md:items-center md:justify-start md:gap-3 md:rounded-sm md:px-2.5 md:text-left md:text-sm";
const SELECTED = "bg-selected text-selected-foreground";

/** On the left of a wide screen, at the bottom of a phone, close to the thumb. */
export function Sidebar() {
  const t = useTranslations();
  const pathname = usePathname();
  const router = useRouter();
  const { projectIds, setProjectIds } = useFiltersStore();
  const { data: projects } = api.project.list.useQuery();

  // A change of the language makes a new <html>, without the mark on it.
  useLayoutEffect(() => showNav(useNav.getState().collapsed), []);

  return (
    <aside className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:sticky md:bottom-auto md:top-14 md:flex md:h-[calc(100dvh-3.5rem)] md:w-60 md:shrink-0 md:flex-col md:border-r md:border-t-0 md:bg-muted md:pb-0 collapsed:w-14">
      <nav aria-label={t("layout.menu")} className="flex md:flex-col md:gap-0.5 md:p-2 md:pt-3">
        {NAV_ITEMS.map(({ key, icon: Icon }) => {
          const isActive = pathname.startsWith(`/${key}`);
          return (
            <Link
              key={key}
              href={`/${key}`}
              title={t(`nav.${key}`)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                ROW,
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium",
                "before:absolute before:inset-x-6 before:top-0 before:h-0.5 before:rounded-full md:before:inset-x-auto md:before:inset-y-2 md:before:left-0 md:before:h-auto md:before:w-0.5",
                isActive
                  ? `${SELECTED} before:bg-current max-md:bg-transparent`
                  : "text-muted-foreground hover:bg-hover hover:text-foreground",
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <span className="collapsed:sr-only">{t(`nav.${key}`)}</span>
            </Link>
          );
        })}
      </nav>

      {!!projects?.length && (
        <section
          aria-labelledby="menu-projects"
          className="hidden min-h-0 flex-1 overflow-y-auto border-t border-border px-2 py-3 md:block"
        >
          <h2 id="menu-projects" className="px-2.5 pb-1 text-xs font-semibold text-muted-foreground collapsed:sr-only">
            {t("project.title")}
          </h2>
          <ul>
            {projects.map((p) => {
              const chosen = projectIds.includes(p.id);
              return (
                <li key={p.id}>
                  <button
                    title={p.name}
                    aria-pressed={chosen}
                    onClick={() => {
                      setProjectIds(chosen ? [] : [p.id]);
                      if (pathname.startsWith("/settings")) router.push("/commitments");
                    }}
                    className={cn(ROW, chosen ? SELECTED : "text-muted-foreground hover:bg-hover hover:text-foreground")}
                  >
                    <span className="grid size-5 shrink-0 place-items-center">
                      <ProjectMark color={p.color} />
                    </span>
                    <span className="truncate collapsed:sr-only">{p.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {process.env.NEXT_PUBLIC_DEMO === "1" && (
        <div className="mt-auto hidden border-t border-border p-4 text-[0.8125rem] leading-5 text-muted-foreground md:block collapsed:hidden">
          <p>{t("auth.demo.inTab")}</p>
          <a href="https://github.com/LatkoArtem/status-check" className="link mt-1 inline-block">
            {t("layout.code")}
          </a>
        </div>
      )}
    </aside>
  );
}
