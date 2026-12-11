import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { roleKey } from "./lib/roles";

const accountStatus = v.union(v.literal("incomplete"), v.literal("active"));

export default defineSchema({
  users: defineTable({
    email: v.string(),
    displayName: v.string(),
    status: accountStatus,
    createdAt: v.number(),
  }).index("by_email", ["email"]),

  roles: defineTable({
    key: roleKey,
    label: v.string(),
    audience: v.union(v.literal("student"), v.literal("staff"), v.literal("platform")),
    invitationOnly: v.boolean(),
  }).index("by_key", ["key"]),

  permissions: defineTable({
    key: v.string(),
    label: v.string(),
    area: v.string(),
  }).index("by_key", ["key"]),

  rolePermissions: defineTable({
    roleKey,
    permissionKey: v.string(),
  })
    .index("by_role", ["roleKey"])
    .index("by_role_permission", ["roleKey", "permissionKey"]),

  institutions: defineTable({
    name: v.string(),
    slug: v.string(),
    synthetic: v.boolean(),
  }).index("by_slug", ["slug"]),

  memberships: defineTable({
    userId: v.id("users"),
    roleKey,
    institutionId: v.optional(v.id("institutions")),
    status: v.union(v.literal("active"), v.literal("revoked")),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_institution", ["institutionId"]),

  invitations: defineTable({
    email: v.string(),
    roleKey,
    institutionId: v.optional(v.id("institutions")),
    tokenHash: v.string(),
    expiresAt: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("revoked"),
      v.literal("expired"),
    ),
    createdBy: v.id("users"),
    acceptedBy: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_token", ["tokenHash"])
    .index("by_email", ["email"])
    .index("by_status", ["status"]),

  auditEvents: defineTable({
    actorUserId: v.optional(v.id("users")),
    action: v.string(),
    target: v.string(),
    createdAt: v.number(),
  }).index("by_actor", ["actorUserId"]),

  programTracks: defineTable({
    institutionId: v.id("institutions"),
    key: v.string(),
    label: v.string(),
  })
    .index("by_institution", ["institutionId"])
    .index("by_institution_key", ["institutionId", "key"]),

  programInboxes: defineTable({
    institutionId: v.id("institutions"),
    emailAliasesEnabled: v.boolean(),
    createdAt: v.number(),
  }).index("by_institution", ["institutionId"]),

  messageThreads: defineTable({
    inboxId: v.id("programInboxes"),
    institutionId: v.id("institutions"),
    studentUserId: v.id("users"),
    trackKey: v.string(),
    subject: v.string(),
    queue: v.union(v.literal("program"), v.literal("counselor"), v.literal("admissions")),
    status: v.union(v.literal("open"), v.literal("referred"), v.literal("waiting")),
    referralTag: v.optional(v.string()),
    referralNote: v.optional(v.string()),
    referredBy: v.optional(v.id("users")),
    explicitShare: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_inbox", ["inboxId"])
    .index("by_student", ["studentUserId"])
    .index("by_institution", ["institutionId"]),

  programMessages: defineTable({
    threadId: v.id("messageThreads"),
    institutionId: v.id("institutions"),
    trackKey: v.string(),
    authorUserId: v.optional(v.id("users")),
    authorKind: v.union(
      v.literal("student"),
      v.literal("staff"),
      v.literal("counselor"),
      v.literal("agent"),
    ),
    authorName: v.string(),
    body: v.string(),
    status: v.union(v.literal("sent"), v.literal("pending_approval"), v.literal("rejected")),
    createdAt: v.number(),
    approvedBy: v.optional(v.id("users")),
    approvedAt: v.optional(v.number()),
  }).index("by_thread", ["threadId"]),
});
