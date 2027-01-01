import { continuaId, sessionReceipts } from "./poolInterests.ts";
import { ConvexError, v } from "convex/values";
import {
  query,
  mutation,
  internalQuery,
  internalMutation,
  action,
  type QueryCtx,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import { addressLines, maxBytes } from "./setup.ts";
import type { Id, Doc } from "./_generated/dataModel";
import { authorizedPacket, receipt } from "./applications.ts";
import { requireProgram } from "./portals.ts";
import {
  authorized,
  recordFor,
  sharedSources,
  studentName,
} from "./records.ts";
import { profileFor } from "./onboarding.ts";
import { planningProgram, publishedProgram } from "./programRelease.ts";
import { confirmedRecords } from "../src/onboarding/confirmed.ts";
import { compareSaved } from "../src/onboarding/estimate.ts";
import {
  submittedRecord,
  type SubmittedSource,
  academicReview,
  reviewNames,
  rubricSections,
  includedCourses,
  reviewChanges,
  historyChanges,
  type PersonalInfo,
  average,
  scopes,
  type ReviewData,
} from "./reviewModel.ts";

const target = { programId: v.id("programs"), row: v.string() };
type Target = { programId: Id<"programs">; row: string };
const denied = () =>
  new ConvexError(
    "This record is no longer available. Return to the applicant pool.",
  );
const stale = () =>
  new ConvexError(
    "The file or review has changed. Reload the applicant before continuing.",
  );

async function resolveRow(
  ctx: QueryCtx,
  { programId, row }: Target,
  membershipId: Id<"programMemberships">,
) {
  const appId = ctx.db.normalizeId("applicationProgress", row);
  const app = appId ? await ctx.db.get(appId) : null;
  if (app && app.programId !== programId) return null;
  const interestId = row.endsWith("-" + programId)
    ? ctx.db.normalizeId(
        "collegeInterests",
        row.slice(0, -programId.length - 1),
      )
    : null;
  const interest = interestId ? await ctx.db.get(interestId) : null;
  const studentId =
    app?.programId === programId ? app.studentId : interest?.studentId;
  if (!studentId) return null;
  if (interest) {
    const p = await ctx.db.get(programId);
    if (!p || (await ctx.db.get(p.institutionId))?.code !== interest.schoolCode)
      return null;
  }
  // A bookmarked profile must respect the same boundary as its pool row.
  const student = await ctx.db.get(studentId);
  const user = student?.userId && (await ctx.db.get(student.userId));
  if (user?.role !== "student" || user.status !== "active") return null;
  if (user.tester && !(app && (await receipt(ctx, app._id)))) {
    const member = await ctx.db.get(membershipId);
    if (!member?.userId || !(await ctx.db.get(member.userId))?.tester)
      return null;
  }
  return { studentId, app, interest };
}
// Receipts are detail-only. A QR prospect has no academic grant.
export const receipts = query({
  args: target,
  handler: async (ctx, args) => {
    const viewer = await requireProgram(ctx, args.programId);
    const entry = await resolveRow(ctx, args, viewer.membershipId);
    if (!entry) return [];
    return sessionReceipts(ctx, entry.studentId, args.programId);
  },
});

async function access(ctx: QueryCtx, { programId, row }: Target) {
  const viewer = await requireProgram(ctx, programId);
  const resolved = await resolveRow(
    ctx,
    { programId, row },
    viewer.membershipId,
  );
  if (!resolved) return null;
  const { studentId, app, interest } = resolved;
  // Counselors can still see independently shared data, never a signed packet.
  // A historical application milestone may exist without a signed packet.
  if (
    app?.submittedAt !== undefined &&
    viewer.role !== "counselor" &&
    (await receipt(ctx, app._id))
  ) {
    const { copy } = await authorizedPacket(ctx, app._id, true);
    return {
      kind: "signed" as const,
      viewer,
      grant: copy,
      cohort: app.cohort,
      app,
      row,
    };
  }
  const grant = await ctx.db
    .query("recordShares")
    .withIndex("by_student_program", (q) =>
      q.eq("studentId", studentId).eq("programId", programId),
    )
    .unique();
  if (!grant) return null;
  const student = await authorized(ctx, grant);
  if (!student) return null;
  if (
    interest &&
    (interest.schoolCode !== grant.pathway.split(":")[0] ||
      (await ctx.db
        .query("applicationProgress")
        .withIndex("by_application", (q) =>
          q.eq("studentId", studentId).eq("programId", programId),
        )
        .first()))
  )
    return null;
  const cohort =
    app?.cohort ??
    student.cohorts?.find((c) => c.program === grant.pathway)?.name ??
    "";
  return { kind: "shared" as const, viewer, grant, student, cohort, app, row };
}
type Access = NonNullable<Awaited<ReturnType<typeof access>>>;

async function packet(
  ctx: QueryCtx,
  student: Doc<"students">,
  grant: Doc<"recordShares">,
) {
  const record = await recordFor(ctx, student, grant.pathway);
  const { files, archive } = reviewNames(student, record);
  const sources = await sharedSources(ctx, student, grant, record);
  return { record, files, archive, sources };
}

async function signedRecord(
  ctx: QueryCtx,
  copy: Doc<"applicationPackets">,
): Promise<ReturnType<typeof submittedRecord>> {
  const saved = await ctx.db
    .query("applicationAcademics")
    .withIndex("by_progress", (q) => q.eq("progressId", copy.progressId))
    .unique();
  if (saved) return JSON.parse(saved.snapshot);
  // Receipts issued before evidence snapshots have totals but no complete
  // scoring trace. Never substitute the applicant's current files or score.
  const { packet } = copy;
  const sources: SubmittedSource[] = await Promise.all(
    packet.files.map(async (f) => {
      const item = await ctx.db
        .query("applicationFiles")
        .withIndex("by_progress_key", (q) =>
          q.eq("progressId", copy.progressId).eq("key", f.key),
        )
        .unique();
      if (!item?.file.reading || !item.file.checkedKind) throw denied();
      const kind = item.file.checkedKind;
      const target: SubmittedSource["target"] =
        kind === "school"
          ? { kind, school: f.title }
          : kind === "teas"
            ? { kind }
            : { kind: "supplemental", label: f.title };
      return {
        target,
        key: f.key,
        uploadedAt: f.uploadedAt,
        reading: item.file.reading,
      };
    }),
  );
  const [school, code] = packet.pathway.split(":");
  const release = await publishedProgram(
    ctx,
    school,
    code,
    undefined,
    packet.cohort,
  );
  const g = release?.guide;
  const guide =
    release?.revision === packet.ruleRevision &&
    g &&
    g.pathway.digest === packet.guideDigest
      ? {
          path: g.pathway,
          catalog: {
            guidance: g.guidance,
            pathName: g.pathway.name,
            index: {},
          },
        }
      : undefined;
  const [firstName, ...rest] = packet.applicant.name.split(" ");
  const data = submittedRecord(
    { firstName, lastName: rest.join(" ") },
    sources,
    guide,
    null,
    [],
    new Date(copy.signedAt),
  );
  return {
    ...data,
    points: packet.score ? { ...packet.score, rows: [] } : null,
  };
}

async function reading(ctx: QueryCtx, a: Access) {
  if (a.kind === "signed") {
    const data = await signedRecord(ctx, a.grant);
    return {
      ...data,
      canEdit: true,
      ruleRevision: a.grant.packet.ruleRevision,
      version: a.grant.version,
    };
  }
  const { student, grant, cohort, app } = a;
  const [school, code] = grant.pathway.split(":");
  const [pack, release] = await Promise.all([
    packet(ctx, student, grant),
    !app && cohort
      ? planningProgram(ctx, school, code, cohort)
      : publishedProgram(ctx, school, code, undefined, cohort || undefined),
  ]);
  const guide = release?.guide;
  const source =
    guide && release
      ? await profileFor(ctx, student, 2, { id: grant.pathway, release })
      : null;
  const catalog = source?.catalog;
  const reference =
    guide && catalog
      ? {
          path: guide.pathway,
          catalog: {
            ...catalog,
            guidance: guide.guidance,
            pathName: guide.pathway.name,
          },
        }
      : undefined;
  const { files, choices } = source
    ? confirmedRecords(source.profile, grant.pathway)
    : { files: [], choices: [] };
  // A program share covers only documents linked to this program. Filter
  // before scoring so other programs' evidence cannot appear in the trace.
  const uploaded = pack.record.documents.filter((d) => d.uploadedAt !== null);
  const fileMap: number[] = [];
  const visible = files.filter((f) => {
    if (!f.uploadedAt && !f.confirmedAt) return false;
    const index = uploaded.findIndex((d) => {
      const a = d.target,
        b = f.target;
      return (
        d.uploadedAt === f.uploadedAt &&
        a.fileKey === b.fileKey &&
        a.kind === b.kind &&
        (a.kind !== "school" ||
          (b.kind === "school" && a.school === b.school)) &&
        (a.kind !== "supplemental" ||
          (b.kind === "supplemental" && a.label === b.label))
      );
    });
    if (index < 0) return false;
    fileMap.push(index);
    return true;
  });
  let result = null;
  if (
    reference?.catalog.guidance.scoring &&
    (visible.length || choices.length)
  ) {
    try {
      result = compareSaved(
        reference.path,
        visible,
        choices,
        reference.catalog,
        undefined,
        grant.pathway,
      );
    } catch {
      /* Conflicting evidence must not appear as a zero. */
    }
  }
  const data = academicReview(
    pack.record,
    reference,
    result,
    choices,
    new Date(Date.now()),
    fileMap,
    release?.rules.gradeScale,
  );
  // Bind course positions to the entire visible record, including source edits,
  // program matches and term status, without storing a second copy of the files.
  const stamp = JSON.stringify([
    grant._id,
    pack.files.map(({ requirement, ...file }) => file),
    release?.revision,
    guide?.pathway.digest,
    cohort,
    data,
  ]);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(stamp),
  );
  const version = btoa(String.fromCharCode(...new Uint8Array(digest)));
  return {
    ...data,
    version,
    sections: rubricSections(guide?.pathway),
    // PDF permissions are independent of grade calculations and review versions.
    files: pack.files.map((f, i) => {
      const source = pack.sources[i];
      const allowed = source?.enabled && a.viewer.role !== "counselor";
      return {
        ...f,
        details: uploaded[i]?.items,
        previewOnly: true,
        ...(allowed ? { key: source.key, available: true } : {}),
      };
    }),
    archive: pack.archive,
    ruleRevision: release?.revision ?? null,
    canEdit: a.viewer.role !== "counselor" && !!release,
  };
}

