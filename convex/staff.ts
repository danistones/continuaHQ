import { gradeScale as gradeScaleValidator } from "./guideSchema.ts";
import {
  completeGradeScale,
  gradeScaleError,
} from "../program-review/grading.ts";
import { scopedRead, scopedWrite } from "./ownerGate.ts";
import {
  recordRelease,
  checkRules,
  projectGuide,
  effectiveGuide,
  guideByProgram,
  publishedProgram,
  planningProgram,
} from "./programRelease.ts";
import {
  settings,
  cohortError,
  library,
  termKey,
  holdsSeat,
  statusError,
  type Snapshot,
} from "./cohorts.ts";
import {
  requirement,
  guideRequirements,
  requirementsError,
} from "./programPolicy.ts";
import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import type { Doc, Id } from "./_generated/dataModel";
import {
  query,
  mutation,
  internalMutation,
  internalQuery,
  type QueryCtx,
} from "./_generated/server.js";
import {
  requireProgram,
  configurationAccess,
  currentAssignment,
  activeProgram,
} from "./portals.ts";
import { authorized, studentName } from "./records.ts";
import { profileFor } from "./onboarding.ts";
import { generic, qualify } from "./intake.ts";
import { currentSchoolIds } from "./adnSchools.ts";
import { canonicalStep } from "./setup.ts";
import { confirmedRecords } from "../src/onboarding/confirmed.ts";
import { compareSaved } from "../src/onboarding/estimate.ts";
import { reviewEstimate } from "../src/onboarding/reviewEstimate.ts";
import { logStaff } from "./staffAccess.ts";
import { assessments, states } from "./staffChecks.ts";
import {
  steps,
  applicationStatus,
  reviewStatus,
  criterion,
  ruleError,
  type Applicant,
  guideCriteria,
} from "./poolModel.ts";
import { continuaId, syncInterests } from "./poolInterests.ts";

const programId = v.id("programs"),
  revision = v.number();
function checkVersion(old: number | undefined, expected: number) {
  if ((old ?? 0) !== expected)
    throw new ConvexError(
      "This item changed. Reopen it to see the latest version.",
    );
}
async function baseGuide(ctx: QueryCtx, key: string) {
  const [school, code] = key.split(":");
  return guideByProgram(ctx, school, code);
}
async function liveGuide(ctx: QueryCtx, key: string) {
  return effectiveGuide(ctx, await baseGuide(ctx, key));
}
async function ruleEditor(ctx: QueryCtx, id: Id<"programs">, owner: boolean) {
  const me = await configurationAccess(ctx, id, owner);
  if (
    me.membershipId !== "owner" &&
    (!("role" in me) || me.role !== "program_director")
  )
    throw new ConvexError(
      "Admin access or an active program director assignment is required.",
    );
  return me;
}
const boardSpec = scopedRead({
  args: { programId },
  handler: async (ctx, { programId }, owner) => {
    const me = await configurationAccess(ctx, programId, owner);
    const program = await ctx.db.get(programId),
      school = await ctx.db.get(me.institutionId);
    const [members, checks, events, draft, guide, cohorts] = await Promise.all([
      ctx.db
        .query("programMemberships")
        .withIndex("by_program_user", (q) => q.eq("programId", programId))
        .collect(),
      ctx.db
        .query("programChecks")
        .withIndex("by_program_item", (q) => q.eq("programId", programId))
        .collect(),
      ctx.db
        .query("staffEvents")
        .withIndex("by_program", (q) => q.eq("programId", programId))
        .order("desc")
        .take(60),
      ctx.db
        .query("rubricDrafts")
        .withIndex("by_program", (q) => q.eq("programId", programId))
        .unique(),
      liveGuide(ctx, school!.code + ":" + program!.code),
      ctx.db
        .query("programCohorts")
        .withIndex("by_program_term", (q) => q.eq("programId", programId))
        .collect(),
    ]);
    // Deleted users may still have historical memberships. Never make these
    // selectable as staff or expose their old display names.
    const linkedMembers = await Promise.all(
      members.map(async (m) =>
        m.userId && !m.retiredAt && (await ctx.db.get(m.userId)) ? m : null,
      ),
    );
    const published = guideCriteria(guide?.pathway.entries ?? []);
    const editor =
      me.membershipId === "owner" ||
      ("role" in me && me.role === "program_director");
    const active = program!.activeRules
      ? (JSON.parse(program!.activeRules) as Snapshot)
      : null;
    return {
      me: me.membershipId,
      programId,
      name: program!.name,
      activeRevision: program!.activeRevision ?? null,
      activeRules: active,
      members: linkedMembers
        .filter((m) => m !== null)
        .map((m) => ({
          id: m._id,
          name: m.displayName || "Staff · " + m._id.slice(-6),
          role: m.role,
        })),
      checks: checks.map(({ item, state, reference, revision, owner }) => ({
        item,
        state,
        reference,
        revision,
        owner,
      })),
      events: events.map((e) => ({
        id: e._id,
        at: e.at,
        action: e.action,
        actor: e.actor ?? null,
        member: e.member ?? null,
      })),
      cohorts: cohorts.map(
        ({ settings, revision, ruleRevision, snapshot, held }) => ({
          settings,
          revision,
          ruleRevision,
          held,
          snapshot: JSON.parse(snapshot) as Snapshot,
        }),
      ),
      rules: {
        gradeScale: completeGradeScale(
          (editor ? draft?.gradeScale : undefined) ??
            active?.gradeScale ??
            guide?.guidance.scoring?.gradeScale,
        ),
        requirements:
          (editor ? draft?.requirements : undefined) ??
          active?.requirements ??
          guideRequirements(guide?.pathway.entries ?? []),
        library: editor ? (draft?.library ?? draft?.criteria ?? []) : [],
        published,
        criteria:
          (editor ? draft?.criteria : undefined) ??
          active?.criteria ??
          published,
        revision:
          (editor ? draft?.revision : undefined) ??
          program!.activeRevision ??
          0,
        updatedAt: editor ? (draft?.updatedAt ?? null) : null,
      },
    };
  },
});
export const board = query(boardSpec(false));
export const ownerBoard = internalQuery(boardSpec(true));

