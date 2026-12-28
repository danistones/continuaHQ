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
    outcome: v.union(
      v.literal("done"),
      v.literal("retry"),
      v.literal("check"),
      v.literal("review"),
    ),
  },
  handler: async (ctx, { id, generation, outcome }) => {
    const row = await ctx.db.get(id);
    if (!row || row.state !== "pending" || row.generation !== generation)
      return;
    if (outcome === "done") return ctx.db.delete(id);
    const stop = outcome === "review" || !row.handle || row.attempts >= 7;
    await ctx.db.patch(id, {
      generation: generation + 1,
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
