import type { Id } from "./_generated/dataModel";
import { nameMatches, matchesIssuer } from "./documentIdentity.ts";
import { coverage, schoolProof } from "./intake.ts";
import { documentName } from "./documentIdentity.ts";
import { reading, validateReading, type Reading } from "./readings.ts";
import { recordProgress } from "./emailQueue.ts";
import { ConvexError, v, type Infer } from "convex/values";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  type QueryCtx,
  type MutationCtx,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import { requirementLink } from "./intake.ts";
import { currentStudent, validLink } from "./onboarding.ts";
import { cleanText, maxBytes } from "./setup.ts";

const target = v.union(
  v.object({
    fileKey: v.optional(v.string()),
    kind: v.literal("school"),
    school: v.string(),
  }),
  v.object({ fileKey: v.optional(v.string()), kind: v.literal("teas") }),
  v.object({
    fileKey: v.optional(v.string()),
    kind: v.literal("supplemental"),
    label: v.string(),
  }),
);
export const slot = { target, uploadedAt: v.union(v.number(), v.null()) };
async function owner(ctx: QueryCtx) {
  const student = await currentStudent(ctx);
  if (student.completedAt === undefined && student.currentStep !== "documents")
    throw new ConvexError("Complete the previous steps first.");
  return student._id;
}

export async function find(
  ctx: QueryCtx,
  which: Infer<typeof target>,
  expected: number | null,
) {
  const studentId = await owner(ctx);
  const group =
    which.kind === "school"
      ? await ctx.db
          .query("transcripts")
          .withIndex("by_student_school", (q) =>
            q.eq("studentId", studentId).eq("school", which.school),
          )
          .collect()
      : which.kind === "teas"
        ? await ctx.db
            .query("teasTranscripts")
            .withIndex("by_student", (q) => q.eq("studentId", studentId))
            .collect()
        : await ctx.db
            .query("supplementalDocuments")
            .withIndex("by_student_label", (q) =>
              q.eq("studentId", studentId).eq("label", cleanText(which.label)),
            )
            .collect();
  const row = group.find((r) => r.fileKey === which.fileKey);
  const primary = group.find((r) => !r.fileKey);
  if (which.fileKey !== undefined) {
    if (!/^[a-f0-9-]{36}$/.test(which.fileKey) || !primary?.file)
      throw new ConvexError("Upload the first document before adding another.");
    if (!row && group.length >= 8)
      throw new ConvexError("Up to 8 PDFs per requirement.");
  }
  if (
    (which.kind === "school" && !primary) ||
    (row?.file?.uploadedAt ?? null) !== expected
  )
    throw new ConvexError("This document changed. Check it and try again.");
  return { studentId, row, primary, group };
}
export const addSchool = mutation({
  args: { collegeId: v.string(), legacySchool: v.optional(v.string()) },
  handler: async (ctx, { collegeId, legacySchool }) => {
    const studentId = await owner(ctx);
    const college = await ctx.db
      .query("collegeDirectory")
      .withIndex("by_unit", (q) => q.eq("unit", collegeId))
      .unique();
    if (!college) throw new ConvexError("Choose a college from the directory.");
    const school = college.name;
    const rows = await ctx.db
      .query("transcripts")
      .withIndex("by_student_school", (q) => q.eq("studentId", studentId))
      .filter((q) => q.eq(q.field("fileKey"), undefined))
      .collect();
    const legacy = rows.find((r) => !r.collegeId && r.school === legacySchool);
    if (legacySchool !== undefined && !legacy)
      throw new ConvexError("Reload your college list.");
    const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (
      rows.some(
        (r) =>
          r !== legacy &&
          (r.collegeId === collegeId || key(r.school) === key(school)),
      )
    )
      throw new ConvexError("That school is already on your list.");
    await ctx.db.patch(studentId, { transcriptCoverage: undefined });
    if (legacy) {
      await ctx.db.patch(legacy._id, { school, collegeId });
      await recordProgress(ctx, studentId);
      return;
    }
    if (rows.length >= 40)
      throw new ConvexError("Your list already has 40 schools.");
    await ctx.db.insert("transcripts", { school, studentId, collegeId });
    await recordProgress(ctx, studentId);
  },
});