const saveRulesSpec = scopedWrite({
  args: {
    programId,
    revision,
    criteria: v.array(criterion),
    gradeScale: v.optional(gradeScaleValidator),
    requirements: v.optional(v.array(requirement)),
  },
  handler: async (
    ctx,
    { programId, revision, criteria, requirements, gradeScale },
    owner,
  ) => {
    const me = await ruleEditor(ctx, programId, owner);
    const program = await activeProgram(ctx, programId);
    const error =
      criteria.length || program.code !== "lvn-rn" ? ruleError(criteria) : "";
    if (error) throw new ConvexError(error);
    const prior = await ctx.db
      .query("rubricDrafts")
      .withIndex("by_program", (q) => q.eq("programId", programId))
      .unique();
    checkVersion(prior?.revision ?? program.activeRevision, revision);
    const list =
      requirements ??
      prior?.requirements ??
      (program.activeRules
        ? (JSON.parse(program.activeRules) as Snapshot).requirements
        : undefined);
    const scale =
      gradeScale ??
      prior?.gradeScale ??
      (program.activeRules
        ? (JSON.parse(program.activeRules) as Snapshot).gradeScale
        : undefined);
    const problem =
      (scale && gradeScaleError(scale)) || requirementsError(list ?? []);
    if (problem) throw new ConvexError(problem);
    const row = {
      programId,
      revision: revision + 1,
      criteria,
      requirements: list,
      ...(scale && { gradeScale: scale }),
      library: library(prior?.library ?? prior?.criteria ?? [], criteria),
      editor: me.membershipId,
      updatedAt: Date.now(),
    };
    if (
      JSON.stringify(row).length > 230000 ||
      JSON.stringify({ criteria, requirements: list, gradeScale: scale })
        .length > 120000
    )
      throw new ConvexError("Shorten the program configuration before saving.");
    if (prior) await ctx.db.replace(prior._id, row);
    else await ctx.db.insert("rubricDrafts", row);
    await logStaff(ctx, {
      programId,
      actor: me.membershipId,
      action: "Saved scoring draft · revision " + (revision + 1),
    });
  },
});
export const saveRules = mutation(saveRulesSpec(false));
export const ownerSaveRules = internalMutation(saveRulesSpec(true));

