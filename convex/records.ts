import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import {
  env,
  mutation,
  query,
  type QueryCtx,
  type MutationCtx,
} from "./_generated/server.js";
import type { Doc, Id } from "./_generated/dataModel";
import {
  currentStudent,
  documentsFor,
  originalDocuments,
  releasedPlans,
} from "./onboarding.ts";
import { find, slot } from "./transcripts.ts";
import { requirements } from "./evidence.ts";
import {
  continuaId,
  sessionReceipts,
  workspaces,
  revokeGrant,
} from "./poolInterests.ts";
import { requireProgram } from "./portals.ts";
import { evidence, qualify, selectedPlans } from "./intake.ts";
import {
  recordItems,
  cleanCourse,
  courseKey,
  correction,
  coursework,
} from "./recordFields.ts";

type Student = Doc<"students">;
async function owner(ctx: QueryCtx, requireComplete = false) {
  const s = await currentStudent(ctx);
  if (
    s.completedAt === undefined &&
    (requireComplete ||
      env.CONVEX_CLOUD_URL !== "https://abundant-crocodile-963.convex.cloud")
  )
    throw new ConvexError("Complete student setup first.");
  return s;
}
function pathways(s: Student) {
  const schools = s.schools ?? [];
  return qualify(schools, s.pathways ?? []);
}
export const studentName = (s: Student) =>
  [s.firstName, s.lastName].filter(Boolean).join(" ");
const plansFor = (ctx: QueryCtx, s: Student) =>
  ctx.db
    .query("recordCourses")
    .withIndex("by_student", (q) => q.eq("studentId", s._id))
    .collect();

export async function recordFor(ctx: QueryCtx, s: Student, pathway?: string) {
  const staff = pathway !== undefined;
  const rules = await releasedPlans(ctx, s.schools ?? [], s.cohorts);
  const programs = selectedPlans(
    { schools: s.schools ?? [], pathways: pathways(s) },
    rules,
  ).filter((p) => !staff || p.id === pathway);
  const [docs, plans] = await Promise.all([
    documentsFor(ctx, s, true, true),
    plansFor(ctx, s),
  ]);
  const titles = docs.some((d) => "requirement" in d && d.requirement)
    ? requirements(
        { schools: s.schools ?? [], pathways: programs.map((p) => p.id) },
        s.documentRequests ?? [],
        [],
        rules,
      )
    : [];
  const links = programs.map((p) => ({
    id: p.id,
    ...evidence([p], s.responses ?? [], s.documentRequests ?? []),
  }));
  const documents = docs.map((d) => {
    const target = d.target,
      f = d.file,
      r = f?.checkedKind && f.reading;
    const requirement = "requirement" in d ? d.requirement : undefined;
    const linked = links
      .filter(
        (p) =>
          target.kind === "school" ||
          (target.kind === "teas"
            ? p.teas
            : requirement
              ? requirement.program === p.id
              : p.labels.includes(target.label) ||
                p.assigned.includes(target.label)),
      )
      .map((p) => p.id);
    return {
      target,
      linked,
      requirement:
        requirement &&
        (titles.find(
          (t) => t.program === requirement.program && t.key === requirement.key,
        )?.title ??
          (target.kind === "supplemental" &&
          linked.includes(requirement.program)
            ? target.label
            : undefined)),
      uploadedAt: f?.uploadedAt ?? null,
      ...(!staff && f ? { name: f.name, nameMatch: f.nameMatch } : {}),
      readable: !!r && r.method !== "unreadable",
      needsAttention:
        !!r &&
        ((target.kind === "school" && !r.record?.courses.length) ||
          (target.kind === "teas" && !r.record?.exams?.length)),
      items:
        r && r.method !== "unreadable"
          ? recordItems(
              r,
              f?.corrections,
              staff,
              target.kind === "school" ? target.school : undefined,
            )
          : [],
    };
  });
  return {
    studentName: studentName(s),
    setupPending: s.completedAt === undefined,
    syllabi: (
      await ctx.db
        .query("courseSyllabi")
        .withIndex("by_student_anchor", (q) => q.eq("studentId", s._id))
        .collect()
    ).map(({ _id, anchor, code, school, term, uploadedAt }) => ({
      id: _id,
      anchor,
      code,
      school,
      term,
      uploadedAt,
    })),
    programs: programs.map(({ id, college, name, cohort }) => ({
      id,
      college,
      name,
      ...(cohort ? { cohort } : {}),
    })),
    documents:
      pathway === undefined
        ? documents
        : documents.filter((d) => d.linked.includes(pathway)),
    plans: plans.map(({ _id, course, school, updatedAt }) => ({
      id: _id,
      course,
      school,
      updatedAt,
    })),
  };
}
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const student = await owner(ctx);
    return {
      ...(await recordFor(ctx, student)),
      continuaId: await continuaId(student._id),
      receipts: await sessionReceipts(ctx, student._id),
    };
  },
});

