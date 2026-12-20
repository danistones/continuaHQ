// Temporary validators for the v2 -> v3 migration. The application schema stays strict.
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import current, {
  userFields,
  studentFields,
  documentFile,
} from "../../convex/schema.ts";
export { staffRole } from "../../convex/schema.ts";
export default defineSchema({
  ...current.tables,
  users: defineTable({
    ...userFields,
    clerkUserId: v.optional(userFields.clerkUserId),
    status: v.optional(userFields.status),
    role: v.optional(userFields.role),
    updatedAt: v.optional(userFields.updatedAt),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_clerk", ["clerkUserId"])
    .index("by_email", ["email"]),
  students: defineTable({
    ...studentFields,
    schemaVersion: v.union(v.literal(2), v.literal(3)),
    contactConsent: v.optional(v.boolean()),
    givenName: v.optional(v.string()),
    familyName: v.optional(v.string()),
    preferredName: v.optional(v.string()),
  }).index("by_user", ["userId"]),
  transcripts: defineTable({
    studentId: v.id("students"),
    school: v.union(v.string(), v.null()),
    file: v.optional(documentFile),
  }).index("by_student_school", ["studentId", "school"]),
});
