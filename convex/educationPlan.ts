import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { ensurePlanCatalog } from "./lib/planCatalog";
import { SYNTHETIC_COURSES } from "./lib/engine/catalogData";
import { evaluate } from "./lib/engine/evaluate";
import { generateTermPlan } from "./lib/engine/plan";
import { dedupeReminders, reminderDrafts } from "./lib/engine/reminders";
import type { CourseRecord, CycleRecord, PolicyRules, RequirementRecord } from "./lib/engine/types";
import { externalEffectsEnabled } from "./lib/effects";

const denied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

type Gate =
  | { ok: true; userId: Id<"users"> }
  | { ok: false; status: "unauthenticated" | "incomplete" | "permission-denied" };

async function requireStudentPlan(ctx: QueryCtx | MutationCtx, permission: string): Promise<Gate> {
  const check = await requirePermission(ctx, permission);
  if (!check.ok) return { ok: false, status: check.reason };
  if (check.roleKey !== "student") return { ok: false, status: "permission-denied" };
  return { ok: true, userId: check.userId };
}

function toCourse(row: Doc<"studentCourses">): CourseRecord {
  return {
    id: row._id,
    institution: row.institution,
    code: row.code,
    title: row.title,
    units: row.units,
    grade: row.grade,
    term: row.term,
    completedOn: row.completedOn,
    status: row.status,
    hasLab: row.hasLab,
    labModality: row.labModality,
    combinedSequence: row.combinedSequence,
    science: row.science,
    prerequisite: row.prerequisite,
    ge: row.ge,
    degreeApplicable: row.degreeApplicable,
  };
}

function toPolicy(row: Doc<"programVersions">): PolicyRules {
  return {
    versionKey: row.versionKey,
    status: row.status,
    title: row.title,
    minGrade: row.minGrade,
    requireInPersonLab: row.requireInPersonLab,
    rejectCombinedForDistinct: row.rejectCombinedForDistinct,
    combinedUnknownNeedsReview: row.combinedUnknownNeedsReview,
    scienceRecencyYears: row.scienceRecencyYears,
    cumulativeGpaMin: row.cumulativeGpaMin,
    scienceGpaMin: row.scienceGpaMin,
    prerequisiteGpaMin: row.prerequisiteGpaMin,
    completeByAnchor: row.completeByAnchor,
    acceptsPass: row.acceptsPass,
  };
}

function toRequirement(row: Doc<"requirements">): RequirementRecord {
  return {
    key: row.key,
    label: row.label,
    kind: row.kind,
    group: row.group,
    options: row.options,
    sequenceAfter: row.sequenceAfter,
    distinctFrom: row.distinctFrom,
  };
}

function toCycle(row: Doc<"cycles">, versionKey: string): CycleRecord {
  return {
    id: row._id,
    label: row.label,
    opensOn: row.opensOn,
    closesOn: row.closesOn,
    startsOn: row.startsOn,
    anchorOn: row.anchorOn,
    timeZone: row.timeZone,
    programVersionKey: versionKey,
  };
}

async function ownPlan(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  const plans = await ctx.db
    .query("educationPlans")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  return plans[0] ?? null;
}

async function writeReminders(
  ctx: MutationCtx,
  userId: Id<"users">,
  plan: Doc<"educationPlans">,
  courses: Doc<"studentCourses">[],
  cycle: Doc<"cycles"> | null,
) {
  const pinned = plan.programVersionId ? await ctx.db.get("programVersions", plan.programVersionId) : null;
  const published = (
    await ctx.db
      .query("programVersions")
      .withIndex("by_program", (q) => q.eq("programId", plan.programId))
      .collect()
  ).find((row) => row.status === "published");

  const drafts = reminderDrafts({
    userKey: userId,
    planKey: plan._id,
    courses: courses.map(toCourse),
    cycle: cycle && pinned ? toCycle(cycle, pinned.versionKey) : cycle ? toCycle(cycle, "") : null,
    pinnedVersionKey: pinned?.versionKey ?? null,
    publishedVersionKey: published?.versionKey ?? null,
  });
  const existing = await ctx.db
    .query("planReminders")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  const fresh = dedupeReminders(
    drafts,
    existing.map((row) => row.dedupeKey),
  );
  for (const draft of fresh) {
    await ctx.db.insert("planReminders", {
      userId,
      planId: plan._id,
      kind: draft.kind,
      dedupeKey: draft.dedupeKey,
      title: draft.title,
      body: draft.body,
      dueOn: draft.dueOn,
      dismissed: false,
      createdAt: Date.now(),
    });
  }
}

