import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server.js";

export async function ownAccount(ctx: QueryCtx) {
  const user = await ctx.auth.getUserIdentity();
  if (!user) throw new ConvexError("Sign in to access your account.");
  const identity = user.tokenIdentifier;
  const account = await ctx.db
    .query("accounts")
    .withIndex("by_identity", q => q.eq("identity", identity))
    .unique();
  return { identity, account };
}

// The indexed lookup and insert share a transaction. Concurrent first visits
// resolve to one account. The browser supplies no identity or permissions.
export async function ensureAccount(ctx: MutationCtx) {
  const { identity, account } = await ownAccount(ctx);
  return account?._id ?? await ctx.db.insert("accounts", { identity });
}

export const ensure = mutation({
  args: {},
  returns: v.id("accounts"),
  handler: ensureAccount,
});

export const me = query({
  args: {},
  returns: v.union(v.null(), v.object({ createdAt: v.number() })),
  handler: async ctx => {
    const { account } = await ownAccount(ctx);
    return account ? { createdAt: account._creationTime } : null;
  },
});
