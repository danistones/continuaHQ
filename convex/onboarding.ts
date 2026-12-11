import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { externalEffectsEnabled } from "./lib/effects";
import {
  ALLOWED_UPLOAD_TYPES,
  MAX_UPLOAD_BYTES,
  ONBOARDING_STEPS,
  accountAttempts,
  canSkip,
  classifyAttempt,
  consentIsComplete,
  defaultSteps,
  detectDiscrepancies,
  ownsRecord,
  previewDocumentName,
  progressPercent,
  resumeStep,
  simulateTranscriptRead,
  type StepKey,
  type StepRecord,
  type StepStatus,
} from "./lib/onboardingRules";

const attemptKind = v.union(
  v.literal("first"),
  v.literal("repeat"),
  v.literal("forgiven"),
  v.literal("withdrawal"),
);

const denied = v.object({ status: v.literal("permission-denied") });
const unauthenticated = v.object({ status: v.literal("unauthenticated") });
const incomplete = v.object({ status: v.literal("incomplete") });

type Gate =
  | { ok: true; userId: Id<"users">; displayName: string }
  | { ok: false; status: "unauthenticated" | "incomplete" | "permission-denied" };

function gateFailure(gate: Extract<Gate, { ok: false }>) {
  if (gate.status === "unauthenticated") return { status: "unauthenticated" as const };
  if (gate.status === "incomplete") return { status: "incomplete" as const };
  return { status: "permission-denied" as const };
}

async function requireStudent(
  ctx: QueryCtx | MutationCtx,
  permission: "account.readOwn" | "account.manageOwn",
  studentId?: Id<"users">,
): Promise<Gate> {
  const access = await loadAccess(ctx);
  if (access.status !== "ready") return { ok: false, status: "unauthenticated" };
  if (access.user.status !== "active") return { ok: false, status: "incomplete" };
  const check = await requirePermission(ctx, permission);
  if (!check.ok) {
    if (check.reason === "unauthenticated") return { ok: false, status: "unauthenticated" };
    if (check.reason === "incomplete") return { ok: false, status: "incomplete" };
    return { ok: false, status: "permission-denied" };
  }
  if (check.roleKey !== "student") return { ok: false, status: "permission-denied" };
  if (studentId && !ownsRecord(check.userId, studentId)) {
    return { ok: false, status: "permission-denied" };
  }
  return { ok: true, userId: check.userId, displayName: access.user.displayName };
}

async function ensureOnboardingCatalog(ctx: MutationCtx): Promise<void> {
  const existing = await ctx.db.query("programOfferings").take(1);
  if (existing.length === 0) {
    const rows = [
      {
        institutionSlug: "harbor-college",
        institutionName: "Harbor College",
        programKey: "adn",
        programName: "Associate Degree Nursing",
        trackKey: "adn",
        trackLabel: "ADN",
        cycleKey: "spring-2027",
        cycleLabel: "Spring 2027",
        opensOn: "2026-10-01",
        closesOn: "2026-11-15",
        timeZone: "America/Los_Angeles",
        synthetic: true,
      },
      {
        institutionSlug: "harbor-college",
        institutionName: "Harbor College",
        programKey: "adn",
        programName: "Associate Degree Nursing",
        trackKey: "lvn-adn",
        trackLabel: "LVN to ADN",
        cycleKey: "spring-2027",
        cycleLabel: "Spring 2027",
        opensOn: "2026-10-01",
        closesOn: "2026-11-15",
        timeZone: "America/Los_Angeles",
        synthetic: true,
      },
      {
        institutionSlug: "harbor-college",
        institutionName: "Harbor College",
        programKey: "adn",
        programName: "Associate Degree Nursing",
        trackKey: "adn",
        trackLabel: "ADN",
        cycleKey: "fall-2027",
        cycleLabel: "Fall 2027",
        opensOn: null,
        closesOn: null,
        timeZone: "America/Los_Angeles",
        synthetic: true,
      },
      {
        institutionSlug: "cedar-ridge",
        institutionName: "Cedar Ridge College",
        programKey: "adn",
        programName: "Nursing, ADN",
        trackKey: "generic",
        trackLabel: "Generic ADN",
        cycleKey: "winter-2027",
        cycleLabel: "Winter 2027",
        opensOn: "2026-09-08",
        closesOn: "2026-09-22",
        timeZone: "America/Denver",
        synthetic: true,
      },
      {
        institutionSlug: "cedar-ridge",
        institutionName: "Cedar Ridge College",
        programKey: "vn",
        programName: "Vocational Nursing",
        trackKey: "vn",
        trackLabel: "VN",
        cycleKey: "summer-2027",
        cycleLabel: "Summer 2027",
        opensOn: null,
        closesOn: null,
        timeZone: "America/Denver",
        synthetic: true,
      },
    ];
    for (const row of rows) await ctx.db.insert("programOfferings", row);
  }

  const counselors = await ctx.db.query("counselorOptions").take(1);
  if (counselors.length === 0) {
    await ctx.db.insert("counselorOptions", {
      label: "Jordan Hale",
      institutionName: "Harbor College",
      synthetic: true,
    });
    await ctx.db.insert("counselorOptions", {
      label: "Sam Ortiz",
      institutionName: "Cedar Ridge College",
      synthetic: true,
    });
  }
}

