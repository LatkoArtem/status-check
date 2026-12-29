"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "~/lib/utils";
import { Toaster } from "./Toaster";

/**
 * A window on top of the page. The browser's own <dialog> keeps the focus inside,
 * closes on Escape and gives the focus back. It is open as long as it is rendered.
 */
export function Dialog({
  title,
  actions,
  onClose,
  role,
  className,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  onClose: () => void;
  role?: "alertdialog";
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    const before = document.activeElement;
    dialog.showModal();
    // The first field, a chosen button, or the title for a window to read.
    (dialog.querySelector<HTMLElement>("[data-autofocus]") ?? dialog.querySelector("h2"))?.focus();
    return () => {
      dialog.close();
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // The content fills the dialog, so only the area around it has no other target.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "m-auto max-h-[90dvh] w-full max-w-lg rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl",
        "max-w-[min(32rem,calc(100vw-2rem))]",
        className,
      )}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-start gap-1 border-b border-border py-2 pl-5 pr-2">
          <h2
            id={titleId}
            tabIndex={-1}
            className="min-w-0 flex-1 py-2 text-lg font-semibold leading-snug !outline-none [overflow-wrap:anywhere]"
          >
            {title}
          </h2>
          {actions}
          <button onClick={onClose} aria-label={t("close")} className="btn-icon">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
      <Toaster />
    </dialog>
  );
}
