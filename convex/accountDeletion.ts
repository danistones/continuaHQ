import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api.js";
import {
  env,
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
} from "./_generated/server.js";
import type { Doc, Id } from "./_generated/dataModel";
import { accountKey, closure, fingerprint } from "./accountGuard.ts";
import { clerkKey } from "./clerkSync.ts";
import { readerCode } from "./metricSummary.ts";
import { releaseUpload } from "./fileRelease.ts";

const day = 86400000;
const jobId = v.id("deletionRequests");
const claim = { id: jobId, generation: v.number() };
type Job = Doc<"deletionRequests">;
const subject = /^user_[a-zA-Z0-9]+$/;
const targetError = () =>
  new ConvexError(
    "Check deployment, Clerk configuration and the exact account.",
  );
function tokenFor(id: string) {
  if (!clerkKey() || !env.CLERK_INSTANCE_ID || !subject.test(id))
    throw targetError();
  return env.CLERK_JWT_ISSUER_DOMAIN + "|" + id;
}

async function review(
  ctx: MutationCtx,
  job: Job,
  issue: NonNullable<Job["issue"]>,
) {
  await ctx.db.patch(job._id, {
    state: "review",
    due: undefined,
    issue,
    generation: job.generation + 1,
  });
}
async function wake(ctx: MutationCtx, id: Id<"deletionRequests">) {
  await ctx.scheduler.runAfter(0, internal.accountDeletion.dispatch, { id });
}
async function start(
  ctx: MutationCtx,
  subjectId: string,
  deleted: boolean,
  expected?: Id<"users">,
) {
  const token = tokenFor(subjectId),
    key = await accountKey(token);
  const prior = await closure(ctx, token);
  if (prior) {
    if (expected && prior.userId && expected !== prior.userId)
      throw targetError();
    if (deleted && !prior.clerkGone) {
      const held = prior.issue === "hold" || prior.issue === "inconsistent";
      await ctx.db.patch(prior._id, {
        clerkGone: true,
        generation: prior.generation + 1,
        ...(held
          ? {}
          : {
              state: "pending" as const,
              issue: undefined,
              attempts: 0,
              due: Date.now(),
            }),
      });
      if (!held) await wake(ctx, prior._id);
    }
    return prior._id;
  }
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", token))
    .unique();
  if (
    (user && user.clerkUserId !== subjectId) ||
    (expected && user?._id !== expected)
  )
    throw targetError();
  const now = Date.now();
  if (user)
    await ctx.db.patch(user._id, {
      status: "pending_deletion",
      updatedAt: now,
    });
  const id = await ctx.db.insert("deletionRequests", {
    deployment: env.CONVEX_CLOUD_URL,
    key,
    userId: user?._id,
    clerkGone: deleted,
    retained: false,
    state: user ? "pending" : "closed",
    due: user ? now : now + 30 * day,
    attempts: 0,
    generation: 0,
  });
  if (user) await wake(ctx, id);
  return id;
}

// Only an authenticated deployment operator can initiate a local closure.
// Require the expected environment AND both identifiers, never an email.
export const request = internalMutation({
  args: {
    deployment: v.string(),
    userId: v.id("users"),
    clerkUserId: v.string(),
  },
  handler: async (ctx, a) => {
    if (a.deployment !== env.CONVEX_CLOUD_URL) throw targetError();
    return start(ctx, a.clerkUserId, false, a.userId);
  },
});
export const clerkDeleted = internalMutation({
  args: { instance: v.string(), subject: v.string() },
  handler: async (ctx, a) => {
    if (a.instance !== env.CLERK_INSTANCE_ID) throw targetError();
    return start(ctx, a.subject, true);
  },
});
export const status = internalQuery({
  args: { id: jobId },
  handler: async (ctx, { id }) => {
    const j = await ctx.db.get(id);
    if (!j) return null;
    const outstanding = await ctx.db
      .query("deletionTasks")
      .withIndex("by_owner", (q) => q.eq("owner", j.key))
      .first();
    return {
      state: j.state,
      clerkGone: j.clerkGone,
      retained: j.retained,
      issue: j.issue,
      legacyReader: !!j.legacyReader,
      deliveredMail: !!j.deliveredMail,
      vendor:
        j.state !== "closed"
          ? "inventory pending"
          : outstanding
            ? "unresolved"
            : "no tracked tasks",
    };
  },
});