// A correction belongs to a single extracted row in a single file version.
// It never overwrites the OCR result or becomes an admissions verification.
export const correct = mutation({
  args: {
    ...slot,
    key: v.string(),
    values: v.record(v.string(), v.string()),
    note: v.string(),
    previous: v.union(v.null(), v.number()),
    reset: v.optional(v.boolean()),
  },
  handler: async (ctx, a) => {
    const s = await owner(ctx);
    const { row } = await find(ctx, a.target, a.uploadedAt);
    const f = row?.file;
    if (
      !row ||
      !f?.checkedKind ||
      !f.reading ||
      f.reading.method === "unreadable"
    )
      throw new ConvexError("Check the original document first.");
    const item = recordItems(
      f.reading,
      f.corrections,
      false,
      a.target.kind === "school" ? a.target.school : undefined,
    ).find((i) => i.key === a.key);
    if (!item || (item.change?.at ?? null) !== a.previous)
      throw new ConvexError("This entry changed. Reopen it and try again.");
    const corrections = (f.corrections ?? []).filter((c) => c.key !== a.key);
    if (!a.reset) {
      const next = correction(item, a.values, a.note, f.reading.pages);
      const campus = next.values.campus;
      if (
        campus &&
        !(await ctx.db
          .query("collegeDirectory")
          .withIndex("by_name", (q) => q.eq("name", campus))
          .first())
      )
        throw new ConvexError("Choose a college from the directory.");
      corrections.push({
        ...next,
        at: Math.max(Date.now(), (a.previous ?? 0) + 1),
      });
    }
    if (a.reset && !item.change)
      throw new ConvexError("No correction to restore.");
    if (item.key.startsWith("course-")) {
      const next = corrections.find((c) => c.key === item.key);
      await ctx.db.insert("recordHistory", {
        studentId: s._id,
        actorId: s.userId,
        source: {
          documentId: row._id,
          uploadedAt: f.uploadedAt,
          key: item.key,
        },
        at: next?.at ?? Math.max(Date.now(), (a.previous ?? 0) + 1),
        action: next ? "Corrected" : "Restored",
        before: { ...item.values, note: item.change?.note ?? "" },
        after: { ...item.original, ...next?.values, note: next?.note ?? "" },
      });
    }
    await ctx.db.patch(row._id, { file: { ...f, corrections } });
  },
});
async function existing(
  ctx: QueryCtx,
  s: Student,
  id: Id<"recordCourses">,
  updatedAt?: number,
) {
  const row = await ctx.db.get(id);
  if (row?.studentId !== s._id || row.updatedAt !== updatedAt)
    throw new ConvexError(
      "This course changed or is unavailable. Reopen your record.",
    );
  return row;
}
function snapshot(row: Pick<Doc<"recordCourses">, "school" | "course">) {
  const { units, ...course } = row.course;
  return { ...course, units: String(units), campus: row.school };
}

