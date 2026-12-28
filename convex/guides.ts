import {
  checkRules,
  effectiveGuide,
  attachReference,
  recordRelease,
  referenceOf,
  equal,
  projectGuide,
  ruleVersion,
  programFor,
  bridgeSource,
  publishedProgram,
  guideByProgram,
} from "./programRelease.ts";
import { termKey, type Snapshot } from "./cohorts.ts";
import {
  completeGradeScale,
  gradeScaleError,
} from "../program-review/grading.ts";
import { logStaff } from "./staffAccess.ts";
import { checkCalculation, pilotCalculation } from "./calculation.ts";
import { compareSaved } from "../src/onboarding/estimate.ts";
import { reviewEstimate } from "../src/onboarding/reviewEstimate.ts";
import { lbccId } from "./intake.ts";
import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  query,
  type QueryCtx,
} from "./_generated/server.js";
import { collegeFields, guideFields } from "./guideSchema.ts";

function distinct(values: string[]) {
  if (values.some((s) => !s.trim()) || new Set(values).size !== values.length)
    throw Error("Missing or duplicate key");
}

// A catalog is shared by all pathways. Only release tooling can stage rows.
// The content hash pins a release to its exact list of colleges and courses.
export const stageCatalog = internalMutation({
  args: { version: v.string(), colleges: v.array(v.object(collegeFields)) },
  handler: async (ctx, { version, colleges }) => {
    for (const item of colleges) {
      distinct(item.subjects.map((s) => s.descriptor));
      for (const { approvals } of item.subjects)
        for (const a of approvals) {
          if (
            !a.codes.length ||
            a.codes.length !== a.titles.length ||
            [...a.codes, ...a.titles].some((s) => !s.trim())
          )
            throw Error("Every course in a sequence needs a code and title");
        }
      const existing = await ctx.db
        .query("guideCatalogs")
        .withIndex("by_version_college", (q) =>
          q.eq("version", version).eq("college", item.college),
        )
        .unique();
      if (!existing) await ctx.db.insert("guideCatalogs", { version, ...item });
      else if (
        JSON.stringify(existing.subjects) !== JSON.stringify(item.subjects)
      )
        throw Error("Use a new catalog version");
    }
  },
});

