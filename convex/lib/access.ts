import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { RoleKey } from "./roles";

type Ctx = QueryCtx | MutationCtx;

export type Access =
  | { status: "unauthenticated" }
  | {
      status: "ready";
      user: Doc<"users">;
      membership: Doc<"memberships"> | null;
      roleKey: RoleKey | null;
      permissions: string[];
    };

export async function loadAccess(ctx: Ctx): Promise<Access> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) return { status: "unauthenticated" };
  const user = await ctx.db.get("users", userId);
  if (!user) return { status: "unauthenticated" };

  const memberships = await ctx.db
    .query("memberships")
    .withIndex("by_user", (q) => q.eq("userId", user._id))
    .collect();
  const membership = memberships.find((row) => row.status === "active") ?? null;
  const permissions: string[] = [];
  if (membership) {
    const grants = await ctx.db
      .query("rolePermissions")
      .withIndex("by_role", (q) => q.eq("roleKey", membership.roleKey))
      .collect();
    for (const grant of grants) permissions.push(grant.permissionKey);
  }

  return {
    status: "ready",
    user,
    membership,
    roleKey: membership?.roleKey ?? null,
    permissions,
  };
}

export async function hasPermission(ctx: Ctx, permissionKey: string): Promise<boolean> {
  const access = await loadAccess(ctx);
  if (access.status !== "ready") return false;
  if (access.user.status !== "active") return false;
  return access.permissions.includes(permissionKey);
}

/**
 * Server check later modules call. A missing grant is permission denied.
 * Staff roles currently hold every staff permission, so a later restriction
 * removes grants instead of changing callers.
 */
export async function requirePermission(
  ctx: Ctx,
  permissionKey: string,
): Promise<
  | { ok: true; userId: Id<"users">; roleKey: RoleKey }
  | { ok: false; reason: "unauthenticated" | "incomplete" | "permission-denied" }
> {
  const access = await loadAccess(ctx);
  if (access.status !== "ready") return { ok: false, reason: "unauthenticated" };
  if (access.user.status !== "active" || !access.membership || !access.roleKey) {
    return { ok: false, reason: "incomplete" };
  }
  if (!access.permissions.includes(permissionKey)) {
    return { ok: false, reason: "permission-denied" };
  }
  return { ok: true, userId: access.user._id, roleKey: access.roleKey };
}

export async function recordAudit(
  ctx: MutationCtx,
  action: string,
  target: string,
  actorUserId?: Id<"users">,
): Promise<void> {
  await ctx.db.insert("auditEvents", {
    actorUserId,
    action,
    target,
    createdAt: Date.now(),
  });
}
