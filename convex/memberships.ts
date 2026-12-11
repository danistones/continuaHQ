import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { PERMISSIONS } from "./lib/permissions";
import { isStaffRole, ROLE_LABELS, roleKey, STAFF_ROLES, type RoleKey } from "./lib/roles";

const denied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

const memberRow = v.object({
  id: v.id("memberships"),
  userId: v.id("users"),
  displayName: v.string(),
  email: v.string(),
  roleKey,
  roleLabel: v.string(),
  institutionId: v.union(v.id("institutions"), v.null()),
  institutionName: v.union(v.string(), v.null()),
  status: v.union(v.literal("active"), v.literal("revoked")),
  createdAt: v.number(),
  isSelf: v.boolean(),
});

/**
 * Which memberships the caller may see. The founder sees every membership.
 * Staff see memberships at their own institution, plus platform memberships
 * that carry no institution. Students and other roles see nothing here.
 */
async function visibleMemberships(
  ctx: QueryCtx,
  caller: { roleKey: RoleKey; institutionId?: Id<"institutions"> },
): Promise<Doc<"memberships">[]> {
  const all = await ctx.db.query("memberships").collect();
  if (caller.roleKey === "founder") return all;
  if (!isStaffRole(caller.roleKey)) return [];
  return all.filter(
    (row) => row.institutionId === undefined || row.institutionId === caller.institutionId,
  );
}

async function describeMembership(
  ctx: QueryCtx,
  row: Doc<"memberships">,
  selfId: Id<"users">,
) {
  const user = await ctx.db.get("users", row.userId);
  const institution = row.institutionId ? await ctx.db.get("institutions", row.institutionId) : null;
  return {
    id: row._id,
    userId: row.userId,
    displayName: user?.displayName || "Name not set",
    email: user?.email || "Email not set",
    roleKey: row.roleKey,
    roleLabel: ROLE_LABELS[row.roleKey],
    institutionId: row.institutionId ?? null,
    institutionName: institution?.name ?? null,
    status: row.status,
    createdAt: row.createdAt,
    isSelf: row.userId === selfId,
  };
}

/** Staff and founder memberships the caller may administer. */
export const list = query({
  args: {},
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      viewerRole: roleKey,
      members: v.array(memberRow),
      assignableRoles: v.array(v.object({ key: roleKey, label: v.string() })),
    }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "memberships.manage");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const access = await loadAccess(ctx);
    if (access.status !== "ready" || !access.membership) {
      return { status: "permission-denied" as const };
    }
    const rows = await visibleMemberships(ctx, {
      roleKey: check.roleKey,
      institutionId: access.membership.institutionId,
    });
    const staffRows = rows
      .filter((row) => row.roleKey !== "student")
      .sort((a, b) => a.createdAt - b.createdAt);
    const members = [];
    for (const row of staffRows) members.push(await describeMembership(ctx, row, check.userId));
    return {
      status: "ready" as const,
      viewerRole: check.roleKey,
      members,
      assignableRoles: STAFF_ROLES.map((key) => ({ key, label: ROLE_LABELS[key] })),
    };
  },
});

type ManageFailure =
  | { status: "unauthenticated" }
  | { status: "incomplete" }
  | { status: "permission-denied"; message: string }
  | { status: "error"; message: string };

async function loadManageable(
  ctx: QueryCtx | MutationCtx,
  membershipId: Id<"memberships">,
): Promise<
  | { ok: true; actorId: Id<"users">; actorRole: RoleKey; target: Doc<"memberships"> }
  | { ok: false; failure: ManageFailure }
> {
  const check = await requirePermission(ctx, "memberships.manage");
  if (!check.ok) {
    if (check.reason === "unauthenticated") return { ok: false, failure: { status: "unauthenticated" } };
    if (check.reason === "incomplete") return { ok: false, failure: { status: "incomplete" } };
    return {
      ok: false,
      failure: { status: "permission-denied", message: "This account cannot manage memberships." },
    };
  }
  const access = await loadAccess(ctx);
  const target = await ctx.db.get("memberships", membershipId);
  if (!target || access.status !== "ready" || !access.membership) {
    return { ok: false, failure: { status: "error", message: "That membership is not available." } };
  }
  const visible = await visibleMemberships(ctx, {
    roleKey: check.roleKey,
    institutionId: access.membership.institutionId,
  });
  if (!visible.some((row) => row._id === target._id)) {
    return {
      ok: false,
      failure: { status: "permission-denied", message: "That membership belongs to another institution." },
    };
  }
  if (target.roleKey === "founder" && check.roleKey !== "founder") {
    return {
      ok: false,
      failure: { status: "permission-denied", message: "Only the founder can change a founder membership." },
    };
  }
  if (target.roleKey === "student") {
    return {
      ok: false,
      failure: { status: "error", message: "Student memberships are not managed here." },
    };
  }
  return { ok: true, actorId: check.userId, actorRole: check.roleKey, target };
}