export const history = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const s = await owner(ctx);
    const results = await ctx.db
      .query("recordHistory")
      .withIndex("by_student", (q) => q.eq("studentId", s._id))
      .order("desc")
      .paginate(paginationOpts);
    return {
      ...results,
      page: results.page.map(({ _id, at, action, before, after, source }) => ({
        id: _id,
        at,
        action,
        before,
        after,
        manualId: "manualId" in source ? source.manualId : undefined,
      })),
    };
  },
});

export const saveCourse = mutation({
  args: {
    id: v.optional(v.id("recordCourses")),
    updatedAt: v.optional(v.number()),
    course: coursework,
  },
  handler: async (ctx, a) => {
    const s = await owner(ctx);
    const old = a.id ? await existing(ctx, s, a.id, a.updatedAt) : null;
    const course = cleanCourse(a.course);
    const entry = await ctx.db
      .query("collegeDirectory")
      .withIndex("by_unit", (q) => q.eq("unit", course.collegeId))
      .unique();
    if (!entry) throw new ConvexError("Choose a college from the directory.");
    const school = entry.name;
    const key = courseKey({
      code: course.code,
      term: course.term,
      campus: school,
    });
    if (!key)
      throw new ConvexError("Enter a specific college, course code and term.");
    const [plans, docs] = await Promise.all([
      plansFor(ctx, s),
      documentsFor(ctx, s, true, true),
    ]);
    if (
      plans.some(
        (p) =>
          p._id !== a.id &&
          courseKey({
            code: p.course.code,
            campus: p.school,
            term: p.course.term,
          }) === key,
      ) ||
      docs.some(
        (d) =>
          d.file?.checkedKind &&
          d.file.reading &&
          recordItems(
            d.file.reading,
            d.file.corrections,
            false,
            d.target.kind === "school" ? d.target.school : undefined,
          ).some(
            (i) => i.key.startsWith("course-") && courseKey(i.values) === key,
          ),
      )
    )
      throw new ConvexError(
        "That course is already in your record for this term.",
      );
    const data = {
      studentId: s._id,
      school,
      course,
      updatedAt: Math.max(Date.now(), (old?.updatedAt ?? 0) + 1),
    };
    if (!old && plans.length >= 300)
      throw new ConvexError("You can save up to 300 courses.");
    const manualId = old ? old._id : await ctx.db.insert("recordCourses", data);
    if (old) await ctx.db.replace(old._id, data);
    await ctx.db.insert("recordHistory", {
      studentId: s._id,
      actorId: s.userId,
      at: data.updatedAt,
      source: { manualId },
      action: old ? "Edited" : "Added",
      before: old ? snapshot(old) : {},
      after: snapshot(data),
    });
    return manualId;
  },
});
export const removeCourse = mutation({
  args: { id: v.id("recordCourses"), updatedAt: v.number() },
  handler: async (ctx, a) => {
    const s = await owner(ctx);
    const row = await existing(ctx, s, a.id, a.updatedAt);
    await ctx.db.insert("recordHistory", {
      studentId: s._id,
      actorId: s.userId,
      at: Math.max(Date.now(), row.updatedAt + 1),
      source: { manualId: row._id },
      action: "Removed",
      before: snapshot(row),
      after: {},
    });
    await ctx.db.delete(a.id);
  },
});

