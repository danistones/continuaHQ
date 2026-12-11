import type { MutationCtx } from "../_generated/server";
import { PERMISSIONS, permissionsForRole } from "./permissions";
import { ROLE_LABELS, type RoleKey } from "./roles";

const ROLE_KEYS = Object.keys(ROLE_LABELS) as RoleKey[];

export async function ensureCatalog(ctx: MutationCtx): Promise<void> {
  for (const permission of PERMISSIONS) {
    const existing = await ctx.db
      .query("permissions")
      .withIndex("by_key", (q) => q.eq("key", permission.key))
      .unique();
    if (!existing) {
      await ctx.db.insert("permissions", permission);
    }
  }

  for (const key of ROLE_KEYS) {
    const existing = await ctx.db
      .query("roles")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!existing) {
      await ctx.db.insert("roles", {
        key,
        label: ROLE_LABELS[key],
        audience: key === "student" ? "student" : key === "founder" ? "platform" : "staff",
        invitationOnly: key !== "student",
      });
    }

    for (const permissionKey of permissionsForRole(key)) {
      const grant = await ctx.db
        .query("rolePermissions")
        .withIndex("by_role_permission", (q) =>
          q.eq("roleKey", key).eq("permissionKey", permissionKey),
        )
        .unique();
      if (!grant) {
        await ctx.db.insert("rolePermissions", { roleKey: key, permissionKey });
      }
    }
  }

  const harbor = await ctx.db
    .query("institutions")
    .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
    .unique();
  if (!harbor) {
    await ctx.db.insert("institutions", {
      name: "Harbor College",
      slug: "harbor-college",
      synthetic: true,
    });
  }
}
