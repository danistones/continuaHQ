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

// Called only by the migration and authenticated provisioning. Lookup, insert
// and relink happen in the same transaction, including during simultaneous logins.
export async function provisionUser(ctx: MutationCtx, tokenIdentifier: string) {
  const user = await byToken(ctx, tokenIdentifier);
  const account = await ctx.db
    .query("accounts")
    .withIndex("by_identity", (q) => q.eq("identity", tokenIdentifier))
    .unique();
  const legacy =
    account &&
    (await ctx.db
      .query("students")
      .withIndex("by_account", (q) => q.eq("accountId", account._id))
      .unique());

  if (legacy && user) {
    const existing = await ctx.db
      .query("students")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (existing)
      throw new ConvexError(
        "Conflicting student profiles. Review ownership before migrating.",
      );
  }
  const userId =
    user?._id ??
    (await ctx.db.insert("users", {
      tokenIdentifier,
      createdAt: account?._creationTime ?? Date.now(),
    }));
  if (legacy?.schemaVersion === 1) {
    const { accountId: _oldOwner, _id, _creationTime, ...profile } = legacy;
    await ctx.db.replace("students", _id, {
      ...profile,
      userId,
      schemaVersion: 2,
      revision: legacy.revision ?? 0,
      currentStep:
        legacy.completedAt === undefined
          ? (legacy.currentStep ?? "personal")
          : undefined,
    });
  }
  return { userId, created: !user, linked: !!legacy };
}

export async function ensureUser(ctx: MutationCtx) {
  const token = await signedInToken(ctx);
  return (await provisionUser(ctx, token)).userId;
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
