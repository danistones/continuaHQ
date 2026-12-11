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

  programOfferings: defineTable({
    institutionSlug: v.string(),
    institutionName: v.string(),
    programKey: v.string(),
    programName: v.string(),
    trackKey: v.string(),
    trackLabel: v.string(),
    cycleKey: v.string(),
    cycleLabel: v.string(),
    opensOn: v.union(v.string(), v.null()),
    closesOn: v.union(v.string(), v.null()),
    timeZone: v.string(),
    synthetic: v.boolean(),
  }).index("by_cycle", ["institutionSlug", "programKey", "trackKey", "cycleKey"]),

  counselorOptions: defineTable({
    label: v.string(),
    institutionName: v.string(),
    synthetic: v.boolean(),
  }),

  onboardingProgress: defineTable({
    userId: v.id("users"),
    currentStep: v.string(),
    privacyAcknowledged: v.boolean(),
    privacyAcknowledgedAt: v.optional(v.number()),
    steps: v.array(
      v.object({
        key: v.string(),
        status: v.union(v.literal("pending"), v.literal("skipped"), v.literal("complete")),
      }),
    ),
    finishedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  studentTargets: defineTable({
    userId: v.id("users"),
    institutionSlug: v.string(),
    institutionName: v.string(),
    programKey: v.string(),
    programName: v.string(),
    trackKey: v.string(),
    trackLabel: v.string(),
    cycleKey: v.string(),
    cycleLabel: v.string(),
    opensOn: v.union(v.string(), v.null()),
    closesOn: v.union(v.string(), v.null()),
    timeZone: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  studentCourses: defineTable({
    userId: v.id("users"),
    institutionName: v.string(),
    courseCode: v.string(),
    title: v.string(),
    units: v.union(v.number(), v.null()),
    grade: v.string(),
    term: v.string(),
    status: v.string(),
    attemptKind: v.union(
      v.literal("first"),
      v.literal("repeat"),
      v.literal("forgiven"),
      v.literal("withdrawal"),
    ),
    provenance: v.union(
      v.literal("self_reported"),
      v.literal("transcript_parsed_confirmed"),
      v.literal("staff_verified"),
    ),
    officialKind: v.union(v.literal("unofficial"), v.literal("official")),
    sourceDocumentId: v.optional(v.id("studentDocuments")),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  courseCorrections: defineTable({
    userId: v.id("users"),
    courseId: v.id("studentCourses"),
    field: v.string(),
    previousValue: v.string(),
    nextValue: v.string(),
    reason: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  examScores: defineTable({
    userId: v.id("users"),
    examName: v.string(),
    score: v.union(v.number(), v.null()),
    takenOn: v.union(v.string(), v.null()),
    status: v.union(v.literal("taken"), v.literal("scheduled"), v.literal("unknown")),
    attemptNumber: v.number(),
    provenance: v.union(
      v.literal("self_reported"),
      v.literal("transcript_parsed_confirmed"),
      v.literal("staff_verified"),
    ),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  studentDocuments: defineTable({
    userId: v.id("users"),
    kind: v.union(v.literal("transcript"), v.literal("exam_report"), v.literal("other")),
    officialKind: v.union(v.literal("unofficial"), v.literal("official")),
    institutionName: v.string(),
    fileName: v.string(),
    contentType: v.string(),
    byteSize: v.number(),
    storageId: v.optional(v.id("_storage")),
    storedText: v.string(),
    version: v.number(),
    parseStatus: v.union(
      v.literal("none"),
      v.literal("pending"),
      v.literal("failed"),
      v.literal("ready"),
      v.literal("confirmed"),
    ),
    parseError: v.optional(v.string()),
    parsedName: v.optional(v.string()),
    namingPreview: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  documentVersions: defineTable({
    userId: v.id("users"),
    documentId: v.id("studentDocuments"),
    version: v.number(),
    fileName: v.string(),
    storageId: v.optional(v.id("_storage")),
    storedText: v.string(),
    createdAt: v.number(),
  }).index("by_document", ["documentId"]),

  stagedParseRows: defineTable({
    userId: v.id("users"),
    documentId: v.id("studentDocuments"),
    institutionName: v.string(),
    courseCode: v.string(),
    title: v.string(),
    units: v.union(v.number(), v.null()),
    grade: v.string(),
    term: v.string(),
    status: v.string(),
    attemptKind: v.union(
      v.literal("first"),
      v.literal("repeat"),
      v.literal("forgiven"),
      v.literal("withdrawal"),
    ),
    verbatimTitle: v.string(),
  }).index("by_document", ["documentId"]).index("by_user", ["userId"]),

  transcriptDiscrepancies: defineTable({
    userId: v.id("users"),
    kind: v.union(
      v.literal("missing_institution"),
      v.literal("course_mismatch"),
      v.literal("name_mismatch"),
    ),
    institutionName: v.optional(v.string()),
    detail: v.string(),
    status: v.union(v.literal("open"), v.literal("resolved"), v.literal("dismissed")),
    resolution: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  discrepancyEvents: defineTable({
    userId: v.id("users"),
    discrepancyId: v.id("transcriptDiscrepancies"),
    action: v.string(),
    note: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  consentGrants: defineTable({
    userId: v.id("users"),
    recipientLabel: v.string(),
    institutionName: v.string(),
    purpose: v.string(),
    records: v.array(v.string()),
    expiresAt: v.number(),
    status: v.union(v.literal("active"), v.literal("revoked"), v.literal("incomplete")),
    createdAt: v.number(),
    revokedAt: v.optional(v.number()),
  }).index("by_user", ["userId"]),

  consentReceipts: defineTable({
    userId: v.id("users"),
    grantId: v.optional(v.id("consentGrants")),
    action: v.string(),
    detail: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
});
