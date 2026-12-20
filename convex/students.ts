import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server.js";
import { currentUser, ensureUser } from "./users.ts";

async function byUser(ctx: QueryCtx, userId: Id<"users">) {
  const student = await ctx.db
    .query("students")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
  return student?.schemaVersion === 2 ? student : null;
}

export async function ownStudent(ctx: QueryCtx) {
  const user = await currentUser(ctx);
  return user && (await byUser(ctx, user._id));
}

// Only the student entry point provisions a student profile for a signed-in user.
export const ensure = mutation({
  args: {},
  returns: v.id("students"),
  handler: async (ctx) => {
    const userId = await ensureUser(ctx);
    const student = await byUser(ctx, userId);
    if (student) return student._id;
    return ctx.db.insert("students", {
      userId,
      schemaVersion: 2,
      currentStep: "personal",
      revision: 0,
    });
  },
});

export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      id: v.id("students"),
      createdAt: v.number(),
      schemaVersion: v.literal(2),
    }),
  ),
  handler: async (ctx) => {
    const student = await ownStudent(ctx);
    if (!student) return null;
    return {
      id: student._id,
      createdAt: student._creationTime,
      schemaVersion: student.schemaVersion,
    };
  },
});