export const prepare = mutation({
  args: {},
  returns: v.union(denied, v.object({ status: v.literal("ready") })),
  handler: async (ctx) => {
    const gate = await requireStudentPlan(ctx, "account.manageOwn");
    if (!gate.ok) return { status: gate.status };
    const programId = await ensurePlanCatalog(ctx);
    const existing = await ownPlan(ctx, gate.userId);
    if (!existing) {
      await ctx.db.insert("educationPlans", {
        userId: gate.userId,
        programId,
        status: "empty",
        terms: [],
        assumptions: [],
        plannerSource: "deterministic",
        plannerNote: "",
        updatedAt: Date.now(),
      });
    }
    return { status: "ready" as const };
  },
});

export const loadSyntheticRecord = mutation({
  args: {},
  returns: v.union(
    denied,
    v.object({ status: v.literal("ready") }),
    v.object({ status: v.literal("error"), message: v.string() }),
  ),
  handler: async (ctx) => {
    const gate = await requireStudentPlan(ctx, "account.manageOwn");
    if (!gate.ok) return { status: gate.status };
    await ensurePlanCatalog(ctx);
    const courses = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    if (courses.length === 0) {
      for (const course of SYNTHETIC_COURSES) {
        await ctx.db.insert("studentCourses", {
          userId: gate.userId,
          ...course,
          provenance: "synthetic",
        });
      }
    }
    await recordAudit(ctx, "plan.syntheticRecordLoaded", gate.userId, gate.userId);
    return { status: "ready" as const };
  },
});

export const selectCycle = mutation({
  args: { cycleId: v.id("cycles") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("ready") }),
    v.object({ status: v.literal("error"), message: v.string() }),
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudentPlan(ctx, "account.manageOwn");
    if (!gate.ok) return { status: gate.status };
    const cycle = await ctx.db.get("cycles", args.cycleId);
    if (!cycle) return { status: "error" as const, message: "That cycle is not available." };
    const version = await ctx.db.get("programVersions", cycle.programVersionId);
    if (!version || version.status === "draft") {
      return { status: "error" as const, message: "That cycle is not tied to a published policy." };
    }
    const existingPlan = await ownPlan(ctx, gate.userId);
    const plan =
      existingPlan ??
      (await ctx.db.get(
        "educationPlans",
        await ctx.db.insert("educationPlans", {
          userId: gate.userId,
          programId: await ensurePlanCatalog(ctx),
          status: "empty",
          terms: [],
          assumptions: [],
          plannerSource: "deterministic",
          plannerNote: "",
          updatedAt: Date.now(),
        }),
      ));
    if (!plan) return { status: "error" as const, message: "The plan could not be opened." };

    await ctx.db.patch("educationPlans", plan._id, {
      programId: cycle.programId,
      cycleId: cycle._id,
      programVersionId: version._id,
      status: plan.terms.length > 0 ? "draft" : "empty",
      updatedAt: Date.now(),
    });
    const updated = await ctx.db.get("educationPlans", plan._id);
    const courses = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    if (updated) await writeReminders(ctx, gate.userId, updated, courses, cycle);
    await recordAudit(ctx, "plan.cycleSelected", cycle._id, gate.userId);
    return { status: "ready" as const };
  },
});