// Disclose the reason for a restriction without returning any withheld fields.
function accessLevel(a: Access): NonNullable<ReviewData["access"]> {
  if (a.kind === "signed") return "signed";
  if (a.viewer.role === "counselor") return "counselor";
  if (a.grant.recordNotice !== 2) return "notice";
  return a.student.contactConsent && a.student.contactConsentAt
    ? "shared"
    : "contact";
}

// Contact data is not part of the grading fingerprint. Signed records use their snapshot.
async function personalInfo(ctx: QueryCtx, a: Access): Promise<PersonalInfo> {
  if (a.kind === "signed") {
    const { applicant, form } = a.grant.packet;
    return {
      name: applicant.name,
      email: applicant.email,
      phone: applicant.phone,
      mailing: applicant.mailing,
      collegeId: form.studentNumber,
      continuaId: await continuaId(a.app.studentId),
    };
  }
  const s = a.student;
  const identity = {
    name: studentName(s),
    continuaId: await continuaId(s._id),
  };
  if (accessLevel(a) !== "shared") return identity;
  const m = s.mailing;
  return {
    ...identity,
    preferred: s.preferredFirstName,
    email: s.userId ? (await ctx.db.get(s.userId))?.email : undefined,
    phone: s.phone,
    mailing: m ? addressLines(m, s).join(", ") : undefined,
  };
}