// Existing selections are intentionally anonymous absent a record grant.
export const backfillInterests = internalMutation({
  args: { cursor: v.union(v.null(), v.string()) },
  handler: async (ctx, { cursor }) => {
    const batch = await ctx.db
      .query("students")
      .paginate({ cursor, numItems: 50 });
    for (const s of batch.page)
      if (s.userId && (await ctx.db.get(s.userId))?.status === "active")
        await syncInterests(ctx, s._id, currentSchoolIds(s.schools ?? []));
    return { done: batch.isDone, cursor: batch.continueCursor };
  },
});

// Applications own this projection. Only trusted backend writers can create
// milestones. Onboarding completion is never an application submission.
export const recordProgress = internalMutation({
  args: {
    programId,
    studentId: v.id("students"),
    cohort: v.string(),
    step: v.number(),
    status: applicationStatus,
    revision,
  },
  handler: async (ctx, a) => {
    const p = await ctx.db.get(a.programId),
      s = await ctx.db.get(a.studentId);
    const college = p && (await ctx.db.get(p.institutionId));
    if (
      !p?.active ||
      !college?.active ||
      !s?.userId ||
      (await ctx.db.get(s.userId))?.status !== "active" ||
      s.completedAt === undefined ||
      !qualify(s.schools ?? [], s.pathways ?? []).includes(
        college.code + ":" + p.code,
      )
    )
      throw new ConvexError(
        "A completed profile and selected program are required.",
      );
    const config = await ctx.db
      .query("programCohorts")
      .withIndex("by_program_term", (q) =>
        q.eq("programId", a.programId).eq("termKey", termKey(a.cohort)),
      )
      .unique();
    const cohort = config?.settings.name ?? a.cohort.trim();
    if (
      !cohort ||
      cohort.length > 80 ||
      !Number.isInteger(a.step) ||
      a.step < 0 ||
      a.step > steps.length
    )
      throw new ConvexError("Check the cohort and step.");
    const row = await ctx.db
      .query("applicationProgress")
      .withIndex("by_application", (q) =>
        q
          .eq("studentId", a.studentId)
          .eq("programId", a.programId)
          .eq("cohort", cohort),
      )
      .unique();
    checkVersion(row?.revision, a.revision);
    if (row?.form)
      throw new ConvexError(
        "Use the student application to update or sign this draft.",
      );
    if (
      (row?.submittedAt && a.status === "Draft") ||
      (!row?.submittedAt && a.status !== "Draft" && a.status !== "Submitted") ||
      (a.status !== "Draft" && a.step !== steps.length)
    )
      throw new ConvexError("Invalid submission transition.");
    if (row?.enrolledAt !== undefined)
      throw new ConvexError(
        "Correct the enrollment record before changing admission status.",
      );
    if (row?.submittedAt) {
      const problem = statusError(
        row.status,
        a.status,
        config?.settings,
        config?.held ?? 0,
      );
      if (problem) throw new ConvexError(problem);
      if (config && holdsSeat(row.status) !== holdsSeat(a.status))
        await ctx.db.patch(config._id, {
          held: config.held + (holdsSeat(a.status) ? 1 : -1),
        });
    }
    const record = {
      ...a,
      cohort,
      revision: a.revision + 1,
      enrollmentUpdatedAt: row?.enrollmentUpdatedAt,
      enrollmentBy: row?.enrollmentBy,
      offeredAt:
        row?.offeredAt ?? (a.status === "Accepted" ? Date.now() : undefined),
      submittedAt:
        row?.submittedAt ?? (a.status === "Submitted" ? Date.now() : undefined),
    };
    if (row) await ctx.db.replace(row._id, record);
    else await ctx.db.insert("applicationProgress", record);
  },
});

const isDirector = (role: string) =>
  role === "program_director" || role === "program_co_director";

