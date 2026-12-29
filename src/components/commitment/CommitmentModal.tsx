"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { format } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { Pencil, Trash2 } from "lucide-react";
import { api, type RouterOutputs } from "~/trpc/react";
import { type CommitmentStatus } from "~/server/db/schema";
import { useToast } from "~/store/toast";
import { movedDeadline } from "~/lib/deadline";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { Dialog } from "~/components/ui/Dialog";
import { LoadError } from "~/components/ui/Notice";
import { CommitmentForm } from "./CommitmentForm";
import { ALL_STATUSES, Dot, StatusBadge } from "./StatusBadge";

type CommitmentDetail = RouterOutputs["commitment"]["byId"];

/** The card of one commitment. Without `commitmentId` it is the form for a new one. */
export function CommitmentModal({
  onClose,
  commitmentId,
  defaultDate,
}: {
  onClose: () => void;
  commitmentId?: string;
  defaultDate?: Date;
}) {
  const t = useTranslations();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: commitment, isError, refetch } = api.commitment.byId.useQuery(
    { id: commitmentId! },
    { enabled: !!commitmentId },
  );
  const { data: me } = api.user.me.useQuery();
  const canEdit =
    !!me && !!commitment && (me.id === commitment.authorId || me.role === "admin");

  const utils = api.useUtils();
  // On a slow connection the first list request can still be on its way. It left
  // before the change, and React Query would reuse its answer, so drop it.
  const refresh = () =>
    void utils.commitment.list.cancel().then(() => utils.commitment.invalidate());
  const onError = () => toast.error(t("errors.generic"));

  const update = api.commitment.update.useMutation({
    onSuccess: () => {
      toast.success(t("commitment.updated"));
      refresh();
    },
    onError,
  });
  const updateStatus = api.commitment.updateStatus.useMutation({
    onSuccess: () => {
      toast.success(t("commitment.statusChanged"));
      refresh();
    },
    onError,
  });
  const deleteCommitment = api.commitment.delete.useMutation({
    onSuccess: () => {
      toast.success(t("commitment.deleted"));
      refresh();
      onClose();
    },
    onError: () => {
      setConfirmDelete(false);
      onError();
    },
  });

  const title = !commitmentId
    ? t("commitment.newCommitment")
    : editing
      ? t("commitment.editCommitment")
      : (commitment?.title ?? t("common.loading"));

  return (
    <Dialog
      title={title}
      onClose={onClose}
      actions={
        canEdit &&
        !editing && (
          <>
            <button onClick={() => setEditing(true)} aria-label={t("common.edit")} className="btn-icon">
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              aria-label={t("common.delete")}
              className="btn-icon"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )
      }
    >
      {confirmDelete && commitmentId && (
        <ConfirmDialog
          open
          destructive
          title={t("commitment.deleteConfirm")}
          description={t("commitment.deleteText")}
          confirmLabel={t("common.delete")}
          isPending={deleteCommitment.isPending}
          onConfirm={() => deleteCommitment.mutate({ id: commitmentId })}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {!commitmentId || (editing && commitment) ? (
        <CommitmentForm
          key={commitment?.id}
          defaultDate={defaultDate}
          initialData={commitment}
          onSuccess={() => {
            refresh();
            onClose();
          }}
          onCancel={commitmentId ? () => setEditing(false) : onClose}
        />
      ) : commitment ? (
        <Details
          commitment={commitment}
          canEdit={canEdit}
          isPending={update.isPending || updateStatus.isPending}
          onStatus={(status) => updateStatus.mutate({ id: commitment.id, status })}
          onMove={(days) =>
            update.mutate({ id: commitment.id, deadline: movedDeadline(commitment.deadline, days) })
          }
        />
      ) : isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : (
        <div className="h-64 animate-pulse rounded-md bg-muted" />
      )}
    </Dialog>
  );
}

function Details({
  commitment: c,
  canEdit,
  isPending,
  onStatus,
  onMove,
}: {
  commitment: CommitmentDetail;
  canEdit: boolean;
  isPending: boolean;
  onStatus: (status: CommitmentStatus) => void;
  onMove: (days: number) => void;
}) {
  const t = useTranslations();
  const locale = useLocale() === "uk" ? uk : enUS;
  const date = (d: Date) => format(d, "d MMM yyyy, HH:mm", { locale });

  return (
    <div className="flex flex-col gap-5">
      {c.description && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{c.description}</p>}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Row label={t("commitment.deadline")}>{date(c.deadline)}</Row>
        <Row label={t("commitment.status")}>
          <StatusBadge status={c.status} />
        </Row>
        <Row label={t("commitment.executor")}>{c.executorName ?? t("commitment.noExecutor")}</Row>
        <Row label={t("commitment.checker")}>{c.checkerName ?? t("commitment.noChecker")}</Row>
        <Row label={t("commitment.project")}>
          {c.projectName ? (
            <span className="inline-flex items-center gap-2">
              <Dot color={c.projectColor!} />
              {c.projectName}
            </span>
          ) : (
            t("commitment.noProject")
          )}
        </Row>
        <Row label={t("commitment.author")}>{c.authorName}</Row>
      </dl>

      {canEdit && (
        <div className="flex flex-wrap items-end gap-2 border-t border-border pt-4">
          <label className="flex basis-full flex-col gap-1.5 font-medium">
            {t("commitment.changeStatus")}
            <select
              value={c.status}
              disabled={isPending}
              onChange={(e) => onStatus(e.target.value as CommitmentStatus)}
              className="input font-normal"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`commitment.statuses.${s}`)}
                </option>
              ))}
            </select>
          </label>
          {/* The same as dragging in the calendar, for the keyboard and a phone. */}
          <button onClick={() => onMove(1)} disabled={isPending} className="btn flex-1">
            {t("commitment.moveDay")}
          </button>
          <button onClick={() => onMove(7)} disabled={isPending} className="btn flex-1">
            {t("commitment.moveWeek")}
          </button>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