export const generate = mutation({
  args: { simulated: v.optional(v.boolean()) },
  returns: v.union(
    denied,
    v.object({ status: v.literal("ready") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("error"), message: v.string() }),
  ),
  handler: async (ctx, args) => {
    const gate = await requireStudentPlan(ctx, "account.manageOwn");
    if (!gate.ok) return { status: gate.status };
    if (externalEffectsEnabled()) {
      // A live model is never called from this module. External effects stay unused.
    }
    const plan = await ownPlan(ctx, gate.userId);
    if (!plan) return { status: "error" as const, message: "Open the plan before generating terms." };
    if (!plan.cycleId || !plan.programVersionId) return { status: "incomplete" as const };

    const cycle = await ctx.db.get("cycles", plan.cycleId);
    const version = await ctx.db.get("programVersions", plan.programVersionId);
    if (!cycle || !version) return { status: "error" as const, message: "The selected cycle could not be read." };

    const requirementRows = await ctx.db
      .query("requirements")
      .withIndex("by_version", (q) => q.eq("programVersionId", version._id))
      .collect();
    const courses = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();

    const generated = generateTermPlan({
      policy: toPolicy(version),
      requirements: requirementRows.map(toRequirement),
      courses: courses.map(toCourse),
      cycle: toCycle(cycle, version.versionKey),
      simulated: args.simulated ?? true,
    });

    if (plan.status === "accepted") {
      await ctx.db.patch("educationPlans", plan._id, { status: "replaced", updatedAt: Date.now() });
    }

    await ctx.db.patch("educationPlans", plan._id, {
      status: "draft",
      terms: generated.terms,
      assumptions: generated.assumptions,
      plannerSource: generated.plannerSource,
      plannerNote: generated.plannerNote,
      programVersionId: version._id,
      updatedAt: Date.now(),
    });

    await ctx.db.insert("evaluations", {
      userId: gate.userId,
      planId: plan._id,
      programVersionId: version._id,
      versionKey: version.versionKey,
      cycleId: cycle._id,
      createdAt: Date.now(),
    });

    const plannedExisting = courses.filter((course) => course.status === "planned" && course.provenance === "synthetic");
    for (const course of plannedExisting) {
      await ctx.db.delete("studentCourses", course._id);
    }
    for (const term of generated.terms) {
      for (const course of term.courses) {
        const requirement = requirementRows.find((row) => row.key === course.requirementKey);
        const option = requirement?.options.find((row) => row.code === course.code);
        await ctx.db.insert("studentCourses", {
          userId: gate.userId,
          institution: "Planned",
          code: course.code,
          title: course.title,
          units: option?.minUnits ?? null,
          grade: null,
          term: term.term,
          completedOn: null,
          status: "planned",
          hasLab: true,
          labModality: version.requireInPersonLab ? "in_person" : "online",
          combinedSequence: false,
          science: option?.science ?? false,
          prerequisite: requirement?.group === "eligibility",
          ge: requirement?.kind === "ge",
          degreeApplicable: true,
          provenance: "synthetic",
        });
      }
    }

    const refreshed = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    const updated = await ctx.db.get("educationPlans", plan._id);
    if (updated) await writeReminders(ctx, gate.userId, updated, refreshed, cycle);
    await recordAudit(ctx, "plan.generated", plan._id, gate.userId);
    return { status: "ready" as const };
  },
});

export const accept = mutation({
  args: {},
  returns: v.union(
    denied,
    v.object({ status: v.literal("ready") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("error"), message: v.string() }),
  ),
  handler: async (ctx) => {
    const gate = await requireStudentPlan(ctx, "account.manageOwn");
    if (!gate.ok) return { status: gate.status };
    const plan = await ownPlan(ctx, gate.userId);
    if (!plan) return { status: "error" as const, message: "There is no plan to accept." };
    if (!plan.cycleId || plan.terms.length === 0) return { status: "incomplete" as const };
    await ctx.db.patch("educationPlans", plan._id, { status: "accepted", updatedAt: Date.now() });
    await recordAudit(ctx, "plan.accepted", plan._id, gate.userId);
    return { status: "ready" as const };
  },
});

