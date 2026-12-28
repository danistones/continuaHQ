import { linkPendingAttendance } from "./sessionAttendance.ts";
import { enroll } from "./emailQueue.ts";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server.js";
import { currentUser, ensureUser } from "./users.ts";

function byUser(ctx: QueryCtx, userId: Id<"users">) {
  return ctx.db
    .query("students")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

export async function ownStudent(ctx: QueryCtx) {
  const user = await currentUser(ctx);
  return user && (await byUser(ctx, user._id));
}

// Called in the same transaction as the verified user upsert.
export async function ensureProfile(ctx: MutationCtx, userId: Id<"users">) {
  const student = await byUser(ctx, userId);
  if (student) return student._id;
  const id = await ctx.db.insert("students", {
    userId,
    schemaVersion: 3,
    contactConsent: false,
    currentStep: "personal-information",
    revision: 0,
  });
  await linkPendingAttendance(ctx, id, userId);
  await enroll(ctx, id, userId);
  return id;
}
export const ensure = mutation({
  args: {},
  returns: v.id("students"),
  handler: async (ctx) => ensureProfile(ctx, await ensureUser(ctx)),
});

export const me = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      id: v.id("students"),
      createdAt: v.number(),
      schemaVersion: v.literal(3),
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
