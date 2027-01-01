import { providerIssue } from "./providerIssue.ts";
import { v, ConvexError } from "convex/values";
import { internal } from "./_generated/api.js";
import { env, internalMutation, internalQuery } from "./_generated/server.js";
import { fingerprint } from "./accountGuard.ts";

const taskId = v.id("deletionTasks");
const kind = v.union(v.literal("upload"), v.literal("job"));
const claim = { id: taskId, generation: v.number() };
const minute = 60000;

// Reserve BEFORE an outbound call. A lost response still leaves an explicit
// unresolved obligation. Retrying a DELETE must never resend a document.
export const reserve = internalMutation({
  args: { studentId: v.id("students"), consentAt: v.number(), kind },
  handler: async (ctx, { studentId, consentAt, kind }) => {
    const s = await ctx.db.get(studentId);
    if (
      !s?.userId ||
      !s.documentConsent ||
      s.documentConsentAt !== consentAt ||
      (await ctx.db.get(s.userId))?.status !== "active"
    )
      throw new ConvexError("Upload permission changed.");
    return ctx.db.insert("deletionTasks", {
      owner: await fingerprint("reader-v1:" + studentId),
      deployment: env.CONVEX_CLOUD_URL ?? "local",
      kind,
      attempts: 0,
      generation: 0,
      state: "pending",
      checking: false,
      due: Date.now() + 10 * minute,
    });
  },
});
export const register = internalMutation({
  args: { id: taskId, handle: v.string() },
  handler: async (ctx, { id, handle }) => {
    const row = await ctx.db.get(id);
    if (!row || row.handle || row.state !== "pending" || handle.length > 1024)
      throw Error("Invalid cleanup task.");
    await ctx.db.patch(id, { handle });
  },
});

export const result = internalMutation({
  args: {
    ...claim,
    issue: v.optional(providerIssue),
    outcome: v.union(
      v.literal("done"),
      v.literal("retry"),
      v.literal("check"),
      v.literal("review"),
    ),
  },
  handler: async (ctx, { id, generation, outcome, issue }) => {
    const row = await ctx.db.get(id);
    if (!row || row.state !== "pending" || row.generation !== generation)
      return;
    if (outcome === "done") return ctx.db.delete(id);
    const stop = outcome === "review" || !row.handle || row.attempts >= 7;
    await ctx.db.patch(id, {
      generation: generation + 1,
      issue,
      state: stop ? "review" : "pending",
      checking: outcome === "check",
      due: stop ? undefined : Date.now() + minute * 2 ** row.attempts,
    });
  },
});

export const get = internalQuery({
  args: claim,
  handler: async (ctx, { id, generation }) => {
    const task = await ctx.db.get(id);
    if (
      !task ||
      task.deployment !== (env.CONVEX_CLOUD_URL ?? "local") ||
      task.generation !== generation ||
      task.state !== "pending" ||
      !task.handle
    )
      return null;
    return { kind: task.kind, handle: task.handle, checking: task.checking };
  },
});
export const retry = internalMutation({
  args: { id: taskId, deployment: v.string() },
  handler: async (ctx, { id, deployment }) => {
    const row = await ctx.db.get(id);
    if (
      !row?.handle ||
      row.state !== "review" ||
      deployment !== env.CONVEX_CLOUD_URL ||
      row.deployment !== deployment
    )
      throw new ConvexError("Check the provider task and deployment.");
    await ctx.db.patch(id, {
      state: "pending",
      issue: undefined,
      generation: row.generation + 1,
      attempts: 0,
      due: Date.now(),
    });
  },
});
export const sweep = internalMutation({
  args: {},
  handler: async (ctx): Promise<void> => {
    const entries = await ctx.db
      .query("deletionTasks")
      .withIndex("by_due", (q) => q.gt("due", 0).lte("due", Date.now()))
      .take(25);
    for (const task of entries) {
      if (
        !task.handle ||
        task.attempts >= 7 ||
        task.deployment !== (env.CONVEX_CLOUD_URL ?? "local")
      ) {
        await ctx.db.patch(task._id, { state: "review", due: undefined });
        continue;
      }
      const generation = task.generation + 1;
      await ctx.db.patch(task._id, {
        generation,
        attempts: task.attempts + 1,
        due: Date.now() + 5 * minute,
      });
      await ctx.scheduler.runAfter(0, internal.providerCleanup.retry, {
        id: task._id,
        generation,
      });
    }
  },
});

// Independent of the 25 most recent account receipts. Unlinked jobs also
// arise during normal document processing. Successful tasks leave this queue.
export const dashboard = internalQuery({
  args: { cursor: v.union(v.null(), v.string()) },
  handler: async (ctx, { cursor }) => {
    const batch = await ctx.db
      .query("deletionTasks")
      .order("desc")
      .paginate({ cursor, numItems: 100 });
    const requests = new Map(
      await Promise.all(
        [...new Set(batch.page.map((t) => t.owner))].map(async (owner) => {
          const request = await ctx.db
            .query("deletionRequests")
            .withIndex("by_key", (q) => q.eq("key", owner))
            .first();
          return [owner, request] as const;
        }),
      ),
    );
    return {
      asOf: Date.now(),
      next: batch.isDone ? null : batch.continueCursor,
      rows: batch.page.map((t) => {
        const r = requests.get(t.owner);
        const local = t.deployment === (env.CONVEX_CLOUD_URL ?? "local");
        const linked = local && r?.deployment === t.deployment ? r : null;
        return {
          ref: t._id.slice(-8),
          created: t._creationTime,
          receipt: linked?._id.slice(-8) ?? null,
          deleted: linked?.state === "closed" && linked.clerkGone,
          state: t.state,
          kind: t.kind,
          checking: t.checking,
          attempts: t.attempts,
          due: t.due ?? null,
          local,
          hasReference: !!t.handle,
          issue: t.issue ?? null,
        };
      }),
    };
  },
});
