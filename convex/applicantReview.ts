import {
  matchInput,
  applied,
  latestMatch,
  canPublish,
  identity,
  type Matching,
  type MatchRow,
} from "./courseDeterminations.ts";
import { ofKind } from "../program-review/model.ts";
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
import {
  filePurpose,
  type FilePurpose,
  documentEvent,
  undoPeriod,
  validEvent,
  type DocumentEvent,
} from "./profileEvent.ts";
import { linkEvidence, scoreSelections } from "./profileEvidence.ts";
import { currentStudent, profileFor } from "./onboarding.ts";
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
  selectionEdits,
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
  return sharedEvaluation(
    ctx,
    a.student,
    a.grant,
    a.cohort,
    !a.app,
    a.viewer.role !== "counselor",
  );
}
function scoped(
  ctx: QueryCtx,
  share: Doc<"recordShares">["_id"] | Doc<"applicationPackets">["_id"],
  cohort: string,
) {
  return ctx.db
    .query("applicantReviews")
    .withIndex("by_scope", (q) => q.eq("share", share).eq("cohort", cohort))
    .order("desc");
}

export async function sharedEvaluation(
  ctx: QueryCtx,
  student: Doc<"students">,
  grant: Doc<"recordShares">,
  cohort: string,
  planning: boolean,
  staff: boolean | "counts",
  cached?: Awaited<ReturnType<typeof publishedProgram>>,
) {
  const [school, code] = grant.pathway.split(":");
  const visibleReview = (
    q: import("convex/server").FilterBuilder<
      import("./_generated/dataModel").DataModel["applicantReviews"]
    >,
  ) =>
    // Only decisions are student-visible document events. Private annotations
    // must not change which review sets the student’s estimate or timestamp.
    q.or(
      q.eq(q.field("document"), undefined),
      q.eq(q.field("document.action"), "approve"),
      q.eq(q.field("document.action"), "decline"),
      q.eq(q.field("document.action"), "clear"),
    );
  const [pack, release, last] = await Promise.all([
    packet(ctx, student, grant),
    cached !== undefined
      ? cached
      : planning && cohort
        ? planningProgram(ctx, school, code, cohort)
        : publishedProgram(ctx, school, code, undefined, cohort || undefined),
    staff
      ? scoped(ctx, grant._id, cohort).first()
      : scoped(ctx, grant._id, cohort).filter(visibleReview).first(),
  ]);
  const guide = release?.guide;
  const source =
    guide && release
      ? await profileFor(ctx, student, 2, {
          id: grant.pathway,
          // A draft uses publishedProgram, which pins the rules but omits
          // the cohort field that onboarding includes in the pick identity.
          release: { ...release, cohort: cohort || undefined },
        })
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
  const { files: inputFiles, choices } = source
    ? confirmedRecords(source.profile, grant.pathway)
    : { files: [], choices: [] };
  // A program share covers only documents linked to this program. Filter
  // before scoring so other programs' evidence cannot appear in the trace.
  const uploaded = pack.record.documents.filter((d) => d.uploadedAt !== null);
  const fileMap: number[] = [];
  const visible = inputFiles.filter((f) => {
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
  const originals = uploaded.map((d) =>
    source?.profile.documents.find((row) => {
      const x = row.target,
        y = d.target;
      return (
        row.file?.uploadedAt === d.uploadedAt &&
        x.kind === y.kind &&
        x.fileKey === y.fileKey &&
        (x.kind !== "school" ||
          (y.kind === "school" && x.school === y.school)) &&
        (x.kind !== "supplemental" ||
          (y.kind === "supplemental" && x.label === y.label))
      );
    }),
  );
  // Compute file support on the original set, then score again without rejected evidence.
  // This keeps a rejected upload findable under its original requirement.
  function assess(excluded: Set<number>, links?: string[][]) {
    const map: number[] = [];
    const inputs = visible.flatMap((f, i) => {
      const idx = fileMap[i];
      if (excluded.has(idx)) return [];
      map.push(idx);
      if (
        !links ||
        f.target.kind !== "school" ||
        links[idx]?.includes("points-degree") ||
        !f.reading.record
      )
        return [f];
      return [
        {
          ...f,
          reading: {
            ...f.reading,
            record: { ...f.reading.record, awards: [] },
          },
        },
      ];
    });
    let result = null;
    if (
      reference?.catalog.guidance.scoring &&
      (inputs.length || choices.length || visible.length)
    ) {
      try {
        result = compareSaved(
          reference.path,
          inputs,
          choices,
          reference.catalog,
          undefined,
          grant.pathway,
        );
      } catch {
        /* Conflicting evidence must not appear as zero. */
      }
    }
    return academicReview(
      pack.record,
      reference,
      result,
      choices,
      new Date(Date.now()),
      map,
      release?.rules.gradeScale,
    );
  }
  const data = assess(new Set());
  const { sections, scienceSources, unresolvedScience } = source
    ? linkEvidence(
        data,
        {
          ...source.profile,
          draft: {
            ...source.profile.draft,
            sciencePicks: student.sciencePicks,
          },
        },
        grant.pathway,
        originals,
      )
    : { sections: [], scienceSources: {}, unresolvedScience: 0 };
  // Bind course positions to the entire visible record, including source edits,
  // program matches and term status, without storing a second copy of the files.
  const stamp = JSON.stringify([
    grant._id,
    pack.files.map(({ requirement, ...file }) => file),
    release?.revision,
    guide?.pathway.digest,
    cohort,
    data,
    sections,
    scienceSources,
    unresolvedScience,
  ]);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(stamp),
  );
  const version = btoa(String.fromCharCode(...new Uint8Array(digest)));
  const declined = new Set<number>();
  const files = await Promise.all(
    pack.files.map(async (f, i): Promise<ReviewData["files"][number]> => {
      const src = pack.sources[i];
      const available = !!src?.enabled && !!staff;
      const notes: NonNullable<typeof f.notes> = [];
      const activity: NonNullable<typeof f.activity> = [];
      const pendingDeletes: NonNullable<typeof f.pendingDeletes> = [];
      let decision: DocumentEvent | undefined;
      if (src && last) {
        const events = ctx.db
          .query("applicantReviews")
          .withIndex("by_document", (q) =>
            q
              .eq("share", grant._id)
              .eq("cohort", cohort)
              .eq("document.key", src.key),
          )
          .order("desc");
        const permitted = available ? events : events.filter(visibleReview);
        const states = new Map<number, { by: string; at: number } | null>();
        // Newest first. Keep original geometry in the private event history.
        const removed = new Map<number, boolean>();
        const bounds = new Map<number, NonNullable<DocumentEvent["area"]>>();
        const deleting = new Map<number, { at: number; by: string } | null>();
        for await (const e of permitted) {
          const doc = e.document!;
          if (doc.action === "redacted") continue;
          const origin = doc.action === "comment" || doc.action === "highlight";
          const id = origin ? e.revision : doc.noteRevision;
          if (
            doc.action === "deleteAnnotation" ||
            doc.action === "cancelDelete"
          ) {
            if (!deleting.has(doc.noteRevision!))
              deleting.set(
                doc.noteRevision!,
                doc.action === "deleteAnnotation"
                  ? { at: e.at, by: e.reviewer ?? "Staff" }
                  : null,
              );
          }
          const pending = id && deleting.get(id);
          if (pending) {
            if (origin && staff === true)
              pendingDeletes.push({
                revision: e.revision,
                expiresAt: pending.at + undoPeriod,
                by: pending.by,
                highlight: !!doc.area,
              });
            continue;
          }
          if (available && staff === true)
            activity.push({
              action: doc.action,
              reviewer: e.reviewer ?? "Staff",
              at: e.at,
              revision: e.revision,
              noteRevision: id,
              area: doc.area,
              reason: doc.action === "decline" ? doc.message : undefined,
            });
          if (
            doc.action === "deleted" ||
            doc.action === "deleteAnnotation" ||
            doc.action === "cancelDelete"
          )
            continue;
          if (doc.action === "resizeHighlight") {
            if (available && doc.area && !bounds.has(doc.noteRevision!))
              bounds.set(doc.noteRevision!, doc.area);
          } else if (
            doc.action === "removeHighlight" ||
            doc.action === "restoreHighlight"
          ) {
            if (available && !removed.has(doc.noteRevision!))
              removed.set(doc.noteRevision!, doc.action === "removeHighlight");
          } else if (doc.action === "resolve" || doc.action === "reopenNote") {
            if (available && !states.has(doc.noteRevision!))
              states.set(
                doc.noteRevision!,
                doc.action === "resolve"
                  ? { by: e.reviewer ?? "Staff", at: e.at }
                  : null,
              );
          } else if (origin) {
            // A standalone comment never needs resolution. Only active regions
            // belong in the legacy pool tally.
            if (
              available &&
              (staff === true || (doc.area && !removed.get(e.revision)))
            )
              notes.push({
                message: doc.message ?? "",
                resolved: doc.area
                  ? (states.get(e.revision) ?? undefined)
                  : undefined,
                ...(removed.get(e.revision)
                  ? { highlightRemoved: true as const }
                  : { area: bounds.get(e.revision) ?? doc.area }),
                revision: e.revision,
                reviewer: e.reviewer ?? "Staff",
                at: e.at,
              });
          } else if (!decision) {
            decision = doc;
            if (doc.action === "decline") declined.add(i);
            if (!available) break;
          }
        }
      }
      return {
        ...f,
        pages: originals[i]?.file?.reading?.pages,
        sections: sections[i] ?? [],
        details: uploaded[i]?.items,
        previewOnly: true,
        ...(decision && decision.action !== "clear" ? { decision } : {}),
        ...(available
          ? {
              key: src!.key,
              available: true,
              canDownload: grant.recordNotice === 2,
              notes,
              ...(staff === true ? { activity, pendingDeletes } : {}),
            }
          : {}),
      };
    }),
  );
  const selection =
    last?.version === version
      ? { science: last.science, relevant: last.relevant }
      : data.baseline;
  if (
    declined.size ||
    originals.some((d) => d && "awardExpected" in d && d.awardExpected)
  ) {
    const reviewed = assess(declined, sections);
    data.points = reviewed.points;
    if (declined.size) {
      data.overall = reviewed.overall;
      if ([...declined].some((i) => files[i]?.type === "Exam"))
        data.exam = reviewed.exam?.matched ? reviewed.exam : null;
      for (const c of data.courses) {
        if (c.sources.length && c.sources.every((s) => declined.has(s.index))) {
          c.value = null;
          c.excludedByReview = true;
        }
      }
    }
  }
  const decisions = last
    ? await applied(ctx, grant, cohort, version, data.courses)
    : new Map<number, import("./courseDeterminations.ts").Determination>();
  let matching: Matching | undefined;
  if (
    staff === true &&
    guide &&
    release &&
    grant.recordNotice === 2 &&
    student.userId
  ) {
    const practice = !!(await ctx.db.get(student.userId))?.tester;
    const policyKey = JSON.stringify([
      cohort,
      release.revision,
      guide.pathway.digest,
    ]);
    const options = ofKind(guide.pathway, "course").map((r) => ({
      key: r.key,
      title: r.title,
    }));
    const rows: MatchRow[] = [];
    const cache = new Map<
      string,
      Promise<Awaited<ReturnType<typeof latestMatch>>>
    >();
    await Promise.all(
      data.courses.map(async (c, index) => {
        const file = c.sources[0]?.index;
        const d = originals[file];
        if (
          !d ||
          d.target.kind !== "school" ||
          !files[file]?.available ||
          !("collegeId" in d) ||
          d.file?.checkedKind !== "school" ||
          d.file.nameMatch === "different" ||
          d.file.reading?.record?.kind === "schedule"
        )
          return;
        const code = identity(c, d.collegeId);
        if (!code) return;
        let task = cache.get(code);
        if (!task) {
          task = latestMatch(ctx, grant.programId, practice, policyKey, code);
          cache.set(code, task);
        }
        const previous = await task;
        const current = decisions.get(index);
        rows.push({
          index,
          identity: code,
          ...(previous?.active
            ? {
                saved: {
                  reference: previous._id,
                  target: previous.target,
                  at: previous.at,
                },
              }
            : {}),
          ...(current && current.action !== "withdraw" ? { current } : {}),
        });
      }),
    );
    matching = {
      practice,
      release: policyKey,
      options,
      canPublish: false,
      rows: rows.sort((a, b) => a.index - b.index),
    };
  }
  const policy = reference?.catalog.guidance.scoring;
  scoreSelections(
    data,
    selection,
    scienceSources,
    declined,
    policy?.partialScience === false ? policy.scienceKeys : [],
  );
  return {
    ...data,
    selection,
    version,
    files,
    scienceSources,
    unresolvedScience,
    matching,
    courseDecisions: [...decisions.values()].flatMap((d) =>
      d.action === "withdraw" || data.courses[d.index]?.excludedByReview
        ? []
        : [
            {
              course: d.label,
              requirement: d.title,
              confirmed: d.action !== "deny",
            },
          ],
    ),
    sections: rubricSections(guide?.pathway),
    archive: pack.archive,
    ruleRevision: release?.revision ?? null,
    canEdit: staff && !!release,
    digest: guide?.pathway.digest,
    college: guide?.school,
    programName: release?.name ?? grant.pathway,
    reviewedAt: last?.at,
  };
}

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const s = await currentStudent(ctx);
    const grants = await ctx.db
      .query("recordShares")
      .withIndex("by_student_program", (q) => q.eq("studentId", s._id))
      .collect();
    const results = [];
    for (const grant of grants) {
      if (!(await authorized(ctx, grant))) continue;
      const cohort =
        s.cohorts?.find((c) => c.program === grant.pathway)?.name ?? "";
      const app = await ctx.db
        .query("applicationProgress")
        .withIndex("by_application", (q) =>
          q
            .eq("studentId", s._id)
            .eq("programId", grant.programId)
            .eq("cohort", cohort),
        )
        .first();
      const d = await sharedEvaluation(ctx, s, grant, cohort, !app, false);
      results.push({
        program: grant.pathway,
        college: d.college,
        digest: d.digest,
        name: d.programName,
        cohort,
        reviewedAt: d.reviewedAt,
        courseDecisions: d.courseDecisions,
        gpas: scopes.map((scope) => {
          const g = average(d, scope, d.selection[scope]);
          return {
            scope,
            value: g.value,
            units: g.weight,
            qualityPoints: g.total,
            courses: d.selection[scope].map((i) => ({
              code: d.courses[i].code,
              term: d.courses[i].term,
              counted: d.courses[i].value !== null,
            })),
          };
        }),
        points: d.points && {
          documented: d.points.documented,
          projected: d.points.projected,
          maximum: d.points.maximum,
          rows: d.points.rows.map(
            ({ key, documented, projected, scored, summary, band, why }) => ({
              key,
              documented,
              projected,
              scored,
              summary,
              band,
              why,
            }),
          ),
        },
        documents: d.files.flatMap((f) =>
          f.decision
            ? [
                {
                  name: f.label,
                  decision: f.decision.action,
                  feedback: f.decision.message,
                },
              ]
            : [],
        ),
      });
    }
    return results;
  },
});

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
  scoped(ctx, a.grant._id, a.cohort);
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
        const prior = old[index + 1];
        // Positions only mean something within one academic version. Never guess
        // which attempt changed from a course code or a display string.
        const previous =
          prior?.version === r.version
            ? prior
            : r.revision === 1 || prior
              ? data.baseline
              : undefined;
        const edits =
          !r.determination &&
          !r.document &&
          r.version === data.version &&
          previous
            ? selectionEdits(previous, r)
            : [];
        const targets = [true, false].flatMap((added) =>
          edits.filter((e) => e.added === added).map((e) => e.index),
        );
        return {
          at: r.at,
          reason:
            r.determination && a.viewer.role === "counselor"
              ? undefined
              : r.reason,
          reviewer: r.reviewer || member?.displayName || "Name unavailable",
          role: r.role ?? member?.role,
          ...(r.determination
            ? { determination: r.determination }
            : r.document
              ? {
                  document: {
                    ...r.document,
                    label:
                      data.files.find((f) => f.key === r.document?.key)
                        ?.label ?? "Earlier file",
                  },
                }
              : historyChanges(data, r, old[index + 1])),
          ...(targets.length &&
          targets.length === (r.added?.length ?? 0) + (r.removed?.length ?? 0)
            ? { courseTargets: targets }
            : {}),
          current: r.version === data.version,
          revision: r.revision,
          values: r.values,
          included: r.included,
        };
      }),
    );
    const allowed = history.filter(
      (h) =>
        !("document" in h) ||
        data.files.some(
          (f) =>
            f.available &&
            f.key === h.document?.key &&
            h.document?.action !== "redacted" &&
            !f.pendingDeletes?.some(
              (p) => p.revision === (h.document?.noteRevision ?? h.revision),
            ),
        ),
    );
    return {
      ...data,
      selection,
      history: allowed,
      ...("matching" in data && data.matching
        ? {
            matching: {
              ...data.matching,
              canPublish: canPublish(a.viewer.role),
            },
          }
        : {}),
      revision: latest?.revision ?? 0,
      personal,
      access: accessLevel(a),
    };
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

