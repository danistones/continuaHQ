import { ConvexError, v, type ObjectType } from "convex/values";
import { internal } from "./_generated/api.js";
import {
  env,
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server.js";
import type { Doc, Id } from "./_generated/dataModel";
import { accountKey, closure, fingerprint } from "./accountGuard.ts";
import { localIdentity } from "./accountSearch.ts";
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

// Operator entry point. Admin approvals and signed events have separate gates.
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

function inconsistent(ctx: MutationCtx, job: Job | null) {
  if (!job) throw new ConvexError("An application needs an operator review.");
  return review(ctx, job, "inconsistent");
}

// A reset reuses the private cleanup operations inside a single transaction.
// It cannot queue a login deletion or alter a provider cleanup request.
async function privateBatch(
  ctx: MutationCtx,
  s: Doc<"students">,
  job: Job | null,
) {
  const id = s._id;
  const messages = await ctx.db
    .query("studentEmails")
    .withIndex("by_student_kind", (q) => q.eq("studentId", id))
    .take(10);
  if (
    job &&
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
      draft.enrollmentBy !== undefined ||
      draft.enrollmentUpdatedAt !== undefined ||
      draft.enrolledAt !== undefined ||
      (await ctx.db
        .query("applicationPackets")
        .withIndex("by_progress", (q) => q.eq("progressId", draft._id))
        .first())
    )
      return inconsistent(ctx, job);
    const attachment = await ctx.db
      .query("applicationFiles")
      .withIndex("by_progress_key", (q) => q.eq("progressId", draft._id))
      .first();
    if (attachment) {
      if (attachment.file.storageId !== attachment.storageId)
        return inconsistent(ctx, job);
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
  if (!job) {
    await ctx.db.delete(id);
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
        return inconsistent(ctx, job);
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

// Existing email-only clients must still resolve a unique local account.
// The directory selects a local row, never a browser-supplied Clerk subject.
const previewArgs = {
  email: v.string(),
  userId: v.optional(v.id("users")),
  sessionHash: v.string(),
};
export async function impact(
  ctx: QueryCtx,
  email: string,
  sessionHash: string,
  expires: number,
  userId?: Id<"users">,
) {
  const address = email.trim().toLowerCase();
  if (address.length > 254 || !/^[^@\s]+@[^@\s]+$/.test(address))
    throw new ConvexError("Enter the full account email.");
  const users = ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", address));
  let u: Doc<"users"> | undefined;
  let shared = false;
  for await (const candidate of users) {
    if (!localIdentity(candidate)) continue;
    if (userId && candidate._id !== userId) shared = true;
    else if (u) throw new ConvexError("Select one matching account to review.");
    else u = candidate;
    if (shared && u) break;
  }
  if (!u) return null;
  const members = await ctx.db
    .query("programMemberships")
    .withIndex("by_user", (q) => q.eq("userId", u._id))
    .take(101);
  const students = await ctx.db
    .query("students")
    .withIndex("by_user", (q) => q.eq("userId", u._id))
    .take(2);
  const links = await ctx.db
    .query("users")
    .withIndex("by_clerk", (q) => q.eq("clerkUserId", u.clerkUserId))
    .take(2);
  if (
    links.length !== 1 ||
    students.length > 1 ||
    u.tokenIdentifier !== tokenFor(u.clerkUserId)
  )
    throw targetError();
  const s = students[0];
  const apps = s
    ? await ctx.db
        .query("applicationProgress")
        .withIndex("by_application", (q) => q.eq("studentId", s._id))
        .take(101)
    : [];
  const packets = s
    ? await ctx.db
        .query("applicationPackets")
        .withIndex("by_student", (q) => q.eq("studentId", s._id))
        .take(101)
    : [];
  const docs = s
    ? await Promise.all([
        ctx.db
          .query("transcripts")
          .withIndex("by_student_school", (q) => q.eq("studentId", s._id))
          .take(101),
        ctx.db
          .query("teasTranscripts")
          .withIndex("by_student", (q) => q.eq("studentId", s._id))
          .take(101),
        ctx.db
          .query("supplementalDocuments")
          .withIndex("by_student_label", (q) => q.eq("studentId", s._id))
          .take(101),
        ctx.db
          .query("courseSyllabi")
          .withIndex("by_student_anchor", (q) => q.eq("studentId", s._id))
          .take(101),
      ])
    : [];
  if ([members, apps, packets, ...docs].some((rows) => rows.length > 100))
    throw new ConvexError(
      "This account needs a larger review. Contact a deployment operator.",
    );
  const job = await closure(ctx, u.tokenIdentifier);
  const blocked = u.deletionHold
    ? "This account is on a preservation hold."
    : job || u.status === "pending_deletion"
      ? "A deletion request already exists. Check recent requests."
      : apps.some(
            (a) =>
              a.status === "Draft" &&
              (a.submittedAt !== undefined ||
                a.offeredAt !== undefined ||
                a.enrollmentBy !== undefined ||
                a.enrollmentUpdatedAt !== undefined ||
                a.enrolledAt !== undefined ||
                packets.some((p) => p.progressId === a._id)),
          )
        ? "An application needs an operator review."
        : null;
  const drafts = apps.filter((a) => a.status === "Draft").length;
  const summary = {
    email: address,
    userId: u._id,
    reference: u._id.slice(-8).toUpperCase(),
    shared,
    tester: !!u.tester,
    testerVersion: u.testerVersion ?? 0,
    role: u.role,
    environment: env.CONVEX_CLOUD_URL.includes("kindred-shark-107")
      ? "Production"
      : "Development",
    created: u.createdAt,
    assignments: members.length,
    profile: !!s,
    documents: docs[0]?.filter((x) => x.file).length ?? 0,
    drafts,
    submitted: apps.length - drafts,
    packets: packets.length,
    blocked,
    expires,
  };
  summary.documents += docs.slice(1).reduce((n, d) => n + d.length, 0);
  const approval = await fingerprint(
    JSON.stringify([
      "admin-closure-v1",
      sessionHash,
      env.CONVEX_CLOUD_URL,
      u._id,
      u.tokenIdentifier,
      u.updatedAt,
      s?._id,
      s?.revision,
      members.map((m) => [m._id, m.revision, m.updatedAt]),
      apps.map((a) => [a._id, a.revision, a.status]),
      packets.map((p) => p._id),
      docs.map((rows) =>
        rows.map((r) => [
          r._id,
          "storageId" in r ? r.storageId : r.file?.storageId,
        ]),
      ),
      summary,
    ]),
  );
  return { preview: { ...summary, approval }, u, s };
}
export const preview = internalQuery({
  args: previewArgs,
  handler: async (ctx, a) =>
    (await impact(ctx, a.email, a.sessionHash, Date.now() + 600000, a.userId))
      ?.preview ?? null,
});
export const approvalArgs = {
  ...previewArgs,
  expires: v.number(),
  approval: v.string(),
  confirmation: v.string(),
};
async function approved(ctx: QueryCtx, a: ObjectType<typeof approvalArgs>) {
  const current = await impact(
    ctx,
    a.email,
    a.sessionHash,
    a.expires,
    a.userId,
  );
  if (
    !current ||
    a.expires <= Date.now() ||
    a.expires > Date.now() + 600000 ||
    current.preview.approval !== a.approval ||
    current.preview.blocked ||
    a.confirmation !==
      "DELETE " +
        current.preview.email +
        (current.preview.shared ? " #" + current.preview.reference : "")
  )
    throw new ConvexError(
      "Approval expired or the account changed. Review the account again.",
    );
  return current.u;
}
export async function verifyClerkAddress(id: string, email: string) {
  const key = clerkKey();
  if (!key) throw targetError();
  let verified = false;
  try {
    const r = await fetch("https://api.clerk.com/v1/users/" + id, {
      headers: { Authorization: "Bearer " + key },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok) {
      const user = await r.json();
      verified =
        user.id === id &&
        !!user.primary_email_address_id &&
        user.email_addresses.some(
          (address: {
            id: string;
            email_address: string;
            verification?: { status: string };
          }) =>
            address.id === user.primary_email_address_id &&
            address.verification?.status === "verified" &&
            address.email_address.trim().toLowerCase() ===
              email.trim().toLowerCase(),
        );
    }
  } catch {
    /* Never forward account details or provider errors. */
  }
  if (!verified)
    throw new ConvexError(
      "Clerk could not verify the current address. Refresh the account and try again.",
    );
}

// Call only after a fresh, verified reset review in the same transaction.
// Convex rolls back the entire mutation if a bound or consistency check fails.
export async function resetPrivate(ctx: MutationCtx, s: Doc<"students">) {
  for (let pass = 0; pass < 100; pass++) {
    await privateBatch(ctx, s, null);
    if (!(await ctx.db.get(s._id))) return;
  }
  throw new ConvexError(
    "This account is too large to reset safely. No changes were saved.",
  );
}
export const approvalSubject = internalQuery({
  args: approvalArgs,
  handler: async (ctx, a) => (await approved(ctx, a)).clerkUserId,
});
// A verified address may have changed since the last scheduled directory sync.
// Recheck the original Clerk subject before blocking access, then verify the
// session-bound approval again in the transaction that queues the deletion.
export const confirmVerified = internalAction({
  args: approvalArgs,
  handler: async (ctx, a): Promise<{ receipt: string }> => {
    const id: string = await ctx.runQuery(
      internal.accountDeletion.approvalSubject,
      a,
    );
    await verifyClerkAddress(id, a.email);
    return ctx.runMutation(internal.accountDeletion.confirm, a);
  },
});
export const confirm = internalMutation({
  args: approvalArgs,
  handler: async (ctx, a) => {
    const u = await approved(ctx, a);
    const id = await start(ctx, u.clerkUserId, false, u._id);
    return { receipt: id.slice(-8) };
  },
});
export const recent = internalQuery({
  args: {},
  handler: async (ctx) => {
    const jobs = await ctx.db.query("deletionRequests").order("desc").take(25);
    return Promise.all(
      jobs.map(async (j) => {
        const tasks = await ctx.db
          .query("deletionTasks")
          .withIndex("by_owner", (q) => q.eq("owner", j.key))
          .take(51);
        return {
          receipt: j._id.slice(-8),
          created: j._creationTime,
          state: j.state,
          clerkGone: j.clerkGone,
          retained: j.retained,
          issue: j.issue ?? null,
          legacyReader: !!j.legacyReader,
          deliveredMail: !!j.deliveredMail,
          provider: tasks.some((t) => t.state === "review")
            ? "review"
            : tasks.length
              ? "pending"
              : j.state === "closed"
                ? "clear"
                : "checking",
        };
      }),
    );
  },
});
