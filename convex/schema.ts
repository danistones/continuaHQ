import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  accounts: defineTable({
    identity: v.string(),
  }).index("by_identity", ["identity"]),
});