export const publish = internalMutation({
  args: { ...guideFields, colleges: v.array(v.string()) },
  handler: async (ctx, { colleges, ...data }) => {
    const { pathway, slug, catalogVersion, guidance, sources } = data;
    const policy = guidance.scoring;
    if (policy && !guidance.calculation)
      throw Error("Missing program calculation settings");
    if (guidance.calculation)
      checkCalculation(guidance.calculation, pathway.entries);
    if (policy) {
      distinct(policy.scienceKeys);
      distinct(policy.gradeScale.map((g) => g.grade));
      if (
        !policy.revision.trim() ||
        !policy.scienceKeys.length ||
        policy.scienceKeys.some(
          (key) =>
            !pathway.entries.some(
              (e) =>
                e.key === key &&
                e.value.kind === "course" &&
                e.value.due === "application",
            ),
        ) ||
        !(policy.quarterRatio > 0 && policy.quarterRatio <= 1) ||
        !policy.gradeScale.length ||
        policy.gradeScale.some(
          (g) =>
            !(/^[A-F][+-]?$/.test(g.grade) && g.points >= 0 && g.points <= 4),
        ) ||
        !Number.isInteger(policy.teasMonths) ||
        policy.teasMonths < 1 ||
        policy.teasMonths > 120
      )
        throw Error("Invalid scoring policy");
    }
    distinct(colleges);
    distinct(pathway.entries.map((e) => e.key));
    distinct(sources.map((s) => s.key));
    distinct(guidance.subjects.map((s) => s.title));
    if (
      !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(slug) ||
      !slug.endsWith("/" + pathway.code) ||
      (guidance.numberingUrl &&
        !guidance.numberingUrl.startsWith("https://")) ||
      !pathway.entries.length ||
      pathway.gaps.length ||
      !sources.length ||
      sources.some(
        (s) =>
          !s.url.startsWith("https://") ||
          !Number.isFinite(Date.parse(s.capturedAt)),
      ) ||
      pathway.entries.some(
        (e) =>
          !e.evidence.length ||
          e.evidence.some(
            (ref) =>
              !sources.some(
                (s) => s.key === ref.source && s.state === "Captured",
              ),
          ),
      )
    )
      throw Error("Incomplete or unreferenced guide");
    const rows = await ctx.db
      .query("guideCatalogs")
      .withIndex("by_version_college", (q) => q.eq("version", catalogVersion))
      .collect();
    if (
      !colleges.includes(data.school) ||
      !colleges.includes(guidance.defaultSender) ||
      rows.length !== colleges.length ||
      rows.some((r) => !colleges.includes(r.college))
    )
      throw Error("Incomplete catalog");
    const old = await ctx.db
      .query("programGuides")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (
      old?.guidance.scoring &&
      (!policy ||
        (policy.revision === old.guidance.scoring.revision &&
          (!equal(old.guidance.scoring, policy) ||
            !equal(old.guidance.calculation, guidance.calculation))))
    )
      throw Error("Use a new scoring revision");
    const assigned = await guideByProgram(ctx, data.schoolCode, pathway.code);
    if (assigned && assigned.slug !== slug)
      throw Error("A guide already exists for this pathway.");
    if (old) {
      const program = await programFor(ctx, old.schoolCode, old.pathway.code);
      if (
        program?.activeRules &&
        (old.schoolCode !== data.schoolCode ||
          old.pathway.code !== data.pathway.code ||
          !equal(old.pathway.entries, data.pathway.entries))
      )
        throw Error(
          "Reconcile the proposed reference with the published program rules before replacing it.",
        );
    }
    const program = await programFor(ctx, data.schoolCode, pathway.code);
    const row = { ...data, publishedAt: Date.now() };
    const changed = old && !equal(referenceOf(old), data);
    if (program && old) await attachReference(ctx, program, old);
    if (old) await ctx.db.replace(old._id, row);
    const id = old?._id ?? (await ctx.db.insert("programGuides", row));
    if (program?.activeRules && program.activeRevision !== undefined) {
      const guide = (await ctx.db.get(id))!;
      if (changed) {
        const draft = await ctx.db
          .query("rubricDrafts")
          .withIndex("by_program", (q) => q.eq("programId", program._id))
          .unique();
        if (draft && draft.revision > program.activeRevision)
          throw Error(
            "Resolve the pending program draft before publishing a guide.",
          );
        const revision = program.activeRevision + 1;
        projectGuide(guide, JSON.parse(program.activeRules), revision);
        await recordRelease(
          ctx,
          program,
          revision,
          program.activeRules,
          "owner",
        );
        if (draft) await ctx.db.patch(draft._id, { revision });
      } else await attachReference(ctx, program, guide);
    }
  },
});

// Only the public projection is readable. No applicant data, drafts or private reviews.
export const get = query({
  args: { slug: v.string(), cohort: v.optional(v.string()) },
  handler: async (ctx, { slug, cohort }) => {
    if (cohort !== undefined && (!cohort.trim() || cohort.length > 80))
      return null;
    const row = await effectiveGuide(
      ctx,
      await ctx.db
        .query("programGuides")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique(),
      cohort,
    );
    if (!row) return null;
    const {
      school,
      schoolCode,
      program,
      programCode,
      location,
      pathway,
      sources,
      guidance,
      catalogVersion,
    } = row;
    return {
      program: {
        school,
        schoolCode,
        program,
        programCode,
        location,
        paths: [pathway],
      },
      sources,
      guidance,
      catalogVersion,
    };
  },
});
export const bridge = query({
  args: {},
  handler: async (ctx) => {
    const program = await publishedProgram(ctx, lbccId, "lvn-rn");
    if (!program) return null;
    const snapshot = program.rules;
    return {
      name: program.name,
      revision: program.revision,
      window: program.window,
      source: bridgeSource,
      requirements: snapshot.requirements,
      criteria: snapshot.criteria,
    };
  },
});
export const catalog = query({
  args: {
    slug: v.string(),
    version: v.string(),
    cohort: v.optional(v.string()),
  },
  handler: async (ctx, { slug, version, cohort }) => {
    if (cohort !== undefined && (!cohort.trim() || cohort.length > 80))
      return null;
    const row = await ctx.db
      .query("programGuides")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    const allowed = cohort ? await effectiveGuide(ctx, row, cohort) : row;
    if (!allowed || allowed.catalogVersion !== version) return null;
    const colleges = await ctx.db
      .query("guideCatalogs")
      .withIndex("by_version_college", (q) => q.eq("version", version))
      .collect();
    return colleges.map(({ college, subjects }) => ({ college, subjects }));
  },
});