// A hold can be set before a webhook arrives. Removing it is separate from
// retrying a stopped request. A hold cannot recover data already removed.
export const setHold = internalMutation({
  args: {
    deployment: v.string(),
    userId: v.id("users"),
    clerkUserId: v.string(),
    held: v.boolean(),
  },
  handler: async (ctx, a) => {
    const user = await ctx.db.get(a.userId);
    if (
      a.deployment !== env.CONVEX_CLOUD_URL ||
      !user ||
      user.clerkUserId !== a.clerkUserId ||
      user.tokenIdentifier !== tokenFor(a.clerkUserId)
    )
      throw targetError();
    await ctx.db.patch(a.userId, {
      deletionHold: a.held || undefined,
      updatedAt: Date.now(),
    });
    const job = await closure(ctx, user.tokenIdentifier);
    if (a.held && job?.state === "pending") await review(ctx, job, "hold");
  },
});

export const retry = internalMutation({
  args: { id: jobId, deployment: v.string() },
  handler: async (ctx, { id, deployment }) => {
    const job = await ctx.db.get(id);
    if (
      !job ||
      deployment !== env.CONVEX_CLOUD_URL ||
      job.deployment !== deployment ||
      job.state !== "review"
    )
      throw targetError();
    await ctx.db.patch(id, {
      state: "pending",
      due: Date.now(),
      issue: undefined,
      attempts: 0,
    });
    await wake(ctx, id);
  },
});

// A lease is committed before any I/O or batch. Crashes become eligible again.
// Generation fencing makes late responses and repeated schedules harmless.
export const dispatch = internalMutation({
  args: { id: jobId },
  handler: async (ctx, { id }): Promise<void> => {
    const job = await ctx.db.get(id);
    if (!job || job.due === undefined || job.due > Date.now()) return;
    if (job.deployment !== env.CONVEX_CLOUD_URL)
      return review(ctx, job, "identity");
    if (job.state === "closed") {
      if (
        await ctx.db
          .query("deletionTasks")
          .withIndex("by_owner", (q) => q.eq("owner", job.key))
          .first()
      )
        await ctx.db.patch(id, { due: Date.now() + day });
      else await ctx.db.delete(id);
      return;
    }
    if (job.state !== "pending") return;
    const user = job.userId && (await ctx.db.get(job.userId));
    if (
      !user ||
      user.status !== "pending_deletion" ||
      !subject.test(user.clerkUserId) ||
      user.tokenIdentifier !==
        env.CLERK_JWT_ISSUER_DOMAIN + "|" + user.clerkUserId ||
      (await accountKey(user.tokenIdentifier)) !== job.key
    )
      return review(ctx, job, "identity");
    if (user.deletionHold) return review(ctx, job, "hold");
    if (job.attempts >= 6)
      return review(ctx, job, job.clerkGone ? "stalled" : "provider");
    const generation = job.generation + 1;
    await ctx.db.patch(id, {
      generation,
      attempts: job.attempts + 1,
      due: Date.now() + 60000 * 2 ** job.attempts,
    });
    await ctx.scheduler.runAfter(
      0,
      job.clerkGone
        ? internal.accountDeletion.batch
        : internal.accountDeletion.removeClerk,
      { id, generation },
    );
  },
});
export const sweep = internalMutation({
  args: {},
  handler: async (ctx): Promise<void> => {
    const due = await ctx.db
      .query("deletionRequests")
      .withIndex("by_due", (q) => q.gt("due", 0).lte("due", Date.now()))
      .take(30);
    for (const j of due) await wake(ctx, j._id);
  },
});

