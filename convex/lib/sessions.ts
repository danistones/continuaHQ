import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { loadAccess } from "./access";

type Ctx = QueryCtx | MutationCtx;

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const CLAIM_TTL_MS = 14 * 24 * 60 * 60 * 1000;
export const CHECKIN_TTL_MS = 30 * 60 * 1000;
export const CHECKIN_OPENS_BEFORE_END_MS = 15 * 60 * 1000;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function readQrToken(raw: string): string {
  const value = raw.trim();
  const prefix = "continua-session:";
  return value.startsWith(prefix) ? value.slice(prefix.length).trim() : value;
}

export async function findUserByEmail(ctx: Ctx, email: string): Promise<Doc<"users"> | null> {
  const rows = await ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", email))
    .collect();
  return rows.find((row) => row.email === email) ?? null;
}

export async function findPersonByEmail(ctx: Ctx, email: string): Promise<Doc<"sessionPeople"> | null> {
  return await ctx.db
    .query("sessionPeople")
    .withIndex("by_email", (q) => q.eq("email", email))
    .unique();
}

export async function staffInstitutionId(
  ctx: Ctx,
): Promise<
  | { ok: true; userId: Id<"users">; institutionId: Id<"institutions"> | null; founder: boolean }
  | { ok: false; reason: "unauthenticated" | "incomplete" | "permission-denied" }
> {
  const access = await loadAccess(ctx);
  if (access.status !== "ready") return { ok: false, reason: "unauthenticated" };
  if (access.user.status !== "active" || !access.membership || !access.roleKey) {
    return { ok: false, reason: "incomplete" };
  }
  if (!access.permissions.includes("sessions.manage")) {
    return { ok: false, reason: "permission-denied" };
  }
  return {
    ok: true,
    userId: access.user._id,
    institutionId: access.membership.institutionId ?? null,
    founder: access.roleKey === "founder",
  };
}

export function canManageSession(
  staff: { institutionId: Id<"institutions"> | null; founder: boolean },
  session: Doc<"infoSessions">,
): boolean {
  if (staff.founder) return true;
  return staff.institutionId !== null && staff.institutionId === session.institutionId;
}
