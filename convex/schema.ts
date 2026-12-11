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
    legalName: v.string(),
    email: v.string(),
    studentIdentifier: v.string(),
    institutionSlug: v.string(),
    synthetic: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_email", ["email"])
    .index("by_identifier", ["studentIdentifier"]),

  transcriptMessages: defineTable({
    messageKey: v.string(),
    fromAddress: v.string(),
    subject: v.string(),
    claimedStudentEmail: v.string(),
    claimedStudentName: v.string(),
    claimedStudentIdentifier: v.string(),
    institutionName: v.string(),
    claimedKind: v.union(v.literal("official"), v.literal("unofficial")),
    deliveryProof: v.union(v.literal("simulated-channel-token"), v.literal("none")),
    attachmentName: v.string(),
    status: v.union(
      v.literal("matched"),
      v.literal("quarantined"),
      v.literal("incomplete-identity"),
      v.literal("error"),
    ),
    documentKind: v.union(
      v.literal("official"),
      v.literal("unofficial"),
      v.literal("unconfirmed"),
    ),
    officialProven: v.boolean(),
    matchedUserId: v.optional(v.id("users")),
    matchedDocumentId: v.optional(v.id("transcriptDocuments")),
    quarantineReason: v.optional(v.string()),
    senderTrustedAlone: v.boolean(),
    receivedAt: v.number(),
  })
    .index("by_message_key", ["messageKey"])
    .index("by_status", ["status"])
    .index("by_matched_user", ["matchedUserId"]),

  transcriptDocuments: defineTable({
    userId: v.id("users"),
    messageId: v.optional(v.id("transcriptMessages")),
    kind: v.union(v.literal("official"), v.literal("unofficial")),
    provenance: v.union(
      v.literal("official_intake"),
      v.literal("unofficial_intake"),
      v.literal("staff_verified"),
      v.literal("staff_correction"),
    ),
    institutionName: v.string(),
    attachmentName: v.string(),
    staffVerified: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_message", ["messageId"]),

  provenanceEvents: defineTable({
    documentId: v.optional(v.id("transcriptDocuments")),
    messageId: v.optional(v.id("transcriptMessages")),
    userId: v.optional(v.id("users")),
    actorUserId: v.optional(v.id("users")),
    action: v.string(),
    detail: v.string(),
    previousKind: v.optional(v.string()),
    nextKind: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_document", ["documentId"])
    .index("by_message", ["messageId"])
    .index("by_user", ["userId"]),

  inAppNotifications: defineTable({
    userId: v.id("users"),
    kind: v.string(),
    title: v.string(),
    body: v.string(),
    read: v.boolean(),
    relatedId: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),
});