// Staff verify a fact from the college roster. This neither issues an
// admission decision nor changes a signed packet, seat count or offer.
export const confirmEnrollment = mutation({
  args: {
    progressId: v.id("applicationProgress"),
    revision,
    confirmed: v.boolean(),
  },
  handler: async (ctx, { progressId, revision, confirmed }) => {
    const row = await ctx.db.get(progressId);
    if (!row) throw new ConvexError("Application unavailable.");
    const me = await requireProgram(ctx, row.programId);
    if (!isDirector(me.role))
      throw new ConvexError("Director access required.");
    checkVersion(row.revision, revision);
    const s = await ctx.db.get(row.studentId);
    const user = s?.userId ? await ctx.db.get(s.userId) : null;
    if (
      user?.status !== "active" ||
      user.role !== "student" ||
      row.submittedAt === undefined ||
      reviewStatus(row.status) !== "Accepted"
    )
      throw new ConvexError(
        "Only an admitted applicant can have enrollment confirmed.",
      );
    if ((row.enrolledAt !== undefined) === confirmed) return;
    const now = Date.now();
    await ctx.db.patch(row._id, {
      enrolledAt: confirmed ? now : undefined,
      enrollmentUpdatedAt: now,
      enrollmentBy: me.membershipId,
      revision: revision + 1,
    });
    await logStaff(ctx, {
      programId: row.programId,
      actor: me.membershipId,
      action:
        (confirmed
          ? "Confirmed enrollment"
          : "Corrected enrollment confirmation") +
        " · " +
        row.cohort,
    });
  },
});

