"use client";

import { useTranslations } from "next-intl";
import { type CommitmentStatus } from "~/server/db/schema";
import { useFiltersStore } from "~/store/filters";
import { useToast, type ToastAction } from "~/store/toast";
import { api, type RouterOutputs } from "~/trpc/react";

export type Commitment = RouterOutputs["commitment"]["list"][number];

/** A short name to say aloud or to search for, made from the id. */
// ponytail: five characters of the id, so two of a thousand commitments may share a key; a number needs a column
export const keyOf = (id: string) => `SC-${id.slice(0, 5).toUpperCase()}`;

/** The commitments that match the filters and the quick search. */
export function useCommitments() {
  const { projectIds, checkerIds, statuses, query } = useFiltersStore();
  const filters = {
    projectId: projectIds[0],
    checkerId: checkerIds[0],
    status: statuses.length ? statuses : undefined,
  };
  const { data, isError, refetch } = api.commitment.list.useQuery(
    Object.values(filters).some(Boolean) ? filters : undefined,
    // The old rows stay until the new ones come, instead of a flash of grey.
    { placeholderData: (previous) => previous },
  );
  const text = query.trim().toLowerCase();
  return {
    commitments: text
      ? data?.filter((c) => `${keyOf(c.id)} ${c.title}`.toLowerCase().includes(text))
      : data,
    isError,
    refetch,
  };
}

/** Changes a commitment, says what happened and offers the way back where there is one. */
export function useCommitmentChanges() {
  const t = useTranslations();
  const toast = useToast();
  const utils = api.useUtils();
  const { update, updateStatus } = utils.client.commitment;

  // On a slow connection the first list request can still be on its way. It left
  // before the change, and React Query would reuse its answer, so drop it.
  const refresh = async () => {
    await utils.commitment.list.cancel();
    await utils.commitment.invalidate();
  };

  /** Resolves when the lists show the new state. False if the server refused. */
  const change = async <T>(
    run: () => Promise<T>,
    done: string,
    action?: (result: T) => ToastAction,
  ) => {
    try {
      const result = await run();
      toast.success(done, action?.(result));
    } catch {
      toast.error(t("errors.generic"));
      return false;
    }
    await refresh();
    return true;
  };

  const undo = (back: () => Promise<unknown>) => (): ToastAction => ({
    label: t("common.undo"),
    run: () => void change(back, t("common.undone")),
  });

  return {
    change,
    undo,
    setStatus: ({ id, status: before }: { id: string; status: CommitmentStatus }, status: CommitmentStatus) =>
      change(
        () => updateStatus.mutate({ id, status }),
        t("commitment.statusChanged"),
        undo(() => updateStatus.mutate({ id, status: before })),
      ),
    setDeadline: ({ id, deadline: before }: { id: string; deadline: Date }, deadline: Date) =>
      change(
        () => update.mutate({ id, deadline }),
        t("commitment.deadlineMoved"),
        undo(() => update.mutate({ id, deadline: before })),
      ),
  };
}