// Synthetic calibration only. Never read an applicant or store a test result.
async function calibration(ctx: QueryCtx, cohort?: string) {
  const release = await publishedProgram(ctx, lbccId, "adn", undefined, cohort);
  const guide = release?.guide;
  if (
    !guide?.guidance.calculation ||
    !guide.guidance.scoring ||
    !release?.window
  )
    throw Error(
      "Missing published guide, scoring reference or application dates.",
    );
  const catalog = await ctx.db
    .query("guideCatalogs")
    .withIndex("by_version_college", (q) =>
      q.eq("version", guide.catalogVersion).eq("college", guide.school),
    )
    .unique();
  if (!catalog) throw Error("Missing pinned course catalog.");
  const result = compareSaved(
    guide.pathway,
    [
      {
        uploadedAt: 1,
        reading: {
          method: "text",
          pages: 1,
          clues: [],
          record: {
            kind: "teas",
            courses: [],
            exams: [{ page: 1, score: 95, date: release.window.closes }],
          },
        },
      },
    ],
    [],
    { guidance: guide.guidance, index: {}, school: guide.school },
    undefined,
    guide.schoolCode + ":" + guide.pathway.code,
  );
  const score = result && reviewEstimate(result, []);
  if (
    !score ||
    result?.subtotal !== score.documented ||
    !score.rows.some((r) => r.key === "points-teas" && r.scored)
  )
    throw Error(
      "Check the synthetic TEAS example against the published bands.",
    );
  if (cohort && release.window.name !== cohort)
    throw Error("Wrong cohort window.");
  return {
    revision: release.revision,
    documented: score.documented,
    maximum: score.maximum,
    cohort: release.window.name,
  };
}

async function verifyPilot(ctx: QueryCtx) {
  const program = await programFor(ctx, lbccId, "adn");
  const bridge = await publishedProgram(ctx, lbccId, "lvn-rn");
  if (
    !program?.activeRules ||
    program.activeRevision === undefined ||
    !bridge ||
    bridge.guide?.guidance.scoring
  )
    throw Error("Check the two Nursing pathways.");
  const current = await calibration(ctx);
  const rows = await ctx.db
    .query("programCohorts")
    .withIndex("by_program_term", (q) => q.eq("programId", program._id))
    .collect();
  const cohorts = await Promise.all(
    rows.map(async (row) => {
      const check = await calibration(ctx, row.settings.name);
      if (check.revision !== row.ruleRevision)
        throw Error("Cohort revision mismatch");
      return check;
    }),
  );
  return { current, cohorts };
}

// Existing cohorts predate the reference column. Only attach the exact active
// guide to its own release. An unknown older release needs a reviewed archive.
export const installCalculation = internalMutation({
  args: { target: v.string() },
  handler: async (ctx, { target }) => {
    if (
      !["abundant-crocodile-963", "kindred-shark-107"].includes(target) ||
      process.env.CONVEX_CLOUD_URL !== "https://" + target + ".convex.cloud"
    )
      throw Error("Unexpected Continua target");
    const program = await programFor(ctx, lbccId, "adn");
    const guide = await guideByProgram(ctx, lbccId, "adn");
    if (
      !program?.activeRules ||
      program.activeRevision === undefined ||
      !guide?.guidance.scoring ||
      guide.slug !== "lbcc/adn"
    )
      throw Error("Missing active LBCC program or guide");
    const version = await ruleVersion(ctx, program._id, program.activeRevision);
    if (!version) throw Error("Missing active rules history");
    const calculation = guide.guidance.calculation ?? pilotCalculation;
    checkCalculation(calculation, guide.pathway.entries);
    const guidance = { ...guide.guidance, calculation };
    if (!guide.guidance.calculation) {
      if (version.reference && !equal(version.reference, referenceOf(guide)))
        throw Error("Check the archived scoring guide");
      await ctx.db.patch(guide._id, { guidance });
      if (version.reference)
        await ctx.db.patch(version._id, {
          reference: { ...version.reference, guidance },
        });
    }
    await attachReference(ctx, program, { ...guide, guidance });
    return await verifyPilot(ctx);
  },
});
export const checkCalculationRelease = internalQuery({
  args: {},
  handler: verifyPilot,
});

