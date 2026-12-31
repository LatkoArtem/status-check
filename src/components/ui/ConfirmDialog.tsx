"use client";

import { useTranslations } from "next-intl";
import { cn } from "~/lib/utils";
import { Dialog } from "./Dialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks before a change. A destructive one starts on "Cancel", so Enter does no harm. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  isPending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const t = useTranslations("common");
  if (!open) return null;

  return (
    <Dialog
      role="alertdialog"
      title={title}
      onClose={() => !isPending && onCancel()}
      className="max-w-[min(25rem,calc(100vw-2rem))]"
    >
      {description && (
        <p className="mb-6 whitespace-pre-line text-muted-foreground">{description}</p>
      )}
      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          disabled={isPending}
          data-autofocus={destructive || undefined}
          className="btn btn-subtle"
        >
          {t("cancel")}
        </button>
        <button
          onClick={onConfirm}
          disabled={isPending}
          aria-busy={isPending}
          data-autofocus={!destructive || undefined}
          className={cn("btn", destructive ? "btn-danger" : "btn-primary")}
        >
          {(confirmLabel ?? t("confirm")) + (isPending ? "…" : "")}
        </button>
      </div>
    </Dialog>
  );
}
