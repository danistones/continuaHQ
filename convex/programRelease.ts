import {
  gradeScaleError,
  defaultGradeScale,
  completeGradeScale,
} from "../program-review/grading.ts";
import { ConvexError } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { termKey, type Snapshot } from "./cohorts.ts";
import { guideCriteria, ruleError } from "./poolModel.ts";
import {
  guideRequirements,
  supplementalMinimum,
  requirementsError,
  tokens,
  type Requirement,
} from "./programPolicy.ts";
import { lbccId } from "./intake.ts";
import info from "../program-review/published/info.json" with { type: "json" };

// Source for the bridge is independent of the points-based Generic ADN guide.
export const bridgeSource = "https://www.lbcc.edu/pod/lvn-rn-application-info";
function bridgeRules(): Snapshot {
  const required = { due: "application", conditional: false } as const;
  const courses = [
    ["anatomy", "Human Anatomy", "ANATOMY 1"],
    ["physiology", "Human Physiology", "PHYSIOLOGY 1"],
    ["biology", "General Microbiology", "BIOLOGY 2"],
    ["psychology", "Psychology", "PSYCHOLOGY 1"],
    ["sociology", "Sociology", "SOCIOLOGY 1"],
    ["english", "English composition", "ENGLISH 1"],
  ];
  return {
    criteria: [],
    gradeScale: defaultGradeScale,
    requirements: [
      {
        ...required,
        kind: "document",
        sourceKey: "license",
        title: "Current LVN license",
        evidence: "Submit a copy of your current vocational nursing license.",
      },
      {
        ...required,
        kind: "attendance",
        sourceKey: "attendance",
        title: "Nursing information session",
        evidence: "Attend an in-person session before applying.",
      },
      ...courses.map(([sourceKey, title, code], i): Requirement => ({
        ...required,
        kind: "course",
        sourceKey,
        title,
        courses: code,
        grade: i === 5 ? "Pass" : "C",
        years: i < 3 ? 7 : 0,
        evidence:
          i < 3
            ? "Provide a transcript. LBCC reviews outside science equivalencies."
            : "Provide a transcript showing the course or an approved equivalent.",
      })),
      {
        ...required,
        kind: "gpa",
        sourceKey: "gpa-life",
        title: "Life science GPA",
        courses: courses
          .slice(0, 3)
          .map((c) => c[2])
          .join(", "),
        minimum: 2.5,
        evidence: "Combine the three life sciences.",
      },
      {
        ...required,
        kind: "gpa",
        sourceKey: "gpa-cumulative",
        title: "Cumulative GPA",
        minimum: 2.5,
        evidence: "Include coursework from every college attended.",
      },
      {
        ...required,
        kind: "document",
        sourceKey: "files",
        title: "College transcripts",
        evidence: "Include unofficial transcripts from all colleges attended.",
      },
      {
        ...required,
        kind: "document",
        sourceKey: "school",
        title: "High school completion",
        evidence:
          "Provide a transcript, diploma or GED. Confirm any degree waiver with LBCC.",
      },
      ...["Reading", "Math", "Information competency"].map(
        (title): Requirement => ({
          ...required,
          conditional: true,
          kind: "document",
          title: title + " proficiency",
          evidence:
            "Confirm graduation proficiency or an applicable degree exemption with an LBCC counselor.",
        }),
      ),
    ],
  };
}
export function checkRules(snapshot: Snapshot, unscored = false) {
  const { criteria, requirements } = snapshot;
  const problem =
    (snapshot.gradeScale && gradeScaleError(snapshot.gradeScale)) ||
    (!unscored || criteria.length ? ruleError(criteria) : "") ||
    requirementsError(requirements);
  if (problem || !requirements.length)
    throw new ConvexError(problem || "Add requirements before publication.");
  const keys = new Set<string>();
  for (const r of [...requirements, ...criteria]) {
    if (!r.sourceKey) continue;
    if (!/^[a-z0-9-]{1,90}$/.test(r.sourceKey) || keys.has(r.sourceKey))
      throw new ConvexError("Each program rule needs one unique reference.");
    keys.add(r.sourceKey);
  }
  const exam = criteria.find((c) => c.sourceKey === "points-teas")?.policy;
  const threshold = requirements.find((r) => r.sourceKey === "teas")?.minimum;
  if (exam?.kind === "exam" && threshold !== exam.minimum)
    throw new ConvexError(
      "Use the same TEAS minimum in requirements and scoring.",
    );
  const data = JSON.stringify(snapshot);
  if (data.length > 120000)
    throw new ConvexError("Shorten the configuration before publication.");
  return data;
}

