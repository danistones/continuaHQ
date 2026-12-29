import { ConvexError, v, type ObjectType } from "convex/values";
import { internal } from "./_generated/api.js";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server.js";
import { accountKey, closure } from "./accountGuard.ts";
import { localIdentity } from "./accountSearch.ts";
import { clerkKey } from "./clerkSync.ts";
import {
  approvalArgs,
  impact,
  resetPrivate,
  verifyClerkAddress,
} from "./accountDeletion.ts";

async function active(ctx: QueryCtx, id: Id<"users">, sessionHash: string) {
  const gate = await ctx.db.query("ownerAccess").unique();
  const u = await ctx.db.get(id);
  if (
    !gate ||
    !sessionHash ||
    gate.sessionHash !== sessionHash ||
    gate.expiresAt <= Date.now() ||
    !clerkKey() ||
    !u ||
    !localIdentity(u) ||
    !u.clerkUserId ||
    u.status !== "active" ||
    u.deletionHold ||
    (await closure(ctx, u.tokenIdentifier))
  )
    throw new ConvexError(
      "Refresh the account. An active account without a hold is required.",
    );
  return u;
}

async function record(
  ctx: MutationCtx,
  user: Doc<"users">,
  action: "grant" | "revoke" | "reset",
) {
  const version = (user.testerVersion ?? 0) + 1;
  await ctx.db.patch(user._id, {
    tester: action !== "revoke",
    testerVersion: version,
    updatedAt: Date.now(),
  });
  await ctx.db.insert("testerEvents", {
    account: await accountKey(user.tokenIdentifier),
    actor: "owner",
    action,
    version,
  });
  return { tester: action !== "revoke", version };
}

// Tester is an admin-managed designation, never a student or staff entitlement.
export const setTester = internalMutation({
  args: {
    userId: v.id("users"),
    email: v.union(v.string(), v.null()),
    version: v.number(),
    enabled: v.boolean(),
    sessionHash: v.string(),
  },
  handler: async (ctx, a) => {
    const u = await active(ctx, a.userId, a.sessionHash);
    if (
      (u.email ?? null) !== a.email ||
      (u.testerVersion ?? 0) !== a.version ||
      !!u.tester === a.enabled
    )
      throw new ConvexError(
        "This account changed. Search again to refresh its permissions.",
      );
    return record(ctx, u, a.enabled ? "grant" : "revoke");
  },
});

const resetArgs = { ...approvalArgs, userId: v.id("users") };
async function approvedReset(ctx: QueryCtx, a: ObjectType<typeof resetArgs>) {
  const u = await active(ctx, a.userId, a.sessionHash);
  if (!u.tester || u.role !== "student")
    throw new ConvexError("Only student accounts marked Tester can be reset.");
  const current = await impact(
    ctx,
    a.email,
    a.sessionHash,
    a.expires,
    a.userId,
  );
  if (
    !current?.s ||
    current.s.retiredAt ||
    current.u._id !== u._id ||
    a.expires <= Date.now() ||
    a.expires > Date.now() + 600000 ||
    current.preview.approval !== a.approval ||
    current.preview.blocked ||
    a.confirmation !== "RESET #" + current.preview.reference
  )
    throw new ConvexError(
      "Review this account again and enter its exact reset confirmation.",
    );
  if (
    current.preview.submitted ||
    current.preview.packets ||
    current.preview.assignments
  )
    throw new ConvexError(
      "Accounts with submitted applications, signed packets or staff access cannot be reset.",
    );
  return { u, student: current.s };
}

export const resetSubject = internalQuery({
  args: resetArgs,
  handler: async (ctx, a) => (await approvedReset(ctx, a)).u.clerkUserId,
});

export const resetVerified = internalAction({
  args: resetArgs,
  handler: async (ctx, a): Promise<{ tester: boolean; version: number }> => {
    const subject: string = await ctx.runQuery(
      internal.testAccounts.resetSubject,
      a,
    );
    await verifyClerkAddress(subject, a.email);
    return ctx.runMutation(internal.testAccounts.reset, a);
  },
});

export const reset = internalMutation({
  args: resetArgs,
  handler: async (ctx, a) => {
    const { u, student } = await approvedReset(ctx, a);
    await resetPrivate(ctx, student);
    // A new id isolates stale uploads. Advance the revision to reject a
    // previous browser tab's autosave. No signup emails or email-based relinks.
    await ctx.db.insert("students", {
      userId: u._id,
      schemaVersion: 3,
      contactConsent: false,
      currentStep: "personal-information",
      revision: student.revision + 1,
    });
    return record(ctx, u, "reset");
  },
});
