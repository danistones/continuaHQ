import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { address, step } from "./setup.ts";

export default defineSchema({
  accounts: defineTable({
    identity: v.string(),
  }).index("by_identity", ["identity"]),

  // All additions are optional so existing version 1 students can resume in place.
  students: defineTable({
    accountId: v.id("accounts"),
    schemaVersion: v.literal(1),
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
    revision: v.optional(v.number()),
  }).index("by_account", ["accountId"]),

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
