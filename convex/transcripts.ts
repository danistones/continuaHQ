import { ConvexError, v } from "convex/values";
import {
  action,
  internalMutation,
  mutation,
  type QueryCtx,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import { currentStudent } from "./onboarding.ts";
import { maxBytes } from "./setup.ts";

const slot = {
  school: v.union(v.string(), v.null()),
  uploadedAt: v.union(v.number(), v.null()),
};
async function find(
  ctx: QueryCtx,
  school: string | null,
  expected: number | null,
) {
  const s = await currentStudent(ctx);
  if (!s.completedAt && s.currentStep !== "documents")
    throw new ConvexError("Complete the previous steps first.");
  const row = await ctx.db
    .query("transcripts")
    .withIndex("by_student_school", (q) =>
      q.eq("studentId", s._id).eq("school", school),
    )
    .unique();
  if ((school !== null && !row) || (row?.file?.uploadedAt ?? null) !== expected)
    throw new ConvexError("This document changed. Check it and try again.");
  return { studentId: s._id, row };
}

export const addSchool = mutation({
  args: { school: v.string() },
  handler: async (ctx, args) => {
    const school = args.school.trim().replace(/\s+/g, " ");
    if (!school || school.length > 160)
      throw new ConvexError("Enter the name of a school you attended.");
    const s = await currentStudent(ctx);
    if (!s.completedAt && s.currentStep !== "documents")
      throw new ConvexError("Complete the previous steps first.");
    const rows = await ctx.db
      .query("transcripts")
      .withIndex("by_student_school", (q) => q.eq("studentId", s._id))
      .collect();
    if (rows.some((r) => r.school?.toLowerCase() === school.toLowerCase()))
      throw new ConvexError("That school is already on your list.");
    if (rows.filter((r) => r.school !== null).length >= 40)
      throw new ConvexError("Your list already has 40 schools.");
    await ctx.db.insert("transcripts", { school, studentId: s._id });
  },
});

// No browser-supplied storage IDs or public file URLs. The owner is resolved
// again when committing a replacement and the previous blob is removed atomically.
export const attach = internalMutation({
  args: { ...slot, name: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, { school, uploadedAt, name, storageId }) => {
    const { studentId, row } = await find(ctx, school, uploadedAt);
    const metadata = await ctx.db.system.get("_storage", storageId);
    if (
      !metadata ||
      metadata.size > maxBytes ||
      metadata.contentType !== "application/pdf"
    )
      throw new ConvexError("Choose a PDF up to 5 MB.");
    const file = {
      storageId,
      name,
      size: metadata.size,
      uploadedAt: Math.max(Date.now(), (uploadedAt ?? 0) + 1),
    };
    if (row) {
      if (row.file) await ctx.storage.delete(row.file.storageId);
      await ctx.db.patch(row._id, { file });
    } else await ctx.db.insert("transcripts", { school, studentId, file });
  },
});

export const upload = action({
  args: { ...slot, name: v.string(), bytes: v.bytes() },
  returns: v.null(),
  handler: async (ctx, { school, name, bytes, uploadedAt }): Promise<null> => {
    if (!(await ctx.auth.getUserIdentity()))
      throw new ConvexError("Sign in to upload a transcript.");
    if (
      bytes.byteLength > maxBytes ||
      bytes.byteLength < 6 ||
      String.fromCharCode(...new Uint8Array(bytes, 0, 5)) !== "%PDF-" ||
      !/\.pdf$/i.test(name) ||
      name.length > 200 ||
      /[\\/\u0000-\u001f]/.test(name)
    )
      throw new ConvexError("Choose a PDF up to 5 MB with a valid filename.");
    const storageId = await ctx.storage.store(
      new Blob([bytes], { type: "application/pdf" }),
    );
    try {
      await ctx.runMutation(internal.transcripts.attach, {
        school,
        uploadedAt,
        name,
        storageId,
      });
    } catch (error) {
      await ctx.storage.delete(storageId);
      throw error;
    }
    return null;
  },
});

export const remove = mutation({
  args: slot,
  handler: async (ctx, { school, uploadedAt }) => {
    const { row } = await find(ctx, school, uploadedAt);
    if (!row) throw new ConvexError("Document not found.");
    if (row.file) await ctx.storage.delete(row.file.storageId);
    if (row.file && school !== null)
      await ctx.db.patch(row._id, { file: undefined });
    else await ctx.db.delete(row._id);
  },
});
