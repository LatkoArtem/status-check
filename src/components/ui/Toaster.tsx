"use client";

import { CheckCircle2, XCircle, AlertTriangle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useToastStore } from "~/store/toast";
import { cn } from "~/lib/utils";

const ICON = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
};

const STYLE = {
  success: "text-status-done",
  error: "text-status-expired",
  warning: "text-dust",
};

export function Toaster() {
  const { toasts, remove } = useToastStore();
  const tr = useTranslations();

  if (!toasts.length) return null;

  return (
    <div
      className="toaster pointer-events-none fixed inset-x-4 bottom-20 z-[200] flex flex-col items-end gap-2 md:bottom-4"
      role="region"
      aria-live="polite"
      aria-label={tr("notifications.title")}
    >
      {toasts.map((t) => {
        const Icon = ICON[t.type];
        return (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex min-w-[260px] max-w-sm items-center gap-3 rounded-lg border border-input bg-popover py-1 pl-4 pr-1 shadow-xl animate-toast",
              STYLE[t.type],
            )}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="flex-1 font-medium text-foreground">
              {t.title}
            </p>
            <button
              onClick={() => remove(t.id)}
              aria-label={tr("common.close")}
              className="btn-icon"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
