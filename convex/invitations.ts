import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { ensureCatalog } from "./lib/catalog";
import { externalEffectsEnabled } from "./lib/effects";
import { isInvitedRole, ROLE_LABELS, roleKey, type RoleKey } from "./lib/roles";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVITE_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function displayStatus(
  status: "pending" | "accepted" | "revoked" | "expired",
  expiresAt: number,
): "pending" | "accepted" | "revoked" | "expired" {
  if (status === "pending" && expiresAt < Date.now()) return "expired";
  return status;
}

async function callerScope(ctx: QueryCtx): Promise<{
  roleKey: RoleKey;
  institutionId?: Id<"institutions">;
} | null> {
  const access = await loadAccess(ctx);
  if (access.status !== "ready" || !access.roleKey || !access.membership) return null;
  return { roleKey: access.roleKey, institutionId: access.membership.institutionId };
}

export const listInstitutions = query({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("permission-denied") }),
    v.object({
      status: v.literal("ready"),
      institutions: v.array(
        v.object({
          id: v.id("institutions"),
          name: v.string(),
          synthetic: v.boolean(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "invitations.manage");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const scope = await callerScope(ctx);
    const rows = await ctx.db.query("institutions").collect();
    const visible =
      scope?.roleKey === "founder"
        ? rows
        : rows.filter((row) => row._id === scope?.institutionId);
    return {
      status: "ready" as const,
      institutions: visible.map((row) => ({ id: row._id, name: row.name, synthetic: row.synthetic })),
    };
  },
});

export const list = query({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("permission-denied") }),
    v.object({
      status: v.literal("ready"),
      allowFounder: v.boolean(),
      invitations: v.array(
        v.object({
          id: v.id("invitations"),
          email: v.string(),
          roleKey,
          roleLabel: v.string(),
          status: v.string(),
          expiresAt: v.number(),
          institutionName: v.union(v.string(), v.null()),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "invitations.manage");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const scope = await callerScope(ctx);
    const rows = await ctx.db.query("invitations").collect();
    const visible = rows.filter((row) => {
      if (scope?.roleKey === "founder") return true;
      if (row.roleKey === "founder") return false;
      return row.institutionId !== undefined && row.institutionId === scope?.institutionId;
    });
    const invitations = [];
    for (const row of visible.sort((a, b) => b.createdAt - a.createdAt)) {
      const institution = row.institutionId ? await ctx.db.get("institutions", row.institutionId) : null;
      invitations.push({
        id: row._id,
        email: row.email,
        roleKey: row.roleKey,
        roleLabel: ROLE_LABELS[row.roleKey],
        status: displayStatus(row.status, row.expiresAt),
        expiresAt: row.expiresAt,
        institutionName: institution?.name ?? null,
      });
    }
    return {
      status: "ready" as const,
      allowFounder: scope?.roleKey === "founder",
      invitations,
    };
  },
});

export const create = mutation({
  args: {
    email: v.string(),
    role: roleKey,
    institutionId: v.optional(v.id("institutions")),
  },
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("permission-denied") }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("created"),
      token: v.string(),
      emailSent: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "invitations.manage");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }

    const email = normalizeEmail(args.email);
    if (!EMAIL.test(email)) {
      return { status: "error" as const, message: "Enter a valid email address." };
    }
    if (!isInvitedRole(args.role)) {
      return { status: "error" as const, message: "Students sign up from the landing page." };
    }
    if (args.role === "founder" && check.roleKey !== "founder") {
      return { status: "permission-denied" as const };
    }
    if (args.role !== "founder" && !args.institutionId) {
      return { status: "error" as const, message: "Choose the institution for this invitation." };
    }
    const scope = await callerScope(ctx);
    if (
      check.roleKey !== "founder" &&
      args.institutionId &&
      args.institutionId !== scope?.institutionId
    ) {
      return { status: "permission-denied" as const };
    }
    if (args.institutionId) {
      const institution = await ctx.db.get("institutions", args.institutionId);
      if (!institution) {
        return { status: "error" as const, message: "That institution is not available." };
      }
    }

    await ensureCatalog(ctx);
    const token = newToken();
    const tokenHash = await hashToken(token);
    await ctx.db.insert("invitations", {
      email,
      roleKey: args.role,
      institutionId: args.role === "founder" ? undefined : args.institutionId,
      tokenHash,
      expiresAt: Date.now() + INVITE_TTL_MS,
      status: "pending",
      createdBy: check.userId,
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "invitation.created", email, check.userId);

    // Mail stays off. The token is returned once so an authorized staff member can share it.
    const emailSent = externalEffectsEnabled() ? false : false;
    return { status: "created" as const, token, emailSent };
  },
});

