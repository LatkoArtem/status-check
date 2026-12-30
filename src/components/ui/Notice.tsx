"use client";

import { CloudAlert, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

/** What stands in place of a list: nothing yet, nothing found, or an error. */
export function Notice({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-input px-5 py-10 text-center md:py-14">
      <Icon className="size-10 text-subtle" strokeWidth={1.25} aria-hidden="true" />
      <p className="text-lg font-semibold">{title}</p>
      {text && <p className="max-w-[46ch] text-muted-foreground">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("errors");
  return (
    <div role="alert">
      <Notice
        icon={CloudAlert}
        title={t("loadFailed")}
        text={t("loadFailedText")}
        action={
          <button onClick={onRetry} className="btn btn-primary">
            {t("retry")}
          </button>
        }
      />
    </div>
  );
}
