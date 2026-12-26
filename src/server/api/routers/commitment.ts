import { TRPCError } from "@trpc/server";
import { alias } from "drizzle-orm/pg-core";
import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { render } from "@react-email/render";
import { z } from "zod";
import { db } from "~/server/db";
import {
  type Commitment,
  commitments,
  notifications,
  profiles,
  projects,
} from "~/server/db/schema";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { sendEmail } from "~/lib/email";
import { AssignedEmail } from "~/emails/Assigned";
import { StatusChangedEmail } from "~/emails/StatusChanged";

const commitmentStatusSchema = z.enum([
  "to_check",
  "expired",
  "done",
  "not_actual",
  "ideas_backlog",
]);

const listFiltersSchema = z.object({
  projectId: z.string().uuid().optional(),
  checkerId: z.string().uuid().optional(),
  status: z.array(commitmentStatusSchema).optional(),
  from: z.date().optional(),
  to: z.date().optional(),
});

// Aliases for multiple joins to profiles
const author = alias(profiles, "author");
const executor = alias(profiles, "executor");
const checker = alias(profiles, "checker");
const updater = alias(profiles, "updater");

// A deadline in the past means "expired" at once, without waiting for the
// pg_cron job that runs every 5 minutes.
const statusForDeadline = (deadline: Date) =>
  deadline < new Date() ? ("expired" as const) : ("to_check" as const);

/** Tells newly assigned people, once each, in the app and by email. */
async function notifyAssigned(
  commitment: Commitment,
  assignees: (string | null | undefined | false)[],
  actorId: string,
) {
  const userIds = [...new Set(assignees)].filter(
    (id): id is string => !!id && id !== actorId,
  );
  if (!userIds.length) return;

  await db.insert(notifications).values(
    userIds.map((userId) => ({
      userId,
      commitmentId: commitment.id,
      type: "assigned" as const,
    })),
  );

  // Emails do not hold up the response.
  void (async () => {
    try {
      const recipients = await db.query.profiles.findMany({
        where: inArray(profiles.id, userIds),
        columns: { id: true, name: true, email: true },
      });
      await Promise.all(
        recipients.map(async (r) =>
          sendEmail({
            to: r.email,
            subject: `Вас призначено: ${commitment.title}`,
            html: await render(
              AssignedEmail({
                recipientName: r.name,
                commitmentTitle: commitment.title,
                deadline: commitment.deadline,
                role:
                  r.id === commitment.responsibleExecutorId
                    ? "executor"
                    : "checker",
              }),
            ),
          }),
        ),
      );
    } catch (err) {
      console.error("[email] assigned:", err);
    }
  })();
}