const consent = (s: Student) => !!(s.documentConsent && s.documentConsentAt);
export const sharing = query({
  args: {},
  handler: async (ctx) => {
    const s = await owner(ctx, true);
    const shares = await ctx.db
      .query("recordShares")
      .withIndex("by_student_program", (q) => q.eq("studentId", s._id))
      .collect();
    const options = consent(s) ? await workspaces(ctx, pathways(s)) : [];
    return [
      ...options.map((w) => ({
        ...w,
        cohort: s.cohorts?.find((c) => c.program === w.pathway)?.name,
        active: true,
        needsContact: !s.contactConsent || !s.contactConsentAt,
        needsNotice: shares.some(
          (g) =>
            g.programId === w.programId &&
            g.pathway === w.pathway &&
            g.recordNotice !== 2,
        ),
        shared: shares.some(
          (g) => g.programId === w.programId && g.pathway === w.pathway,
        ),
      })),
      ...shares
        .filter((g) => !options.some((w) => w.programId === g.programId))
        .map((g) => ({
          pathway: g.pathway,
          programId: g.programId,
          label: g.pathway,
          cohort: undefined,
          active: false,
          needsContact: false,
          needsNotice: false,
          shared: false,
        })),
    ];
  },
});
// Older grants can predate the applicant listing. Repair just this college
// when sharing, without changing the visibility of any other interest.
async function ensureListing(
  ctx: MutationCtx,
  studentId: Id<"students">,
  pathway: string,
) {
  const schoolCode = pathway.split(":")[0];
  const rows = await ctx.db
    .query("collegeInterests")
    .withIndex("by_interest_student", (q) => q.eq("studentId", studentId))
    .collect();
  if (!rows.some((r) => r.schoolCode === schoolCode))
    await ctx.db.insert("collegeInterests", {
      studentId,
      schoolCode,
      listed: false,
    });
}
export const setShared = mutation({
  args: { programId: v.id("programs"), enabled: v.boolean() },
  handler: async (ctx, { programId, enabled }) => {
    const s = await owner(ctx, true);
    const grant = await ctx.db
      .query("recordShares")
      .withIndex("by_student_program", (q) =>
        q.eq("studentId", s._id).eq("programId", programId),
      )
      .unique();
    // Compatibility for record-only clients. They cannot change an automatic PDF grant.
    if (grant?.recordNotice === 2)
      throw new ConvexError(
        "Program access is managed with your pathway selection.",
      );
    if (!enabled) {
      if (grant) await revokeGrant(ctx, grant);
      return;
    }
    const workspace = (await workspaces(ctx, pathways(s))).find(
      (w) => w.programId === programId,
    );
    if (!workspace || !consent(s))
      throw new ConvexError(
        "Choose an active program and allow document processing first.",
      );
    await ensureListing(ctx, s._id, workspace.pathway);
    if (!grant)
      await ctx.db.insert("recordShares", {
        studentId: s._id,
        programId,
        pathway: workspace.pathway,
        sharedAt: Date.now(),
      });
  },
});
export async function authorized(ctx: QueryCtx, g: Doc<"recordShares">) {
  const s = await ctx.db.get(g.studentId);
  if (!s?.userId || s.completedAt === undefined || !consent(s)) return;
  const user = await ctx.db.get(s.userId);
  if (user?.status !== "active" || user.role !== "student") return;
  if (
    (await workspaces(ctx, pathways(s))).some(
      (w) => w.programId === g.programId && w.pathway === g.pathway,
    )
  )
    return s;
}
// Resolve originals against the same program-filtered projection used for coursework.
// A key identifies one upload under one grant. It never grants access by itself.
export async function sharedSources(
  ctx: QueryCtx,
  s: Student,
  grant: Doc<"recordShares">,
  record: Awaited<ReturnType<typeof recordFor>>,
) {
  const { transcripts, teas, supplements } = await originalDocuments(ctx, s);
  const sources = record.documents
    .filter((d) => d.uploadedAt !== null)
    .map((d) => {
      const t = d.target;
      const row =
        t.kind === "school"
          ? transcripts.find(
              (r) => r.school === t.school && r.fileKey === t.fileKey,
            )
          : t.kind === "teas"
            ? teas.find((r) => r.fileKey === t.fileKey)
            : supplements.find(
                (r) => r.label === t.label && r.fileKey === t.fileKey,
              );
      const file = row?.file;
      if (
        !file ||
        file.uploadedAt !== d.uploadedAt ||
        file.checkedKind !== t.kind ||
        !d.readable
      )
        return null;
      return {
        id: row._id,
        storageId: file.storageId,
        size: file.size,
        at: file.uploadedAt,
        name: file.name,
      };
    });
  const syllabi = await Promise.all(
    record.syllabi.map(async (sy) => {
      const f = await ctx.db.get(sy.id);
      if (!f || f.studentId !== s._id || f.uploadedAt !== sy.uploadedAt)
        return null;
      return {
        id: f._id,
        storageId: f.storageId,
        size: f.size,
        at: f.uploadedAt,
        name: "Syllabus · " + sy.code + " · " + sy.term,
      };
    }),
  );
  return Promise.all(
    [...sources, ...syllabi].map(async (f) => {
      if (!f) return null;
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(
          JSON.stringify([grant._id, f.id, f.storageId, f.at]),
        ),
      );
      const key = btoa(String.fromCharCode(...new Uint8Array(digest)));
      return {
        ...f,
        key,
        enabled:
          grant.recordNotice === 2 || (grant.pdfKeys?.includes(key) ?? false),
      };
    }),
  );
}

