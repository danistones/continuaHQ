import { closure } from "./accountGuard.ts";
import { logStaff } from "./staffAccess.ts";
import { ConvexError, v } from "convex/values";
import {
  mutation,
  query,
  internalMutation,
  env,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server.js";
import type { Doc } from "./_generated/dataModel";
import { staffRole } from "./schema.ts";

export function millis(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value < 1e12
      ? value * 1000
      : value
    : undefined;
}
export async function identity(ctx: QueryCtx) {
  const auth = await ctx.auth.getUserIdentity();
  if (!auth) throw new ConvexError("Sign in to access your account.");
  return {
    tokenIdentifier: auth.tokenIdentifier,
    clerkUserId: auth.subject,
    email:
      auth.emailVerified === true
        ? auth.email?.trim().toLowerCase()
        : undefined,
    lastSignInAt: millis(auth.last_sign_in_at),
    clerkUpdatedAt: millis(auth.clerk_updated_at),
  };
}
export function byToken(ctx: QueryCtx, tokenIdentifier: string) {
  return ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
    .unique();
}
type Claims = Awaited<ReturnType<typeof identity>>;
function allowed(user: Doc<"users"> | null, claims: Claims) {
  return (
    !!claims.email &&
    !!claims.clerkUserId &&
    (!user ||
      (user.status === "active" &&
        user.role === "student" &&
        user.clerkUserId === claims.clerkUserId))
  );
}
async function lookup(ctx: QueryCtx) {
  const claims = await identity(ctx);
  const user = await byToken(ctx, claims.tokenIdentifier);
  if (!allowed(user, claims) || (await closure(ctx, claims.tokenIdentifier)))
    throw new ConvexError("A verified, active student account is required.");
  return { user, claims };
}
export async function currentUser(ctx: QueryCtx) {
  return (await lookup(ctx)).user;
}

// Sync only server-verified Clerk claims. A previous token cannot roll back an email change.
export function updates(user: Doc<"users">, claims: Claims) {
  const patch: Partial<Claims> = {};
  if ((claims.clerkUpdatedAt ?? 0) >= (user.clerkUpdatedAt ?? 0)) {
    if (user.email !== claims.email) patch.email = claims.email;
    if (claims.clerkUpdatedAt !== user.clerkUpdatedAt)
      patch.clerkUpdatedAt = claims.clerkUpdatedAt;
  }
  if ((claims.lastSignInAt ?? 0) > (user.lastSignInAt ?? 0))
    patch.lastSignInAt = claims.lastSignInAt;
  return Object.keys(patch).length ? patch : null;
}

export const access = query({
  args: {},
  handler: async (ctx) => {
    const claims = await identity(ctx);
    const user = await byToken(ctx, claims.tokenIdentifier);
    if (!claims.email) return "verification_required" as const;
    if (!allowed(user, claims) || (await closure(ctx, claims.tokenIdentifier)))
      return "blocked" as const;
    return !user || updates(user, claims)
      ? ("sync" as const)
      : ("ready" as const);
  },
});
// Only called with a signed session or a verified Clerk Backend API record.
// Every caller resolves the identity server-side. Roles are never input fields.
export async function saveStudentIdentity(
  ctx: MutationCtx,
  claims: Claims,
  createdAt?: number,
) {
  const user = await byToken(ctx, claims.tokenIdentifier);
  if (!allowed(user, claims) || (await closure(ctx, claims.tokenIdentifier)))
    throw new ConvexError("A verified, active student account is required.");
  const now = Date.now();
  if (user) {
    const patch = updates(user, claims);
    if (patch) await ctx.db.patch(user._id, { ...patch, updatedAt: now });
    return user._id;
  }
  return ctx.db.insert("users", {
    ...claims,
    role: "student",
    status: "active",
    createdAt: createdAt ?? now,
    updatedAt: now,
  });
}
// Hosted deployments validate a public signup against Clerk before first
// insertion. A manual, unassigned identity cannot enroll by opening a URL.
export function requiresRegistration() {
  return (
    env.CONVEX_CLOUD_URL === "https://abundant-crocodile-963.convex.cloud" ||
    env.CONVEX_CLOUD_URL === "https://kindred-shark-107.convex.cloud"
  );
}
export async function ensureUser(ctx: MutationCtx) {
  const claims = await identity(ctx);
  if (requiresRegistration() && !(await byToken(ctx, claims.tokenIdentifier)))
    throw new ConvexError("Complete student registration first.");
  return saveStudentIdentity(ctx, claims);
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

// Operator-only. Provision a Clerk identity before assigning a role. Never match by email.
export const assignStaff = internalMutation({
  args: {
    clerkUserId: v.string(),
    programId: v.id("programs"),
    role: staffRole,
    displayName: v.optional(v.string()),
  },
  handler: async (ctx, { clerkUserId, programId, role, displayName }) => {
    const issuer = env.CLERK_JWT_ISSUER_DOMAIN;
    const program = await ctx.db.get(programId);
    if (
      !issuer.startsWith("https://") ||
      !/^user_[a-zA-Z0-9]+$/.test(clerkUserId) ||
      !program?.active ||
      !(await ctx.db.get(program.institutionId))?.active
    )
      throw new ConvexError("Check the Clerk user and program.");
    if (
      env.CONVEX_CLOUD_URL === "https://kindred-shark-107.convex.cloud" &&
      !program.activeRules
    )
      throw new ConvexError(
        "Publish program requirements before provisioning staff.",
      );
    const tokenIdentifier = issuer + "|" + clerkUserId;
    const prior = await byToken(ctx, tokenIdentifier);
    if (
      (prior && (prior.role !== "staff" || prior.status !== "active")) ||
      (await closure(ctx, tokenIdentifier))
    )
      throw new ConvexError("Use a separate active staff identity.");
    const now = Date.now();
    const userId =
      prior?._id ??
      (await ctx.db.insert("users", {
        tokenIdentifier,
        clerkUserId,
        role: "staff",
        status: "active",
        createdAt: now,
        updatedAt: now,
      }));
    const membership = await ctx.db
      .query("programMemberships")
      .withIndex("by_program_user", (q) =>
        q.eq("programId", programId).eq("userId", userId),
      )
      .unique();
    const name = displayName?.trim();
    if (displayName !== undefined && (!name || name.length > 80))
      throw new ConvexError("Enter a staff name up to 80 characters.");
    if (membership) {
      if (membership.groupProgramId)
        throw new ConvexError(
          "Use the admin directory to manage this entire program.",
        );
      if (
        !membership.paused &&
        membership.role === role &&
        (!name || membership.displayName === name)
      )
        return;
      await ctx.db.patch(membership._id, {
        role,
        paused: false,
        displayName: name ?? membership.displayName,
        revision: (membership.revision ?? 0) + 1,
        updatedAt: now,
      });
      await logStaff(ctx, {
        programId,
        member: membership._id,
        action: "Updated program membership · " + role,
      });
    } else {
      const member = await ctx.db.insert("programMemberships", {
        userId,
        programId,
        role,
        displayName: name,
        updatedAt: now,
      });
      await logStaff(ctx, {
        programId,
        member,
        action: "Added program membership · " + role,
      });
    }
  },
});
