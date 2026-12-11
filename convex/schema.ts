import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { roleKey } from "./lib/roles";
import {
  certificationStatus,
  cyclePublication,
  infoKind,
  policyStatus,
  requirementKind,
  restrictionSeverity,
  reviewStatus,
  selectionMethod,
  sourceImportStatus,
  sourceKind,
} from "./lib/programValidators";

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
    region: v.optional(v.string()),
    timezone: v.optional(v.string()),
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

  programs: defineTable({
    institutionId: v.id("institutions"),
    slug: v.string(),
    name: v.string(),
    field: v.string(),
    credential: v.string(),
    region: v.string(),
    summary: v.string(),
    publishedVersionId: v.optional(v.id("policyVersions")),
    draftVersionId: v.optional(v.id("policyVersions")),
  })
    .index("by_slug", ["slug"])
    .index("by_institution", ["institutionId"]),

  tracks: defineTable({
    programId: v.id("programs"),
    slug: v.string(),
    name: v.string(),
    summary: v.string(),
  })
    .index("by_program", ["programId"])
    .index("by_program_slug", ["programId", "slug"]),

  policyVersions: defineTable({
    programId: v.id("programs"),
    versionNumber: v.number(),
    status: policyStatus,
    summary: v.string(),
    selectionMethod,
    selectionNotes: v.string(),
    reviewStatus,
    certificationStatus,
    certifiedAt: v.optional(v.number()),
    certifiedByLabel: v.optional(v.string()),
    certificationSimulated: v.boolean(),
    publishedAt: v.optional(v.number()),
    publishedBy: v.optional(v.id("users")),
    lastVerifiedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_program", ["programId"])
    .index("by_program_status", ["programId", "status"]),

  requirements: defineTable({
    policyVersionId: v.id("policyVersions"),
    trackId: v.optional(v.id("tracks")),
    compareKey: v.string(),
    label: v.string(),
    kind: requirementKind,
    originalWording: v.string(),
    minGrade: v.optional(v.string()),
    minUnits: v.optional(v.number()),
    recencyYears: v.optional(v.number()),
    labModality: v.optional(v.string()),
    completeBy: v.optional(v.string()),
    anyOf: v.optional(v.array(v.string())),
    combinedCourseRejected: v.optional(v.boolean()),
    minGpa: v.optional(v.number()),
    examName: v.optional(v.string()),
    examMinimum: v.optional(v.number()),
    sourceId: v.optional(v.id("policySources")),
    sortOrder: v.number(),
  }).index("by_version", ["policyVersionId"]),

  cycles: defineTable({
    programId: v.id("programs"),
    policyVersionId: v.id("policyVersions"),
    name: v.string(),
    timezone: v.string(),
    opensAt: v.optional(v.number()),
    closesAt: v.optional(v.number()),
    startsAt: v.optional(v.number()),
    capacity: v.optional(v.number()),
    publication: cyclePublication,
  })
    .index("by_program", ["programId"])
    .index("by_version", ["policyVersionId"]),

  programInfo: defineTable({
    policyVersionId: v.id("policyVersions"),
    kind: infoKind,
    title: v.string(),
    body: v.string(),
    amountLabel: v.optional(v.string()),
    sourceId: v.optional(v.id("policySources")),
    sortOrder: v.number(),
  }).index("by_version", ["policyVersionId"]),

  policySources: defineTable({
    institutionId: v.id("institutions"),
    programId: v.id("programs"),
    policyVersionId: v.optional(v.id("policyVersions")),
    title: v.string(),
    kind: sourceKind,
    url: v.string(),
    locator: v.string(),
    retrievedAt: v.number(),
    originalWording: v.string(),
    reviewStatus,
    importStatus: sourceImportStatus,
  })
    .index("by_program", ["programId"])
    .index("by_version", ["policyVersionId"])
    .index("by_institution", ["institutionId"]),

  restrictions: defineTable({
    policyVersionId: v.id("policyVersions"),
    key: v.string(),
    ruleKind: v.string(),
    summary: v.string(),
    severity: restrictionSeverity,
    sourceExcerpt: v.string(),
    namingTemplate: v.optional(v.string()),
  }).index("by_version", ["policyVersionId"]),

  selectionCriteria: defineTable({
    policyVersionId: v.id("policyVersions"),
    key: v.string(),
    label: v.string(),
    maxPoints: v.optional(v.number()),
    evidenceKind: v.string(),
    effectiveCycleName: v.optional(v.string()),
  }).index("by_version", ["policyVersionId"]),
});