export const revoke = mutation({
  args: { invitationId: v.id("invitations") },
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("permission-denied") }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("revoked") }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "invitations.manage");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const invitation = await ctx.db.get("invitations", args.invitationId);
    if (!invitation) {
      return { status: "error" as const, message: "That invitation is not available." };
    }
    const scope = await callerScope(ctx);
    const allowed =
      scope?.roleKey === "founder" ||
      (invitation.roleKey !== "founder" &&
        invitation.institutionId !== undefined &&
        invitation.institutionId === scope?.institutionId);
    if (!allowed) return { status: "permission-denied" as const };
    if (invitation.status !== "pending") {
      return { status: "error" as const, message: "Only a pending invitation can be revoked." };
    }
    await ctx.db.patch("invitations", invitation._id, { status: "revoked" });
    await recordAudit(ctx, "invitation.revoked", invitation.email, check.userId);
    return { status: "revoked" as const };
  },
});

/** Look up an invitation code before acceptance. Does not consume the invitation. */
export const preview = mutation({
  args: { token: v.string() },
  returns: v.union(
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    v.object({ status: v.literal("expired"), message: v.string() }),
    v.object({ status: v.literal("permission-denied"), message: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("valid"),
      roleKey,
      roleLabel: v.string(),
      institutionName: v.union(v.string(), v.null()),
      expiresAt: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    const token = args.token.trim();
    if (token.length < 8) {
      return { status: "incomplete" as const, message: "Enter the invitation code." };
    }
    const tokenHash = await hashToken(token);
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!invitation) {
      return { status: "permission-denied" as const, message: "This invitation cannot be used." };
    }
    if (invitation.status === "expired" || (invitation.status === "pending" && invitation.expiresAt < Date.now())) {
      return { status: "expired" as const, message: "This invitation has expired. Ask staff for a new invitation." };
    }
    if (invitation.status === "revoked") {
      return { status: "permission-denied" as const, message: "This invitation was revoked." };
    }
    if (invitation.status !== "pending") {
      return { status: "permission-denied" as const, message: "This invitation cannot be used." };
    }
    const institution = invitation.institutionId
      ? await ctx.db.get("institutions", invitation.institutionId)
      : null;
    return {
      status: "valid" as const,
      roleKey: invitation.roleKey,
      roleLabel: ROLE_LABELS[invitation.roleKey],
      institutionName: institution?.name ?? null,
      expiresAt: invitation.expiresAt,
    };
  },
});

export const check = mutation({
  args: {
    token: v.string(),
    email: v.optional(v.string()),
  },
  returns: v.union(
    v.object({
      status: v.literal("valid"),
      roleKey,
      roleLabel: v.string(),
      institutionName: v.union(v.string(), v.null()),
      expiresAt: v.number(),
    }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    v.object({ status: v.literal("expired"), message: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("permission-denied"), message: v.string() }),
  ),
  handler: async (ctx, args) => {
    const token = args.token.trim();
    if (token.length < 8) {
      return { status: "incomplete" as const, message: "Enter the invitation code." };
    }
    const tokenHash = await hashToken(token);
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!invitation) {
      return { status: "permission-denied" as const, message: "This invitation cannot be used." };
    }
    if (invitation.status === "expired" || (invitation.status === "pending" && invitation.expiresAt < Date.now())) {
      return { status: "expired" as const, message: "This invitation has expired. Ask staff for a new invitation." };
    }
    if (invitation.status !== "pending") {
      return { status: "permission-denied" as const, message: "This invitation cannot be used." };
    }
    if (args.email && normalizeEmail(args.email) !== invitation.email) {
      return {
        status: "permission-denied" as const,
        message: "Use the email address this invitation was issued for.",
      };
    }
    const institution = invitation.institutionId
      ? await ctx.db.get("institutions", invitation.institutionId)
      : null;
    return {
      status: "valid" as const,
      roleKey: invitation.roleKey,
      roleLabel: ROLE_LABELS[invitation.roleKey],
      institutionName: institution?.name ?? null,
      expiresAt: invitation.expiresAt,
    };
  },
});

export const accept = mutation({
  args: {
    token: v.string(),
    displayName: v.string(),
  },
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    v.object({ status: v.literal("expired"), message: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("permission-denied"), message: v.string() }),
    v.object({ status: v.literal("accepted"), roleKey, roleLabel: v.string() }),
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { status: "unauthenticated" as const };
    const user = await ctx.db.get("users", userId);
    if (!user) return { status: "unauthenticated" as const };

    const displayName = args.displayName.trim();
    if (displayName.length < 1) {
      return { status: "incomplete" as const, message: "Enter your name." };
    }

    const token = args.token.trim();
    if (token.length < 8) {
      return { status: "incomplete" as const, message: "Enter the invitation code." };
    }

    const tokenHash = await hashToken(token);
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!invitation) {
      return { status: "permission-denied" as const, message: "This invitation cannot be used." };
    }
    if (invitation.status === "expired" || (invitation.status === "pending" && invitation.expiresAt < Date.now())) {
      if (invitation.status === "pending") {
        await ctx.db.patch("invitations", invitation._id, { status: "expired" });
      }
      return { status: "expired" as const, message: "This invitation has expired. Ask staff for a new invitation." };
    }
    if (invitation.status !== "pending") {
      return { status: "permission-denied" as const, message: "This invitation cannot be used." };
    }

    const login = await ctx.runQuery(components.authUsername.public.getUsername, { userId });
    if (!login || normalizeEmail(login) !== invitation.email) {
      return {
        status: "permission-denied" as const,
        message: "Sign in with the email address this invitation was sent to.",
      };
    }

    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const active = memberships.find((row) => row.status === "active");
    if (active && active.roleKey === "student" && user.status === "active") {
      return {
        status: "permission-denied" as const,
        message: "This student account cannot accept a staff invitation.",
      };
    }
    if (active && active.roleKey !== "student") {
      return { status: "error" as const, message: "This account already has a staff role." };
    }

    await ensureCatalog(ctx);
    await ctx.db.patch("users", userId, {
      email: invitation.email,
      displayName,
      status: "active",
    });

    if (active && active.roleKey === "student") {
      await ctx.db.patch("memberships", active._id, { status: "revoked" });
    }

    await ctx.db.insert("memberships", {
      userId,
      roleKey: invitation.roleKey as RoleKey,
      institutionId: invitation.institutionId,
      status: "active",
      createdAt: Date.now(),
    });
    await ctx.db.patch("invitations", invitation._id, {
      status: "accepted",
      acceptedBy: userId,
    });
    await recordAudit(ctx, "invitation.accepted", invitation.email, userId);
    return {
      status: "accepted" as const,
      roleKey: invitation.roleKey,
      roleLabel: ROLE_LABELS[invitation.roleKey],
    };
  },
});

export const viewer = query({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({
      status: v.literal("ready"),
      accountStatus: v.union(v.literal("incomplete"), v.literal("active")),
      login: v.union(v.string(), v.null()),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    const login = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId: access.user._id,
    });
    return { status: "ready" as const, accountStatus: access.user.status, login };
  },
});