const reviews = (ctx: QueryCtx, a: Access) =>
  ctx.db
    .query("applicantReviews")
    .withIndex("by_record", (q) =>
      q.eq("share", a.grant._id).eq("row", a.row).eq("cohort", a.cohort),
    )
    .order("desc");
export const profile = query({
  args: target,
  handler: async (ctx, args): Promise<ReviewData | null> => {
    const a = await access(ctx, args);
    if (!a) return null;
    const [data, old, personal] = await Promise.all([
      reading(ctx, a),
      // One lookback row lets the oldest visible review show an exact delta.
      reviews(ctx, a).take(13),
      personalInfo(ctx, a),
    ]);
    const latest = old[0];
    const selection =
      latest?.version === data.version
        ? { science: latest.science, relevant: latest.relevant }
        : data.baseline;
    const history = await Promise.all(
      old.slice(0, 12).map(async (r, index) => {
        const member = r.reviewer && r.role ? null : await ctx.db.get(r.member);
        return {
          at: r.at,
          reason: r.reason,
          reviewer: r.reviewer || member?.displayName || "Name unavailable",
          role: r.role ?? member?.role,
          ...historyChanges(data, r, old[index + 1]),
          current: r.version === data.version,
          revision: r.revision,
          values: r.values,
          included: r.included,
        };
      }),
    );
    return { ...data, selection, history, personal, access: accessLevel(a) };
  },
});
export const save = mutation({
  args: {
    ...target,
    version: v.string(),
    revision: v.number(),
    science: v.array(v.number()),
    relevant: v.array(v.number()),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const a = await access(ctx, args);
    if (!a || a.viewer.role === "counselor") throw denied();
    const [data, last] = await Promise.all([
      reading(ctx, a),
      reviews(ctx, a).first(),
    ]);
    if (
      !data.canEdit ||
      data.version !== args.version ||
      (last?.revision ?? 0) !== args.revision
    )
      throw stale();
    // Keep accepting an optional note from clients open during the rollout.
    const reason = args.reason?.trim();
    if (reason && reason.length > 500)
      throw new ConvexError("Note is too long.");
    const values = scopes.map((scope) => {
      try {
        return average(data, scope, args[scope]).value;
      } catch {
        throw new ConvexError("Choose each course in this record only once.");
      }
    });
    const actor = await ctx.db.get(a.viewer.membershipId);
    if (!actor) throw denied();
    await ctx.db.insert("applicantReviews", {
      reviewer: actor.displayName?.trim() || "Name unavailable",
      role: actor.role,
      ...reviewChanges(
        data,
        last?.version === data.version ? last : data.baseline,
        args,
      ),
      share: a.grant._id,
      row: a.row,
      cohort: a.cohort,
      revision: args.revision + 1,
      version: data.version,
      member: a.viewer.membershipId,
      included: includedCourses(data, args),
      science: args.science,
      relevant: args.relevant,
      ...(reason ? { reason } : {}),
      values,
      at: Date.now(),
    });
  },
});

