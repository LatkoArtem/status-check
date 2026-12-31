"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useToastStore } from "~/store/toast";

export function Toaster() {
  const { toasts, remove } = useToastStore();
  const tr = useTranslations();

  if (!toasts.length) return null;

  return (
    <div
      className="toaster pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col gap-2 md:bottom-6 md:left-6 md:right-auto md:w-96"
      role="region"
      aria-live="polite"
      aria-label={tr("notifications.title")}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.type === "error" ? "alert" : "status"}
          className="toast pointer-events-auto flex items-center gap-3 rounded-lg bg-popover py-1.5 pl-4 pr-1.5 text-foreground shadow-overlay"
        >
          {t.type === "error" ? (
            <CircleAlert className="size-5 shrink-0 text-destructive" aria-hidden="true" />
          ) : (
            <CircleCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
          )}
          <p className="min-w-0 flex-1 py-1.5 text-sm font-semibold">{t.title}</p>
          {t.action && (
            <button
              onClick={() => {
                remove(t.id);
                t.action!.run();
              }}
              className="btn btn-subtle px-2 text-selected-foreground"
            >
              {t.action.label}
            </button>
          )}
          <button onClick={() => remove(t.id)} aria-label={tr("common.close")} className="btn-icon">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