async function ownSources(ctx: QueryCtx, programId: Id<"programs">) {
  const s = await owner(ctx, true);
  const grant = await ctx.db
    .query("recordShares")
    .withIndex("by_student_program", (q) =>
      q.eq("studentId", s._id).eq("programId", programId),
    )
    .unique();
  if (!grant || !(await authorized(ctx, grant))) return null;
  const record = await recordFor(ctx, s, grant.pathway);
  const sources = await sharedSources(ctx, s, grant, record);
  return {
    grant,
    files: sources.flatMap((f) =>
      f ? [{ key: f.key, enabled: f.enabled, name: f.name, at: f.at }] : [],
    ),
  };
}

export const pdfAccess = query({
  args: { programId: v.id("programs") },
  handler: async (ctx, { programId }) =>
    (await ownSources(ctx, programId))?.files ?? [],
});
// Clients open before this update may still display per-file switches.
// Reject changes server-side instead of acknowledging a toggle we cannot honor.
export const setPdfAccess = mutation({
  args: { programId: v.id("programs"), key: v.string(), enabled: v.boolean() },
  handler: async (ctx) => {
    await owner(ctx, true);
    throw new ConvexError(
      "Individual file settings are unavailable. Refresh your record to see current access.",
    );
  },
});

// Legacy clients must never silently change visibility of previously private files.
export const acknowledgeAccess = mutation({
  args: { programId: v.id("programs"), recordNotice: v.literal(2) },
  handler: async (ctx, { programId, recordNotice }) => {
    const s = await owner(ctx, true);
    const grant = await ctx.db
      .query("recordShares")
      .withIndex("by_student_program", (q) =>
        q.eq("studentId", s._id).eq("programId", programId),
      )
      .unique();
    if (!grant || !(await authorized(ctx, grant)))
      throw new ConvexError(
        "Check your selected program and document permission.",
      );
    if (grant.recordNotice === recordNotice) return;
    await ensureListing(ctx, s._id, grant.pathway);
    await ctx.db.patch(grant._id, {
      recordNotice,
      sharedAt: Date.now(),
      pdfKeys: undefined,
    });
  },
});

export const roster = query({
  args: { programId: v.id("programs") },
  handler: async (ctx, { programId }) => {
    await requireProgram(ctx, programId);
    const grants = await ctx.db
      .query("recordShares")
      .withIndex("by_program", (q) => q.eq("programId", programId))
      .collect();
    const list = await Promise.all(
      grants.map(async (g) => {
        const s = await authorized(ctx, g);
        return s ? { shareId: g._id, name: studentName(s) } : null;
      }),
    );
    return list.filter((x) => x !== null);
  },
});
export const shared = query({
  args: { programId: v.id("programs"), shareId: v.id("recordShares") },
  handler: async (ctx, { programId, shareId }) => {
    await requireProgram(ctx, programId);
    const g = await ctx.db.get(shareId);
    if (g?.programId !== programId) return null;
    const s = await authorized(ctx, g);
    return s
      ? {
          ...(await recordFor(ctx, s, g.pathway)),
          continuaId: await continuaId(s._id),
          receipts: await sessionReceipts(ctx, s._id, programId),
        }
      : null;
  },
});