export const identityForRemoval = internalQuery({
  args: claim,
  handler: async (ctx, { id, generation }) => {
    const job = await ctx.db.get(id);
    if (
      !job?.userId ||
      job.generation !== generation ||
      job.clerkGone ||
      job.state !== "pending" ||
      job.deployment !== env.CONVEX_CLOUD_URL
    )
      return null;
    const u = await ctx.db.get(job.userId);
    if (
      !u ||
      u.deletionHold ||
      u.status !== "pending_deletion" ||
      u.tokenIdentifier !== tokenFor(u.clerkUserId) ||
      (await accountKey(u.tokenIdentifier)) !== job.key
    )
      return null;
    return u.clerkUserId;
  },
});
export const acknowledge = internalMutation({
  args: claim,
  handler: async (ctx, { id, generation }) => {
    const job = await ctx.db.get(id);
    if (
      job?.state !== "pending" ||
      job.generation !== generation ||
      job.clerkGone
    )
      return;
    await ctx.db.patch(id, {
      generation: generation + 1,
      clerkGone: true,
      due: Date.now(),
      attempts: 0,
    });
    await wake(ctx, id);
  },
});
export const removeClerk = internalAction({
  args: claim,
  handler: async (ctx, args): Promise<void> => {
    const key = clerkKey();
    if (!key || !env.CLERK_INSTANCE_ID) return;
    try {
      const call = (path: string, method = "GET") =>
        fetch("https://api.clerk.com/v1/" + path, {
          method,
          headers: { Authorization: "Bearer " + key },
          redirect: "error",
          signal: AbortSignal.timeout(10000),
        });
      const instance = await call("instance");
      if (!instance.ok) return;
      const info = await instance.json();
      if (
        info.id !== env.CLERK_INSTANCE_ID ||
        info.environment_type !==
          (key.startsWith("sk_live_") ? "production" : "development")
      )
        return;
      const id: string | null = await ctx.runQuery(
        internal.accountDeletion.identityForRemoval,
        args,
      );
      if (!id) return;
      const response = await call("users/" + id, "DELETE");
      // A timeout, list omission or generic 404 is never proof. The signed
      // webhook can also confirm a successful delete whose response was lost.
      if (!response.ok) return;
      const removed = await response.json();
      if (removed.id === id && removed.deleted === true)
        await ctx.runMutation(internal.accountDeletion.acknowledge, args);
    } catch {
      /* lease expiry drives bounded retry, never log the provider response */
    }
  },
});

async function drop(
  ctx: MutationCtx,
  rows: {
    _id: Id<
      | "applicantDownloads"
      | "applicantReviews"
      | "recordHistory"
      | "recordCourses"
      | "studentEmails"
      | "programAttendance"
      | "collegeInterests"
      | "staffInvitations"
      | "applicationAcademics"
    >;
  }[],
) {
  for (const row of rows) await ctx.db.delete(row._id);
  return rows.length > 0;
}
async function retireMember(ctx: MutationCtx, m: Doc<"programMemberships">) {
  const checks = await ctx.db
    .query("programChecks")
    .withIndex("by_owner", (q) => q.eq("owner", m._id))
    .take(10);
  for (const c of checks)
    await ctx.db.patch(c._id, {
      owner: "owner",
      revision: c.revision + 1,
      updatedAt: Date.now(),
    });
  if (checks.length) return;
  const named = await ctx.db
    .query("applicantReviews")
    .withIndex("by_reviewer", (q) =>
      q.eq("member", m._id).gt("reviewer", undefined),
    )
    .take(10);
  for (const r of named) await ctx.db.patch(r._id, { reviewer: undefined });
  if (named.length) return;
  if (
    await drop(
      ctx,
      await ctx.db
        .query("staffInvitations")
        .withIndex("by_member", (q) => q.eq("member", m._id))
        .take(10),
    )
  )
    return;
  // Keep a non-login actor for rule revisions, signed reviews and staff history.
  await ctx.db.replace(m._id, {
    userId: null,
    programId: m.programId,
    role: m.role,
    paused: true,
    retiredAt: Date.now(),
    updatedAt: Date.now(),
  });
}