export async function recordRelease(
  ctx: MutationCtx,
  p: Doc<"programs">,
  revision: number,
  rules: string,
  actor: Doc<"rubricDrafts">["editor"],
) {
  if (p.activeRevision !== undefined && revision <= p.activeRevision)
    throw new ConvexError(
      "This version has changed. Reload the program rules.",
    );
  const school = await ctx.db.get(p.institutionId);
  const guide = school && (await guideByProgram(ctx, school.code, p.code));
  await ctx.db.insert("programRuleVersions", {
    ...(guide ? { reference: referenceOf(guide) } : {}),
    programId: p._id,
    revision,
    rules,
    actor,
    at: Date.now(),
  });
  await ctx.db.patch(p._id, { activeRevision: revision, activeRules: rules });
}

// Run before the first assignment. Re-running a deployment never replaces a
// director's release, draft, memberships, or any existing cohort snapshot.
export async function initializeRules(ctx: MutationCtx, p: Doc<"programs">) {
  if (p.activeRules) return;
  const school = await ctx.db.get(p.institutionId);
  if (school?.code !== lbccId || !school.active || !p.active)
    throw new ConvexError(
      "Publish requirements for every pathway before adding staff.",
    );
  let rules: Snapshot;
  if (p.code === "lvn-rn") rules = bridgeRules();
  else if (p.code === "adn") {
    const guide = await guideByProgram(ctx, school.code, p.code);
    const entries = guide?.pathway.entries ?? info.program.paths[0].entries;
    rules = {
      gradeScale: completeGradeScale(guide?.guidance.scoring?.gradeScale),
      criteria: guideCriteria(entries),
      requirements: guideRequirements(entries),
    };
  } else
    throw new ConvexError(
      "Publish requirements for every pathway before adding staff.",
    );
  await recordRelease(
    ctx,
    p,
    0,
    checkRules(rules, p.code === "lvn-rn"),
    "owner",
  );
}
async function directoryProgram(
  ctx: QueryCtx,
  schoolCode: string,
  code: string,
) {
  const school = await ctx.db
    .query("institutions")
    .withIndex("by_code", (q) => q.eq("code", schoolCode))
    .unique();
  if (!school) return undefined;
  if (!school.active) return null;
  const program = await ctx.db
    .query("programs")
    .withIndex("by_institution_code", (q) =>
      q.eq("institutionId", school._id).eq("code", code),
    )
    .unique();
  if (!program) return undefined;
  return program.active ? program : null;
}
export async function programFor(
  ctx: QueryCtx,
  schoolCode: string,
  code: string,
) {
  return (await directoryProgram(ctx, schoolCode, code)) ?? null;
}
type Guide = Doc<"programGuides">;
// Persist the reference inputs independently of the mutable public guide.
// Course approvals already have an immutable catalogVersion.
export function referenceOf({
  _id,
  _creationTime,
  publishedAt,
  ...reference
}: Guide) {
  return reference;
}
export async function ruleVersion(
  ctx: QueryCtx,
  programId: Doc<"programs">["_id"],
  revision: number,
) {
  return ctx.db
    .query("programRuleVersions")
    .withIndex("by_program_revision", (q) =>
      q.eq("programId", programId).eq("revision", revision),
    )
    .unique();
}
export async function attachReference(
  ctx: MutationCtx,
  program: Doc<"programs">,
  guide: Guide,
) {
  if (program.activeRevision === undefined || !program.activeRules) return;
  const version = await ruleVersion(ctx, program._id, program.activeRevision);
  if (
    !version ||
    !equal(JSON.parse(version.rules), JSON.parse(program.activeRules))
  )
    throw new ConvexError(
      "Check the published rule history before attaching a scoring guide.",
    );
  const reference = referenceOf(guide);
  if (!version.reference) await ctx.db.patch(version._id, { reference });
  else if (!equal(version.reference, reference))
    throw new ConvexError(
      "The current guide differs from its published reference.",
    );
}
type Entry = Guide["pathway"]["entries"][number];
export const equal = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  return Object.keys({ ...a, ...b }).every((k) =>
    equal(Reflect.get(a, k), Reflect.get(b, k)),
  );
};
// Overlay only published fields. Keep source citations, transfer mappings,
// deadlines and computation keys on the original guide, independent of titles.
export function projectGuide(
  row: Guide,
  rules: Snapshot,
  revision: number,
): Guide {
  const path = row.pathway,
    base = path.entries;
  const { criteria, requirements } = rules;
  const originalReq = guideRequirements(base),
    originalFactors = guideCriteria(base);
  const managed = new Set(
    [...originalReq, ...originalFactors].map((r) => r.sourceKey),
  );
  const entries: Entry[] = [];
  const used = new Set<string>();
  const guidance = {
    ...row.guidance,
    ...(row.guidance.scoring ? { scoring: { ...row.guidance.scoring } } : {}),
  };
  const byKey = (key?: string) => base.find((e) => e.key === key);
  const keep = (key: string) => {
    if (used.has(key))
      throw new ConvexError("Duplicate requirement reference.");
    used.add(key);
    return key;
  };
  for (const [i, r] of requirements.entries()) {
    const original = originalReq.find(
      (a) => a.sourceKey === r.sourceKey && !!r.sourceKey,
    );
    const prior = byKey(original?.sourceKey);
    if (r.sourceKey && !prior)
      throw new ConvexError("Reload the latest program requirements.");
    const key = keep(r.sourceKey ?? "custom-requirement-" + i);
    if (prior && equal(original, r)) {
      entries.push(prior);
      continue;
    }
    if (original && original.kind !== r.kind)
      throw new ConvexError("Remove and replace a rule to change its type.");
    const common = {
      key,
      title: r.title,
      evidence: prior?.evidence ?? [],
      ...(prior?.issue ? { issue: prior.issue } : {}),
    };
    if (r.kind === "course") {
      if (r.conditional || r.due !== "application")
        throw new ConvexError(
          "The course comparison supports required application courses only.",
        );
      const old = prior?.value.kind === "course" ? prior.value : undefined;
      const codes = tokens(r.courses ?? "");
      const options = codes.map(
        (code) =>
          old?.options.find((o) => o.code.toUpperCase() === code) ?? {
            code,
            title: r.title,
            relation: "listed" as const,
          },
      );
      const course: Extract<Entry["value"], { kind: "course" }> = {
        ...(old ?? {
          group: "prerequisite",
          restrictions: [],
          transfer: "Confirm outside coursework with the program.",
        }),
        kind: "course",
        rule: original?.courses === r.courses && old ? old.rule : "any",
        options,
        grade: r.grade,
        due: "application",
        lab: r.inPersonLab
          ? "inPerson"
          : old?.lab === "inPerson"
            ? "any"
            : (old?.lab ?? "none"),
        advice: r.evidence,
      };
      if (r.years) course.years = r.years;
      else delete course.years;
      entries.push({ ...common, value: course });
    } else {
      const old = prior?.value.kind === "condition" ? prior.value : undefined;
      const condition: Extract<Entry["value"], { kind: "condition" }> = {
        ...old,
        kind: "condition",
        category: old?.category ?? r.kind,
        applicability: r.conditional ? "conditional" : "required",
        due: r.due,
        guidance: r.evidence,
      };
      if (r.minimum !== undefined) condition.minimum = r.minimum;
      if (r.kind === "gpa" && original?.courses !== r.courses) {
        const codes = tokens(r.courses ?? "");
        condition.gpaCourseKeys = codes.map(
          (c) =>
            requirements.find(
              (a) => a.kind === "course" && tokens(a.courses ?? "").includes(c),
            )?.sourceKey ?? "",
        );
        if (condition.gpaCourseKeys.includes(""))
          throw new ConvexError(
            "Choose a listed course for the eligibility GPA.",
          );
        condition.gpaScope = codes.length ? "explicit" : "allCollege";
      }
      entries.push({ ...common, value: condition });
    }
  }
  for (const [i, c] of criteria.entries()) {
    const key = keep(c.sourceKey ?? "custom-factor-" + i);
    const prior = byKey(c.sourceKey);
    const original = originalFactors.find((f) => f.sourceKey === key);
    if (c.sourceKey && (!prior || !original))
      throw new ConvexError("Reload the latest program scoring rules.");
    const old = prior?.value.kind === "factor" ? prior.value : undefined;
    if (
      prior &&
      equal(original, c) &&
      (key !== "points-teas" ||
        equal(
          requirements.find((r) => r.sourceKey === "teas"),
          originalReq.find((r) => r.sourceKey === "teas"),
        ))
    ) {
      entries.push(prior);
      continue;
    }
    const policy = c.policy;
    const scope: {
      gpaScope?: "allCollege" | "explicit" | "programRelevant" | "lifeScience";
      gpaCourseKeys?: string[];
      precision?: "round" | "truncate" | "exact";
      weighting?: "equal" | "units";
      minimumGrade?: string;
      awardScope?: "healthcare" | "anyField";
    } = {};
    if (
      original &&
      !equal(policy, original.policy) &&
      policy?.kind === "gpa" &&
      original.policy?.kind === "gpa"
    ) {
      const {
        scope: mode,
        included,
        excluded,
        repeats,
        weighting,
        precision,
      } = policy;
      if (
        repeats !== "review" ||
        excluded.trim() ||
        (mode === "all" && weighting === "equal")
      )
        throw new ConvexError(
          "Repeated or excluded courses need an approved course match. College totals require unit weighting.",
        );
      scope.precision = precision;
      scope.weighting = weighting;
      if (
        mode === original.policy.scope &&
        included === original.policy.included &&
        old?.gpaScope
      )
        scope.gpaScope = old.gpaScope;
      else if (mode === "all") scope.gpaScope = "allCollege";
      else if (mode === "relevant" && !included.trim())
        scope.gpaScope = "programRelevant";
      else {
        scope.gpaScope = "explicit";
        scope.gpaCourseKeys = tokens(included).map(
          (code) =>
            requirements.find(
              (r) =>
                r.kind === "course" && tokens(r.courses ?? "").includes(code),
            )?.sourceKey ?? "",
        );
        if (
          !scope.gpaCourseKeys.length ||
          scope.gpaCourseKeys.includes("") ||
          new Set(scope.gpaCourseKeys).size !== scope.gpaCourseKeys.length
        )
          throw new ConvexError(
            "Link each GPA course to one existing prerequisite.",
          );
      }
    }
    if (policy?.kind === "exam" && key === "points-teas" && guidance.scoring) {
      const minimum = requirements.find((r) => r.sourceKey === "teas")?.minimum;
      if (minimum === undefined)
        throw new ConvexError(
          "Include a TEAS minimum when awarding exam points.",
        );
      guidance.scoring.teasAttempt = policy.attempt;
    } else if (policy?.kind === "courses" && key === "points-courses") {
      const minimum = supplementalMinimum(policy.minimumGrade);
      if (!minimum)
        throw new ConvexError(
          "Enter a letter grade for supplemental coursework before publishing.",
        );
      scope.minimumGrade = minimum;
    } else if (
      policy?.kind === "degree" &&
      key === "points-degree" &&
      original?.policy?.kind === "degree" &&
      !equal(policy, original.policy)
    ) {
      const fields = policy.fields.trim().toLowerCase();
      if (
        !policy.posted ||
        policy.accreditation !== original.policy.accreditation ||
        !["healthcare", "any field"].includes(fields)
      )
        throw new ConvexError(
          "Only posted awards in Healthcare or Any field are supported with the current accreditation check.",
        );
      scope.awardScope = fields === "any field" ? "anyField" : "healthcare";
    } else if (original && !scope.gpaScope && !equal(policy, original.policy)) {
      throw new ConvexError(
        c.title +
          " needs a matching evidence calculation before publishing this policy change. You can still save the draft.",
      );
    }
    if (c.bands.some((b) => b.evidence || b.aliases))
      throw new ConvexError(
        "Option aliases and evidence overrides need review before publication.",
      );
    const value: Extract<Entry["value"], { kind: "factor" }> = {
      ...old,
      ...scope,
      kind: "factor",
      max: c.maximum,
      calculation: c.mode,
      proof: c.proof,
      optional: old?.optional ?? true,
      guidance:
        key === "points-teas"
          ? "Use the exam minimum in the admission requirements and the published score ranges."
          : scope.minimumGrade
            ? "Minimum posted grade of " +
              scope.minimumGrade +
              " for transcript credit."
            : c.proof,
      bands: c.bands.map(({ aliases, evidence, ...b }) => b),
    };
    entries.push({
      key,
      title: c.title,
      evidence: prior?.evidence ?? [],
      ...(prior?.issue ? { issue: prior.issue } : {}),
      value,
    });
  }
  if (guidance.scoring) {
    if (guidance.scoring.scienceKeys.some((k) => !used.has(k)))
      throw new ConvexError(
        "Update the science GPA mapping before removing a science prerequisite.",
      );
    if (rules.gradeScale) guidance.scoring.gradeScale = rules.gradeScale;
    guidance.scoring.revision += "-rules-" + revision;
  }
  const maxPoints = criteria.reduce((sum, c) => sum + c.maximum, 0);
  const overrides = new Map(entries.map((e) => [e.key, e]));
  const projected = base.flatMap((e): Entry[] => {
    if (overrides.has(e.key)) return [overrides.get(e.key)!];
    if (managed.has(e.key)) return [];
    return [
      e.value.kind === "selection"
        ? { ...e, value: { ...e.value, maxPoints } }
        : e,
    ];
  });
  projected.push(...entries.filter((e) => !byKey(e.key)));
  return {
    ...row,
    guidance,
    pathway: {
      ...path,
      digest: path.digest + "-rules-" + revision,
      entries: projected,
    },
  };
}

