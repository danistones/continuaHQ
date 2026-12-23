import { reading, validateReading } from "./readings.ts";
import { recordProgress } from "./emailQueue.ts";
import { ConvexError, v, type Infer } from "convex/values";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  type QueryCtx,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import { currentStudent } from "./onboarding.ts";
import { cleanText, maxBytes } from "./setup.ts";

const target = v.union(
  v.object({ kind: v.literal("school"), school: v.string() }),
  v.object({ kind: v.literal("teas") }),
  v.object({ kind: v.literal("supplemental"), label: v.string() }),
);
const slot = { target, uploadedAt: v.union(v.number(), v.null()) };
async function owner(ctx: QueryCtx) {
  const student = await currentStudent(ctx);
  if (student.completedAt === undefined && student.currentStep !== "documents")
    throw new ConvexError("Complete the previous steps first.");
  return student._id;
}

async function find(
  ctx: QueryCtx,
  which: Infer<typeof target>,
  expected: number | null,
) {
  const studentId = await owner(ctx);
  const row =
    which.kind === "school"
      ? await ctx.db
          .query("transcripts")
          .withIndex("by_student_school", (q) =>
            q.eq("studentId", studentId).eq("school", which.school),
          )
          .unique()
      : which.kind === "teas"
        ? await ctx.db
            .query("teasTranscripts")
            .withIndex("by_student", (q) => q.eq("studentId", studentId))
            .unique()
        : await ctx.db
            .query("supplementalDocuments")
            .withIndex("by_student_label", (q) =>
              q.eq("studentId", studentId).eq("label", cleanText(which.label)),
            )
            .unique();
  if (
    (which.kind === "school" && !row) ||
    (row?.file?.uploadedAt ?? null) !== expected
  )
    throw new ConvexError("This document changed. Check it and try again.");
  return { studentId, row };
}
export const addSchool = mutation({
  args: { school: v.string() },
  handler: async (ctx, args) => {
    const school = cleanText(args.school);
    if (!school || school.length > 160)
      throw new ConvexError("Enter the name of a school you attended.");
    const studentId = await owner(ctx);
    const rows = await ctx.db
      .query("transcripts")
      .withIndex("by_student_school", (q) => q.eq("studentId", studentId))
      .collect();
    if (rows.some((r) => r.school.toLowerCase() === school.toLowerCase()))
      throw new ConvexError("That school is already on your list.");
    if (rows.length >= 40)
      throw new ConvexError("Your list already has 40 schools.");
    await ctx.db.insert("transcripts", { school, studentId });
    await recordProgress(ctx, studentId);
  },
});

// Check access before accepting bytes and again in the committing transaction.
export const authorizeUpload = internalQuery({
  args: slot,
  handler: async (ctx, { target, uploadedAt }) => {
    await find(ctx, target, uploadedAt);
    return null;
  },
});
export const attach = internalMutation({
  args: {
    ...slot,
    reading: v.optional(reading),
    name: v.string(),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, { target, uploadedAt, name, storageId, reading }) => {
    const { studentId, row } = await find(ctx, target, uploadedAt);
    const metadata = await ctx.db.system.get("_storage", storageId);
    if (
      !metadata ||
      metadata.size > maxBytes ||
      metadata.contentType !== "application/pdf"
    )
      throw new ConvexError("Choose a PDF up to 5 MB.");
    if (reading) validateReading(reading, target.kind);
    const file = {
      ...(reading ? { reading } : {}),
      storageId,
      name,
      size: metadata.size,
      uploadedAt: Math.max(Date.now(), (uploadedAt ?? 0) + 1),
    };
    if (row) {
      if (row.file) await ctx.storage.delete(row.file.storageId);
      await ctx.db.patch(row._id, { file });
    } else if (target.kind === "teas") {
      await ctx.db.insert("teasTranscripts", { studentId, file });
    } else if (target.kind === "supplemental") {
      const label = cleanText(target.label);
      if (!label || label.length > 160)
        throw new ConvexError("Enter a short document title.");
      const rows = await ctx.db
        .query("supplementalDocuments")
        .withIndex("by_student_label", (q) => q.eq("studentId", studentId))
        .collect();
      if (rows.some((r) => r.label.toLowerCase() === label.toLowerCase()))
        throw new ConvexError(
          "Choose a different title or replace the existing file.",
        );
      if (rows.length >= 40)
        throw new ConvexError(
          "Your list already has 40 supplemental documents.",
        );
      await ctx.db.insert("supplementalDocuments", { studentId, label, file });
    } else throw new ConvexError("Add a school first.");
    await recordProgress(ctx, studentId);
  },
});
export const upload = action({
  args: {
    ...slot,
    reading: v.optional(reading),
    name: v.string(),
    bytes: v.bytes(),
  },
  returns: v.null(),
  handler: async (
    ctx,
    { target, name, bytes, uploadedAt, reading },
  ): Promise<null> => {
    if (!(await ctx.auth.getUserIdentity()))
      throw new ConvexError("Sign in to upload a document.");
    if (
      bytes.byteLength > maxBytes ||
      bytes.byteLength < 6 ||
      String.fromCharCode(...new Uint8Array(bytes, 0, 5)) !== "%PDF-" ||
      !/\.pdf$/i.test(name) ||
      name.length > 200 ||
      /[\\/\u0000-\u001f]/.test(name)
    )
      throw new ConvexError("Choose a PDF up to 5 MB with a valid filename.");
    await ctx.runQuery(internal.transcripts.authorizeUpload, {
      target,
      uploadedAt,
    });
    const storageId = await ctx.storage.store(
      new Blob([bytes], { type: "application/pdf" }),
    );
    try {
      await ctx.runMutation(internal.transcripts.attach, {
        target,
        uploadedAt,
        name: cleanText(name),
        reading,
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
  handler: async (ctx, { target, uploadedAt }) => {
    const { studentId, row } = await find(ctx, target, uploadedAt);
    if (!row) throw new ConvexError("Document not found.");
    if (row.file) await ctx.storage.delete(row.file.storageId);
    if (row.file && "school" in row)
      await ctx.db.patch(row._id, { file: undefined });
    else await ctx.db.delete(row._id);
    await recordProgress(ctx, studentId);
  },
});

export const confirm = mutation({
  args: { ...slot, accepted: v.boolean() },
  handler: async (ctx, { target, uploadedAt, accepted }) => {
    const { row } = await find(ctx, target, uploadedAt);
    const r = row?.file?.reading;
    if (!row?.file || (!r?.record && !r?.clues.length))
      throw new ConvexError("No details available to confirm.");
    await ctx.db.patch(row._id, {
      file: { ...row.file, confirmedAt: accepted ? Date.now() : undefined },
    });
  },
});