const setupLabels = {
  "personal-information": "Personal details",
  colleges: "Colleges",
  pathways: "Pathways",
  documents: "Documents",
  review: "Review",
};
async function estimate(
  ctx: QueryCtx,
  s: Doc<"students">,
  release: Awaited<ReturnType<typeof publishedProgram>>,
): Promise<Pick<Applicant, "score" | "reason">> {
  const guide = release?.guide;
  if (!release || !guide?.guidance.scoring)
    return { score: null, reason: "No rubric" };
  const id = guide.schoolCode + ":" + guide.pathway.code;
  const { profile, catalog } = await profileFor(ctx, s, 2, { id, release });
  if (!catalog) return { score: null, reason: "Check evidence" };
  const { files, choices } = confirmedRecords(profile, id);
  if (!files.length && !choices.length)
    return { score: null, reason: "No evidence" };
  try {
    const result = compareSaved(
      guide.pathway,
      files,
      choices,
      { ...catalog, guidance: guide.guidance, pathName: guide.pathway.name },
      undefined,
      id,
    );
    const value = result && reviewEstimate(result, choices);
    if (value)
      return {
        score: {
          documented: value.documented,
          projected: value.projected,
          maximum: value.maximum,
        },
        reason: "",
      };
  } catch {
    /* Unreconciled reports must never become zero scores. */
  }
  return { score: null, reason: "Check evidence" };
}
export const pool = query({
  args: {
    programId,
    paginationOpts: paginationOptsValidator,
    testersOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, { programId, paginationOpts, testersOnly = false }) => {
    const viewer = await requireProgram(ctx, programId);
    const school = (await ctx.db.get(viewer.institutionId))!;
    const me = (await ctx.db.get(viewer.membershipId))!;
    // Recheck the staff flag on every page, including a live subscription after revocation.
    if (testersOnly && (!me.userId || !(await ctx.db.get(me.userId))?.tester))
      return { page: [], isDone: true, continueCursor: "" };
    const memberships = await ctx.db
      .query("programMemberships")
      .withIndex("by_user", (q) => q.eq("userId", me.userId))
      .collect();
    const programs = (
      await Promise.all(
        memberships
          .filter(currentAssignment)
          .map((m) => ctx.db.get(m.programId)),
      )
    ).filter((p) => p?.active && p.institutionId === school._id);
    const batch = await ctx.db
      .query("collegeInterests")
      .withIndex("by_school_code", (q) => q.eq("schoolCode", school.code))
      .order("desc")
      .paginate(paginationOpts);
    const releases = new Map<string, ReturnType<typeof publishedProgram>>();
    function guideFor(id: string, cohort?: string, planning = false) {
      const key = JSON.stringify([id, cohort, planning]);
      const known = releases.get(key);
      if (known) return known;
      const [school, code] = id.split(":");
      const next =
        planning && cohort
          ? planningProgram(ctx, school, code, cohort)
          : publishedProgram(ctx, school, code, undefined, cohort);
      releases.set(key, next);
      return next;
    }
    const page = await Promise.all(
      batch.page.map(async (interest): Promise<Applicant[]> => {
        const s = await ctx.db.get(interest.studentId);
        if (!s?.userId) return [];
        const interested = currentSchoolIds(s.schools ?? []).includes(
          school.code,
        );
        const submitted = (
          await ctx.db
            .query("applicationPackets")
            .withIndex("by_student", (q) => q.eq("studentId", s._id))
            .collect()
        ).filter(
          (a) =>
            a.packet.pathway.startsWith(school.code + ":") &&
            programs.some((p) => p?._id === a.programId),
        );
        const visits = await ctx.db
          .query("programAttendance")
          .withIndex("by_attendance", (q) => q.eq("studentId", s._id))
          .collect();
        const attended = visits
          .filter((v) => programs.some((p) => p?._id === v.programId))
          .sort(
            (a, b) =>
              b.attendedOn.localeCompare(a.attendedOn) ||
              (b.checkedInAt ?? 0) - (a.checkedInAt ?? 0),
          );
        if (!interested && !submitted.length && !attended.length) return [];
        const user = await ctx.db.get(s.userId);
        if (
          user?.status !== "active" ||
          user.role !== "student" ||
          (testersOnly ? !user.tester : user.tester && !submitted.length)
        )
          return [];
        const paths = qualify(s.schools ?? [], s.pathways ?? []).filter((k) =>
          k.startsWith(school.code + ":"),
        );
        const name = studentName(s) || "New student";
        const basic = {
          stage: s.completedAt === undefined ? 1 : 2,
          detail:
            s.completedAt === undefined
              ? setupLabels[canonicalStep(s.currentStep)]
              : "Onboarding complete",
          status:
            s.completedAt === undefined
              ? ("Prospect" as const)
              : ("Ready to apply" as const),
        };
        const ref = await continuaId(s._id);
        const hidden = interest.listed ? name : "Private prospect";
        if (
          !paths.length &&
          !submitted.length &&
          !attended.length &&
          interested &&
          (interest.listed || !visits.length)
        )
          return [
            {
              id: interest._id,
              name: hidden,
              ...(interest.listed ? { continuaId: ref } : {}),
              attendedOn: null,
              programId: null,
              cohort: null,
              ...basic,
              submittedAt: null,
              score: null,
              reason: "No program",
              recordAccess: "limited",
            },
          ];
        const rows: Applicant[] = [];
        for (const p of programs) {
          if (!p) continue;
          const selected = paths.includes(school.code + ":" + p.code);
          const visit = attended.find((v) => v.programId === p._id);
          if (
            !selected &&
            !visit &&
            !submitted.some((a) => a.programId === p._id)
          )
            continue;
          const grant = await ctx.db
            .query("recordShares")
            .withIndex("by_student_program", (q) =>
              q.eq("studentId", s._id).eq("programId", p._id),
            )
            .unique();
          const shared = grant && (await authorized(ctx, grant));
          const points = async (cohort?: string, planning = false) =>
            shared
              ? estimate(
                  ctx,
                  s,
                  await guideFor(grant.pathway, cohort, planning),
                )
              : { score: null, reason: "Private" };
          const canReadPacket = memberships.some(
            (m) => m.programId === p._id && currentAssignment(m) && m.role !== "counselor",
          );
          const progress = await ctx.db
            .query("applicationProgress")
            .withIndex("by_application", (q) =>
              q.eq("studentId", s._id).eq("programId", p._id),
            )
            .collect();
          const apps = selected
            ? progress
            : progress.filter(
                (app) =>
                  canReadPacket &&
                  submitted.some((packet) => packet.progressId === app._id),
              );
          if (!apps.length && !selected && !visit) continue;
          const base = {
            id: interest._id + "-" + p._id,
            programId: p._id,
            recordAccess: shared ? ("shared" as const) : ("limited" as const),
            name: shared || visit ? name : hidden,
            ...(shared || visit || interest.listed ? { continuaId: ref } : {}),
            attendedOn: visit?.attendedOn ?? null,
          };
          if (!apps.length && (!user.tester || testersOnly)) {
            const cohort = visit?.interestCohortId
              ? await ctx.db.get(visit.interestCohortId)
              : null;
            const reported =
              cohort?.programId === p._id ? cohort.settings.name : undefined;
            const target = shared
              ? s.cohorts?.find((c) => c.program === grant.pathway)?.name
              : undefined;
            rows.push({
              ...base,
              ...basic,
              ...(await points(target, true)),
              cohort: target ?? reported ?? null,
              submittedAt: null,
            });
          }
          for (const app of apps) {
            const packet = submitted.find(
              (a) => a.progressId === app._id,
            )?.packet;
            // A signed packet stays live even when its owner later becomes a Tester.
            // Other drafts for that student must never follow the signed packet into live counts.
            if (user.tester && Boolean(packet) === testersOnly) continue;
            const admissions = packet && canReadPacket;
            rows.push({
              ...base,
              ...(packet && admissions
                ? {
                    score: packet.score,
                    reason: packet.score ? "" : "No rubric",
                  }
                : await points(app.cohort)),
              id: app._id,
              ...(app.submittedAt !== undefined &&
              reviewStatus(app.status) === "Accepted" &&
              memberships.some(
                (m) => m.programId === p._id && currentAssignment(m) && isDirector(m.role),
              ) &&
              (admissions || shared || visit || interest.listed)
                ? {
                    enrollment: {
                      progressId: app._id,
                      revision: app.revision,
                      confirmed: app.enrolledAt !== undefined,
                    },
                  }
                : {}),
              ...(admissions
                ? {
                    packetId: app._id,
                    continuaId: ref,
                    recordAccess: "signed" as const,
                  }
                : {}),
              name: admissions ? packet.applicant.name : base.name,
              cohort: app.cohort,
              stage: app.submittedAt ? 5 : app.step ? 4 : 3,
              detail: app.submittedAt
                ? "Submitted"
                : app.step
                  ? steps[app.step - 1]
                  : "Application started",
              status: reviewStatus(app.status),
              submittedAt: app.submittedAt ?? null,
            });
          }
        }
        return rows;
      }),
    );
    return { ...batch, page: page.flat() };
  },
});
const updateCheckSpec = scopedWrite({
  args: {
    programId,
    item: v.string(),
    state: v.union(
      v.literal("open"),
      v.literal("blocked"),
      v.literal("prepared"),
      v.literal("reviewed"),
    ),
    reference: v.string(),
    revision,
  },
  handler: async (
    ctx,
    { programId, item, state, reference, revision },
    owner,
  ) => {
    const me = await configurationAccess(ctx, programId, owner);
    const definition = assessments
      .flatMap((a) => [...a.items])
      .find(([key]) => key === item);
    if (!definition) throw new ConvexError("Unknown assessment item.");
    const old = await ctx.db
      .query("programChecks")
      .withIndex("by_program_item", (q) =>
        q.eq("programId", programId).eq("item", item),
      )
      .unique();
    checkVersion(old?.revision, revision);
    const note = reference.trim();
    if (note.length > 240 || (!note && state !== "open"))
      throw new ConvexError(
        "Enter an evidence reference or blocker of up to 240 characters.",
      );
    const data = {
      programId,
      item,
      state,
      reference: note,
      revision: revision + 1,
      owner: me.membershipId,
      updatedAt: Date.now(),
    };
    if (old) await ctx.db.replace(old._id, data);
    else await ctx.db.insert("programChecks", data);
    await logStaff(ctx, {
      programId,
      actor: me.membershipId,
      action: definition[1] + " · " + states[state],
    });
  },
});
export const updateCheck = mutation(updateCheckSpec(false));
export const ownerUpdateCheck = internalMutation(updateCheckSpec(true));