// A slug is a public URL, not a scoring key. Resolve by the owning school and
// exact pathway everywhere, including the director's publication validation.
export function guideByProgram(ctx: QueryCtx, school: string, code: string) {
  return ctx.db
    .query("programGuides")
    .withIndex("by_school_pathway", (q) =>
      q.eq("schoolCode", school).eq("pathway.code", code),
    )
    .unique();
}

export type ProgramWindow = { name: string; opens: string; closes: string };
function withWindow(row: Guide, window: ProgramWindow): Guide {
  const { pathway } = row;
  const dates: Entry = {
    key: "dates",
    title: "Application window",
    evidence: [],
    value: { kind: "window", opensOn: window.opens, closesOn: window.closes },
  };
  const entries = pathway.entries.some((e) => e.value.kind === "window")
    ? pathway.entries.map((e) =>
        e.value.kind === "window" ? { ...dates, key: e.key } : e,
      )
    : [...pathway.entries, dates];
  return {
    ...row,
    pathway: {
      ...pathway,
      entries,
      cohort: window.name,
      digest:
        pathway.digest +
        "-window-" +
        window.name +
        "-" +
        window.opens +
        "-" +
        window.closes,
    },
  };
}

export function applicationWindow(
  guide: Guide | null,
): ProgramWindow | undefined {
  const dates = guide?.pathway.entries.find(
    (e) => e.value.kind === "window",
  )?.value;
  if (dates?.kind === "window")
    return {
      name: guide?.pathway.cohort ?? "",
      opens: dates.opensOn,
      closes: dates.closesOn,
    };
}

