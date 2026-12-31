"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FolderPlus, LockKeyhole, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "~/trpc/react";
import { type UserRole } from "~/server/db/schema";
import { useToast } from "~/store/toast";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { Dialog } from "~/components/ui/Dialog";
import { Field } from "~/components/ui/Field";
import { LoadError, Notice } from "~/components/ui/Notice";
import { Avatar } from "~/components/ui/Person";
import { ProjectMark } from "~/components/ui/ProjectMark";
import { cn } from "~/lib/utils";

export default function SettingsPage() {
  const t = useTranslations("settings");
  const { data: me, isError, refetch } = api.user.me.useQuery();
  const [tab, setTab] = useState<"users" | "projects">("users");

  return (
    <div className="flex w-full max-w-5xl flex-col gap-4 p-4 md:px-6 md:py-5">
      <h1 className="text-2xl font-semibold leading-8 tracking-tight">{t("title")}</h1>
      {isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : !me ? (
        <Skeleton />
      ) : me.role !== "admin" ? (
        <Notice icon={LockKeyhole} title={t("adminOnly")} text={t("adminOnlyDesc")} />
      ) : (
        <>
          <div className="flex gap-1 border-b border-border">
            {(["users", "projects"] as const).map((key) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                aria-pressed={tab === key}
                className={cn(
                  "-mb-px min-h-(--control) border-b-2 px-2 pb-1.5 text-sm font-medium max-md:flex-1",
                  tab === key
                    ? "border-primary text-selected-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                {t(key)}
              </button>
            ))}
          </div>
          {tab === "users" ? <UsersSection currentUserId={me.id} /> : <ProjectsSection />}
        </>
      )}
    </div>
  );
}

const Skeleton = () => <div className="h-64 animate-pulse rounded-lg bg-neutral" />;

/* ------------------------------------------------------------------ */
/* Users Section                                                         */
/* ------------------------------------------------------------------ */

function UsersSection({ currentUserId }: { currentUserId: string }) {
  const t = useTranslations("settings");
  const tErrors = useTranslations("errors");
  const { data: users, isError, refetch } = api.user.list.useQuery();
  const toast = useToast();

  const updateRole = api.user.updateRole.useMutation({
    onSuccess: () => {
      toast.success(t("roleChanged"));
      void refetch();
    },
    onError: () => toast.error(tErrors("generic")),
  });

  if (isError) return <LoadError onRetry={() => void refetch()} />;
  if (!users) return <Skeleton />;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold">{t("person")}</th>
            <th scope="col" className="hidden px-4 py-2.5 font-semibold md:table-cell">{t("email")}</th>
            <th scope="col" className="w-38 py-2.5 pr-4 font-semibold md:w-52">{t("userRole")}</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t border-border">
              <td className="py-2.5 pr-2 pl-4 md:pr-4">
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} className="size-8" />
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="mr-2 font-medium">{u.name}</span>
                    {u.id === currentUserId && (
                      <span className="lozenge bg-neutral text-muted-foreground">{t("you")}</span>
                    )}
                    {/* A narrow column breaks an address after its @, not inside a word. */}
                    <span className="block text-muted-foreground md:hidden">
                      {u.email.split("@")[0]}@<wbr />{u.email.split("@")[1]}
                    </span>
                  </div>
                </div>
              </td>
              <td className="hidden px-4 py-2.5 text-muted-foreground [overflow-wrap:anywhere] md:table-cell">
                {u.email}
              </td>
              <td className="py-2.5 pr-4">
                {/* Nobody can take the role away from themselves. */}
                {u.id === currentUserId ? (
                  <span className="px-2">{t(`role.${u.role}`)}</span>
                ) : (
                  <select
                    value={u.role}
                    disabled={updateRole.isPending}
                    onChange={(e) => updateRole.mutate({ userId: u.id, role: e.target.value as UserRole })}
                    aria-label={`${t("changeRole")}: ${u.name}`}
                    className="input"
                  >
                    <option value="member">{t("role.member")}</option>
                    <option value="admin">{t("role.admin")}</option>
                  </select>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Projects Section                                                      */
/* ------------------------------------------------------------------ */

interface ProjectFormState {
  name: string;
  description: string;
  color: string;
}

const DEFAULT_FORM: ProjectFormState = {
  name: "",
  description: "",
  color: "#1D7AFC",
};

// Mirror the server-side zod schema in project.ts.
const PROJECT_NAME_MAX = 100;
const PROJECT_DESCRIPTION_MAX = 500;

function ProjectsSection() {
  const t = useTranslations();
  const { data: projects, isError, refetch } = api.project.list.useQuery();
  const utils = api.useUtils();
  // On a slow connection the first list request can still be on its way. It left
  // before the change, and React Query would reuse its answer, so drop it.
  const refresh = () =>
    void utils.project.list.cancel().then(() => utils.project.list.invalidate());
  const toast = useToast();
  const [modal, setModal] = useState<
    | { isOpen: false }
    | { isOpen: true; editId?: string; form: ProjectFormState }
  >({ isOpen: false });
  const [deleteTarget, setDeleteTarget] = useState<
    { id: string; name: string } | null
  >(null);

  const createProject = api.project.create.useMutation({
    onSuccess: () => { toast.success(t("project.created")); refresh(); closeModal(); },
    onError: () => toast.error(t("errors.generic")),
  });

  const updateProject = api.project.update.useMutation({
    onSuccess: () => { toast.success(t("project.updated")); refresh(); closeModal(); },
    onError: () => toast.error(t("errors.generic")),
  });

  const deleteProject = api.project.delete.useMutation({
    onSuccess: () => { toast.success(t("project.deleted")); refresh(); },
    onError: () => toast.error(t("errors.generic")),
  });

  const openCreate = () =>
    setModal({ isOpen: true, form: { ...DEFAULT_FORM } });

  const openEdit = (p: { id: string; name: string; description?: string | null; color: string }) =>
    setModal({
      isOpen: true,
      editId: p.id,
      form: {
        name: p.name,
        description: p.description ?? "",
        color: p.color,
      },
    });

  const closeModal = () => setModal({ isOpen: false });

  const handleSubmit = () => {
    if (!modal.isOpen) return;
    const { name, description, color } = modal.form;
    if (!name.trim()) return;

    if (modal.editId) {
      updateProject.mutate({
        id: modal.editId,
        name: name.trim(),
        description: description.trim() || null,
        color,
      });
    } else {
      createProject.mutate({
        name: name.trim(),
        description: description.trim() || undefined,
        color,
      });
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteProject.mutate(
      { id: deleteTarget.id },
      { onSettled: () => setDeleteTarget(null) },
    );
  };

  const updateForm = (patch: Partial<ProjectFormState>) => {
    if (!modal.isOpen) return;
    setModal({ ...modal, form: { ...modal.form, ...patch } });
  };

  const isPending = createProject.isPending || updateProject.isPending;

  return (
    <div className="flex flex-col gap-4">
      <button onClick={openCreate} className="btn btn-primary self-start max-sm:w-full">
        <Plus className="size-4" aria-hidden="true" />
        {t("project.newProject")}
      </button>

      {isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : !projects ? (
        <Skeleton />
      ) : projects.length === 0 ? (
        <Notice icon={FolderPlus} title={t("project.noProjects")} text={t("project.noProjectsText")} />
      ) : (
        <ul className="overflow-hidden rounded-lg border border-border bg-card">
          {projects.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-3 border-t border-border py-2.5 pl-4 pr-2 first:border-t-0 hover:bg-hover"
            >
              <ProjectMark color={p.color} />
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere] md:flex md:items-baseline md:gap-4">
                <p className="font-medium md:w-56 md:shrink-0">{p.name}</p>
                {p.description && <p className="text-muted-foreground">{p.description}</p>}
              </div>
              <button
                onClick={() => openEdit(p)}
                aria-label={`${t("common.edit")} ${p.name}`}
                title={t("common.edit")}
                className="btn-icon"
              >
                <Pencil className="size-4" />
              </button>
              <button
                onClick={() => setDeleteTarget({ id: p.id, name: p.name })}
                disabled={deleteProject.isPending}
                aria-label={`${t("common.delete")} ${p.name}`}
                title={t("common.delete")}
                className="btn-icon"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {modal.isOpen && (
        <Dialog
          title={modal.editId ? t("project.editProject") : t("project.newProject")}
          onClose={closeModal}
        >
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
          >
            <Field id="project-name" label={t("project.name")} required>
              <input
                id="project-name"
                type="text"
                value={modal.form.name}
                onChange={(e) => updateForm({ name: e.target.value })}
                maxLength={PROJECT_NAME_MAX}
                data-autofocus
                className="input"
              />
            </Field>
            <Field id="project-description" label={t("project.description")}>
              <textarea
                id="project-description"
                value={modal.form.description}
                onChange={(e) => updateForm({ description: e.target.value })}
                maxLength={PROJECT_DESCRIPTION_MAX}
                rows={2}
                className="input"
              />
            </Field>
            <Field id="project-color" label={t("project.color")}>
              <input
                id="project-color"
                type="color"
                value={modal.form.color}
                onChange={(e) => updateForm({ color: e.target.value })}
                className="input !min-h-10 !w-20 p-1"
              />
            </Field>
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={closeModal} className="btn btn-subtle">
                {t("common.cancel")}
              </button>
              <button type="submit" disabled={isPending || !modal.form.name.trim()} className="btn btn-primary">
                {isPending ? t("common.loading") : t("common.save")}
              </button>
            </div>
          </form>
        </Dialog>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        destructive
        title={t("project.deleteConfirm")}
        description={`${deleteTarget?.name}\n${t("project.deleteText")}`}
        confirmLabel={t("common.delete")}
        isPending={deleteProject.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
