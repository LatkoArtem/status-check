"use client";

import { ClipboardList, SearchX } from "lucide-react";
import { useTranslations } from "next-intl";
import { Notice } from "~/components/ui/Notice";
import { useCard } from "~/store/card";
import { useFiltersStore } from "~/store/filters";

/** An empty list: because of the filters, or because nothing has been added yet. */
export function NoCommitments() {
  const t = useTranslations();
  const openCard = useCard((s) => s.open);
  const { projectIds, checkerIds, statuses, query, clearAll } = useFiltersStore();
  const filtered = projectIds.length + checkerIds.length + statuses.length + query.trim().length > 0;

  return filtered ? (
    <Notice
      icon={SearchX}
      title={t("commitment.none.filtered")}
      action={
        <button onClick={clearAll} className="btn">
          {t("common.clearFilters")}
        </button>
      }
    />
  ) : (
    <Notice
      icon={ClipboardList}
      title={t("commitment.none.title")}
      text={t("commitment.none.text")}
      action={
        <button onClick={() => openCard({})} className="btn btn-primary">
          {t("commitment.newCommitment")}
        </button>
      }
    />
  );
}
