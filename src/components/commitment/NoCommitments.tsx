"use client";

import { useTranslations } from "next-intl";
import { Notice } from "~/components/ui/Notice";
import { useFiltersStore } from "~/store/filters";

/** An empty list: because of the filters, or because nothing has been added yet. */
export function NoCommitments() {
  const t = useTranslations();
  const { projectIds, checkerIds, statuses, clearAll } = useFiltersStore();
  const filtered = projectIds.length + checkerIds.length + statuses.length > 0;

  return filtered ? (
    <Notice
      title={t("commitment.none.filtered")}
      action={
        <button onClick={clearAll} className="btn">
          {t("common.clearFilters")}
        </button>
      }
    />
  ) : (
    <Notice title={t("commitment.none.title")} text={t("commitment.none.text")} />
  );
}