// One-time LBCC upgrade. Preserve every old rules version, all signed packets
// and unrelated cohorts. Never publish a pending draft during a migration.
export const installGradeScales = internalMutation({
  args: { target: v.string() },
  handler: async (ctx, { target }) => {
    if (
      !["abundant-crocodile-963", "kindred-shark-107"].includes(target) ||
      process.env.CONVEX_CLOUD_URL !== "https://" + target + ".convex.cloud"
    )
      throw Error("Unexpected Continua target");
    const checks = [];
    for (const code of ["adn", "lvn-rn"]) {
      const p = await programFor(ctx, lbccId, code);
      if (!p?.activeRules || p.activeRevision === undefined)
        throw Error("Missing LBCC release for " + code);
      const programId = p._id;
      const current = await ruleVersion(ctx, programId, p.activeRevision);
      const active: Snapshot = JSON.parse(p.activeRules);
      if (!current || !equal(JSON.parse(current.rules), active))
        throw Error("Check active rule history for " + code);
      const draft = await ctx.db
        .query("rubricDrafts")
        .withIndex("by_program", (q) => q.eq("programId", programId))
        .unique();
      const term = await ctx.db
        .query("programCohorts")
        .withIndex("by_program_term", (q) =>
          q.eq("programId", programId).eq("termKey", termKey("Fall 2027")),
        )
        .unique();
      const pinned: Snapshot | undefined = term && JSON.parse(term.snapshot);
      let next = Math.max(p.activeRevision, draft?.revision ?? 0);
      let pin: { ruleRevision: number; snapshot: string } | undefined;
      // A cohort may already use a different, older rubric. Copy that exact
      // reference before adding weights, without pulling in newer criteria.
      if (
        term &&
        pinned &&
        !pinned.gradeScale &&
        term.ruleRevision !== p.activeRevision
      ) {
        const old = await ruleVersion(ctx, programId, term.ruleRevision);
        if (!old || !equal(JSON.parse(old.rules), pinned))
          throw Error("Check Fall 2027 rule history");
        const gradeScale = completeGradeScale(
          old.reference?.guidance.scoring?.gradeScale,
        );
        const snapshot = checkRules(
          { ...pinned, gradeScale },
          code === "lvn-rn",
        );
        pin = { ruleRevision: ++next, snapshot };
        await ctx.db.insert("programRuleVersions", {
          programId,
          revision: next,
          rules: snapshot,
          ...(old.reference ? { reference: old.reference } : {}),
          actor: "owner",
          at: Date.now(),
        });
      }
      if (!active.gradeScale || pin) {
        const gradeScale =
          active.gradeScale ??
          completeGradeScale(current.reference?.guidance.scoring?.gradeScale);
        const rules = checkRules({ ...active, gradeScale }, code === "lvn-rn");
        const revision = ++next;
        await recordRelease(ctx, p, revision, rules, "owner");
        if (draft)
          await ctx.db.patch(draft._id, {
            revision:
              draft.revision > p.activeRevision ? revision + 1 : revision,
            gradeScale: draft.gradeScale ?? gradeScale,
          });
        if (term && pinned && term.ruleRevision === p.activeRevision) {
          if (!equal(pinned, active)) throw Error("Check Fall 2027 snapshot");
          pin = { ruleRevision: revision, snapshot: rules };
        }
        if (term && pin)
          await ctx.db.patch(term._id, {
            ...pin,
            revision: term.revision + 1,
            editor: "owner",
            updatedAt: Date.now(),
          });
        await logStaff(ctx, {
          programId,
          actor: "owner",
          action:
            "Added plus/minus grading scale · revision " +
            revision +
            (pin ? " · Fall 2027" : ""),
        });
      }
      for (const cohort of [undefined, ...(term ? [term.settings.name] : [])]) {
        const release = await publishedProgram(
          ctx,
          lbccId,
          code,
          undefined,
          cohort,
        );
        const scale = release?.rules.gradeScale;
        if (
          !release ||
          !scale ||
          gradeScaleError(scale) ||
          (code === "adn" &&
            !equal(release.guide?.guidance.scoring?.gradeScale, scale))
        )
          throw Error("Grading scale unavailable for " + code);
        checks.push({
          code,
          cohort: cohort ?? "current",
          revision: release.revision,
          gradeScale: scale,
        });
      }
    }
    return checks;
  },
});