async function privateBatch(ctx: MutationCtx, s: Doc<"students">, job: Job) {
  const id = s._id;
  const messages = await ctx.db
    .query("studentEmails")
    .withIndex("by_student_kind", (q) => q.eq("studentId", id))
    .take(10);
  if (
    messages.some(
      (m) =>
        m.channel === "live" && (m.status === "accepted" || m.attempts > 0),
    )
  )
    await ctx.db.patch(job._id, { deliveredMail: true });
  if (await drop(ctx, messages)) return;
  const grant =
    (await ctx.db
      .query("recordShares")
      .withIndex("by_student_program", (q) => q.eq("studentId", id))
      .first()) ??
    (await ctx.db
      .query("revokedGrants")
      .withIndex("by_student", (q) => q.eq("studentId", id))
      .first());
  if (grant) {
    const share = "shareId" in grant ? grant.shareId : grant._id;
    if (
      await drop(
        ctx,
        await ctx.db
          .query("applicantReviews")
          .withIndex("by_record", (q) => q.eq("share", share))
          .take(5),
      )
    )
      return;
    const logs = await ctx.db
      .query("applicantDownloads")
      .withIndex("by_share", (q) => q.eq("shareId", share))
      .take(10);
    for (const entry of logs) {
      if (entry.progressId)
        await ctx.db.patch(entry._id, { shareId: undefined });
      else await ctx.db.delete(entry._id);
    }
    if (!logs.length) await ctx.db.delete(grant._id);
    return;
  }
  if (
    await drop(
      ctx,
      await ctx.db
        .query("collegeInterests")
        .withIndex("by_interest_student", (q) => q.eq("studentId", id))
        .take(10),
    )
  )
    return;
  const draft = await ctx.db
    .query("applicationProgress")
    .withIndex("by_student_status", (q) =>
      q.eq("studentId", id).eq("status", "Draft"),
    )
    .first();
  if (draft) {
    if (
      draft.submittedAt !== undefined ||
      draft.offeredAt !== undefined ||
      (await ctx.db
        .query("applicationPackets")
        .withIndex("by_progress", (q) => q.eq("progressId", draft._id))
        .first())
    )
      return review(ctx, job, "inconsistent");
    const attachment = await ctx.db
      .query("applicationFiles")
      .withIndex("by_progress_key", (q) => q.eq("progressId", draft._id))
      .first();
    if (attachment) {
      if (attachment.file.storageId !== attachment.storageId)
        return review(ctx, job, "inconsistent");
      await ctx.db.delete(attachment._id);
      return releaseUpload(ctx, attachment.storageId);
    }
    if (
      await drop(
        ctx,
        await ctx.db
          .query("applicationAcademics")
          .withIndex("by_progress", (q) => q.eq("progressId", draft._id))
          .take(5),
      )
    )
      return;
    if (
      await drop(
        ctx,
        await ctx.db
          .query("applicantDownloads")
          .withIndex("by_progress", (q) => q.eq("progressId", draft._id))
          .take(10),
      )
    )
      return;
    return ctx.db.delete(draft._id);
  }
  if (
    await drop(
      ctx,
      await ctx.db
        .query("recordHistory")
        .withIndex("by_student", (q) => q.eq("studentId", id))
        .take(10),
    )
  )
    return;
  if (
    await drop(
      ctx,
      await ctx.db
        .query("recordCourses")
        .withIndex("by_student", (q) => q.eq("studentId", id))
        .take(10),
    )
  )
    return;
  if (
    await drop(
      ctx,
      await ctx.db
        .query("programAttendance")
        .withIndex("by_attendance", (q) => q.eq("studentId", id))
        .take(10),
    )
  )
    return;
  const doc =
    (await ctx.db
      .query("transcripts")
      .withIndex("by_student_school", (q) => q.eq("studentId", id))
      .first()) ??
    (await ctx.db
      .query("teasTranscripts")
      .withIndex("by_student", (q) => q.eq("studentId", id))
      .first()) ??
    (await ctx.db
      .query("supplementalDocuments")
      .withIndex("by_student_label", (q) => q.eq("studentId", id))
      .first()) ??
    (await ctx.db
      .query("courseSyllabi")
      .withIndex("by_student_anchor", (q) => q.eq("studentId", id))
      .first());
  if (doc) {
    const storageId = "storageId" in doc ? doc.storageId : doc.file?.storageId;
    await ctx.db.delete(doc._id);
    if (storageId) await releaseUpload(ctx, storageId);
    return;
  }
  // Remove the linkage only. A historical short code is not unique proof of
  // identity, so never erase financial counts based on a code match.
  const code = await readerCode(id);
  const runs = await ctx.db
    .query("readerUsage")
    .withIndex("by_reader", (q) => q.eq("student", code))
    .take(50);
  if (runs.some((run) => !run.tracked))
    await ctx.db.patch(job._id, { legacyReader: true });
  for (const run of runs) await ctx.db.patch(run._id, { student: "" });
  if (runs.length) return;
  const key = await fingerprint("reader-v1:" + id);
  const tasks = await ctx.db
    .query("deletionTasks")
    .withIndex("by_owner", (q) => q.eq("owner", key))
    .take(25);
  for (const task of tasks) await ctx.db.patch(task._id, { owner: job.key });
  if (tasks.length) return;
  const retained =
    (await ctx.db
      .query("applicationProgress")
      .withIndex("by_application", (q) => q.eq("studentId", id))
      .first()) ??
    (await ctx.db
      .query("applicationPackets")
      .withIndex("by_student", (q) => q.eq("studentId", id))
      .first());
  if (retained) {
    // The signed snapshot is self-contained. Leave the non-login foreign key,
    // the frozen packet, its scoped evidence and any seat disposition intact.
    await ctx.db.replace(id, {
      userId: null,
      schemaVersion: 3,
      contactConsent: false,
      revision: 0,
      retiredAt: Date.now(),
    });
    await ctx.db.patch(job._id, { retained: true });
  } else await ctx.db.delete(id);
}