export const dismissReminder = mutation({
  args: { reminderId: v.id("planReminders") },
  returns: v.union(denied, v.object({ status: v.literal("ready") }), v.object({ status: v.literal("permission-denied") })),
  handler: async (ctx, args) => {
    const gate = await requireStudentPlan(ctx, "account.manageOwn");
    if (!gate.ok) return { status: gate.status };
    const reminder = await ctx.db.get("planReminders", args.reminderId);
    if (!reminder || reminder.userId !== gate.userId) return { status: "permission-denied" as const };
    await ctx.db.patch("planReminders", reminder._id, { dismissed: true });
    return { status: "ready" as const };
  },
});

const cycleView = v.object({
  id: v.id("cycles"),
  label: v.string(),
  programName: v.string(),
  opensOn: v.union(v.string(), v.null()),
  closesOn: v.union(v.string(), v.null()),
  startsOn: v.union(v.string(), v.null()),
  anchorOn: v.union(v.string(), v.null()),
  timeZone: v.union(v.string(), v.null()),
  programVersionKey: v.string(),
});

export const workspace = query({
  args: {},
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      displayName: v.string(),
      planStatus: v.union(
        v.literal("empty"),
        v.literal("draft"),
        v.literal("accepted"),
        v.literal("replaced"),
      ),
      hasCourses: v.boolean(),
      selectedCycleId: v.union(v.id("cycles"), v.null()),
      cycles: v.array(cycleView),
      terms: v.array(
        v.object({
          term: v.string(),
          courses: v.array(
            v.object({
              code: v.string(),
              title: v.string(),
              requirementKey: v.string(),
              assumption: v.string(),
            }),
          ),
        }),
      ),
      assumptions: v.array(v.string()),
      plannerNote: v.string(),
      plannerSource: v.union(v.literal("deterministic"), v.literal("simulated")),
      pinnedVersionKey: v.union(v.string(), v.null()),
      pinnedVersionTitle: v.union(v.string(), v.null()),
      evaluation: v.union(
        v.null(),
        v.object({
          policyVersionKey: v.string(),
          policyTitle: v.string(),
          cycleId: v.string(),
          cycleLabel: v.string(),
          overall: v.string(),
          readiness: v.string(),
          admissionEligibility: v.string(),
          projectedOverall: v.string(),
          projectedNote: v.string(),
          requirements: v.array(
            v.object({
              key: v.string(),
              label: v.string(),
              group: v.string(),
              kind: v.string(),
              status: v.string(),
              reason: v.string(),
              hint: v.optional(v.string()),
              countedOption: v.optional(v.string()),
              alternatives: v.array(
                v.object({
                  code: v.string(),
                  title: v.string(),
                  counts: v.boolean(),
                }),
              ),
            }),
          ),
          gpas: v.array(
            v.object({
              scope: v.string(),
              value: v.union(v.number(), v.null()),
              reason: v.string(),
              minimum: v.union(v.number(), v.null()),
            }),
          ),
          points: v.object({
            label: v.string(),
            total: v.union(v.number(), v.null()),
            criteria: v.array(
              v.object({
                key: v.string(),
                label: v.string(),
                points: v.union(v.number(), v.null()),
                awarded: v.boolean(),
                reason: v.string(),
              }),
            ),
          }),
        }),
      ),
      reminders: v.array(
        v.object({
          id: v.id("planReminders"),
          kind: v.string(),
          title: v.string(),
          body: v.string(),
          dueOn: v.union(v.string(), v.null()),
        }),
      ),
      courses: v.array(
        v.object({
          id: v.id("studentCourses"),
          code: v.string(),
          title: v.string(),
          status: v.string(),
          grade: v.union(v.string(), v.null()),
          provenance: v.string(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    const gate = await requireStudentPlan(ctx, "account.readOwn");
    if (!gate.ok) return { status: gate.status };

    const plan = await ownPlan(ctx, gate.userId);
    const programs = await ctx.db.query("programs").collect();
    const cycles = await ctx.db.query("cycles").collect();
    const versions = await ctx.db.query("programVersions").collect();
    const versionById = new Map(versions.map((row) => [row._id, row]));
    const programById = new Map(programs.map((row) => [row._id, row]));

    const cycleViews = cycles
      .filter((cycle) => {
        const version = versionById.get(cycle.programVersionId);
        return version && version.status !== "draft";
      })
      .map((cycle) => ({
        id: cycle._id,
        label: cycle.label,
        programName: programById.get(cycle.programId)?.name ?? "Program",
        opensOn: cycle.opensOn,
        closesOn: cycle.closesOn,
        startsOn: cycle.startsOn,
        anchorOn: cycle.anchorOn,
        timeZone: cycle.timeZone,
        programVersionKey: versionById.get(cycle.programVersionId)?.versionKey ?? "",
      }));

    const courses = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    const reminders = (
      await ctx.db
        .query("planReminders")
        .withIndex("by_user", (q) => q.eq("userId", gate.userId))
        .collect()
    )
      .filter((row) => !row.dismissed)
      .map((row) => ({
        id: row._id,
        kind: row.kind,
        title: row.title,
        body: row.body,
        dueOn: row.dueOn,
      }));

    let evaluation = null;
    let pinnedVersionKey: string | null = null;
    let pinnedVersionTitle: string | null = null;

    if (plan?.cycleId && plan.programVersionId) {
      const cycle = await ctx.db.get("cycles", plan.cycleId);
      const pinnedId = plan.programVersionId;
      const version = await ctx.db.get("programVersions", pinnedId);
      const latestPin = (
        await ctx.db
          .query("evaluations")
          .withIndex("by_plan", (q) => q.eq("planId", plan._id))
          .collect()
      ).sort((a, b) => b.createdAt - a.createdAt)[0];
      const pinnedVersion = latestPin
        ? await ctx.db.get("programVersions", latestPin.programVersionId)
        : version;
      if (cycle && pinnedVersion) {
        pinnedVersionKey = pinnedVersion.versionKey;
        pinnedVersionTitle = pinnedVersion.title;
        const requirementRows = await ctx.db
          .query("requirements")
          .withIndex("by_version", (q) => q.eq("programVersionId", pinnedVersion._id))
          .collect();
        const result = evaluate({
          policy: toPolicy(pinnedVersion),
          requirements: requirementRows.map(toRequirement),
          courses: courses.map(toCourse),
          cycle: toCycle(cycle, pinnedVersion.versionKey),
        });
        evaluation = {
          policyVersionKey: result.policyVersionKey,
          policyTitle: result.policyTitle,
          cycleId: result.cycleId,
          cycleLabel: result.cycleLabel,
          overall: result.overall,
          readiness: result.readiness,
          admissionEligibility: result.admissionEligibility,
          projectedOverall: result.projected.overall,
          projectedNote: result.projected.note,
          requirements: result.requirements.map((row) => ({
            key: row.key,
            label: row.label,
            group: row.group,
            kind: row.kind,
            status: row.status,
            reason: row.reason,
            hint: row.hint,
            countedOption: row.countedOption,
            alternatives: row.alternatives,
          })),
          gpas: result.gpas.map((row) => ({
            scope: row.scope,
            value: row.value,
            reason: row.reason,
            minimum: row.minimum,
          })),
          points: {
            label: result.points.label,
            total: result.points.total,
            criteria: result.points.criteria,
          },
        };
      }
    }

    return {
      status: "ready" as const,
      displayName: access.user.displayName,
      planStatus: plan?.status ?? "empty",
      hasCourses: courses.some((course) => course.status !== "planned"),
      selectedCycleId: plan?.cycleId ?? null,
      cycles: cycleViews,
      terms: plan?.terms ?? [],
      assumptions: plan?.assumptions ?? [],
      plannerNote: plan?.plannerNote ?? "",
      plannerSource: plan?.plannerSource ?? "deterministic",
      pinnedVersionKey,
      pinnedVersionTitle,
      evaluation,
      reminders,
      courses: courses.map((course) => ({
        id: course._id,
        code: course.code,
        title: course.title,
        status: course.status,
        grade: course.grade,
        provenance: course.provenance,
      })),
    };
  },
});
