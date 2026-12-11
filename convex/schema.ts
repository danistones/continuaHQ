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
    name: v.string(),
    track: v.string(),
    synthetic: v.boolean(),
  }).index("by_slug", ["slug"]),

  programVersions: defineTable({
    programId: v.id("programs"),
    versionKey: v.string(),
    status: v.union(v.literal("draft"), v.literal("published"), v.literal("superseded")),
    title: v.string(),
    minGrade: v.string(),
    requireInPersonLab: v.boolean(),
    rejectCombinedForDistinct: v.boolean(),
    combinedUnknownNeedsReview: v.boolean(),
    scienceRecencyYears: v.union(v.number(), v.null()),
    cumulativeGpaMin: v.union(v.number(), v.null()),
    scienceGpaMin: v.union(v.number(), v.null()),
    prerequisiteGpaMin: v.union(v.number(), v.null()),
    completeByAnchor: v.boolean(),
    acceptsPass: v.union(v.boolean(), v.null()),
  })
    .index("by_program", ["programId"])
    .index("by_version_key", ["versionKey"]),

  cycles: defineTable({
    programId: v.id("programs"),
    programVersionId: v.id("programVersions"),
    key: v.string(),
    label: v.string(),
    opensOn: v.union(v.string(), v.null()),
    closesOn: v.union(v.string(), v.null()),
    startsOn: v.union(v.string(), v.null()),
    anchorOn: v.union(v.string(), v.null()),
    timeZone: v.union(v.string(), v.null()),
  })
    .index("by_program", ["programId"])
    .index("by_key", ["key"]),

  requirements: defineTable({
    programVersionId: v.id("programVersions"),
    key: v.string(),
    label: v.string(),
    kind: v.union(
      v.literal("any_of"),
      v.literal("distinct"),
      v.literal("all_of"),
      v.literal("ge"),
      v.literal("degree"),
    ),
    group: v.union(v.literal("eligibility"), v.literal("graduation")),
    options: v.array(
      v.object({
        code: v.string(),
        title: v.string(),
        minUnits: v.union(v.number(), v.null()),
        requiresLab: v.boolean(),
        science: v.boolean(),
      }),
    ),
    sequenceAfter: v.optional(v.string()),
    distinctFrom: v.optional(v.array(v.string())),
  }).index("by_version", ["programVersionId"]),

  studentCourses: defineTable({
    userId: v.id("users"),
    institution: v.string(),
    code: v.string(),
    title: v.string(),
    units: v.union(v.number(), v.null()),
    grade: v.union(v.string(), v.null()),
    term: v.union(v.string(), v.null()),
    completedOn: v.union(v.string(), v.null()),
    status: v.union(
      v.literal("completed"),
      v.literal("in_progress"),
      v.literal("planned"),
      v.literal("withdrawn"),
    ),
    hasLab: v.union(v.boolean(), v.null()),
    labModality: v.union(v.literal("in_person"), v.literal("online"), v.literal("hybrid"), v.null()),
    combinedSequence: v.boolean(),
    science: v.boolean(),
    prerequisite: v.boolean(),
    ge: v.boolean(),
    degreeApplicable: v.boolean(),
    provenance: v.union(
      v.literal("self_reported"),
      v.literal("transcript_parsed"),
      v.literal("staff_verified"),
      v.literal("synthetic"),
    ),
  }).index("by_user", ["userId"]),

  educationPlans: defineTable({
    userId: v.id("users"),
    programId: v.id("programs"),
    cycleId: v.optional(v.id("cycles")),
    programVersionId: v.optional(v.id("programVersions")),
    status: v.union(
      v.literal("empty"),
      v.literal("draft"),
      v.literal("accepted"),
      v.literal("replaced"),
    ),
    terms: v.array(
      v.object({
        term: v.string(),
        courses: v.array(
          v.object({
            code: v.string(),
            title: v.string(),
            requirementKey: v.string(),
            assumption: v.string(),
          }),
        ),
      }),
    ),
    assumptions: v.array(v.string()),
    plannerSource: v.union(v.literal("deterministic"), v.literal("simulated")),
    plannerNote: v.string(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  planReminders: defineTable({
    userId: v.id("users"),
    planId: v.id("educationPlans"),
    kind: v.union(v.literal("grade"), v.literal("deadline"), v.literal("policy")),
    dedupeKey: v.string(),
    title: v.string(),
    body: v.string(),
    dueOn: v.union(v.string(), v.null()),
    dismissed: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_dedupe", ["userId", "dedupeKey"]),

  evaluations: defineTable({
    userId: v.id("users"),
    planId: v.id("educationPlans"),
    programVersionId: v.id("programVersions"),
    versionKey: v.string(),
    cycleId: v.id("cycles"),
    createdAt: v.number(),
  }).index("by_plan", ["planId"]),
});