export const setCoverage = mutation({
  args: { answer: coverage },
  handler: async (ctx, { answer }) => {
    const studentId = await owner(ctx);
    const rows = await ctx.db
      .query("transcripts")
      .withIndex("by_student_school", (q) => q.eq("studentId", studentId))
      .filter((q) => q.eq(q.field("fileKey"), undefined))
      .collect();
    const verified = rows.filter(
      (r) =>
        r.collegeId &&
        r.file?.checkedKind === "school" &&
        r.file.reading &&
        matchesIssuer(r.school, r.file.reading),
    );
    if (!verified.length || rows.some((r) => !r.collegeId))
      throw new ConvexError(
        "Choose a directory college and upload at least one matching transcript.",
      );
    if ((answer === "complete") !== (verified.length === rows.length))
      throw new ConvexError("Check the list of outstanding transcripts.");
    await ctx.db.patch(studentId, { transcriptCoverage: answer });
    await recordProgress(ctx, studentId);
  },
});
export const setAwardExpected = mutation({
  args: { ...slot, expected: v.boolean() },
  handler: async (ctx, { target, uploadedAt, expected }) => {
    const { row } = await find(ctx, target, uploadedAt);
    if (!row || !("school" in row))
      throw new ConvexError("Choose a transcript.");
    await ctx.db.patch(row._id, { awardExpected: expected });
  },
});
function checkProof(
  target: Infer<typeof slot.target>,
  requirement: { key: string } | undefined,
  read?: Reading,
) {
  if (
    target.kind === "supplemental" &&
    (cleanText(target.label) === schoolProof ||
      requirement?.key === "proof:" + schoolProof ||
      requirement?.key === "request:" + schoolProof) &&
    !read?.clues.some((c) => c.kind === "school")
  )
    throw new ConvexError(
      "Choose a high school transcript, diploma or proof of passing a high school equivalency exam.",
    );
}
const accountGrant = async (ctx: QueryCtx) => {
  const s = await currentStudent(ctx);
  if (!s.documentConsent || !s.documentConsentAt)
    throw new ConvexError(
      "Allow document processing in Personal information before uploading.",
    );
  return {
    at: s.documentConsentAt,
    firstName: s.firstName,
    lastName: s.lastName,
    preferredFirstName: s.preferredFirstName,
    otherNames: s.otherNames,
  };
};
// A pending name decision is only valid for the exact profile used to read the PDF.
function identityVersion(g: Awaited<ReturnType<typeof accountGrant>>) {
  return JSON.stringify([
    g.at,
    g.firstName,
    g.lastName,
    g.preferredFirstName,
    g.otherNames?.map((n) => [n.firstName, n.lastName]),
  ]);
}
export const holdName = internalMutation({
  args: { ...slot, key: v.string(), reading },
  handler: async (ctx, { target, uploadedAt, key, reading }) => {
    const { studentId } = await find(ctx, target, uploadedAt);
    if ((await accountGrant(ctx)).at !== reading.consent?.at)
      throw new ConvexError("Your permission changed. Please try again.");
    const expires = Date.now() + 600000;
    await ctx.db.patch(studentId, { pendingName: { key, expires, reading } });
    await ctx.scheduler.runAfter(600000, internal.transcripts.expireName, {
      studentId,
      key,
    });
  },
});
export const expireName = internalMutation({
  args: { studentId: v.id("students"), key: v.string() },
  handler: async (ctx, { studentId, key }) => {
    if ((await ctx.db.get(studentId))?.pendingName?.key === key)
      await ctx.db.patch(studentId, { pendingName: undefined });
  },
});
export const cancelName = mutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const s = await currentStudent(ctx);
    if (s.pendingName?.key === key)
      await ctx.db.patch(s._id, { pendingName: undefined });
  },
});
// Check access before accepting bytes and again in the committing transaction.
export const authorizeUpload = internalQuery({
  args: slot,
  handler: async (ctx, { target, uploadedAt }) => {
    const { primary: row, studentId } = await find(ctx, target, uploadedAt);
    if (
      target.kind === "school" &&
      (!row || !("collegeId" in row) || !row.collegeId)
    )
      throw new ConvexError("Select a college from the directory.");
    let campusName;
    if (
      target.kind === "school" &&
      row &&
      "collegeId" in row &&
      row.collegeId
    ) {
      const id = row.collegeId;
      const entry = await ctx.db
        .query("collegeDirectory")
        .withIndex("by_unit", (q) => q.eq("unit", id))
        .unique();
      if (entry?.name === target.school) campusName = entry.campusName;
    }
    const grant = await accountGrant(ctx);
    return {
      campusName,
      studentId,
      grant,
      name: documentName(grant, target).replace(
        /\.pdf$/i,
        target.fileKey ? " - " + target.fileKey.slice(0, 8) + ".pdf" : ".pdf",
      ),
      pending: (await currentStudent(ctx)).pendingName,
    };
  },
});
export const attach = internalMutation({
  args: {
    ...slot,
    requirement: v.optional(requirementLink),
    reading,
    name: v.string(),
    storageId: v.id("_storage"),
    key: v.string(),
    grantIdentity: v.string(),
  },
  handler: async (
    ctx,
    {
      target,
      uploadedAt,
      name,
      storageId,
      reading,
      requirement,
      key,
      grantIdentity,
    },
  ) => {
    const { studentId, row, primary, group } = await find(
      ctx,
      target,
      uploadedAt,
    );
    const fresh = await accountGrant(ctx);
    if (
      identityVersion(fresh) !== grantIdentity ||
      fresh.at !== reading.consent?.at
    )
      throw new ConvexError("Your profile changed. Try again.");
    if (reading.alternateName) {
      const pending = (await currentStudent(ctx)).pendingName;
      if (pending?.key !== key || pending.expires < Date.now())
        throw new ConvexError(
          "This name check expired. Upload the document again.",
        );
      await ctx.db.patch(studentId, { pendingName: undefined });
    }
    checkProof(target, requirement, reading);
    if (
      !target.fileKey &&
      target.kind === "school" &&
      row?.file?.checkedKind !== "school"
    )
      await ctx.db.patch(studentId, { transcriptCoverage: undefined });
    if (requirement) {
      if (target.kind !== "supplemental")
        throw new ConvexError("Only supporting files can be linked.");
      await validLink(ctx, requirement.program, requirement.key);
    }
    if (
      target.kind === "supplemental" &&
      primary &&
      "label" in primary &&
      (primary.requirement?.key !== requirement?.key ||
        primary.requirement?.program !== requirement?.program)
    )
      throw new ConvexError(
        "The linked requirement changed. Refresh and try again.",
      );
    const metadata = await ctx.db.system.get("_storage", storageId);
    if (
      !metadata ||
      metadata.size > maxBytes ||
      metadata.contentType !== "application/pdf"
    )
      throw new ConvexError("Choose a PDF up to 5 MB.");
    for (const sibling of group) {
      if (sibling.file && sibling.fileKey !== target.fileKey) {
        const old = await ctx.db.system.get("_storage", sibling.file.storageId);
        if (old?.sha256 === metadata.sha256)
          throw new ConvexError("This PDF is already in this section.");
      }
    }
    validateReading(reading, target.kind);
    const file = {
      reading,
      checkedKind: target.kind,
      storageId,
      name,
      size: metadata.size,
      uploadedAt: Math.max(Date.now(), (uploadedAt ?? 0) + 1),
    };
    if (row) {
      if (row.file) await releaseUpload(ctx, row.file.storageId);
      if ("label" in row) await ctx.db.patch(row._id, { file, requirement });
      else await ctx.db.patch(row._id, { file });
    } else if (
      target.kind === "school" &&
      target.fileKey &&
      primary &&
      "school" in primary
    ) {
      await ctx.db.insert("transcripts", {
        studentId,
        school: primary.school,
        collegeId: primary.collegeId,
        fileKey: target.fileKey,
        file,
      });
    } else if (target.kind === "teas") {
      await ctx.db.insert("teasTranscripts", {
        studentId,
        fileKey: target.fileKey,
        file,
      });
    } else if (target.kind === "supplemental") {
      const label = cleanText(target.label);
      if (!label || label.length > 160)
        throw new ConvexError("Enter a short document title.");
      const rows = await ctx.db
        .query("supplementalDocuments")
        .withIndex("by_student_label", (q) => q.eq("studentId", studentId))
        .collect();
      if (
        !target.fileKey &&
        rows.some((r) => r.label.toLowerCase() === label.toLowerCase())
      )
        throw new ConvexError(
          "Choose a different title or replace the existing file.",
        );
      if (rows.length >= 40)
        throw new ConvexError(
          "Your list already has 40 supplemental documents.",
        );
      await ctx.db.insert("supplementalDocuments", {
        studentId,
        fileKey: target.fileKey,
        label,
        file,
        requirement,
      });
    } else throw new ConvexError("Add a school first.");
    await recordProgress(ctx, studentId);
  },
});
export const upload = action({
  args: {
    ...slot,
    requirement: v.optional(requirementLink),
    name: v.string(),
    bytes: v.bytes(),
    consent: v.optional(v.literal("reducto-v1")),
    alternateKey: v.optional(v.string()),
  },
  returns: v.union(v.null(), v.object({ holder: v.string(), key: v.string() })),
  handler: async (
    ctx,
    { target, name, bytes, uploadedAt, requirement, alternateKey },
  ): Promise<null | { holder: string; key: string }> => {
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
    const {
      grant,
      studentId,
      name: canonicalName,
      campusName,
      pending,
    } = await ctx.runQuery(internal.transcripts.authorizeUpload, {
      target,
      uploadedAt,
    });
    const grantIdentity = identityVersion(grant);
    // Bind the challenge to the exact bytes, destination, version and declared names.
    const digest = async (value: ArrayBuffer) =>
      Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", value)),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
    const fingerprint = await digest(
      new TextEncoder().encode(
        JSON.stringify([
          await digest(bytes),
          target,
          uploadedAt,
          requirement,
          grantIdentity,
        ]),
      ).buffer,
    );
    const key = alternateKey ?? fingerprint + "." + crypto.randomUUID();
    let reading: Reading;
    if (alternateKey !== undefined) {
      if (
        !pending ||
        pending.key !== key ||
        !key.startsWith(fingerprint + ".") ||
        pending.expires < Date.now()
      )
        throw new ConvexError(
          "This name check expired or the file changed. Upload it again.",
        );
      reading = { ...pending.reading, alternateName: true };
    } else {
      reading = await ctx.runAction(internal.documentReader.inspect, {
        studentId,
        bytes,
        consent: { version: "account-v2", at: grant.at },
        slot: target.kind,
        school: target.kind === "school" ? target.school : undefined,
        campusName,
      });
    }
    validateReading(reading, target.kind);
    if (reading.method !== "reducto")
      throw new ConvexError("Reducto could not verify this file.");
    checkProof(target, requirement, reading);
    if (
      !alternateKey &&
      reading.holder &&
      !nameMatches(grant, reading.holder)
    ) {
      await ctx.runMutation(internal.transcripts.holdName, {
        target,
        uploadedAt,
        key,
        reading,
      });
      return { holder: reading.holder, key };
    }
    const storageId = await ctx.storage.store(
      new Blob([bytes], { type: "application/pdf" }),
    );
    try {
      await ctx.runMutation(internal.transcripts.attach, {
        target,
        uploadedAt,
        name: canonicalName,
        key,
        grantIdentity,
        requirement,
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
// A submitted packet retains its exact source after a profile replacement or removal.
async function releaseUpload(ctx: MutationCtx, storageId: Id<"_storage">) {
  const held = await ctx.db
    .query("applicationFiles")
    .withIndex("by_storage", (q) => q.eq("storageId", storageId))
    .first();
  if (!held) await ctx.storage.delete(storageId);
}
export const remove = mutation({
  args: slot,
  handler: async (ctx, { target, uploadedAt }) => {
    const { studentId, row, group } = await find(ctx, target, uploadedAt);
    if (!target.fileKey && group.length > 1)
      throw new ConvexError("Remove the additional PDFs first.");
    if (!row) throw new ConvexError("Document not found.");
    if (row.file) await releaseUpload(ctx, row.file.storageId);
    if (!target.fileKey && "school" in row)
      await ctx.db.patch(studentId, { transcriptCoverage: undefined });
    if (!target.fileKey && row.file && "school" in row)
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
    if (
      !row?.file ||
      (!r?.record && !r?.clues.length && !r?.certificates?.length)
    )
      throw new ConvexError("No details available to confirm.");
    await ctx.db.patch(row._id, {
      file: { ...row.file, confirmedAt: accepted ? Date.now() : undefined },
    });
    await recordProgress(ctx, row.studentId);
  },
});

export const link = mutation({
  args: { ...slot, requirement: v.optional(requirementLink) },
  handler: async (ctx, { target, uploadedAt, requirement }) => {
    const { row, group } = await find(ctx, target, uploadedAt);
    if (target.fileKey)
      throw new ConvexError("Update the requirement on the primary document.");
    if (!row || !("label" in row))
      throw new ConvexError("Select a supplemental document.");
    if (requirement) await validLink(ctx, requirement.program, requirement.key);
    for (const sibling of group) {
      if (!("label" in sibling))
        throw new ConvexError("Choose a supporting file.");
      checkProof(target, requirement, sibling.file.reading);
      await ctx.db.patch(sibling._id, { requirement });
    }
    await recordProgress(ctx, row.studentId);
  },
});

// Resolve a versioned slot through the signed-in student on every read.
// The browser never receives a reusable storage URL or chooses a storage ID.
export const previewSource = internalQuery({
  args: slot,
  handler: async (ctx, { target, uploadedAt }) => {
    const { row } = await find(ctx, target, uploadedAt);
    const f = row?.file;
    if (
      !f?.reading ||
      !uploadedAt ||
      f.checkedKind !== target.kind ||
      (target.kind === "school" && !matchesIssuer(target.school, f.reading))
    )
      throw new ConvexError("File unavailable.");
    const m = await ctx.db.system.get("_storage", f.storageId);
    if (
      !m ||
      m.size !== f.size ||
      m.contentType !== "application/pdf" ||
      m.size > maxBytes
    )
      throw new ConvexError("Check the uploaded file.");
    return { id: f.storageId, hash: m.sha256 };
  },
});
export const preview = action({
  args: slot,
  handler: async (ctx, args): Promise<ArrayBuffer> => {
    const ref = internal.transcripts.previewSource;
    const source = await ctx.runQuery(ref, args);
    const file = await ctx.storage.get(source.id);
    if (!file) throw new ConvexError("File unavailable.");
    const bytes = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    if (
      btoa(String.fromCharCode(...new Uint8Array(digest))) !== source.hash ||
      (await ctx.runQuery(ref, args)).id !== source.id
    )
      throw new ConvexError("File changed. Refresh your record.");
    return bytes;
  },
});