const previewTarget = { ...target, key: v.string() };
async function approvedSource(ctx: QueryCtx, args: Target & { key: string }) {
  const a = await access(ctx, args);
  if (!a || a.kind !== "shared" || a.viewer.role === "counselor")
    throw denied();
  const record = await recordFor(ctx, a.student, a.grant.pathway);
  const files = await sharedSources(ctx, a.student, a.grant, record);
  const f = files.find((file) => file?.key === args.key);
  if (!f?.enabled) throw denied();
  const meta = await ctx.db.system.get("_storage", f.storageId);
  if (
    !meta ||
    meta.size !== f.size ||
    meta.size > maxBytes ||
    meta.contentType !== "application/pdf"
  )
    throw denied();
  return {
    id: f.storageId,
    hash: meta.sha256,
    member: a.viewer.membershipId,
    shareId: a.grant._id,
  };
}
export const previewSource = internalQuery({
  args: previewTarget,
  handler: approvedSource,
});
export const logPreview = internalMutation({
  args: { ...previewTarget, id: v.id("_storage") },
  handler: async (ctx, args) => {
    const source = await approvedSource(ctx, args);
    if (source.id !== args.id) throw denied();
    await ctx.db.insert("applicantDownloads", {
      shareId: source.shareId,
      programId: args.programId,
      member: source.member,
      key: args.key,
      at: Date.now(),
    });
  },
});
export const preview = action({
  args: previewTarget,
  handler: async (ctx, args): Promise<ArrayBuffer> => {
    const source = await ctx.runQuery(
      internal.applicantReview.previewSource,
      args,
    );
    const file = await ctx.storage.get(source.id);
    if (!file) throw denied();
    const bytes = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    if (btoa(String.fromCharCode(...new Uint8Array(digest))) !== source.hash)
      throw denied();
    // Check the exact share again after reading and record access atomically.
    await ctx.runMutation(internal.applicantReview.logPreview, {
      ...args,
      id: source.id,
    });
    return bytes;
  },
});