export const saveCohort = internalMutation({
  args: { programId, revision, ruleRevision: v.number(), settings },
  handler: async (ctx, a) => {
    const me = await configurationAccess(ctx, a.programId, true);
    const error = cohortError(a.settings);
    if (error) throw new ConvexError(error);
    const key = termKey(a.settings.name);
    const prior = await ctx.db
      .query("programCohorts")
      .withIndex("by_program_term", (q) =>
        q.eq("programId", a.programId).eq("termKey", key),
      )
      .unique();
    if (prior && a.revision === 0)
      throw new ConvexError("This cohort already exists in this program.");
    checkVersion(prior?.revision, a.revision);
    if (prior && prior.settings.name !== a.settings.name)
      throw new ConvexError("Keep the existing cohort name.");
    if ((prior?.held ?? 0) > a.settings.seats)
      throw new ConvexError(
        "Capacity cannot be lower than seats already held.",
      );
    let snapshot = prior?.snapshot;
    if (prior) checkVersion(prior.ruleRevision, a.ruleRevision);
    else {
      const draft = await ctx.db
        .query("rubricDrafts")
        .withIndex("by_program", (q) => q.eq("programId", a.programId))
        .unique();
      const program = await ctx.db.get(a.programId),
        school = await ctx.db.get(me.institutionId);
      const guide = await liveGuide(ctx, school!.code + ":" + program!.code);
      const active = program?.activeRules
        ? (JSON.parse(program.activeRules) as Snapshot)
        : null;
      checkVersion(program?.activeRevision ?? draft?.revision, a.ruleRevision);
      const criteria =
        active?.criteria ??
        draft?.criteria ??
        guideCriteria(guide?.pathway.entries ?? []);
      const requirements =
        active?.requirements ??
        draft?.requirements ??
        guideRequirements(guide?.pathway.entries ?? []);
      if (
        (!criteria.length && program?.code !== "lvn-rn") ||
        !requirements.length
      )
        throw new ConvexError(
          "Save requirements and scoring rules before creating a cohort.",
        );
      const issue =
        (criteria.length ? ruleError(criteria) : "") ||
        requirementsError(requirements);
      if (issue) throw new ConvexError(issue);
      const gradeScale = active ? active.gradeScale : draft?.gradeScale;
      snapshot = JSON.stringify({ criteria, requirements, gradeScale });
      if (snapshot.length > 120000)
        throw new ConvexError(
          "Shorten the configuration before creating a cohort.",
        );
    }
    const row = {
      ...a,
      settings: { ...a.settings, name: a.settings.name.trim() },
      revision: a.revision + 1,
      termKey: key,
      snapshot: snapshot!,
      held: prior?.held ?? 0,
      editor: me.membershipId,
      updatedAt: Date.now(),
    };
    if (prior) await ctx.db.replace(prior._id, row);
    else await ctx.db.insert("programCohorts", row);
    await logStaff(ctx, {
      programId: a.programId,
      actor: me.membershipId,
      action:
        (prior ? "Updated " : "Created ") +
        row.settings.name +
        " · " +
        a.settings.seats +
        " seats · rules " +
        a.ruleRevision,
    });
  },
});

