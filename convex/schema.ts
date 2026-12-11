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

  programs: defineTable({
    institutionId: v.id("institutions"),
    slug: v.string(),
    title: v.string(),
    synthetic: v.boolean(),
  })
    .index("by_institution", ["institutionId"])
    .index("by_slug", ["slug"]),

  programTracks: defineTable({
    programId: v.id("programs"),
    institutionId: v.id("institutions"),
    key: v.string(),
    label: v.string(),
  }).index("by_program", ["programId"]),

  policySources: defineTable({
    institutionId: v.id("institutions"),
    programId: v.id("programs"),
    trackId: v.optional(v.id("programTracks")),
    title: v.string(),
    locator: v.string(),
    originalWording: v.string(),
    retrievedAt: v.number(),
    reviewStatus: v.union(
      v.literal("unreviewed"),
      v.literal("source-reviewed"),
      v.literal("needs-review"),
    ),
    reviewedBy: v.optional(v.id("users")),
    reviewedByRole: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
  })
    .index("by_program", ["programId"])
    .index("by_institution", ["institutionId"]),

  policyVersions: defineTable({
    institutionId: v.id("institutions"),
    programId: v.id("programs"),
    trackId: v.optional(v.id("programTracks")),
    subjectKind: v.union(v.literal("page"), v.literal("track")),
    versionNumber: v.number(),
    status: v.union(v.literal("draft"), v.literal("published"), v.literal("superseded")),
    title: v.string(),
    summary: v.string(),
    requirementsText: v.string(),
    contentHash: v.string(),
    publishedAt: v.optional(v.number()),
    publishedBy: v.optional(v.id("users")),
    immutable: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_program", ["programId"])
    .index("by_institution", ["institutionId"])
    .index("by_track", ["trackId"])
    .index("by_status", ["status"]),

  policyCitations: defineTable({
    versionId: v.id("policyVersions"),
    sourceId: v.id("policySources"),
    claim: v.string(),
    locator: v.string(),
    quote: v.string(),
  }).index("by_version", ["versionId"]),

  certificationConfirmations: defineTable({
    institutionId: v.id("institutions"),
    versionId: v.id("policyVersions"),
    subjectKind: v.union(v.literal("page"), v.literal("track")),
    answers: v.object({
      wordingMatchesSource: v.boolean(),
      citationsAccurate: v.boolean(),
      trackScopeCorrect: v.boolean(),
      cycleDataAccurate: v.boolean(),
      staffAttestation: v.boolean(),
    }),
    notes: v.string(),
    complete: v.boolean(),
    confirmedBy: v.id("users"),
    confirmedByRole: v.string(),
    createdAt: v.number(),
  }).index("by_version", ["versionId"]),

  certifications: defineTable({
    institutionId: v.id("institutions"),
    programId: v.id("programs"),
    trackId: v.optional(v.id("programTracks")),
    versionId: v.id("policyVersions"),
    confirmationId: v.id("certificationConfirmations"),
    subjectKind: v.union(v.literal("page"), v.literal("track")),
    signedContentHash: v.string(),
    signedBy: v.id("users"),
    signedByRole: v.string(),
    signedByName: v.string(),
    signedAt: v.number(),
    status: v.union(v.literal("certified"), v.literal("invalidated")),
    invalidatedAt: v.optional(v.number()),
    invalidationReason: v.optional(v.string()),
    signatureLabel: v.string(),
  })
    .index("by_version", ["versionId"])
    .index("by_program", ["programId"])
    .index("by_institution", ["institutionId"])
    .index("by_program_track", ["programId", "trackId"]),

  studentPolicyInputs: defineTable({
    versionId: v.id("policyVersions"),
    userId: v.id("users"),
    note: v.string(),
    createdAt: v.number(),
  }).index("by_version", ["versionId"]),
});
