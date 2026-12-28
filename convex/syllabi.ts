import { releaseUpload } from "./fileRelease.ts";
import { ConvexError, v } from "convex/values";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  type QueryCtx,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import { currentStudent } from "./onboarding.ts";
import { find } from "./transcripts.ts";
import {
  courseAnchor,
  courseRef,
  type CourseRef,
  recordItems,
} from "./recordFields.ts";
import { maxBytes } from "./setup.ts";
import type { Id } from "./_generated/dataModel";

const request = { course: courseRef, previous: v.union(v.number(), v.null()) };
const stale = () =>
  new ConvexError("This course or syllabus changed. Reopen the course.");
async function destination(
  ctx: QueryCtx,
  ref: CourseRef,
  previous: number | null,
) {
  const s = await currentStudent(ctx);
  if (!s.documentConsent || !s.documentConsentAt)
    throw new ConvexError(
      "Allow document processing in Personal information first.",
    );
  let code, term, school;
  if ("manualId" in ref) {
    const plan = await ctx.db.get(ref.manualId);
    if (plan?.studentId !== s._id || plan.updatedAt !== ref.updatedAt)
      throw stale();
    ({ code, term } = plan.course);
    school = plan.school;
  } else {
    const { row } = await find(
      ctx,
      { kind: "school", school: ref.school, fileKey: ref.fileKey },
      ref.uploadedAt,
    );
    const f = row?.file;
    if (
      !f?.reading ||
      f.checkedKind !== "school" ||
      !/^course-\d+$/.test(ref.key)
    )
      throw stale();
    const item = recordItems(f.reading, f.corrections, false, ref.school).find(
      (i) => i.key === ref.key,
    );
    if (!item || (item.change?.at ?? null) !== ref.previous) throw stale();
    ({ code, term } = item.values);
    school = item.values.campus || ref.school;
  }
  if (!code || !term) throw stale();
  const anchor = courseAnchor(ref);
  const old = await ctx.db
    .query("courseSyllabi")
    .withIndex("by_student_anchor", (q) =>
      q.eq("studentId", s._id).eq("anchor", anchor),
    )
    .unique();
  if ((old?.uploadedAt ?? null) !== previous) throw stale();
  return {
    old,
    data: {
      studentId: s._id,
      anchor,
      term,
      school,
      code,
      consentAt: s.documentConsentAt,
    },
  };
}

export const authorize = internalQuery({
  args: request,
  handler: async (ctx, a) =>
    (await destination(ctx, a.course, a.previous)).data,
});
export const attach = internalMutation({
  args: {
    ...request,
    storageId: v.id("_storage"),
    studentId: v.id("students"),
    consentAt: v.number(),
  },
  handler: async (ctx, a) => {
    const { old, data } = await destination(ctx, a.course, a.previous);
    if (data.studentId !== a.studentId || data.consentAt !== a.consentAt)
      throw stale();
    const info = await ctx.db.system.get("_storage", a.storageId);
    if (!info || info.size > maxBytes || info.contentType !== "application/pdf")
      throw new ConvexError("Choose a PDF up to 5 MB.");
    const next = {
      ...data,
      storageId: a.storageId,
      size: info.size,
      uploadedAt: Math.max(Date.now(), (a.previous ?? 0) + 1),
    };
    if (old) {
      await ctx.db.replace(old._id, next);
      await releaseUpload(ctx, old.storageId);
    } else {
      await ctx.db.insert("courseSyllabi", next);
    }
  },
});
export const upload = action({
  args: { ...request, bytes: v.bytes() },
  handler: async (ctx, { bytes, ...args }): Promise<void> => {
    if (
      bytes.byteLength > maxBytes ||
      bytes.byteLength < 6 ||
      String.fromCharCode(...new Uint8Array(bytes, 0, 5)) !== "%PDF-"
    )
      throw new ConvexError("Choose an unlocked PDF up to 5 MB.");
    const { studentId, consentAt } = await ctx.runQuery(
      internal.syllabi.authorize,
      args,
    );
    const reading = await ctx.runAction(internal.documentReader.inspect, {
      studentId,
      slot: "supplemental",
      syllabus: true,
      bytes,
      consent: { version: "account-v2", at: consentAt },
    });
    if (reading.method !== "reducto")
      throw new ConvexError("Could not check this syllabus.");
    const storageId = await ctx.storage.store(
      new Blob([bytes], { type: "application/pdf" }),
    );
    try {
      await ctx.runMutation(internal.syllabi.attach, {
        ...args,
        studentId,
        consentAt,
        storageId,
      });
    } catch (e) {
      await ctx.runMutation(internal.fileRelease.unattached, { id: storageId });
      throw e;
    }
  },
});
const version = { id: v.id("courseSyllabi"), uploadedAt: v.number() };
async function owned(ctx: QueryCtx, id: Id<"courseSyllabi">, version: number) {
  const s = await currentStudent(ctx);
  const doc = await ctx.db.get(id);
  if (doc?.studentId !== s._id || doc.uploadedAt !== version) throw stale();
  return doc;
}
export const remove = mutation({
  args: version,
  handler: async (ctx, a) => {
    const doc = await owned(ctx, a.id, a.uploadedAt);
    await ctx.db.delete(doc._id);
    await releaseUpload(ctx, doc.storageId);
  },
});
export const downloadId = internalQuery({
  args: version,
  handler: async (ctx, a) => (await owned(ctx, a.id, a.uploadedAt)).storageId,
});
export const download = action({
  args: version,
  handler: async (ctx, a): Promise<ArrayBuffer> => {
    const id = await ctx.runQuery(internal.syllabi.downloadId, a);
    const blob = await ctx.storage.get(id);
    if (!blob) throw stale();
    return blob.arrayBuffer();
  },
});