export const batch = internalMutation({
  args: claim,
  handler: async (ctx, { id, generation }): Promise<void> => {
    const job = await ctx.db.get(id);
    if (
      !job?.userId ||
      job.state !== "pending" ||
      job.generation !== generation ||
      !job.clerkGone
    )
      return;
    const u = await ctx.db.get(job.userId);
    if (
      !u ||
      u.status !== "pending_deletion" ||
      job.deployment !== env.CONVEX_CLOUD_URL ||
      u.tokenIdentifier !== env.CLERK_JWT_ISSUER_DOMAIN + "|" + u.clerkUserId ||
      (await accountKey(u.tokenIdentifier)) !== job.key
    )
      return review(ctx, job, "identity");
    if (u.deletionHold) return review(ctx, job, "hold");
    const s = await ctx.db
      .query("students")
      .withIndex("by_user", (q) => q.eq("userId", u._id))
      .first();
    const member = await ctx.db
      .query("programMemberships")
      .withIndex("by_user", (q) => q.eq("userId", u._id))
      .first();
    if (s) await privateBatch(ctx, s, job);
    else if (member) {
      await retireMember(ctx, member);
      await ctx.db.patch(id, { retained: true });
    } else {
      if (
        await ctx.db
          .query("recordHistory")
          .withIndex("by_actor", (q) => q.eq("actorId", u._id))
          .first()
      )
        return review(ctx, job, "inconsistent");
      await ctx.db.delete(u._id);
      await ctx.db.patch(id, {
        state: "closed",
        userId: undefined,
        due: Date.now() + 30 * day,
        generation: generation + 1,
        attempts: 0,
      });
      return;
    }
    if ((await ctx.db.get(id))?.state !== "pending") return;
    await ctx.db.patch(id, {
      generation: generation + 1,
      due: Date.now(),
      attempts: 0,
    });
    await wake(ctx, id);
  },
});
