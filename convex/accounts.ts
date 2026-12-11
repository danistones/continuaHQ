import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { getAuthUserId } from "@convex-dev/auth/server";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { ensureCatalog } from "./lib/catalog";
import { roleKey } from "./lib/roles";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const current = query({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({
      status: v.union(v.literal("incomplete"), v.literal("active")),
      email: v.string(),
      displayName: v.string(),
      login: v.union(v.string(), v.null()),
      roleKey: v.union(roleKey, v.null()),
      permissions: v.array(v.string()),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    const login = await ctx.runQuery(components.authUsername.public.getUsername, {
      userId: access.user._id,
    });
    return {
      status: access.user.status,
      email: access.user.email,
      displayName: access.user.displayName,
      login,
      roleKey: access.roleKey,
      permissions: access.permissions,
    };
  },
});

export const completeStudentSignup = mutation({
  args: {
    email: v.string(),
    displayName: v.string(),
  },
  returns: v.union(
    v.object({ status: v.literal("active") }),
    v.object({
      status: v.literal("error"),
      message: v.string(),
    }),
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("permission-denied") }),
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { status: "unauthenticated" as const };
    const user = await ctx.db.get("users", userId);
    if (!user) return { status: "unauthenticated" as const };

    const email = normalizeEmail(args.email);
    const displayName = args.displayName.trim();
    if (!EMAIL.test(email) || displayName.length < 1) {
      return { status: "error" as const, message: "Enter your name and a valid email address." };
    }

    const login = await ctx.runQuery(components.authUsername.public.getUsername, { userId });
    if (!login || normalizeEmail(login) !== email) {
      return { status: "error" as const, message: "Use the same email you signed up with." };
    }

    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const active = memberships.find((row) => row.status === "active");
    if (active && active.roleKey !== "student") {
      return { status: "permission-denied" as const };
    }

    const taken = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();
    if (taken.some((row) => row._id !== userId && row.email === email)) {
      return { status: "error" as const, message: "An account already uses this email." };
    }

    await ensureCatalog(ctx);
    await ctx.db.patch("users", userId, {
      email,
      displayName,
      status: "active",
    });

    if (!active) {
      await ctx.db.insert("memberships", {
        userId,
        roleKey: "student",
        status: "active",
        createdAt: Date.now(),
      });
    }

    const profile = await ctx.db
      .query("studentProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!profile) {
      await ctx.db.insert("studentProfiles", {
        userId,
        legalName: displayName,
        email,
        studentIdentifier: "",
        institutionSlug: "harbor-college",
        synthetic: true,
      });
    } else {
      await ctx.db.patch("studentProfiles", profile._id, { legalName: displayName, email });
    }

    await recordAudit(ctx, "account.studentCompleted", userId, userId);
    return { status: "active" as const };
  },
});

export const staffHome = query({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("permission-denied") }),
    v.object({
      status: v.literal("ready"),
      roleKey,
      permissions: v.array(v.string()),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    if (access.user.status !== "active") return { status: "incomplete" as const };
    const check = await requirePermission(ctx, "staff.access");
    if (!check.ok) {
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      return { status: "permission-denied" as const };
    }
    const ready = await loadAccess(ctx);
    if (ready.status !== "ready" || !ready.roleKey) return { status: "permission-denied" as const };
    return { status: "ready" as const, roleKey: ready.roleKey, permissions: ready.permissions };
  },
});

export const ownerHome = query({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("permission-denied") }),
    v.object({ status: v.literal("ready") }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "owner.dashboard");
    if (check.ok) return { status: "ready" as const };
    if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
    if (check.reason === "incomplete") return { status: "incomplete" as const };
    return { status: "permission-denied" as const };
  },
});
