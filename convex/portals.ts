import { closure } from "./accountGuard.ts";
import { ConvexError, v } from "convex/values";
import { internalMutation, query, type QueryCtx } from "./_generated/server.js";
import type { Doc, Id } from "./_generated/dataModel";
import { logStaff } from "./staffAccess.ts";
import { byToken, identity, requiresRegistration } from "./users.ts";

// College and program creation are operator-only until the admin dashboard exists.
// The institution link is immutable. A program code is local to its institution.
function label(name: string) {
  const value = name.trim().replace(/\s+/g, " ");
  if (!value || value.length > 160)
    throw new ConvexError("Enter a name of up to 160 characters.");
  return value;
}
function code(raw: string) {
  const key = raw.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(key))
    throw new ConvexError(
      "Use a short code with letters, numbers and hyphens.",
    );
  return key;
}
export const addInstitution = internalMutation({
  args: { name: v.string(), code: v.string() },
  handler: async (ctx, args) => {
    const key = code(args.code),
      name = label(args.name);
    const existing = await ctx.db
      .query("institutions")
      .withIndex("by_code", (q) => q.eq("code", key))
      .unique();
    if (existing && existing.name !== name)
      throw new ConvexError("Institution code already assigned.");
    return (
      existing?._id ??
      ctx.db.insert("institutions", { name, code: key, active: true })
    );
  },
});
export const addProgram = internalMutation({
  args: {
    institutionId: v.id("institutions"),
    name: v.string(),
    code: v.string(),
  },
  handler: async (ctx, { institutionId, ...args }) => {
    if (!(await ctx.db.get(institutionId))?.active)
      throw new ConvexError("Active institution required.");
    const key = code(args.code),
      name = label(args.name);
    const existing = await ctx.db
      .query("programs")
      .withIndex("by_institution_code", (q) =>
        q.eq("institutionId", institutionId).eq("code", key),
      )
      .unique();
    if (existing && existing.name !== name)
      throw new ConvexError("Program code already assigned.");
    return (
      existing?._id ??
      ctx.db.insert("programs", {
        institutionId,
        name,
        code: key,
        active: true,
      })
    );
  },
});
export const revoke = internalMutation({
  args: { userId: v.id("users"), programId: v.id("programs") },
  handler: async (ctx, { userId, programId }) => {
    const membership = await ctx.db
      .query("programMemberships")
      .withIndex("by_program_user", (q) =>
        q.eq("programId", programId).eq("userId", userId),
      )
      .unique();
    if (membership) {
      if (membership.groupProgramId)
        throw new ConvexError(
          "Use the admin directory to revoke this entire program.",
        );
      if (membership.paused) return;
      await logStaff(ctx, {
        programId,
        member: membership._id,
        action: "Revoked program access",
      });
      // Keep the historical actor until full closure can scrub its attribution.
      await ctx.db.patch(membership._id, {
        paused: true,
        revision: (membership.revision ?? 0) + 1,
        updatedAt: Date.now(),
      });
    }
  },
});

export function departmentFor(
  p: Pick<Doc<"programs">, "department" | "name" | "code">,
) {
  if (p.department?.trim()) return p.department.trim();
  if (["adn", "lvn-rn"].includes(p.code)) return "Nursing";
  return p.name;
}

export function currentAssignment(m: Doc<"programMemberships">) {
  return m.userId !== null && m.retiredAt === undefined && !m.paused;
}

async function scope(ctx: QueryCtx, m: Doc<"programMemberships">) {
  if (!currentAssignment(m)) return null;
  const program = await ctx.db.get(m.programId);
  if (!program?.active) return null;
  const institution = await ctx.db.get(program.institutionId);
  if (!institution?.active) return null;
  return {
    institutionId: institution._id,
    institution: institution.name,
    institutionCode: institution.code,
    programId: program._id,
    program: program.name,
    department: departmentFor(program),
    role: m.role,
    membershipId: m._id,
  };
}

export async function activeProgram(ctx: QueryCtx, id: Id<"programs">) {
  const p = await ctx.db.get(id);
  if (!p?.active || !(await ctx.db.get(p.institutionId))?.active)
    throw new ConvexError("Choose an active program.");
  return p;
}
// The owner may configure programs without access to applicants or documents.
export async function configurationAccess(
  ctx: QueryCtx,
  programId: Id<"programs">,
  owner: boolean,
) {
  if (owner) {
    const p = await activeProgram(ctx, programId);
    return { membershipId: "owner" as const, institutionId: p.institutionId };
  }
  return requireProgram(ctx, programId);
}

async function account(ctx: QueryCtx) {
  const claims = await identity(ctx);
  if (!claims.email || !claims.clerkUserId)
    return { kind: "verification_required" } as const;
  if (await closure(ctx, claims.tokenIdentifier))
    return { kind: "blocked" } as const;
  const user = await byToken(ctx, claims.tokenIdentifier);
  if (!user)
    return { kind: requiresRegistration() ? "unlinked" : "student" } as const;
  if (user.status !== "active" || user.clerkUserId !== claims.clerkUserId)
    return { kind: "blocked" } as const;
  const flags = user.tester ? { tester: true as const } : {};
  if (user.role === "student") return { kind: "student", ...flags } as const;
  return { kind: "staff", userId: user._id, ...flags } as const;
}
export const session = query({
  args: {},
  handler: async (ctx) => {
    const result = await account(ctx);
    if (result.kind !== "staff") return result;
    const memberships = await ctx.db
      .query("programMemberships")
      .withIndex("by_user", (q) => q.eq("userId", result.userId))
      .collect();
    const workspaces = (
      await Promise.all(memberships.map((m) => scope(ctx, m)))
    ).filter((w) => w !== null);
    const flags = result.tester ? { tester: true as const } : {};
    return workspaces.length
      ? { kind: "staff" as const, workspaces, ...flags }
      : { kind: "unassigned" as const, ...flags };
  },
});

// Use this guard on every program-scoped resource. The caller cannot supply
// an institution or user identity. The assigned role is scoped to this program.
export async function requireProgram(ctx: QueryCtx, programId: Id<"programs">) {
  const user = await account(ctx);
  const denied = () => new ConvexError("Program access required.");
  if (user.kind !== "staff") throw denied();
  const m = await ctx.db
    .query("programMemberships")
    .withIndex("by_program_user", (q) =>
      q.eq("programId", programId).eq("userId", user.userId),
    )
    .unique();
  const allowed = m && (await scope(ctx, m));
  if (!allowed) throw denied();
  return allowed;
}
export const workspace = query({
  args: { programId: v.id("programs") },
  handler: async (ctx, { programId }) => requireProgram(ctx, programId),
});
