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
    publishedPolicyVersionId: v.optional(v.id("policyVersions")),
  })
    .index("by_slug", ["slug"])
    .index("by_institution", ["institutionId"]),

  policyVersions: defineTable({
    programId: v.id("programs"),
    versionLabel: v.string(),
    status: v.union(v.literal("draft"), v.literal("published")),
    sourceTitle: v.string(),
    publishedAt: v.optional(v.number()),
  })
    .index("by_program", ["programId"])
    .index("by_program_status", ["programId", "status"]),

  programKnowledge: defineTable({
    policyVersionId: v.id("policyVersions"),
    topicKey: v.string(),
    heading: v.string(),
    body: v.string(),
    sourceLocator: v.string(),
    keywords: v.array(v.string()),
    citationComplete: v.boolean(),
  }).index("by_version", ["policyVersionId"]),

  studentRecords: defineTable({
    userId: v.id("users"),
    note: v.string(),
    privateLabel: v.string(),
  }).index("by_user", ["userId"]),

  counselorGrants: defineTable({
    studentUserId: v.id("users"),
    counselorUserId: v.id("users"),
    purpose: v.string(),
    status: v.union(v.literal("active"), v.literal("revoked")),
  })
    .index("by_counselor", ["counselorUserId"])
    .index("by_student_counselor", ["studentUserId", "counselorUserId"]),

  chatThreads: defineTable({
    ownerUserId: v.id("users"),
    programId: v.id("programs"),
    title: v.string(),
    audience: v.union(v.literal("student"), v.literal("counselor"), v.literal("staff")),
    sharedWithCounselor: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_owner_program", ["ownerUserId", "programId"]),

  chatMessages: defineTable({
    threadId: v.id("chatThreads"),
    ownerUserId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    body: v.string(),
    citationState: v.union(
      v.literal("none"),
      v.literal("complete"),
      v.literal("incomplete"),
      v.literal("unknown"),
    ),
    policyVersionLabel: v.optional(v.string()),
    citations: v.array(
      v.object({
        versionLabel: v.string(),
        locator: v.string(),
        excerpt: v.string(),
        heading: v.string(),
      }),
    ),
    offerAskProgram: v.boolean(),
    createdAt: v.number(),
  }).index("by_thread", ["threadId"]),

  savedCitations: defineTable({
    userId: v.id("users"),
    threadId: v.id("chatThreads"),
    messageId: v.id("chatMessages"),
    versionLabel: v.string(),
    locator: v.string(),
    excerpt: v.string(),
    heading: v.string(),
    programName: v.string(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_message", ["userId", "messageId"]),

  staffQuestionDrafts: defineTable({
    ownerUserId: v.id("users"),
    threadId: v.id("chatThreads"),
    programId: v.id("programs"),
    question: v.string(),
    status: v.union(v.literal("draft"), v.literal("confirmed"), v.literal("cancelled")),
    createdAt: v.number(),
    confirmedAt: v.optional(v.number()),
  })
    .index("by_owner", ["ownerUserId"])
    .index("by_thread", ["threadId"]),

  staffReferrals: defineTable({
    fromUserId: v.id("users"),
    studentUserId: v.optional(v.id("users")),
    programId: v.id("programs"),
    threadId: v.id("chatThreads"),
    draftId: v.id("staffQuestionDrafts"),
    question: v.string(),
    route: v.union(v.literal("program"), v.literal("admissions"), v.literal("counselor")),
    status: v.literal("draft"),
    createdAt: v.number(),
  })
    .index("by_from", ["fromUserId"])
    .index("by_program", ["programId"]),

  usageEvents: defineTable({
    operationId: v.string(),
    attemptId: v.string(),
    actorUserId: v.id("users"),
    beneficiaryUserId: v.id("users"),
    featureId: v.string(),
    agentId: v.string(),
    provider: v.string(),
    operationType: v.string(),
    inputUnits: v.number(),
    outputUnits: v.number(),
    costStatus: v.union(v.literal("simulated"), v.literal("pending"), v.literal("unknown")),
    costMicros: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_actor", ["actorUserId"])
    .index("by_operation", ["operationId"]),

  usageLedger: defineTable({
    operationId: v.string(),
    attemptId: v.string(),
    actorUserId: v.id("users"),
    beneficiaryUserId: v.id("users"),
    featureId: v.string(),
    provider: v.string(),
    allocation: v.string(),
    costStatus: v.union(v.literal("simulated"), v.literal("pending"), v.literal("unknown")),
    costMicros: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_actor", ["actorUserId"])
    .index("by_operation", ["operationId"]),
});