// Planning follows the current publication. Existing applications stay on
// their own immutable cohort revision. Never project an unconfirmed draft,
// mix dates across rule versions or return seats, editors or private settings.
export async function publishedProgram(
  ctx: QueryCtx,
  school: string,
  code: string,
  base?: Guide | null,
  cohort?: string,
) {
  const [program, row] = await Promise.all([
    directoryProgram(ctx, school, code),
    base === undefined ? guideByProgram(ctx, school, code) : base,
  ]);
  if (program === null) return null;
  if (!program?.activeRules || program.activeRevision === undefined) {
    // Imported public guides can precede staff provisioning.
    if (!row || cohort) return null;
    return {
      guide: row,
      name: row.pathway.name,
      revision: 0,
      window: applicationWindow(row),
      rules: {
        criteria: guideCriteria(row.pathway.entries),
        requirements: guideRequirements(row.pathway.entries),
      },
    };
  }
  let reference = row;
  let revision = program.activeRevision;
  let rules: Snapshot = JSON.parse(program.activeRules);
  const cohorts = await ctx.db
    .query("programCohorts")
    .withIndex("by_program_term", (q) =>
      cohort
        ? q.eq("programId", program._id).eq("termKey", termKey(cohort))
        : q.eq("programId", program._id),
    )
    .collect();
  if (cohort) {
    const pinned = cohorts[0];
    if (!pinned) return null;
    const version = await ruleVersion(ctx, program._id, pinned.ruleRevision);
    if (!version) return null;
    revision = version.revision;
    rules = JSON.parse(version.rules);
    if (row) {
      if (
        !version.reference ||
        version.reference.schoolCode !== school ||
        version.reference.pathway.code !== code
      )
        return null;
      reference = { ...row, ...version.reference };
    }
  }
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: reference?.pathway.zone ?? "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const available = cohorts
    .filter(
      (c) =>
        c.ruleRevision === revision && equal(JSON.parse(c.snapshot), rules),
    )
    .map((c) => c.settings)
    .sort(
      (a, b) =>
        a.opens.localeCompare(b.opens) ||
        a.closes.localeCompare(b.closes) ||
        a.name.localeCompare(b.name),
    );
  const current = available.find((c) => c.closes >= today) ?? available.at(-1);
  if (cohort && !current) return null;
  let guide = reference ? projectGuide(reference, rules, revision) : null;
  let window = applicationWindow(guide);
  if (current) {
    const dates = {
      name: current.name,
      opens: current.opens,
      closes: current.closes,
    };
    if (guide && !equal(window, dates)) guide = withWindow(guide, dates);
    window = dates;
  }
  if (guide)
    guide = { ...guide, pathway: { ...guide.pathway, name: program.name } };
  return { guide, name: program.name, revision, window, rules };
}

