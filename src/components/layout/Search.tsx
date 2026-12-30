"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Search as SearchIcon, X } from "lucide-react";
import { usePathname, useRouter } from "~/i18n/navigation";
import { cn } from "~/lib/utils";
import { useFiltersStore } from "~/store/filters";

/** Narrows the calendar and the list while typing. Enter shows the result as a list. */
export function Search({ className, hotkey }: { className?: string; hotkey?: boolean }) {
  const t = useTranslations("search");
  const { query, setQuery } = useFiltersStore();
  const router = useRouter();
  const pathname = usePathname();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!hotkey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as Element).closest("input, textarea, select, dialog")) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [hotkey]);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pathname.startsWith("/commitments")) router.push("/commitments");
      }}
      className={cn("relative", className)}
    >
      <SearchIcon
        className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
        aria-hidden="true"
      />
      <input
        ref={input}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setQuery("");
        }}
        placeholder={t("placeholder")}
        aria-label={t("label")}
        maxLength={100}
        className="input pl-8 pr-9"
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            input.current?.focus();
          }}
          aria-label={t("clear")}
          className="btn-icon absolute inset-y-0 right-0 my-auto md:right-1 md:size-6"
        >
          <X className="size-4" />
        </button>
      ) : (
        hotkey && (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-sm border border-border px-1.5 font-sans text-xs text-subtle"
          >
            /
          </kbd>
        )
      )}
    </form>
  );
}