const confirmRulesSpec = scopedWrite({
  args: { programId, revision },
  handler: async (ctx, { programId, revision }, owner) => {
    const me = await ruleEditor(ctx, programId, owner);
    const program = await activeProgram(ctx, programId);
    const draft = await ctx.db
      .query("rubricDrafts")
      .withIndex("by_program", (q) => q.eq("programId", programId))
      .unique();
    checkVersion(draft?.revision ?? program.activeRevision, revision);
    if (program.activeRevision === revision && program.activeRules) return;
    if (!draft) throw new ConvexError("Save a draft before publishing.");
    const snapshot = {
      criteria: draft.criteria,
      ...(draft.gradeScale && { gradeScale: draft.gradeScale }),
      requirements: draft.requirements ?? [],
    };
    const rules = checkRules(snapshot, program.code === "lvn-rn");
    const school = await ctx.db.get(program.institutionId);
    const guide = await baseGuide(ctx, school!.code + ":" + program.code);
    if (guide) projectGuide(guide, snapshot, revision);
    else if (school?.code + ":" + program.code === generic)
      throw new ConvexError(
        "Load the public ADN guide before publishing changes.",
      );
    await recordRelease(ctx, program, revision, rules, me.membershipId);
    await logStaff(ctx, {
      programId,
      actor: me.membershipId,
      action: "Published program rules · revision " + revision,
    });
  },
});
export const confirmRules = mutation(confirmRulesSpec(false));
export const ownerConfirmRules = internalMutation(confirmRulesSpec(true));
