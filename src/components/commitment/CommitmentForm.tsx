"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { api, type RouterOutputs } from "~/trpc/react";
import { useCommitmentChanges } from "~/hooks/use-commitments";
import { useCard } from "~/store/card";
import { Field } from "~/components/ui/Field";

type CommitmentDetail = RouterOutputs["commitment"]["byId"];

interface CommitmentFormProps {
  defaultDate?: Date;
  initialData?: CommitmentDetail;
  onSaved: () => void;
  onCancel: () => void;
}

// Limits mirror the server-side zod schema in commitment.ts.
const TITLE_MAX = 255;
const DESCRIPTION_MAX = 2000;

function toDatetimeLocal(date?: Date | null): string {
  if (!date) return "";
  const d = new Date(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CommitmentForm({
  defaultDate,
  initialData,
  onSaved,
  onCancel,
}: CommitmentFormProps) {
  const t = useTranslations();
  const isEdit = !!initialData;

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );
  const [projectId, setProjectId] = useState(
    initialData?.projectId ?? "",
  );
  const [executorId, setExecutorId] = useState(
    initialData?.responsibleExecutorId ?? "",
  );
  const [checkerId, setCheckerId] = useState(
    initialData?.responsibleCheckerId ?? "",
  );
  const [deadline, setDeadline] = useState(
    toDatetimeLocal(initialData?.deadline ?? defaultDate),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Compared against `new Date()` on every render — fine, the form is short-lived.
  const isDeadlineInPast = deadline ? new Date(deadline) < new Date() : false;

  const { data: projects } = api.project.list.useQuery();
  const { data: users } = api.user.listAll.useQuery();
  const utils = api.useUtils();
  const { change, undo } = useCommitmentChanges();
  const openCard = useCard((c) => c.open);
  const [isPending, setPending] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = t("commitment.titleRequired");
    if (!deadline) errs.deadline = t("commitment.deadlineRequired");
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const api = utils.client.commitment;
    // "Nobody" and "no text" are empty fields here and null on the server.
    const fields = {
      title: title.trim(),
      description: description.trim() || null,
      projectId: projectId || null,
      responsibleExecutorId: executorId || null,
      responsibleCheckerId: checkerId || null,
      deadline: new Date(deadline),
    };

    setPending(true);
    await (initialData
      ? change(
          () => api.update.mutate({ id: initialData.id, ...fields }).then(onSaved),
          t("commitment.updated"),
          undo(() => {
            const { id, title, description, projectId, responsibleExecutorId, responsibleCheckerId, deadline } =
              initialData;
            return api.update.mutate({
              id, title, description, projectId, responsibleExecutorId, responsibleCheckerId, deadline,
            });
          }),
        )
      : change(
          async () => {
            const created = await api.create.mutate({
              title: fields.title,
              deadline: fields.deadline,
              description: fields.description ?? undefined,
              projectId: fields.projectId ?? undefined,
              responsibleExecutorId: fields.responsibleExecutorId ?? undefined,
              responsibleCheckerId: fields.responsibleCheckerId ?? undefined,
            });
            onSaved();
            return created!;
          },
          t("commitment.created"),
          ({ id }) => ({ label: t("common.open"), run: () => openCard({ id }) }),
        ));
    setPending(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <Field id="commitment-title" label={t("commitment.title")} required error={errors.title}>
        <input
          id="commitment-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={TITLE_MAX}
          data-autofocus
          aria-invalid={!!errors.title}
          aria-describedby={errors.title && "commitment-title-note"}
          className="input"
        />
      </Field>

      <Field
        id="commitment-deadline"
        label={t("commitment.deadline")}
        required
        error={errors.deadline}
        note={!isEdit && isDeadlineInPast ? t("commitment.pastDeadlineWarning") : undefined}
      >
        <input
          id="commitment-deadline"
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          aria-invalid={!!errors.deadline}
          aria-describedby="commitment-deadline-note"
          className="input"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="commitment-executor" label={t("commitment.executor")}>
          <select
            id="commitment-executor"
            value={executorId}
            onChange={(e) => setExecutorId(e.target.value)}
            className="input"
          >
            <option value="">{t("commitment.noExecutor")}</option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </Field>
        <Field id="commitment-checker" label={t("commitment.checker")}>
          <select
            id="commitment-checker"
            value={checkerId}
            onChange={(e) => setCheckerId(e.target.value)}
            className="input"
          >
            <option value="">{t("commitment.noChecker")}</option>
            {users?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field id="commitment-project" label={t("commitment.project")}>
        <select
          id="commitment-project"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="input"
        >
          <option value="">{t("commitment.noProject")}</option>
          {projects?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>

      <Field id="commitment-description" label={t("commitment.description")}>
        <textarea
          id="commitment-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={DESCRIPTION_MAX}
          rows={4}
          className="input"
        />
      </Field>

      <div className="sticky -bottom-4 -mx-4 -mb-4 flex justify-end gap-2 border-t border-border bg-popover px-4 py-3 md:-bottom-6 md:-mx-6 md:-mb-6 md:px-6">
        <button type="button" onClick={onCancel} disabled={isPending} className="btn btn-subtle">
          {t("common.cancel")}
        </button>
        <button type="submit" disabled={isPending} className="btn btn-primary">
          {isPending ? t("common.loading") : t("common.save")}
        </button>
      </div>
    </form>
  );
}