async function progressFor(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  return await ctx.db
    .query("onboardingProgress")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

function asSteps(steps: Array<{ key: string; status: string }>): StepRecord[] {
  return steps.map((step) => ({
    key: step.key as StepKey,
    status: step.status as StepStatus,
  }));
}

async function refreshDiscrepancies(ctx: MutationCtx, userId: Id<"users">, displayName: string) {
  const courses = await ctx.db
    .query("studentCourses")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  const documents = await ctx.db
    .query("studentDocuments")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  const drafts = detectDiscrepancies({
    displayName,
    courses: courses.map((course) => ({
      institutionName: course.institutionName,
      courseCode: course.courseCode,
      title: course.title,
      provenance: course.provenance,
    })),
    documents: documents.map((doc) => ({
      institutionName: doc.institutionName,
      kind: doc.kind,
      parsedName: doc.parsedName ?? null,
    })),
  });
  const existing = await ctx.db
    .query("transcriptDiscrepancies")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  for (const draft of drafts) {
    const match = existing.find(
      (row) => row.kind === draft.kind && row.detail === draft.detail && row.status === "open",
    );
    if (!match) {
      const id = await ctx.db.insert("transcriptDiscrepancies", {
        userId,
        kind: draft.kind,
        institutionName: draft.institutionName,
        detail: draft.detail,
        status: "open",
        createdAt: Date.now(),
      });
      await ctx.db.insert("discrepancyEvents", {
        userId,
        discrepancyId: id,
        action: "opened",
        note: draft.detail,
        createdAt: Date.now(),
      });
    }
  }
}

export const snapshot = query({
  args: { studentId: v.optional(v.id("users")) },
  returns: v.any(),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.readOwn", args.studentId);
    if (!gate.ok) return gateFailure(gate);
    const userId = gate.userId;
    const progress = await progressFor(ctx, userId);
    const offerings = await ctx.db.query("programOfferings").collect();
    const counselors = await ctx.db.query("counselorOptions").collect();
    const targets = await ctx.db
      .query("studentTargets")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const courses = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const corrections = await ctx.db
      .query("courseCorrections")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const exams = await ctx.db
      .query("examScores")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const documents = await ctx.db
      .query("studentDocuments")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const versions = [];
    for (const document of documents) {
      const rows = await ctx.db
        .query("documentVersions")
        .withIndex("by_document", (q) => q.eq("documentId", document._id))
        .collect();
      versions.push(...rows.filter((row) => row.userId === userId));
    }
    const staged = await ctx.db
      .query("stagedParseRows")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const discrepancies = await ctx.db
      .query("transcriptDiscrepancies")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const discrepancyHistory = await ctx.db
      .query("discrepancyEvents")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const consents = await ctx.db
      .query("consentGrants")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const receipts = await ctx.db
      .query("consentReceipts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const steps = progress ? asSteps(progress.steps) : defaultSteps();
    const currentStep = (progress?.currentStep as StepKey | undefined) ?? "privacy";
    const accounted = accountAttempts(
      courses.map((course) => ({
        id: course._id,
        institutionName: course.institutionName,
        courseCode: course.courseCode,
        grade: course.grade,
        term: course.term,
        attemptKind: course.attemptKind,
        status: course.status,
      })),
    );

    return {
      status: "ready" as const,
      displayName: gate.displayName,
      externalEffects: externalEffectsEnabled(),
      documentsStayInApp: true,
      progress: {
        currentStep: resumeStep(steps, currentStep),
        privacyAcknowledged: progress?.privacyAcknowledged ?? false,
        steps,
        percent: progressPercent(steps),
        finishedAt: progress?.finishedAt ?? null,
        started: Boolean(progress),
      },
      offerings: offerings.map((row) => ({
        id: row._id,
        institutionSlug: row.institutionSlug,
        institutionName: row.institutionName,
        programKey: row.programKey,
        programName: row.programName,
        trackKey: row.trackKey,
        trackLabel: row.trackLabel,
        cycleKey: row.cycleKey,
        cycleLabel: row.cycleLabel,
        opensOn: row.opensOn,
        closesOn: row.closesOn,
        timeZone: row.timeZone,
        synthetic: row.synthetic,
      })),
      counselors: counselors.map((row) => ({
        id: row._id,
        label: row.label,
        institutionName: row.institutionName,
      })),
      targets: targets.map((row) => ({
        id: row._id,
        institutionSlug: row.institutionSlug,
        institutionName: row.institutionName,
        programName: row.programName,
        trackLabel: row.trackLabel,
        cycleLabel: row.cycleLabel,
        opensOn: row.opensOn,
        closesOn: row.closesOn,
        timeZone: row.timeZone,
      })),
      courses: courses.map((course) => {
        const counted = accounted.find((row) => row.id === course._id);
        return {
          id: course._id,
          institutionName: course.institutionName,
          courseCode: course.courseCode,
          title: course.title,
          units: course.units,
          grade: course.grade,
          term: course.term,
          status: course.status,
          attemptKind: course.attemptKind,
          provenance: course.provenance,
          officialKind: course.officialKind,
          countsTowardGpa: counted?.countsTowardGpa ?? null,
          countsTowardUnits: counted?.countsTowardUnits ?? false,
          attemptReason: counted?.reason ?? "",
        };
      }),
      corrections: corrections.map((row) => ({
        id: row._id,
        courseId: row.courseId,
        field: row.field,
        previousValue: row.previousValue,
        nextValue: row.nextValue,
        reason: row.reason,
        createdAt: row.createdAt,
      })),
      exams: exams.map((row) => ({
        id: row._id,
        examName: row.examName,
        score: row.score,
        takenOn: row.takenOn,
        status: row.status,
        attemptNumber: row.attemptNumber,
        provenance: row.provenance,
      })),
      documents: documents.map((row) => ({
        id: row._id,
        kind: row.kind,
        officialKind: row.officialKind,
        institutionName: row.institutionName,
        fileName: row.fileName,
        contentType: row.contentType,
        byteSize: row.byteSize,
        version: row.version,
        parseStatus: row.parseStatus,
        parseError: row.parseError ?? null,
        namingPreview: row.namingPreview,
        previewText: row.storedText.slice(0, 600),
        officialLabel:
          row.officialKind === "official"
            ? "Marked official by the student. Confirmation does not make a transcript official."
            : "Unofficial. Student confirmation does not make this official.",
      })),
      versions: versions.map((row) => ({
        id: row._id,
        documentId: row.documentId,
        version: row.version,
        fileName: row.fileName,
        createdAt: row.createdAt,
      })),
      staged: staged.map((row) => ({
        id: row._id,
        documentId: row.documentId,
        institutionName: row.institutionName,
        courseCode: row.courseCode,
        title: row.title,
        units: row.units,
        grade: row.grade,
        term: row.term,
        status: row.status,
        attemptKind: row.attemptKind,
        verbatimTitle: row.verbatimTitle,
      })),
      discrepancies: discrepancies.map((row) => ({
        id: row._id,
        kind: row.kind,
        institutionName: row.institutionName ?? null,
        detail: row.detail,
        status: row.status,
        resolution: row.resolution ?? null,
      })),
      discrepancyHistory: discrepancyHistory.map((row) => ({
        id: row._id,
        discrepancyId: row.discrepancyId,
        action: row.action,
        note: row.note,
        createdAt: row.createdAt,
      })),
      consents: consents.map((row) => ({
        id: row._id,
        recipientLabel: row.recipientLabel,
        institutionName: row.institutionName,
        purpose: row.purpose,
        records: row.records,
        expiresAt: row.expiresAt,
        status: row.status,
      })),
      receipts: receipts.map((row) => ({
        id: row._id,
        action: row.action,
        detail: row.detail,
        createdAt: row.createdAt,
      })),
      stepsCatalog: ONBOARDING_STEPS,
    };
  },
});

export const start = mutation({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("ready") }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    await ensureOnboardingCatalog(ctx);
    const existing = await progressFor(ctx, gate.userId);
    if (!existing) {
      await ctx.db.insert("onboardingProgress", {
        userId: gate.userId,
        currentStep: "privacy",
        privacyAcknowledged: false,
        steps: defaultSteps(),
        updatedAt: Date.now(),
      });
      await recordAudit(ctx, "onboarding.started", gate.userId, gate.userId);
    }
    return { status: "ready" as const };
  },
});