/** Move a staff membership to another staff role. Permission grants follow the new role. */
export const changeRole = mutation({
  args: { membershipId: v.id("memberships"), role: roleKey },
  returns: v.union(
    denied,
    v.object({ status: v.literal("permission-denied"), message: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("changed"), roleKey }),
  ),
  handler: async (ctx, args) => {
    const loaded = await loadManageable(ctx, args.membershipId);
    if (!loaded.ok) {
      return loaded.failure;
    }
    const { target, actorId } = loaded;
    if (!isStaffRole(args.role)) {
      return { status: "error" as const, message: "Choose a staff role: counselor, program director, program coordinator, or program admin." };
    }
    if (target.status !== "active") {
      return { status: "error" as const, message: "Restore this membership before changing its role." };
    }
    if (target.roleKey === "founder") {
      return { status: "error" as const, message: "The founder role cannot be changed here." };
    }
    if (target.roleKey === args.role) {
      return { status: "error" as const, message: "This membership already has that role." };
    }
    await ctx.db.patch("memberships", target._id, { roleKey: args.role });
    await recordAudit(ctx, "membership.roleChanged", `${target.userId}:${target.roleKey}->${args.role}`, actorId);
    return { status: "changed" as const, roleKey: args.role };
  },
});

async function otherActiveManagers(
  ctx: QueryCtx | MutationCtx,
  target: Doc<"memberships">,
): Promise<number> {
  const rows = await ctx.db.query("memberships").collect();
  return rows.filter(
    (row) =>
      row._id !== target._id &&
      row.status === "active" &&
      row.roleKey !== "student" &&
      (row.institutionId === target.institutionId || row.roleKey === "founder"),
  ).length;
}

/** Remove staff access. The membership stays on record with status revoked. */
export const revoke = mutation({
  args: { membershipId: v.id("memberships") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("permission-denied"), message: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("revoked") }),
  ),
  handler: async (ctx, args) => {
    const loaded = await loadManageable(ctx, args.membershipId);
    if (!loaded.ok) {
      return loaded.failure;
    }
    const { target, actorId } = loaded;
    if (target.status !== "active") {
      return { status: "error" as const, message: "This membership is already revoked." };
    }
    if (target.userId === actorId) {
      return { status: "error" as const, message: "You cannot revoke your own membership." };
    }
    if (target.roleKey === "founder") {
      return { status: "error" as const, message: "The founder membership cannot be revoked here." };
    }
    if ((await otherActiveManagers(ctx, target)) === 0) {
      return { status: "error" as const, message: "At least one active staff membership must remain." };
    }
    await ctx.db.patch("memberships", target._id, { status: "revoked" });
    await recordAudit(ctx, "membership.revoked", target.userId, actorId);
    return { status: "revoked" as const };
  },
});

/** Give a revoked staff membership its access back. */
export const restore = mutation({
  args: { membershipId: v.id("memberships") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("permission-denied"), message: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("restored") }),
  ),
  handler: async (ctx, args) => {
    const loaded = await loadManageable(ctx, args.membershipId);
    if (!loaded.ok) {
      return loaded.failure;
    }
    const { target, actorId } = loaded;
    if (target.status !== "revoked") {
      return { status: "error" as const, message: "This membership is already active." };
    }
    const others = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", target.userId))
      .collect();
    if (others.some((row) => row.status === "active")) {
      return { status: "error" as const, message: "This account already has an active membership." };
    }
    await ctx.db.patch("memberships", target._id, { status: "active" });
    await recordAudit(ctx, "membership.restored", target.userId, actorId);
    return { status: "restored" as const };
  },
});

const permissionDetail = v.object({
  key: v.string(),
  label: v.string(),
  area: v.string(),
  granted: v.boolean(),
});

/**
 * The signed-in account's role and the permission records behind it.
 * Every permission in the catalog is listed with whether the role holds it,
 * so a later restriction shows up as a grant removed rather than a hidden row.
 */
export const myRole = query({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("empty") }),
    v.object({
      status: v.literal("ready"),
      roleKey,
      roleLabel: v.string(),
      audience: v.union(v.literal("student"), v.literal("staff"), v.literal("platform")),
      institutionName: v.union(v.string(), v.null()),
      membershipStatus: v.union(v.literal("active"), v.literal("revoked")),
      permissions: v.array(permissionDetail),
      canManageMemberships: v.boolean(),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    if (access.user.status !== "active") return { status: "incomplete" as const };
    if (!access.membership || !access.roleKey) return { status: "empty" as const };
    const institution = access.membership.institutionId
      ? await ctx.db.get("institutions", access.membership.institutionId)
      : null;
    const role = access.roleKey;
    return {
      status: "ready" as const,
      roleKey: role,
      roleLabel: ROLE_LABELS[role],
      audience: role === "student" ? ("student" as const) : role === "founder" ? ("platform" as const) : ("staff" as const),
      institutionName: institution?.name ?? null,
      membershipStatus: access.membership.status,
      permissions: PERMISSIONS.map((permission) => ({
        key: permission.key,
        label: permission.label,
        area: permission.area,
        granted: access.permissions.includes(permission.key),
      })),
      canManageMemberships: access.permissions.includes("memberships.manage"),
    };
  },
});
