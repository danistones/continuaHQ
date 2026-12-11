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

  studentProfiles: defineTable({
    userId: v.id("users"),
    preferredName: v.optional(v.string()),
    phone: v.optional(v.string()),
    timezone: v.optional(v.string()),
    reducedMotion: v.boolean(),
    largerText: v.boolean(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  consentReceipts: defineTable({
    userId: v.id("users"),
    purpose: v.string(),
    recipient: v.string(),
    status: v.union(v.literal("granted"), v.literal("revoked")),
    grantedAt: v.number(),
    revokedAt: v.optional(v.number()),
    retentionNote: v.string(),
  }).index("by_user", ["userId"]),

  deletionRequests: defineTable({
    userId: v.id("users"),
    status: v.union(v.literal("pending"), v.literal("cancelled")),
    reason: v.optional(v.string()),
    requestedAt: v.number(),
    cancelledAt: v.optional(v.number()),
    retentionExceptions: v.array(v.string()),
  }).index("by_user", ["userId"]),

  studentTasks: defineTable({
    userId: v.id("users"),
    dedupeKey: v.string(),
    title: v.string(),
    detail: v.string(),
    dueAt: v.union(v.number(), v.null()),
    status: v.union(v.literal("open"), v.literal("done"), v.literal("dismissed")),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_dedupe", ["userId", "dedupeKey"]),

  notificationPreferences: defineTable({
    userId: v.id("users"),
    inAppTasks: v.boolean(),
    inAppDeadlines: v.boolean(),
    inAppPolicyChanges: v.boolean(),
    emailTasks: v.boolean(),
    emailDeadlines: v.boolean(),
  }).index("by_user", ["userId"]),

  catalogPrograms: defineTable({
    slug: v.string(),
    name: v.string(),
    institutionName: v.string(),
    track: v.string(),
    published: v.boolean(),
    cycleLabel: v.optional(v.string()),
    synthetic: v.boolean(),
  }).index("by_slug", ["slug"]),

  savedPrograms: defineTable({
    userId: v.id("users"),
    programSlug: v.string(),
    savedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_program", ["userId", "programSlug"]),

  studentCourses: defineTable({
    userId: v.id("users"),
    institutionName: v.string(),
    code: v.string(),
    title: v.string(),
    units: v.union(v.number(), v.null()),
    grade: v.union(v.string(), v.null()),
    term: v.union(v.string(), v.null()),
    provenance: v.union(
      v.literal("self_reported"),
      v.literal("transcript_parsed"),
      v.literal("student_confirmed"),
      v.literal("staff_verified"),
    ),
    correctionPending: v.boolean(),
  }).index("by_user", ["userId"]),

  courseCorrections: defineTable({
    userId: v.id("users"),
    courseId: v.id("studentCourses"),
    field: v.string(),
    previousValue: v.string(),
    nextValue: v.string(),
    reason: v.string(),
    applied: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_course", ["courseId"]),

  requirementSnapshots: defineTable({
    userId: v.id("users"),
    programSlug: v.string(),
    cycleLabel: v.union(v.string(), v.null()),
    requirementKey: v.string(),
    label: v.string(),
    status: v.union(
      v.literal("met"),
      v.literal("unmet"),
      v.literal("unknown"),
      v.literal("needs_review"),
    ),
    reason: v.string(),
  }).index("by_user", ["userId"]),

  readinessSnapshots: defineTable({
    userId: v.id("users"),
    programSlug: v.string(),
    cycleLabel: v.union(v.string(), v.null()),
    advisingReadiness: v.union(v.number(), v.null()),
    admissionEligibility: v.union(
      v.literal("meets_published_requirements"),
      v.literal("does_not_meet"),
      v.literal("unknown"),
      v.literal("needs_review"),
    ),
    selectionNote: v.union(v.string(), v.null()),
    points: v.union(v.number(), v.null()),
    criteria: v.array(
      v.object({
        key: v.string(),
        label: v.string(),
        points: v.union(v.number(), v.null()),
        reason: v.string(),
      }),
    ),
  }).index("by_user", ["userId"]),
});
