import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { ensureCatalog } from "./catalog";
import { loadAccess, type Access } from "./access";
import { isStaffRole, type RoleKey } from "./roles";

export const MESSAGE_BODY_MAX = 4000;
export const MESSAGE_SUBJECT_MAX = 160;

export const SYNTHETIC_TRACKS: Record<string, Array<{ key: string; label: string }>> = {
  "harbor-college": [
    { key: "ADN", label: "ADN" },
    { key: "LVN-ADN", label: "LVN-ADN" },
  ],
  "cedar-ridge": [
    { key: "VN", label: "VN" },
    { key: "ADN-TRANSFER", label: "ADN transfer" },
  ],
};

export function normalizeTrack(trackKey: string | undefined | null): string | null {
  const value = trackKey?.trim() ?? "";
  return value.length === 0 ? null : value;
}

export function validateBody(body: string): string | null {
  const value = body.trim();
  if (value.length < 1) return "Enter a message before sending.";
  if (value.length > MESSAGE_BODY_MAX) return "Keep the message under 4000 characters.";
  return null;
}

export function validateSubject(subject: string): string | null {
  const value = subject.trim();
  if (value.length < 1) return "Enter a subject for this question.";
  if (value.length > MESSAGE_SUBJECT_MAX) return "Keep the subject under 160 characters.";
  return null;
}

export function trackDisplay(trackKey: string | undefined | null): { missing: boolean; label: string } {
  const value = normalizeTrack(trackKey);
  if (!value) return { missing: true, label: "Track label missing" };
  return { missing: false, label: value };
}

export async function ensureMessengerCatalog(ctx: MutationCtx): Promise<void> {
  await ensureCatalog(ctx);

  const cedar = await ctx.db
    .query("institutions")
    .withIndex("by_slug", (q) => q.eq("slug", "cedar-ridge"))
    .unique();
  if (!cedar) {
    await ctx.db.insert("institutions", {
      name: "Cedar Ridge College",
      slug: "cedar-ridge",
      synthetic: true,
    });
  }

  const institutions = await ctx.db.query("institutions").collect();
  for (const institution of institutions) {
    const inbox = await ctx.db
      .query("programInboxes")
      .withIndex("by_institution", (q) => q.eq("institutionId", institution._id))
      .unique();
    if (!inbox) {
      await ctx.db.insert("programInboxes", {
        institutionId: institution._id,
        emailAliasesEnabled: false,
        createdAt: Date.now(),
      });
    } else if (inbox.emailAliasesEnabled) {
      await ctx.db.patch("programInboxes", inbox._id, { emailAliasesEnabled: false });
    }

    const tracks = SYNTHETIC_TRACKS[institution.slug] ?? [{ key: "ADN", label: "ADN" }];
    for (const track of tracks) {
      const existing = await ctx.db
        .query("programTracks")
        .withIndex("by_institution_key", (q) =>
          q.eq("institutionId", institution._id).eq("key", track.key),
        )
        .unique();
      if (!existing) {
        await ctx.db.insert("programTracks", {
          institutionId: institution._id,
          key: track.key,
          label: track.label,
        });
      }
    }
  }
}

export async function inboxForInstitution(
  ctx: QueryCtx | MutationCtx,
  institutionId: Id<"institutions">,
): Promise<Doc<"programInboxes"> | null> {
  return await ctx.db
    .query("programInboxes")
    .withIndex("by_institution", (q) => q.eq("institutionId", institutionId))
    .unique();
}

export async function trackAllowed(
  ctx: QueryCtx | MutationCtx,
  institutionId: Id<"institutions">,
  trackKey: string,
): Promise<boolean> {
  const track = await ctx.db
    .query("programTracks")
    .withIndex("by_institution_key", (q) => q.eq("institutionId", institutionId).eq("key", trackKey))
    .unique();
  return track !== null;
}

export type MessengerActor =
  | { ok: false; reason: "unauthenticated" | "incomplete" | "permission-denied" }
  | {
      ok: true;
      user: Doc<"users">;
      roleKey: RoleKey;
      permissions: string[];
      institutionId: Id<"institutions"> | null;
      audience: "student" | "staff" | "counselor";
    };

export async function loadMessengerActor(
  ctx: QueryCtx | MutationCtx,
  permissionKey: "messages.read" | "messages.write",
): Promise<MessengerActor> {
  const access: Access = await loadAccess(ctx);
  if (access.status !== "ready") return { ok: false, reason: "unauthenticated" };
  if (access.user.status !== "active" || !access.membership || !access.roleKey) {
    return { ok: false, reason: "incomplete" };
  }
  if (!access.permissions.includes(permissionKey)) {
    return { ok: false, reason: "permission-denied" };
  }
  if (access.roleKey === "founder") {
    return { ok: false, reason: "permission-denied" };
  }
  if (access.roleKey === "student") {
    return {
      ok: true,
      user: access.user,
      roleKey: access.roleKey,
      permissions: access.permissions,
      institutionId: null,
      audience: "student",
    };
  }
  if (!isStaffRole(access.roleKey) || !access.membership.institutionId) {
    return { ok: false, reason: "permission-denied" };
  }
  return {
    ok: true,
    user: access.user,
    roleKey: access.roleKey,
    permissions: access.permissions,
    institutionId: access.membership.institutionId,
    audience: access.roleKey === "counselor" ? "counselor" : "staff",
  };
}

export function messageVisibleToStudent(message: Doc<"programMessages">): boolean {
  return message.status === "sent";
}
