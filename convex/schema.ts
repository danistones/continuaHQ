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

  applicationPrograms: defineTable({
    key: v.string(),
    institutionName: v.string(),
    institutionSlug: v.string(),
    programName: v.string(),
    programVersion: v.string(),
    cycleKey: v.string(),
    cycleLabel: v.string(),
    timezone: v.string(),
    opensAt: v.union(v.number(), v.null()),
    closesAt: v.union(v.number(), v.null()),
    incompleteMode: v.union(v.literal("block"), v.literal("warn")),
    filenameTemplate: v.string(),
    filenameCase: v.union(v.literal("preserve"), v.literal("upper"), v.literal("lower")),
    bundleKind: v.union(v.literal("zip"), v.literal("separate")),
    tracks: v.array(
      v.object({
        key: v.string(),
        label: v.string(),
        description: v.string(),
      }),
    ),
    checklist: v.array(
      v.object({
        key: v.string(),
        label: v.string(),
        kind: v.union(v.literal("document"), v.literal("attestation"), v.literal("field")),
        required: v.boolean(),
        severity: v.union(v.literal("block"), v.literal("warn")),
        tracks: v.union(v.array(v.string()), v.null()),
        documentKind: v.optional(v.string()),
        fieldKey: v.optional(v.string()),
      }),
    ),
    synthetic: v.boolean(),
    published: v.boolean(),
  }).index("by_key", ["key"]),

  applications: defineTable({
    studentUserId: v.id("users"),
    programId: v.id("applicationPrograms"),
    programKey: v.string(),
    trackKey: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("submitted"),
      v.literal("correction_requested"),
      v.literal("correction_submitted"),
    ),
    attested: v.boolean(),
    collegeStudentId: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
    submittedAt: v.optional(v.number()),
    receiptId: v.optional(v.string()),
    snapshot: v.optional(v.string()),
  })
    .index("by_student", ["studentUserId"])
    .index("by_student_program", ["studentUserId", "programId"]),

  applicationDocuments: defineTable({
    applicationId: v.id("applications"),
    studentUserId: v.id("users"),
    kind: v.string(),
    originalName: v.string(),
    mimeType: v.string(),
    size: v.number(),
    contentHash: v.string(),
    content: v.string(),
    uploadedAt: v.number(),
  }).index("by_application", ["applicationId"]),

  applicationEvents: defineTable({
    applicationId: v.id("applications"),
    studentUserId: v.id("users"),
    kind: v.string(),
    message: v.string(),
    createdAt: v.number(),
  }).index("by_application", ["applicationId"]),

  correctionRequests: defineTable({
    applicationId: v.id("applications"),
    studentUserId: v.id("users"),
    message: v.string(),
    requestedKind: v.string(),
    status: v.union(v.literal("open"), v.literal("responded")),
    createdAt: v.number(),
    respondedAt: v.optional(v.number()),
  }).index("by_application", ["applicationId"]),

  studentNotices: defineTable({
    studentUserId: v.id("users"),
    applicationId: v.optional(v.id("applications")),
    dedupeKey: v.string(),
    title: v.string(),
    body: v.string(),
    read: v.boolean(),
    channel: v.literal("in-app"),
    externalSent: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_student", ["studentUserId"])
    .index("by_student_dedupe", ["studentUserId", "dedupeKey"]),

  applicationAssistantNotes: defineTable({
    applicationId: v.id("applications"),
    studentUserId: v.id("users"),
    summary: v.string(),
    gaps: v.array(v.string()),
    simulated: v.boolean(),
    modelCalled: v.boolean(),
    createdAt: v.number(),
  }).index("by_application", ["applicationId"]),
});
