import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { draftValidator, step } from "./setup.ts";

export default defineSchema({
  // Clerk owns authentication. This identifier includes the issuer and subject.
  users: defineTable({
    tokenIdentifier: v.string(),
    createdAt: v.number(), // Preserves the original registration time on migration.
  }).index("by_token", ["tokenIdentifier"]),

  students: defineTable({
    userId: v.id("users"),
    schemaVersion: v.literal(2),
    revision: v.number(),
    currentStep: v.optional(step),
    completedAt: v.optional(v.number()),
    // Reuse the onboarding fields. A new student can exist before the first save.
    ...draftValidator.partial().fields,
  }).index("by_user", ["userId"]),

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
