import { v } from "convex/values";
import { internal } from "./_generated/api.js";
import type { Doc } from "./_generated/dataModel";
import {
  env,
  internalAction,
  internalQuery,
  internalMutation,
  type QueryCtx,
} from "./_generated/server.js";
import { renderStudentEmail, type StudentMessage } from "./emailTemplates.ts";
import { verifiedStudentAddress } from "./clerkSync.ts";
import { canonicalStep, type Step } from "./setup.ts";

import { mailMode } from "./emailQueue.ts";

const expiry = 6 * 3600000;
type Job = Doc<"studentEmails">;
async function recipient(ctx: QueryCtx, job: Job) {
  const student = await ctx.db.get(job.studentId);
  if (!student?.userId || job.channel !== mailMode()) return null;
  if (job.kind !== "welcome" && student.completedAt !== undefined) return null;
  if (job.kind === "reminder" && !student.contactConsent) return null;
  const user = await ctx.db.get(student.userId);
  if (
    !user?.email ||
    user.tester ||
    user.role !== "student" ||
    user.status !== "active" ||
    user.tokenIdentifier !==
      env.CLERK_JWT_ISSUER_DOMAIN + "|" + user.clerkUserId
  )
    return null;
  return {
    email: user.email,
    clerkUserId: user.clerkUserId,
    kind: job.kind,
    step: canonicalStep(student.currentStep),
  };
}
const task = { id: v.id("studentEmails"), attempt: v.number() };
const retryAfter = [60000, 300000, 1800000];
export const reserve = internalMutation({
  args: task,
  handler: async (ctx, args): Promise<void> => {
    const job = await ctx.db.get(args.id);
    if (!job || job.status !== "pending" || job.attempts !== args.attempt)
      return;
    if (job.dueAt > Date.now()) {
      await ctx.scheduler.runAt(job.dueAt, internal.mail.reserve, args);
      return;
    }
    const target = await recipient(ctx, job);
    if (!target || Date.now() - job.dueAt > expiry) {
      await ctx.db.patch(job._id, { status: "skipped" });
      return;
    }
    // If the welcome is retrying, keep the checklist behind it. A terminal
    // failure doesn't block the student's account instructions.
    if (job.kind === "checklist" && job.attempts === 0) {
      const welcome = await ctx.db
        .query("studentEmails")
        .withIndex("by_student_kind", (q) =>
          q.eq("studentId", job.studentId).eq("kind", "welcome"),
        )
        .unique();
      if (welcome?.status === "pending") {
        await ctx.scheduler.runAfter(60000, internal.mail.reserve, args);
        return;
      }
    }
    if (job.channel === "preview") {
      await ctx.db.patch(job._id, { status: "previewed", step: target.step });
      return;
    }
    if (job.attempts >= retryAfter.length) {
      await ctx.db.patch(job._id, { status: "failed" });
      return;
    }
    const next = { id: job._id, attempt: job.attempts + 1 };
    await ctx.db.patch(job._id, { attempts: next.attempt, step: target.step });
    await ctx.scheduler.runAfter(0, internal.mail.deliver, next);
    // A crash or a transient response leaves the task pending. A terminal
    // result invalidates the retry. All retries share one provider key.
    await ctx.scheduler.runAfter(
      retryAfter[job.attempts],
      internal.mail.reserve,
      next,
    );
  },
});
export const ready = internalQuery({
  args: task,
  handler: async (ctx, { id, attempt }) => {
    const job = await ctx.db.get(id);
    if (
      !job ||
      job.channel !== "live" ||
      job.status !== "pending" ||
      attempt === 0 ||
      job.attempts !== attempt ||
      job.dueAt > Date.now() ||
      Date.now() - job.dueAt > expiry
    )
      return null;
    return recipient(ctx, job);
  },
});
export const finish = internalMutation({
  args: {
    ...task,
    status: v.union(
      v.literal("accepted"),
      v.literal("failed"),
      v.literal("skipped"),
    ),
  },
  handler: async (ctx, { id, attempt, status }) => {
    const job = await ctx.db.get(id);
    if (job?.status === "pending" && job.attempts === attempt)
      await ctx.db.patch(id, { status });
  },
});
type Recipient = {
  email: string;
  clerkUserId: string;
  kind: StudentMessage;
  step: Step;
};
export const deliver = internalAction({
  args: task,
  handler: async (ctx, args): Promise<void> => {
    const done = (status: "failed" | "accepted" | "skipped") =>
      ctx.runMutation(internal.mail.finish, { ...args, status });
    const target: Recipient | null = await ctx.runQuery(
      internal.mail.ready,
      args,
    );
    if (!target) {
      await done("skipped");
      return;
    }
    try {
      const verified = await verifiedStudentAddress(target.clerkUserId);
      const current: Recipient | null = await ctx.runQuery(
        internal.mail.ready,
        args,
      );
      if (
        !current ||
        !verified ||
        verified !== target.email ||
        verified !== current.email ||
        current.clerkUserId !== target.clerkUserId ||
        mailMode() !== "live"
      ) {
        await done("skipped");
        return;
      }
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Idempotency-Key": "student-email/" + args.id,
        },
        body: JSON.stringify({
          from: "Continua <" + env.STUDENT_EMAIL_FROM + ">",
          to: [verified],
          ...renderStudentEmail(current.kind, current.step),
        }),
      });
      if (response.ok) await done("accepted");
      else if (
        response.status < 500 &&
        ![408, 409, 429].includes(response.status)
      )
        await done("failed");
    } catch {
      // A retry is already scheduled. Keep addresses and provider bodies out of logs.
    }
  },
});
