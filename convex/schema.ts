import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  accounts: defineTable({
    identity: v.string(),
  }).index("by_identity", ["identity"]),

  // Keep authentication separate from the student profile. New optional
  // fields can be introduced without rewriting existing student records.
  students: defineTable({
    accountId: v.id("accounts"),
    schemaVersion: v.literal(1),
    givenName: v.optional(v.string()),
    familyName: v.optional(v.string()),
    preferredName: v.optional(v.string()),
  }).index("by_account", ["accountId"]),
});