export const acknowledgePrivacy = mutation({
  args: { acknowledged: v.boolean() },
  returns: v.union(
    v.object({ status: v.literal("complete") }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    if (!args.acknowledged) {
      return { status: "incomplete" as const, message: "Acknowledge the privacy notice to continue." };
    }
    await ensureOnboardingCatalog(ctx);
    let progress = await progressFor(ctx, gate.userId);
    if (!progress) {
      const id = await ctx.db.insert("onboardingProgress", {
        userId: gate.userId,
        currentStep: "privacy",
        privacyAcknowledged: false,
        steps: defaultSteps(),
        updatedAt: Date.now(),
      });
      progress = await ctx.db.get("onboardingProgress", id);
    }
    if (!progress) return { status: "incomplete" as const, message: "Onboarding could not be started." };
    const steps = progress.steps.map((step) =>
      step.key === "privacy" ? { ...step, status: "complete" as const } : step,
    );
    await ctx.db.patch("onboardingProgress", progress._id, {
      privacyAcknowledged: true,
      privacyAcknowledgedAt: Date.now(),
      steps,
      currentStep: "programs",
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, "onboarding.privacyAcknowledged", gate.userId, gate.userId);
    return { status: "complete" as const };
  },
});

export const setStep = mutation({
  args: { step: v.string() },
  returns: v.union(v.object({ status: v.literal("ready") }), unauthenticated, incomplete, denied),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const progress = await progressFor(ctx, gate.userId);
    if (!progress) return { status: "incomplete" as const };
    if (!ONBOARDING_STEPS.some((step) => step.key === args.step)) {
      return { status: "incomplete" as const };
    }
    await ctx.db.patch("onboardingProgress", progress._id, {
      currentStep: args.step,
      updatedAt: Date.now(),
    });
    return { status: "ready" as const };
  },
});

export const skipStep = mutation({
  args: { step: v.string() },
  returns: v.union(
    v.object({ status: v.literal("skipped") }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    if (!canSkip(args.step as StepKey)) {
      return { status: "incomplete" as const, message: "This step cannot be skipped." };
    }
    const progress = await progressFor(ctx, gate.userId);
    if (!progress) return { status: "incomplete" as const, message: "Start onboarding first." };
    const steps = progress.steps.map((step) =>
      step.key === args.step ? { ...step, status: "skipped" as const } : step,
    );
    const next = resumeStep(asSteps(steps), args.step as StepKey);
    await ctx.db.patch("onboardingProgress", progress._id, {
      steps,
      currentStep: next === args.step ? "review" : next,
      updatedAt: Date.now(),
    });
    return { status: "skipped" as const };
  },
});

export const completeStep = mutation({
  args: { step: v.string() },
  returns: v.union(
    v.object({ status: v.literal("complete") }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const progress = await progressFor(ctx, gate.userId);
    if (!progress) return { status: "incomplete" as const, message: "Start onboarding first." };
    if (args.step === "privacy" && !progress.privacyAcknowledged) {
      return { status: "incomplete" as const, message: "Acknowledge the privacy notice to continue." };
    }
    if (args.step === "programs") {
      const targets = await ctx.db
        .query("studentTargets")
        .withIndex("by_user", (q) => q.eq("userId", gate.userId))
        .collect();
      if (targets.length === 0) {
        return { status: "incomplete" as const, message: "Select at least one school, track, and cycle." };
      }
    }
    const steps = progress.steps.map((step) =>
      step.key === args.step ? { ...step, status: "complete" as const } : step,
    );
    const next = resumeStep(asSteps(steps), args.step as StepKey);
    await ctx.db.patch("onboardingProgress", progress._id, {
      steps,
      currentStep: next,
      updatedAt: Date.now(),
      finishedAt: args.step === "review" ? Date.now() : progress.finishedAt,
    });
    return { status: "complete" as const };
  },
});

export const saveTargets = mutation({
  args: {
    selections: v.array(
      v.object({
        offeringId: v.id("programOfferings"),
        cycleKey: v.string(),
      }),
    ),
  },
  returns: v.union(
    v.object({ status: v.literal("saved"), count: v.number() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    await ensureOnboardingCatalog(ctx);
    if (args.selections.length === 0) {
      return { status: "error" as const, message: "Select at least one school, track, and cycle." };
    }
    const existing = await ctx.db
      .query("studentTargets")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    for (const row of existing) await ctx.db.delete("studentTargets", row._id);

    let count = 0;
    for (const selection of args.selections) {
      const offering = await ctx.db.get("programOfferings", selection.offeringId);
      if (!offering) continue;
      const cycle =
        offering.cycleKey === selection.cycleKey
          ? offering
          : (
              await ctx.db
                .query("programOfferings")
                .withIndex("by_cycle", (q) =>
                  q
                    .eq("institutionSlug", offering.institutionSlug)
                    .eq("programKey", offering.programKey)
                    .eq("trackKey", offering.trackKey)
                    .eq("cycleKey", selection.cycleKey),
                )
                .unique()
            ) ?? offering;
      await ctx.db.insert("studentTargets", {
        userId: gate.userId,
        institutionSlug: cycle.institutionSlug,
        institutionName: cycle.institutionName,
        programKey: cycle.programKey,
        programName: cycle.programName,
        trackKey: cycle.trackKey,
        trackLabel: cycle.trackLabel,
        cycleKey: cycle.cycleKey,
        cycleLabel: cycle.cycleLabel,
        opensOn: cycle.opensOn,
        closesOn: cycle.closesOn,
        timeZone: cycle.timeZone,
        createdAt: Date.now(),
      });
      count += 1;
    }
    await recordAudit(ctx, "onboarding.targetsSaved", gate.userId, gate.userId);
    return { status: "saved" as const, count };
  },
});

export const addCourse = mutation({
  args: {
    institutionName: v.string(),
    courseCode: v.string(),
    title: v.string(),
    units: v.union(v.number(), v.null()),
    grade: v.string(),
    term: v.string(),
    status: v.string(),
    attemptKind: v.optional(attemptKind),
  },
  returns: v.union(
    v.object({ status: v.literal("saved"), id: v.id("studentCourses") }),
    v.object({ status: v.literal("error"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    if (!args.institutionName.trim() || !args.courseCode.trim() || !args.title.trim()) {
      return { status: "error" as const, message: "Institution, course code, and title are required." };
    }
    const existing = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    const prior = existing.filter(
      (course) =>
        course.institutionName.trim().toLowerCase() === args.institutionName.trim().toLowerCase() &&
        course.courseCode.trim().toUpperCase() === args.courseCode.trim().toUpperCase(),
    ).length;
    const kind = args.attemptKind ?? classifyAttempt(args.grade, args.status, prior);
    const id = await ctx.db.insert("studentCourses", {
      userId: gate.userId,
      institutionName: args.institutionName.trim(),
      courseCode: args.courseCode.trim(),
      title: args.title.trim(),
      units: args.units,
      grade: args.grade.trim(),
      term: args.term.trim(),
      status: args.status.trim() || "completed",
      attemptKind: kind,
      provenance: "self_reported",
      officialKind: "unofficial",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await ctx.db.insert("courseCorrections", {
      userId: gate.userId,
      courseId: id,
      field: "created",
      previousValue: "",
      nextValue: args.courseCode.trim(),
      reason: "Self-reported course added.",
      createdAt: Date.now(),
    });
    await refreshDiscrepancies(ctx, gate.userId, gate.displayName);
    return { status: "saved" as const, id };
  },
});

export const correctCourse = mutation({
  args: {
    courseId: v.id("studentCourses"),
    title: v.optional(v.string()),
    grade: v.optional(v.string()),
    units: v.optional(v.union(v.number(), v.null())),
    status: v.optional(v.string()),
    attemptKind: v.optional(attemptKind),
    reason: v.string(),
  },
  returns: v.union(
    v.object({ status: v.literal("saved") }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const course = await ctx.db.get("studentCourses", args.courseId);
    if (!course) return { status: "permission-denied" as const };
    if (!ownsRecord(gate.userId, course.userId)) return { status: "permission-denied" as const };

    const changes: Array<{ field: string; previousValue: string; nextValue: string }> = [];
    if (args.title !== undefined && args.title !== course.title) {
      changes.push({ field: "title", previousValue: course.title, nextValue: args.title });
    }
    if (args.grade !== undefined && args.grade !== course.grade) {
      changes.push({ field: "grade", previousValue: course.grade, nextValue: args.grade });
    }
    if (args.status !== undefined && args.status !== course.status) {
      changes.push({ field: "status", previousValue: course.status, nextValue: args.status });
    }
    await ctx.db.patch("studentCourses", course._id, {
      title: args.title ?? course.title,
      grade: args.grade ?? course.grade,
      units: args.units === undefined ? course.units : args.units,
      status: args.status ?? course.status,
      attemptKind: args.attemptKind ?? course.attemptKind,
      updatedAt: Date.now(),
    });
    for (const change of changes) {
      await ctx.db.insert("courseCorrections", {
        userId: gate.userId,
        courseId: course._id,
        field: change.field,
        previousValue: change.previousValue,
        nextValue: change.nextValue,
        reason: args.reason.trim() || "Student correction",
        createdAt: Date.now(),
      });
    }
    await refreshDiscrepancies(ctx, gate.userId, gate.displayName);
    return { status: "saved" as const };
  },
});

export const readCourse = query({
  args: { courseId: v.id("studentCourses") },
  returns: v.any(),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.readOwn");
    if (!gate.ok) return gateFailure(gate);
    const course = await ctx.db.get("studentCourses", args.courseId);
    if (!course || !ownsRecord(gate.userId, course.userId)) {
      return { status: "permission-denied" as const };
    }
    return { status: "ready" as const, id: course._id };
  },
});

export const addExam = mutation({
  args: {
    examName: v.string(),
    score: v.union(v.number(), v.null()),
    takenOn: v.union(v.string(), v.null()),
    status: v.union(v.literal("taken"), v.literal("scheduled"), v.literal("unknown")),
  },
  returns: v.union(
    v.object({ status: v.literal("saved") }),
    v.object({ status: v.literal("error"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    if (!args.examName.trim()) return { status: "error" as const, message: "Enter the exam name." };
    const existing = await ctx.db
      .query("examScores")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    const attemptNumber =
      existing.filter((row) => row.examName.toLowerCase() === args.examName.trim().toLowerCase()).length + 1;
    await ctx.db.insert("examScores", {
      userId: gate.userId,
      examName: args.examName.trim(),
      score: args.score,
      takenOn: args.takenOn,
      status: args.status,
      attemptNumber,
      provenance: "self_reported",
      createdAt: Date.now(),
    });
    return { status: "saved" as const };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("ready"), url: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const url = await ctx.storage.generateUploadUrl();
    return { status: "ready" as const, url };
  },
});

export const saveDocument = mutation({
  args: {
    kind: v.union(v.literal("transcript"), v.literal("exam_report"), v.literal("other")),
    officialKind: v.union(v.literal("unofficial"), v.literal("official")),
    institutionName: v.string(),
    fileName: v.string(),
    contentType: v.string(),
    byteSize: v.number(),
    storedText: v.string(),
    storageId: v.optional(v.id("_storage")),
    replaceDocumentId: v.optional(v.id("studentDocuments")),
    institutionSlug: v.optional(v.string()),
  },
  returns: v.union(
    v.object({ status: v.literal("saved"), id: v.id("studentDocuments"), parseStatus: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    if (!ALLOWED_UPLOAD_TYPES.includes(args.contentType)) {
      return { status: "error" as const, message: "Upload a PDF, text file, PNG, or JPEG." };
    }
    if (args.byteSize <= 0 || args.byteSize > MAX_UPLOAD_BYTES) {
      return { status: "error" as const, message: "The file must be between 1 byte and 8 MB." };
    }
    if (externalEffectsEnabled()) {
      // Documents still stay in the app. External extraction is not used.
    }

    let documentId = args.replaceDocumentId;
    let version = 1;
    if (documentId) {
      const current = await ctx.db.get("studentDocuments", documentId);
      if (!current || !ownsRecord(gate.userId, current.userId)) {
        return { status: "permission-denied" as const };
      }
      version = current.version + 1;
      await ctx.db.insert("documentVersions", {
        userId: gate.userId,
        documentId,
        version: current.version,
        fileName: current.fileName,
        storageId: current.storageId,
        storedText: current.storedText,
        createdAt: current.createdAt,
      });
    }

    const namingPreview = previewDocumentName({
      displayName: gate.displayName,
      institutionName: args.institutionName,
      institutionSlug: args.institutionSlug,
      kind: args.kind,
      officialKind: args.officialKind,
      version,
    });

    const parse = args.kind === "transcript" ? simulateTranscriptRead(args.fileName, args.storedText) : { status: "none" as const };
    const parseStatus =
      parse.status === "pending"
        ? "pending"
        : parse.status === "failed"
          ? "failed"
          : parse.status === "ready"
            ? "ready"
            : "none";

    if (documentId) {
      await ctx.db.patch("studentDocuments", documentId, {
        kind: args.kind,
        officialKind: args.officialKind,
        institutionName: args.institutionName.trim(),
        fileName: args.fileName,
        contentType: args.contentType,
        byteSize: args.byteSize,
        storageId: args.storageId,
        storedText: args.storedText,
        version,
        parseStatus,
        parseError: parse.status === "failed" ? parse.message : undefined,
        parsedName: parse.status === "ready" ? parse.studentName ?? undefined : undefined,
        namingPreview,
      });
    } else {
      documentId = await ctx.db.insert("studentDocuments", {
        userId: gate.userId,
        kind: args.kind,
        officialKind: args.officialKind,
        institutionName: args.institutionName.trim(),
        fileName: args.fileName,
        contentType: args.contentType,
        byteSize: args.byteSize,
        storageId: args.storageId,
        storedText: args.storedText,
        version,
        parseStatus,
        parseError: parse.status === "failed" ? parse.message : undefined,
        parsedName: parse.status === "ready" ? parse.studentName ?? undefined : undefined,
        namingPreview,
        createdAt: Date.now(),
      });
      await ctx.db.insert("documentVersions", {
        userId: gate.userId,
        documentId,
        version,
        fileName: args.fileName,
        storageId: args.storageId,
        storedText: args.storedText,
        createdAt: Date.now(),
      });
    }

    if (documentId) {
      const prior = await ctx.db
        .query("stagedParseRows")
        .withIndex("by_document", (q) => q.eq("documentId", documentId!))
        .collect();
      for (const row of prior) await ctx.db.delete("stagedParseRows", row._id);
      if (parse.status === "ready") {
        for (const row of parse.rows) {
          await ctx.db.insert("stagedParseRows", {
            userId: gate.userId,
            documentId,
            institutionName: row.institutionName || args.institutionName,
            courseCode: row.courseCode,
            title: row.title,
            units: row.units,
            grade: row.grade,
            term: row.term,
            status: row.status,
            attemptKind: row.attemptKind,
            verbatimTitle: row.verbatimTitle,
          });
        }
      }
    }

    await refreshDiscrepancies(ctx, gate.userId, gate.displayName);
    await recordAudit(ctx, "onboarding.documentSaved", documentId ?? gate.userId, gate.userId);
    return { status: "saved" as const, id: documentId!, parseStatus };
  },
});

export const finishPendingParse = mutation({
  args: { documentId: v.id("studentDocuments"), storedText: v.optional(v.string()) },
  returns: v.union(
    v.object({ status: v.literal("ready") }),
    v.object({ status: v.literal("failed"), message: v.string() }),
    v.object({ status: v.literal("pending") }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const document = await ctx.db.get("studentDocuments", args.documentId);
    if (!document || !ownsRecord(gate.userId, document.userId)) {
      return { status: "permission-denied" as const };
    }
    const text = args.storedText ?? document.storedText.replace("PARSE_PENDING", "");
    const parse = simulateTranscriptRead(document.fileName.replace(/pending/gi, "ready"), text);
    if (parse.status === "pending") return { status: "pending" as const };
    if (parse.status === "failed") {
      await ctx.db.patch("studentDocuments", document._id, {
        parseStatus: "failed",
        parseError: parse.message,
      });
      return { status: "failed" as const, message: parse.message };
    }
    const prior = await ctx.db
      .query("stagedParseRows")
      .withIndex("by_document", (q) => q.eq("documentId", document._id))
      .collect();
    for (const row of prior) await ctx.db.delete("stagedParseRows", row._id);
    for (const row of parse.rows) {
      await ctx.db.insert("stagedParseRows", {
        userId: gate.userId,
        documentId: document._id,
        institutionName: row.institutionName || document.institutionName,
        courseCode: row.courseCode,
        title: row.title,
        units: row.units,
        grade: row.grade,
        term: row.term,
        status: row.status,
        attemptKind: row.attemptKind,
        verbatimTitle: row.verbatimTitle,
      });
    }
    await ctx.db.patch("studentDocuments", document._id, {
      parseStatus: "ready",
      parseError: undefined,
      parsedName: parse.studentName ?? undefined,
      storedText: text,
    });
    return { status: "ready" as const };
  },
});

export const updateStagedRow = mutation({
  args: {
    rowId: v.id("stagedParseRows"),
    title: v.optional(v.string()),
    grade: v.optional(v.string()),
    units: v.optional(v.union(v.number(), v.null())),
    courseCode: v.optional(v.string()),
  },
  returns: v.union(v.object({ status: v.literal("saved") }), unauthenticated, incomplete, denied),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const row = await ctx.db.get("stagedParseRows", args.rowId);
    if (!row || !ownsRecord(gate.userId, row.userId)) return { status: "permission-denied" as const };
    await ctx.db.patch("stagedParseRows", row._id, {
      title: args.title ?? row.title,
      grade: args.grade ?? row.grade,
      units: args.units === undefined ? row.units : args.units,
      courseCode: args.courseCode ?? row.courseCode,
    });
    return { status: "saved" as const };
  },
});

export const confirmParsedRows = mutation({
  args: {
    documentId: v.id("studentDocuments"),
    confirmed: v.boolean(),
  },
  returns: v.union(
    v.object({ status: v.literal("needs-confirmation"), message: v.string() }),
    v.object({ status: v.literal("saved"), count: v.number() }),
    v.object({ status: v.literal("error"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const document = await ctx.db.get("studentDocuments", args.documentId);
    if (!document || !ownsRecord(gate.userId, document.userId)) {
      return { status: "permission-denied" as const };
    }
    if (!args.confirmed) {
      return {
        status: "needs-confirmation" as const,
        message: "Review the extracted rows and confirm before they are saved to your record.",
      };
    }
    if (document.parseStatus !== "ready") {
      return { status: "error" as const, message: "There are no extracted rows ready to confirm." };
    }
    const rows = await ctx.db
      .query("stagedParseRows")
      .withIndex("by_document", (q) => q.eq("documentId", document._id))
      .collect();
    const existing = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    let count = 0;
    for (const row of rows) {
      if (row.userId !== gate.userId) continue;
      const match = existing.find(
        (course) =>
          course.institutionName.toLowerCase() === row.institutionName.toLowerCase() &&
          course.courseCode.toUpperCase() === row.courseCode.toUpperCase() &&
          course.term === row.term,
      );
      if (match?.provenance === "staff_verified") {
        continue;
      }
      const id = await ctx.db.insert("studentCourses", {
        userId: gate.userId,
        institutionName: row.institutionName,
        courseCode: row.courseCode,
        title: row.title,
        units: row.units,
        grade: row.grade,
        term: row.term,
        status: row.status,
        attemptKind: row.attemptKind,
        provenance: "transcript_parsed_confirmed",
        officialKind: document.officialKind,
        sourceDocumentId: document._id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      await ctx.db.insert("courseCorrections", {
        userId: gate.userId,
        courseId: id,
        field: "created",
        previousValue: "",
        nextValue: row.verbatimTitle,
        reason: "Student confirmed extracted transcript row. Confirmation does not make the transcript official.",
        createdAt: Date.now(),
      });
      count += 1;
    }
    await ctx.db.patch("studentDocuments", document._id, { parseStatus: "confirmed" });
    await refreshDiscrepancies(ctx, gate.userId, gate.displayName);
    await recordAudit(ctx, "onboarding.parseConfirmed", document._id, gate.userId);
    return { status: "saved" as const, count };
  },
});

export const resolveDiscrepancy = mutation({
  args: {
    discrepancyId: v.id("transcriptDiscrepancies"),
    resolution: v.string(),
    dismiss: v.optional(v.boolean()),
  },
  returns: v.union(v.object({ status: v.literal("saved") }), unauthenticated, incomplete, denied),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const row = await ctx.db.get("transcriptDiscrepancies", args.discrepancyId);
    if (!row || !ownsRecord(gate.userId, row.userId)) return { status: "permission-denied" as const };
    const status = args.dismiss ? "dismissed" : "resolved";
    await ctx.db.patch("transcriptDiscrepancies", row._id, {
      status,
      resolution: args.resolution.trim(),
    });
    await ctx.db.insert("discrepancyEvents", {
      userId: gate.userId,
      discrepancyId: row._id,
      action: status,
      note: args.resolution.trim(),
      createdAt: Date.now(),
    });
    return { status: "saved" as const };
  },
});

export const grantConsent = mutation({
  args: {
    recipientLabel: v.string(),
    institutionName: v.string(),
    purpose: v.string(),
    records: v.array(v.string()),
    expiresAt: v.number(),
  },
  returns: v.union(
    v.object({ status: v.literal("granted"), id: v.id("consentGrants") }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    unauthenticated,
    incomplete,
    denied,
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const complete = consentIsComplete({ ...args, now: Date.now() });
    if (!complete) {
      await ctx.db.insert("consentReceipts", {
        userId: gate.userId,
        action: "incomplete",
        detail: "Counselor sharing was not granted because consent was incomplete.",
        createdAt: Date.now(),
      });
      return {
        status: "incomplete" as const,
        message: "Counselor sharing needs a recipient, institution, purpose, records, and a future end date.",
      };
    }
    const id = await ctx.db.insert("consentGrants", {
      userId: gate.userId,
      recipientLabel: args.recipientLabel.trim(),
      institutionName: args.institutionName.trim(),
      purpose: args.purpose.trim(),
      records: args.records,
      expiresAt: args.expiresAt,
      status: "active",
      createdAt: Date.now(),
    });
    await ctx.db.insert("consentReceipts", {
      userId: gate.userId,
      grantId: id,
      action: "granted",
      detail: `Shared with ${args.recipientLabel.trim()} for ${args.purpose.trim()}.`,
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "onboarding.consentGranted", id, gate.userId);
    return { status: "granted" as const, id };
  },
});

export const revokeConsent = mutation({
  args: { grantId: v.id("consentGrants") },
  returns: v.union(v.object({ status: v.literal("revoked") }), unauthenticated, incomplete, denied),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateFailure(gate);
    const grant = await ctx.db.get("consentGrants", args.grantId);
    if (!grant || !ownsRecord(gate.userId, grant.userId)) return { status: "permission-denied" as const };
    await ctx.db.patch("consentGrants", grant._id, { status: "revoked", revokedAt: Date.now() });
    await ctx.db.insert("consentReceipts", {
      userId: gate.userId,
      grantId: grant._id,
      action: "revoked",
      detail: "Future sharing stopped.",
      createdAt: Date.now(),
    });
    return { status: "revoked" as const };
  },
});

export const previewName = query({
  args: {
    institutionName: v.string(),
    institutionSlug: v.optional(v.string()),
    kind: v.string(),
    officialKind: v.string(),
    version: v.number(),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const gate = await requireStudent(ctx, "account.readOwn");
    if (!gate.ok) return gateFailure(gate);
    return {
      status: "ready" as const,
      name: previewDocumentName({
        displayName: gate.displayName,
        institutionName: args.institutionName,
        institutionSlug: args.institutionSlug,
        kind: args.kind,
        officialKind: args.officialKind,
        version: args.version,
      }),
    };
  },
});
