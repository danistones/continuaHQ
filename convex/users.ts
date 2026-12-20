import { ConvexError, v } from "convex/values";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server.js";

async function signedInToken(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Sign in to access your account.");
  return identity.tokenIdentifier;
}

function byToken(ctx: QueryCtx, tokenIdentifier: string) {
  return ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
    .unique();
}

export async function currentUser(ctx: QueryCtx) {
  return byToken(ctx, await signedInToken(ctx));
}

// Resolve the owner from the verified session. Concurrent first visits perform
// this lookup and insert in the same transaction as student creation.
export async function ensureUser(ctx: MutationCtx) {
  const tokenIdentifier = await signedInToken(ctx);
  const user = await byToken(ctx, tokenIdentifier);
  if (user) return user._id;
  return ctx.db.insert("users", { tokenIdentifier, createdAt: Date.now() });
}

export const ensure = mutation({
  args: {},
  returns: v.id("users"),
  handler: ensureUser,
});

export const me = query({
  args: {},
  returns: v.union(v.null(), v.object({ createdAt: v.number() })),
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    return user ? { createdAt: user.createdAt } : null;
  },
});
