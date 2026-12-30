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
  above,
  actions,
  onClose,
  role,
  className,
  children,
}: {
  title: string;
  /** A line of small text above the title. */
  above?: React.ReactNode;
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
        "m-auto max-h-[calc(100dvh-4rem)] w-full max-w-[min(36rem,calc(100vw-2rem))] rounded-lg bg-popover p-0 text-foreground shadow-overlay",
        !role && "max-md:max-h-dvh max-md:h-dvh max-md:max-w-none max-md:rounded-none",
        className,
      )}
    >
      <div className={cn("flex max-h-[calc(100dvh-4rem)] flex-col", !role && "max-md:h-dvh max-md:max-h-dvh")}>
        <div className="flex items-start gap-1 px-4 pt-4 md:px-6 md:pt-5">
          <div className="min-w-0 flex-1">
            {above && <div className="mb-1 flex min-h-8 items-center text-sm text-muted-foreground">{above}</div>}
            <h2
              id={titleId}
              tabIndex={-1}
              className="text-xl font-semibold leading-8 tracking-tight !outline-none [overflow-wrap:anywhere]"
            >
              {title}
            </h2>
          </div>
          {actions}
          <button onClick={onClose} aria-label={t("close")} title={t("close")} className="btn-icon -mr-1">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4 pt-3 md:px-6 md:pb-6">{children}</div>
      </div>
      <Toaster />
    </dialog>
  );
}
