import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server.js";
import { ensureAccount, ownAccount } from "./accounts.ts";

export function byAccount(ctx: QueryCtx, accountId: Id<"accounts">) {
  return ctx.db.query("students")
    .withIndex("by_account", q => q.eq("accountId", accountId))
    .unique();
}

// Both lookups and inserts run in one transaction. A repeat sign-in never
// overwrites profile data, including data added in future schema versions.
export const ensure = mutation({
  args: {},
  returns: v.id("students"),
  handler: async ctx => {
    const accountId = await ensureAccount(ctx);
    const student = await byAccount(ctx, accountId);
    if (student) return student._id;
    return ctx.db.insert("students", { accountId, schemaVersion: 1 });
  },
});

export const me = query({
  args: {},
  returns: v.union(v.null(), v.object({
    id: v.id("students"),
    createdAt: v.number(),
    schemaVersion: v.literal(1),
  })),
  handler: async ctx => {
    const { account } = await ownAccount(ctx);
    if (!account) return null;
    const student = await byAccount(ctx, account._id);
    return student ? {
      id: student._id,
      createdAt: student._creationTime,
      schemaVersion: student.schemaVersion,
    } : null;
  },
});