export const commitmentRouter = createTRPCRouter({
  list: protectedProcedure
    .input(listFiltersSchema.optional())
    .query(async ({ input }) => {
      const conditions = [];

      if (input?.projectId) {
        conditions.push(eq(commitments.projectId, input.projectId));
      }
      if (input?.checkerId) {
        conditions.push(eq(commitments.responsibleCheckerId, input.checkerId));
      }
      if (input?.status?.length) {
        conditions.push(inArray(commitments.status, input.status));
      }
      if (input?.from) {
        conditions.push(gte(commitments.deadline, input.from));
      }
      if (input?.to) {
        conditions.push(lte(commitments.deadline, input.to));
      }

      return db
        .select({
          id: commitments.id,
          title: commitments.title,
          description: commitments.description,
          deadline: commitments.deadline,
          status: commitments.status,
          createdAt: commitments.createdAt,
          updatedAt: commitments.updatedAt,
          authorId: commitments.authorId,
          authorName: author.name,
          authorEmail: author.email,
          projectId: commitments.projectId,
          projectName: projects.name,
          projectColor: projects.color,
          responsibleExecutorId: commitments.responsibleExecutorId,
          executorName: executor.name,
          executorEmail: executor.email,
          responsibleCheckerId: commitments.responsibleCheckerId,
          checkerName: checker.name,
          checkerEmail: checker.email,
        })
        .from(commitments)
        .leftJoin(author, eq(commitments.authorId, author.id))
        .leftJoin(executor, eq(commitments.responsibleExecutorId, executor.id))
        .leftJoin(checker, eq(commitments.responsibleCheckerId, checker.id))
        .leftJoin(updater, eq(commitments.updatedBy, updater.id))
        .leftJoin(projects, eq(commitments.projectId, projects.id))
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(asc(commitments.deadline), asc(commitments.createdAt));
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const rows = await db
        .select({
          id: commitments.id,
          title: commitments.title,
          description: commitments.description,
          deadline: commitments.deadline,
          status: commitments.status,
          createdAt: commitments.createdAt,
          updatedAt: commitments.updatedAt,
          authorId: commitments.authorId,
          authorName: author.name,
          authorEmail: author.email,
          projectId: commitments.projectId,
          projectName: projects.name,
          projectColor: projects.color,
          responsibleExecutorId: commitments.responsibleExecutorId,
          executorName: executor.name,
          executorEmail: executor.email,
          responsibleCheckerId: commitments.responsibleCheckerId,
          checkerName: checker.name,
          checkerEmail: checker.email,
        })
        .from(commitments)
        .leftJoin(author, eq(commitments.authorId, author.id))
        .leftJoin(executor, eq(commitments.responsibleExecutorId, executor.id))
        .leftJoin(checker, eq(commitments.responsibleCheckerId, checker.id))
        .leftJoin(projects, eq(commitments.projectId, projects.id))
        .where(eq(commitments.id, input.id))
        .limit(1);

      if (!rows[0]) throw new TRPCError({ code: "NOT_FOUND" });
      return rows[0];
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1).max(255),
        description: z.string().max(2000).optional(),
        projectId: z.string().uuid().optional(),
        responsibleExecutorId: z.string().uuid().optional(),
        responsibleCheckerId: z.string().uuid().optional(),
        deadline: z.date(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const [commitment] = await db
        .insert(commitments)
        .values({
          ...input,
          status: statusForDeadline(input.deadline),
          authorId: ctx.user.id,
          updatedBy: ctx.user.id,
        })
        .returning();

      await notifyAssigned(
        commitment!,
        [input.responsibleExecutorId, input.responsibleCheckerId],
        ctx.user.id,
      );

      return commitment;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        title: z.string().min(1).max(255).optional(),
        description: z.string().max(2000).nullable().optional(),
        projectId: z.string().uuid().nullable().optional(),
        responsibleExecutorId: z.string().uuid().nullable().optional(),
        responsibleCheckerId: z.string().uuid().nullable().optional(),
        deadline: z.date().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await db.query.commitments.findFirst({
        where: eq(commitments.id, input.id),
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, ctx.user.id),
      });
      const isAdmin = profile?.role === "admin";
      const isOwner = existing.authorId === ctx.user.id;

      if (!isAdmin && !isOwner) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const { id, ...fields } = input;
      const deadlineMoved =
        !!input.deadline &&
        input.deadline.getTime() !== existing.deadline.getTime();
      // An open commitment follows its deadline: moving an expired one to the
      // future opens it again. Closed ones keep the status a person gave them.
      const isOpen =
        existing.status === "to_check" || existing.status === "expired";

      const [updated] = await db
        .update(commitments)
        .set({
          ...fields,
          ...(deadlineMoved &&
            isOpen && { status: statusForDeadline(input.deadline!) }),
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        })
        .where(eq(commitments.id, id))
        .returning();

      await notifyAssigned(
        updated!,
        [
          input.responsibleExecutorId !== existing.responsibleExecutorId &&
            input.responsibleExecutorId,
          input.responsibleCheckerId !== existing.responsibleCheckerId &&
            input.responsibleCheckerId,
        ],
        ctx.user.id,
      );

      return updated;
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        status: commitmentStatusSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await db.query.commitments.findFirst({
        where: eq(commitments.id, input.id),
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, ctx.user.id),
      });
      const isAdmin = profile?.role === "admin";
      const isOwner = existing.authorId === ctx.user.id;

      if (!isAdmin && !isOwner) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const [updated] = await db
        .update(commitments)
        .set({
          status: input.status,
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        })
        .where(eq(commitments.id, input.id))
        .returning();

      // Notify author and assigned users about status change
      const notifTargets = [
        existing.authorId,
        existing.responsibleExecutorId,
        existing.responsibleCheckerId,
      ]
        .filter((id): id is string => !!id && id !== ctx.user.id)
        .filter((id, i, arr) => arr.indexOf(id) === i);

      if (notifTargets.length) {
        await db.insert(notifications).values(
          notifTargets.map((userId) => ({
            userId,
            commitmentId: input.id,
            type: "status_changed" as const,
          })),
        );

        // Send "status_changed" emails (non-blocking)
        void (async () => {
          try {
            const recipients = await db.query.profiles.findMany({
              where: inArray(profiles.id, notifTargets),
              columns: { id: true, name: true, email: true },
            });
            const changerProfile = await db.query.profiles.findFirst({
              where: eq(profiles.id, ctx.user.id),
              columns: { name: true },
            });
            await Promise.all(
              recipients.map(async (r) =>
                sendEmail({
                  to: r.email,
                  subject: `Статус змінено: ${existing.title}`,
                  html: await render(
                    StatusChangedEmail({
                      recipientName: r.name,
                      commitmentTitle: existing.title,
                      newStatus: input.status,
                      changedByName: changerProfile?.name ?? "Система",
                    }),
                  ),
                }),
              ),
            );
          } catch (err) {
            console.error("[email] status_changed:", err);
          }
        })();
      }

      return updated;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await db.query.commitments.findFirst({
        where: eq(commitments.id, input.id),
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      const profile = await db.query.profiles.findFirst({
        where: eq(profiles.id, ctx.user.id),
      });
      const isAdmin = profile?.role === "admin";
      const isOwner = existing.authorId === ctx.user.id;

      if (!isAdmin && !isOwner) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const [deleted] = await db
        .delete(commitments)
        .where(eq(commitments.id, input.id))
        .returning();
      return deleted;
    }),
});
