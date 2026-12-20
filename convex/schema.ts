import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { address, step } from "./setup.ts";

// Partial profiles are valid while a student is completing onboarding.
const profile = {
  givenName: v.optional(v.string()),
  familyName: v.optional(v.string()),
  preferredName: v.optional(v.string()),
  phone: v.optional(v.string()),
  dateOfBirth: v.optional(v.string()),
  mailing: v.optional(address),
  // null means that the physical address tracks changes to mailing.
  physical: v.optional(v.union(v.null(), address)),
  schools: v.optional(v.array(v.string())),
  pathways: v.optional(v.array(v.string())),
  currentStep: v.optional(step),
  completedAt: v.optional(v.number()),
};

export default defineSchema({
  // Clerk owns authentication. This identifier includes the issuer and subject.
  users: defineTable({
    tokenIdentifier: v.string(),
    createdAt: v.number(), // Preserves the original registration time on migration.
  }).index("by_token", ["tokenIdentifier"]),

  // Read-only migration source for older deployments. No new accounts are written.
  accounts: defineTable({
    identity: v.string(),
  }).index("by_identity", ["identity"]),

  // A student always has exactly one owner, even during an upgrade.
  students: defineTable(
    v.union(
      v.object({
        schemaVersion: v.literal(2),
        userId: v.id("users"),
        revision: v.number(),
        ...profile,
      }),
      v.object({
        schemaVersion: v.literal(1),
        accountId: v.id("accounts"),
        revision: v.optional(v.number()),
        ...profile,
      }),
    ),
  )
    .index("by_user", ["userId"])
    .index("by_account", ["accountId"]),

  // A row with no file is a school attended whose transcript is still outstanding.
  transcripts: defineTable({
    studentId: v.id("students"),
    school: v.union(v.string(), v.null()), // null is reserved for TEAS
    file: v.optional(
      v.object({
        storageId: v.id("_storage"),
        name: v.string(),
        size: v.number(),
        uploadedAt: v.number(),
      }),
    ),
  }).index("by_student_school", ["studentId", "school"]),
});
