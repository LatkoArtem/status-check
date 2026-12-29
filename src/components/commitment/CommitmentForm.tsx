"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { api, type RouterOutputs } from "~/trpc/react";
import { useToast } from "~/store/toast";
import { Field } from "~/components/ui/Field";

type CommitmentDetail = RouterOutputs["commitment"]["byId"];

interface CommitmentFormProps {
  defaultDate?: Date;
  initialData?: CommitmentDetail;
  onSuccess: () => void;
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
  onSuccess,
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
  const toast = useToast();

  const createMutation = api.commitment.create.useMutation({
    onSuccess: () => {
      toast.success(t("commitment.created"));
      onSuccess();
    },
    onError: () => toast.error(t("errors.generic")),
  });
  const updateMutation = api.commitment.update.useMutation({
    onSuccess: () => {
      toast.success(t("commitment.updated"));
      onSuccess();
    },
    onError: () => toast.error(t("errors.generic")),
  });

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = t("commitment.titleRequired");
    if (!deadline) errs.deadline = t("commitment.deadlineRequired");
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});

    const deadlineDate = new Date(deadline);

    if (isEdit) {
      updateMutation.mutate({
        id: initialData.id,
        title: title.trim(),
        description: description.trim() || null,
        projectId: projectId || null,
        responsibleExecutorId: executorId || null,
        responsibleCheckerId: checkerId || null,
        deadline: deadlineDate,
      });
    } else {
      createMutation.mutate({
        title: title.trim(),
        description: description.trim() || undefined,
        projectId: projectId || undefined,
        responsibleExecutorId: executorId || undefined,
        responsibleCheckerId: checkerId || undefined,
        deadline: deadlineDate,
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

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
          rows={3}
          className="input"
        />
      </Field>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={isPending} className="btn">
          {t("common.cancel")}
        </button>
        <button type="submit" disabled={isPending} className="btn btn-primary">
          {isPending ? t("common.loading") : t("common.save")}
        </button>
      </div>
    </form>
  );
}