// Pathways offers only terms backed by published snapshots. An application
// still uses the strict named-cohort resolver, even after a profile edit.
export async function planningProgram(
  ctx: QueryCtx,
  school: string,
  code: string,
  target?: string,
  base?: Guide | null,
) {
  const [program, row] = await Promise.all([
    directoryProgram(ctx, school, code),
    base === undefined ? guideByProgram(ctx, school, code) : base,
  ]);
  if (program === null) return null;
  const records =
    program?.activeRules && program.activeRevision !== undefined
      ? await ctx.db
          .query("programCohorts")
          .withIndex("by_program_term", (q) => q.eq("programId", program._id))
          .collect()
      : [];
  // Imported guides can predate staff provisioning. Only use the public
  // window until the program has configured its first intake.
  const configured = records.length > 0;
  const release = await publishedProgram(
    ctx,
    school,
    code,
    row,
    configured ? target : undefined,
  );
  if (!release || (target && release.window?.name !== target)) return null;
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: row?.pathway.zone ?? "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const upcoming = records.filter((c) => c.settings.closes >= today);
  const versions = new Map<number, Snapshot>();
  await Promise.all(
    Array.from(
      new Set(upcoming.map((c) => c.ruleRevision)),
      async (revision) => {
        const published = await ruleVersion(ctx, program!._id, revision);
        if (
          !published ||
          (row &&
            (!published.reference ||
              published.reference.schoolCode !== school ||
              published.reference.pathway.code !== code))
        )
          return;
        versions.set(revision, JSON.parse(published.rules));
      },
    ),
  );
  const cohorts = configured
    ? upcoming
        .filter(
          (c) =>
            versions.has(c.ruleRevision) &&
            equal(JSON.parse(c.snapshot), versions.get(c.ruleRevision)),
        )
        .map(({ settings: { name, opens, closes } }) => ({
          name,
          opens,
          closes,
        }))
        .sort(
          (a, b) =>
            a.opens.localeCompare(b.opens) ||
            a.closes.localeCompare(b.closes) ||
            a.name.localeCompare(b.name),
        )
    : release.window?.name && release.window.closes >= today
      ? [release.window]
      : [];
  return { ...release, cohorts, ...(target ? { cohort: target } : {}) };
}

export async function effectiveGuide(
  ctx: QueryCtx,
  row: Guide | null,
  cohort?: string,
) {
  if (!row) return null;
  if (cohort)
    return (
      (
        await planningProgram(
          ctx,
          row.schoolCode,
          row.pathway.code,
          cohort,
          row,
        )
      )?.guide ?? null
    );
  return (
    (await publishedProgram(ctx, row.schoolCode, row.pathway.code, row))
      ?.guide ?? null
  );
}