const previewTarget = {
  ...target,
  key: v.string(),
  purpose: v.optional(filePurpose),
};
async function approvedSource(
  ctx: QueryCtx,
  args: Target & { key: string; purpose?: FilePurpose },
) {
  const a = await access(ctx, args);
  if (!a || a.kind !== "shared" || a.viewer.role === "counselor")
    throw denied();
  if (args.purpose && args.purpose !== "preview" && a.grant.recordNotice !== 2)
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
export const reviewDocument = mutation({
  args: {
    ...target,
    version: v.string(),
    revision: v.number(),
    event: documentEvent,
  },
  handler: async (ctx, args) => {
    const a = await access(ctx, args);
    if (!a || a.kind !== "shared" || a.viewer.role === "counselor")
      throw denied();
    const event = {
      ...args.event,
      message: args.event.message?.trim() || undefined,
    };
    const [verified, d, last, member] = await Promise.all([
      approvedSource(ctx, { ...args, key: event.key }),
      reading(ctx, a),
      reviews(ctx, a).first(),
      ctx.db.get(a.viewer.membershipId),
    ]);
    if (!member || !d.canEdit || !verified || !("selection" in d))
      throw denied();
    if (d.version !== args.version || (last?.revision ?? 0) !== args.revision)
      throw stale();
    const file = d.files.find((f) => f.key === event.key && f.available);
    if (!file || !validEvent(event, file.pages ?? 0))
      throw new ConvexError("Check the note, page and highlighted area.");
    if (event.action === "deleteAnnotation") {
      if (!file.notes?.some((n) => n.revision === event.noteRevision))
        throw stale();
    } else if (event.action === "cancelDelete") {
      const pending = file.pendingDeletes?.find(
        (n) => n.revision === event.noteRevision,
      );
      if (!pending || Date.now() >= pending.expiresAt) throw stale();
    } else if (
      event.action === "removeHighlight" ||
      event.action === "restoreHighlight"
    ) {
      const note = file.notes?.find((n) => n.revision === event.noteRevision);
      if (
        !note ||
        (event.action === "removeHighlight"
          ? !note.area
          : !note.highlightRemoved)
      )
        throw stale();
    } else if (event.action === "resizeHighlight") {
      const note = file.notes?.find((n) => n.revision === event.noteRevision);
      const a = note?.area,
        b = event.area;
      if (
        !a ||
        !b ||
        note.resolved ||
        a.page !== b.page ||
        (a.left === b.left &&
          a.top === b.top &&
          a.width === b.width &&
          a.height === b.height)
      )
        throw stale();
    } else if (event.action === "resolve" || event.action === "reopenNote") {
      const note = file.notes?.find((n) => n.revision === event.noteRevision);
      if (!note?.area || !!note.resolved === (event.action === "resolve"))
        throw stale();
    } else if (
      event.action !== "comment" &&
      event.action === (file.decision?.action ?? "clear")
    )
      throw stale();
    const inserted = await ctx.db.insert("applicantReviews", {
      share: a.grant._id,
      row: a.row,
      cohort: a.cohort,
      member: a.viewer.membershipId,
      role: member.role,
      reviewer: member.displayName?.trim() || "Name unavailable",
      revision: args.revision + 1,
      version: d.version,
      document: event,
      at: Date.now(),
      ...d.selection,
      included: [],
      values: [],
    });
    if (event.action === "deleteAnnotation")
      await ctx.scheduler.runAfter(
        undoPeriod,
        internal.applicantReview.finishDeletion,
        { id: inserted },
      );
  },
});

// Keep revision order and academic snapshots intact. Erase the annotation and
// each of its older rectangles, retaining only a content-free deletion receipt.
export const finishDeletion = internalMutation({
  args: { id: v.id("applicantReviews") },
  handler: async (ctx, { id }) => {
    const request = await ctx.db.get(id);
    if (!request || request.document?.action !== "deleteAnnotation") return;
    const { key, noteRevision } = request.document;
    if (!noteRevision || Date.now() < request.at + undoPeriod) return;
    const rows = await ctx.db
      .query("applicantReviews")
      .withIndex("by_document", (q) =>
        q
          .eq("share", request.share)
          .eq("cohort", request.cohort)
          .eq("document.key", key),
      )
      .filter((q) =>
        q.or(
          q.eq(q.field("revision"), noteRevision),
          q.eq(q.field("document.noteRevision"), noteRevision),
        ),
      )
      .order("desc")
      .collect();
    // A canceled request, even one followed by another delete, cannot purge data.
    if (
      rows[0]?._id !== id ||
      !rows.some(
        (r) =>
          r.revision === noteRevision &&
          (r.document?.action === "highlight" ||
            r.document?.action === "comment"),
      )
    )
      return;
    for (const row of rows) {
      await ctx.db.patch(row._id, {
        document: { key, action: row._id === id ? "deleted" : "redacted" },
      });
    }
  },
});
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
      purpose: args.purpose ?? "preview",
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

export const determineCourse = mutation({
  args: {
    ...target,
    version: v.string(),
    revision: v.number(),
    input: matchInput,
  },
  handler: async (ctx, args) => {
    const a = await access(ctx, args);
    if (
      !a ||
      a.kind !== "shared" ||
      a.viewer.role === "counselor" ||
      a.grant.recordNotice !== 2
    )
      throw denied();
    const [d, last, actor] = await Promise.all([
      reading(ctx, a),
      reviews(ctx, a).first(),
      ctx.db.get(a.viewer.membershipId),
    ]);
    if (!actor || !d.canEdit || !("matching" in d) || !d.matching)
      throw denied();
    const { action, index, target, publish, expected } = args.input;
    const basis = args.input.basis?.trim();
    const { practice, release, rows, options } = d.matching;
    const row = rows.find((r) => r.index === index);
    const course = d.courses[index];
    const option = options.find((o) => o.key === target);
    if (
      !row ||
      !course ||
      !option ||
      (last?.revision ?? 0) !== args.revision ||
      args.version !== d.version ||
      row.saved?.reference !== expected
    )
      throw stale();
    if ((publish || action === "retire") && !canPublish(actor.role))
      throw denied();
    if (publish && (action !== "confirm" || row.saved)) throw stale();
    if (
      (action === "reuse" || action === "retire") &&
      row.saved?.target !== target
    )
      throw stale();
    if (action === "withdraw" && row.current?.target !== target) throw stale();
    if (action !== "withdraw" && action !== "retire" && row.current)
      throw new ConvexError(
        "Withdraw the existing decision before changing it.",
      );
    if (
      action !== "retire" &&
      action !== "withdraw" &&
      course.selectedScienceKey &&
      course.selectedScienceKey !== target
    )
      throw new ConvexError("Review the selected science requirement.");
    if (
      ((action === "confirm" || action === "deny" || action === "retire") &&
        !basis) ||
      (basis?.length ?? 0) > 500
    )
      throw new ConvexError(
        "Enter the basis for this determination in 500 characters or fewer.",
      );
    let reference =
      action === "reuse" || action === "retire" ? expected : undefined;
    const at = Date.now();
    if (publish || action === "retire") {
      reference = await ctx.db.insert("courseEquivalencies", {
        programId: args.programId,
        practice,
        release,
        identity: row.identity,
        target,
        active: publish,
        member: actor._id,
        at,
      });
    }
    await ctx.db.insert("applicantReviews", {
      share: a.grant._id,
      row: a.row,
      cohort: a.cohort,
      member: actor._id,
      role: actor.role,
      reviewer: actor.displayName?.trim() || "Name unavailable",
      revision: args.revision + 1,
      version: d.version,
      at,
      ...d.selection,
      values: [],
      included: [],
      determination: {
        index,
        action,
        target,
        title: option.title,
        label: [course.code, course.school, course.term].join(" · "),
        publish,
        ...(reference ? { reference } : {}),
      },
      ...(basis ? { reason: basis } : {}),
    });
  },
});

// Operator-only release check. Never return names, courses, file IDs or access tokens.
// Read the persisted picks independently of the program's saved GPA overrides.
export const selectionAudit = internalQuery({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { cursor }) => {
    const batch = await ctx.db
      .query("students")
      .paginate({ cursor, numItems: 3 });
    const stats = {
      active: 0,
      picks: 0,
      shared: 0,
      unshared: 0,
      verified: 0,
      stale: 0,
      missingUpload: 0,
      changedRelease: 0,
      unresolvedRow: 0,
      mismatches: 0,
      degreeFiles: 0,
      overrides: 0,
    };
    for (const s of batch.page) {
      if (!s.userId || s.completedAt === undefined) continue;
      const u = await ctx.db.get(s.userId);
      if (u?.status !== "active" || u.role !== "student") continue;
      stats.active++;
      const grants = await ctx.db
        .query("recordShares")
        .withIndex("by_student_program", (q) => q.eq("studentId", s._id))
        .collect();
      const picks = (s.sciencePicks ?? []).filter(
        (p) => p.source && p.program.startsWith("long-beach-city-college:"),
      );
      stats.picks += picks.length;
      let seen = 0;
      for (const grant of grants) {
        if (
          !grant.pathway.startsWith("long-beach-city-college:") ||
          !(await authorized(ctx, grant))
        )
          continue;
        const cohort =
          s.cohorts?.find((c) => c.program === grant.pathway)?.name ?? "";
        const app = await ctx.db
          .query("applicationProgress")
          .withIndex("by_application", (q) =>
            q
              .eq("studentId", s._id)
              .eq("programId", grant.programId)
              .eq("cohort", cohort),
          )
          .first();
        const record = await sharedEvaluation(
          ctx,
          s,
          grant,
          cohort,
          !app,
          false,
        );
        stats.shared++;
        const stored = picks.filter((p) => p.program === grant.pathway);
        seen += stored.length;
        const docs = await ctx.db
          .query("transcripts")
          .withIndex("by_student_school", (q) => q.eq("studentId", s._id))
          .collect();
        for (const p of stored) {
          const src = p.source!;
          const file = docs.find(
            (d) =>
              d.collegeId === src.collegeId &&
              d.fileKey === src.fileKey &&
              d.file?.uploadedAt === src.uploadedAt,
          );
          const row = record.courses.findIndex(
            (c) => c.selectedScienceKey === p.key,
          );
          const index = record.scienceSources[row];
          if (row < 0) {
            if (!file) stats.missingUpload++;
            else if (
              !record.digest ||
              p.release !==
                JSON.stringify([cohort, record.ruleRevision, record.digest])
            )
              stats.changedRelease++;
            else stats.unresolvedRow++;
            stats.stale++;
            continue;
          }
          const match = record.courses[row].sources.some(
            (r) => r.index === index && r.itemKey === "course-" + src.index,
          );
          if (
            !file ||
            !match ||
            record.files[index]?.at !== src.uploadedAt ||
            !record.baseline.science.includes(row)
          )
            stats.mismatches++;
          else stats.verified++;
        }
        const awards = docs.filter((d) => d.awardExpected && d.file);
        for (const f of record.files.filter(
          (f) =>
            f.type === "Transcript" && f.sections?.includes("points-degree"),
        )) {
          if (awards.length && !awards.some((d) => d.file?.uploadedAt === f.at))
            stats.mismatches++;
          stats.degreeFiles++;
        }
        if (
          JSON.stringify(record.selection.science) !==
          JSON.stringify(record.baseline.science)
        )
          stats.overrides++;
      }
      stats.unshared += picks.length - seen;
    }
    return { stats, cursor: batch.isDone ? null : batch.continueCursor };
  },
});
