"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatDistanceToNow } from "date-fns";
import { uk, enUS } from "date-fns/locale";
import { Pencil, Trash2 } from "lucide-react";
import { usePathname } from "~/i18n/navigation";
import { api, type RouterOutputs } from "~/trpc/react";
import { keyOf, useCommitmentChanges } from "~/hooks/use-commitments";
import { movedDeadline } from "~/lib/deadline";
import { useCard } from "~/store/card";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { Dialog } from "~/components/ui/Dialog";
import { LoadError } from "~/components/ui/Notice";
import { Avatar, Person } from "~/components/ui/Person";
import { ProjectName } from "~/components/ui/ProjectMark";
import { CommitmentForm } from "./CommitmentForm";
import { Due, useDate } from "./Due";
import { Lozenge, StatusSelect } from "./Status";

type CommitmentDetail = RouterOutputs["commitment"]["byId"];

/** The card that is open, on every page. Going to another page closes it. */
export function OpenCard() {
  const { card, close } = useCard();
  const pathname = usePathname();
  useEffect(() => close, [pathname, close]);
  return (
    card && <CommitmentModal key={card.id} commitmentId={card.id} defaultDate={card.date} onClose={close} />
  );
}

/** The card of one commitment. Without `commitmentId` it is the form for a new one. */
function CommitmentModal({
  onClose,
  commitmentId,
  defaultDate,
}: {
  onClose: () => void;
  commitmentId?: string;
  defaultDate?: Date;
}) {
  const t = useTranslations();
  const { change } = useCommitmentChanges();
  const utils = api.useUtils();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<"ask" | "wait">();

  const { data: commitment, isError, refetch } = api.commitment.byId.useQuery(
    { id: commitmentId! },
    { enabled: !!commitmentId },
  );
  const { data: me } = api.user.me.useQuery();
  const canEdit =
    !!me && !!commitment && (me.id === commitment.authorId || me.role === "admin");

  const form = !commitmentId || (editing && commitment);
  const title = !commitmentId
    ? t("commitment.newCommitment")
    : editing
      ? t("commitment.editCommitment")
      : (commitment?.title ?? t("common.loading"));

  return (
    <Dialog
      title={title}
      above={commitmentId && <span className="tabular-nums">{keyOf(commitmentId)}</span>}
      onClose={onClose}
      className={form ? undefined : "md:max-w-[min(54rem,calc(100vw-4rem))]"}
      actions={
        canEdit &&
        !editing && (
          <>
            <button
              onClick={() => setEditing(true)}
              aria-label={t("common.edit")}
              title={t("common.edit")}
              className="btn-icon"
            >
              <Pencil className="size-4" />
            </button>
            <button
              onClick={() => setDeleting("ask")}
              aria-label={t("common.delete")}
              title={t("common.delete")}
              className="btn-icon"
            >
              <Trash2 className="size-4" />
            </button>
          </>
        )
      }
    >
      {deleting && commitmentId && (
        <ConfirmDialog
          open
          destructive
          title={t("commitment.deleteConfirm")}
          description={t("commitment.deleteText")}
          confirmLabel={t("common.delete")}
          isPending={deleting === "wait"}
          onConfirm={async () => {
            setDeleting("wait");
            await change(
              () => utils.client.commitment.delete.mutate({ id: commitmentId }).then(onClose),
              t("commitment.deleted"),
            );
            setDeleting(undefined);
          }}
          onCancel={() => setDeleting(undefined)}
        />
      )}

      {form ? (
        <CommitmentForm
          defaultDate={defaultDate}
          initialData={commitment}
          onSaved={onClose}
          onCancel={commitmentId ? () => setEditing(false) : onClose}
        />
      ) : commitment ? (
        <Details commitment={commitment} canEdit={canEdit} />
      ) : isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : (
        <div className="h-72 animate-pulse rounded-md bg-neutral" />
      )}
    </Dialog>
  );
}

function Details({ commitment: c, canEdit }: { commitment: CommitmentDetail; canEdit: boolean }) {
  const t = useTranslations("commitment");
  const date = useDate();
  const { setDeadline } = useCommitmentChanges();
  const [moving, setMoving] = useState(false);

  const move = async (days: number) => {
    setMoving(true);
    await setDeadline(c, movedDeadline(c.deadline, days));
    setMoving(false);
  };

  return (
    <div className="grid gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <section>
          <h3 className="mb-1 text-sm font-semibold text-muted-foreground">{t("description")}</h3>
          {c.description ? (
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{c.description}</p>
          ) : (
            <p className="text-subtle">{t("noDescription")}</p>
          )}
        </section>
        <section className="max-md:order-last">
          <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{t("activity")}</h3>
          <ul className="flex flex-col gap-3 text-sm">
            <li className="flex items-center gap-3">
              <Avatar name={c.authorName} className="size-8" />
              <p className="min-w-0">
                {t.rich("added", {
                  name: c.authorName ?? "",
                  b: (text) => <span className="font-semibold">{text}</span>,
                })}
                <When date={c.createdAt} />
              </p>
            </li>
            {c.updatedAt.getTime() - c.createdAt.getTime() > 1000 && (
              <li className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral text-muted-foreground">
                  <Pencil className="size-3.5" aria-hidden="true" />
                </span>
                <p>
                  {t("changed")}
                  <When date={c.updatedAt} />
                </p>
              </li>
            )}
          </ul>
        </section>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        {canEdit ? (
          <StatusSelect
            commitment={c}
            label={t("changeStatus")}
            className="large min-h-(--control) self-start !pl-3 !pr-7 text-sm"
          />
        ) : (
          <Lozenge status={c.status} className="min-h-7 self-start px-3 text-sm" />
        )}

        <dl className="rounded-lg border border-border text-sm">
          <Row label={t("deadline")}>
            <span className="block tabular-nums">{date(c.deadline)}</span>
            <Due commitment={c} className="text-muted-foreground" />
          </Row>
          <Row label={t("executor")}>
            <Person name={c.executorName} nobody={t("noExecutor")} />
          </Row>
          <Row label={t("checker")}>
            <Person name={c.checkerName} nobody={t("noChecker")} />
          </Row>
          <Row label={t("project")}>
            {c.projectName ? (
              <ProjectName name={c.projectName} color={c.projectColor!} />
            ) : (
              <span className="text-subtle">{t("noProject")}</span>
            )}
          </Row>
        </dl>

        {/* The same as dragging in the calendar, for the keyboard and a phone. */}
        {canEdit && (
          <div className="flex gap-2">
            <button onClick={() => move(1)} disabled={moving} className="btn min-w-0 flex-1 whitespace-normal py-1">
              {t("moveDay")}
            </button>
            <button onClick={() => move(7)} disabled={moving} className="btn min-w-0 flex-1 whitespace-normal py-1">
              {t("moveWeek")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function When({ date }: { date: Date }) {
  const locale = useLocale() === "uk" ? uk : enUS;
  const format = useDate();
  return (
    <span className="block text-muted-foreground" title={format(date)}>
      {formatDistanceToNow(date, { addSuffix: true, locale })}
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-3 border-t border-border px-4 py-2.5 first:border-t-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
