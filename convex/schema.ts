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

  infoSessions: defineTable({
    institutionId: v.id("institutions"),
    title: v.string(),
    programLabel: v.string(),
    startsAt: v.number(),
    endsAt: v.number(),
    location: v.string(),
    format: v.union(v.literal("in_person"), v.literal("online"), v.literal("hybrid")),
    capacity: v.optional(v.number()),
    status: v.union(v.literal("draft"), v.literal("published"), v.literal("cancelled")),
    checkInOpen: v.boolean(),
    checkInTokenHash: v.optional(v.string()),
    checkInExpiresAt: v.optional(v.number()),
    synthetic: v.boolean(),
    createdBy: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_institution", ["institutionId"])
    .index("by_status", ["status"])
    .index("by_checkin_token", ["checkInTokenHash"]),

  sessionPeople: defineTable({
    email: v.string(),
    displayName: v.string(),
    userId: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_user", ["userId"]),

  sessionRegistrations: defineTable({
    sessionId: v.id("infoSessions"),
    personId: v.id("sessionPeople"),
    userId: v.optional(v.id("users")),
    email: v.string(),
    displayName: v.string(),
    status: v.union(v.literal("registered"), v.literal("cancelled")),
    attendance: v.union(v.literal("unknown"), v.literal("present"), v.literal("absent")),
    attendanceMarkedAt: v.optional(v.number()),
    attendanceMethod: v.optional(v.union(v.literal("qr"), v.literal("staff"))),
    claimStatus: v.union(v.literal("unclaimed"), v.literal("claimed"), v.literal("account")),
    createdAt: v.number(),
  })
    .index("by_session", ["sessionId"])
    .index("by_person", ["personId"])
    .index("by_user", ["userId"])
    .index("by_session_person", ["sessionId", "personId"]),

  sessionClaimTokens: defineTable({
    registrationId: v.id("sessionRegistrations"),
    personId: v.id("sessionPeople"),
    tokenHash: v.string(),
    expiresAt: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("claimed"),
      v.literal("expired"),
      v.literal("revoked"),
    ),
    createdAt: v.number(),
    claimedBy: v.optional(v.id("users")),
    claimedAt: v.optional(v.number()),
  })
    .index("by_token", ["tokenHash"])
    .index("by_registration", ["registrationId"])
    .index("by_person", ["personId"]),

  sessionAttendanceUses: defineTable({
    sessionId: v.id("infoSessions"),
    registrationId: v.id("sessionRegistrations"),
    tokenHash: v.string(),
    usedAt: v.number(),
  }).index("by_registration_token", ["registrationId", "tokenHash"]),

  sessionAttendanceCorrections: defineTable({
    registrationId: v.id("sessionRegistrations"),
    sessionId: v.id("infoSessions"),
    actorUserId: v.id("users"),
    previous: v.union(v.literal("unknown"), v.literal("present"), v.literal("absent")),
    next: v.union(v.literal("unknown"), v.literal("present"), v.literal("absent")),
    note: v.string(),
    createdAt: v.number(),
  }).index("by_session", ["sessionId"]),
});
