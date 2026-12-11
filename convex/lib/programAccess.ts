import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { loadAccess, requirePermission, type Access } from "./access";
import { isStaffRole } from "./roles";

type Ctx = QueryCtx | MutationCtx;

export type ProgramPermission = "policies.read" | "policies.write" | "programs.write";

export async function requireProgramPermission(
  ctx: Ctx,
  permission: ProgramPermission,
): Promise<
  | {
      ok: true;
      userId: Id<"users">;
      roleKey: NonNullable<Extract<Access, { status: "ready" }>["roleKey"]>;
      institutionId: Id<"institutions"> | null;
      platformWide: boolean;
    }
  | { ok: false; reason: "unauthenticated" | "incomplete" | "permission-denied" }
> {
  const check = await requirePermission(ctx, permission);
  if (!check.ok) return check;
  const founder = check.roleKey === "founder";
  if (!founder && !isStaffRole(check.roleKey)) {
    return { ok: false, reason: "permission-denied" };
  }
  const access = await loadAccess(ctx);
  if (access.status !== "ready") return { ok: false, reason: "unauthenticated" };
  return {
    ok: true,
    userId: check.userId,
    roleKey: check.roleKey,
    institutionId: access.membership?.institutionId ?? null,
    platformWide: founder,
  };
}

export function canAccessInstitution(
  actor: { institutionId: Id<"institutions"> | null; platformWide: boolean },
  institutionId: Id<"institutions">,
): boolean {
  if (actor.platformWide) return true;
  return actor.institutionId === institutionId;
}
