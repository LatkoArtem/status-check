"use client";

import { useTranslations } from "next-intl";

/** What stands in place of a list: nothing yet, nothing found, or an error. */
export function Notice({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-5 md:p-8">
      <p className="text-lg font-semibold">{title}</p>
      {text && <p className="max-w-prose text-muted-foreground">{text}</p>}
      {action}
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("errors");
  return (
    <div role="alert">
      <Notice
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
