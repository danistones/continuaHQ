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

  ownerPrograms: defineTable({
    institutionSlug: v.string(),
    institutionName: v.string(),
    programName: v.string(),
    stage: v.union(
      v.literal("prospect"),
      v.literal("onboarding"),
      v.literal("live"),
      v.literal("paused"),
    ),
    students: v.number(),
    synthetic: v.boolean(),
  }).index("by_slug", ["institutionSlug"]),

  ownerStudents: defineTable({
    handle: v.string(),
    institutionSlug: v.string(),
    programName: v.string(),
    status: v.union(v.literal("active"), v.literal("invited"), v.literal("paused")),
    runs: v.number(),
    lastActive: v.string(),
  }).index("by_handle", ["handle"]),

  ownerRuns: defineTable({
    runKey: v.string(),
    agent: v.string(),
    status: v.union(
      v.literal("running"),
      v.literal("completed"),
      v.literal("failed"),
      v.literal("retrying"),
    ),
    latencyMs: v.number(),
    steps: v.number(),
    provider: v.string(),
    model: v.string(),
    studentHandle: v.optional(v.string()),
    actor: v.string(),
    beneficiary: v.optional(v.string()),
    attempt: v.number(),
    parentRunKey: v.optional(v.string()),
    startedAt: v.string(),
    period: v.string(),
    failureReason: v.optional(v.string()),
    sanitized: v.boolean(),
  }).index("by_run", ["runKey"]),

  ownerLedger: defineTable({
    entryKey: v.string(),
    runKey: v.string(),
    studentHandle: v.optional(v.string()),
    agent: v.string(),
    provider: v.string(),
    model: v.string(),
    units: v.number(),
    costStatus: v.union(v.literal("known"), v.literal("pending"), v.literal("unknown")),
    costMicros: v.optional(v.number()),
    allocation: v.union(v.literal("student"), v.literal("shared"), v.literal("unallocated")),
    attempt: v.number(),
    period: v.string(),
  }).index("by_entry", ["entryKey"]),

  ownerRateCards: defineTable({
    provider: v.string(),
    model: v.string(),
    unit: v.string(),
    rateMicros: v.number(),
    effectiveFrom: v.string(),
    status: v.union(v.literal("current"), v.literal("superseded")),
  }),

  ownerInvoices: defineTable({
    provider: v.string(),
    period: v.string(),
    amountStatus: v.union(v.literal("known"), v.literal("pending"), v.literal("unknown")),
    amountMicros: v.optional(v.number()),
    reconciled: v.boolean(),
  }),

  ownerBudgets: defineTable({
    scope: v.string(),
    label: v.string(),
    limitMicros: v.number(),
    period: v.string(),
  }),

  ownerFlags: defineTable({
    key: v.string(),
    label: v.string(),
    enabled: v.boolean(),
    scope: v.string(),
  }).index("by_key", ["key"]),

  ownerHealth: defineTable({
    name: v.string(),
    kind: v.union(v.literal("provider"), v.literal("release"), v.literal("eval")),
    status: v.union(v.literal("healthy"), v.literal("degraded"), v.literal("down")),
    detail: v.string(),
    latencyMs: v.optional(v.number()),
  }),

  ownerSwitches: defineTable({
    key: v.string(),
    label: v.string(),
    engaged: v.boolean(),
    provider: v.string(),
  }).index("by_key", ["key"]),

  ownerState: defineTable({
    key: v.string(),
    seededAt: v.number(),
    resetCount: v.number(),
    demoOnly: v.boolean(),
  }).index("by_key", ["key"]),
});
