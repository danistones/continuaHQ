import { internal } from "./_generated/api.js";
import type { Id } from "./_generated/dataModel";
import { env, type MutationCtx } from "./_generated/server.js";

const hour = 3600000;
const delay = 48 * hour;
const production = "https://kindred-shark-107.convex.cloud";
export function mailMode() {
  if (env.STUDENT_EMAIL_MODE === "preview") return "preview";
  if (
    env.STUDENT_EMAIL_MODE === "live" &&
    env.CONVEX_CLOUD_URL === production &&
    env.CLERK_JWT_ISSUER_DOMAIN === "https://clerk.continua.sh" &&
    env.RESEND_API_KEY?.trim() &&
    env.CLERK_SECRET_KEY?.startsWith("sk_live_") &&
    /^[a-z0-9._+-]+@(?:[a-z0-9-]+\.)?continua\.sh$/i.test(
      env.STUDENT_EMAIL_FROM ?? "",
    )
  )
    return "live";
  return "off";
}

// Called in the same transaction as the new profile. There is no backfill.
export async function enroll(
  ctx: MutationCtx,
  studentId: Id<"students">,
  userId: Id<"users">,
) {
  const channel = mailMode();
  if (channel === "off") return;
  const user = await ctx.db.get(userId);
  if (
    !user?.email ||
    user.role !== "student" ||
    user.status !== "active" ||
    Date.now() - user.createdAt > 24 * hour
  )
    return;
  for (const kind of ["welcome", "reminder"] as const) {
    const dueAt = Date.now() + (kind === "welcome" ? 0 : delay);
    const id = await ctx.db.insert("studentEmails", {
      studentId,
      kind,
      channel,
      dueAt,
      status: "pending",
      attempts: 0,
    });
    await ctx.scheduler.runAt(dueAt, internal.mail.reserve, { id, attempt: 0 });
  }
}

// Defer the existing reminder on autosaves and document changes. The original
// scheduled task will inspect this deadline, so typing never queues extra jobs.
export async function recordProgress(
  ctx: MutationCtx,
  studentId: Id<"students">,
  finished = false,
) {
  const job = await ctx.db
    .query("studentEmails")
    .withIndex("by_student_kind", (q) =>
      q.eq("studentId", studentId).eq("kind", "reminder"),
    )
    .unique();
  if (job?.status !== "pending") return;
  if (finished || job.attempts)
    await ctx.db.patch(job._id, { status: "skipped" });
  else await ctx.db.patch(job._id, { dueAt: Date.now() + delay });
}
