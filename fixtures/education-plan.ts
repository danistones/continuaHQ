import { CATALOG_CYCLES, CATALOG_REQUIREMENTS, CATALOG_VERSIONS, SYNTHETIC_COURSES } from "../convex/lib/engine/catalogData";
import { evaluate } from "../convex/lib/engine/evaluate";
import { generateTermPlan } from "../convex/lib/engine/plan";
import type { PlanView } from "../apps/web/components/planning/contract";
import type { CourseRecord } from "../convex/lib/engine/types";

const courses: CourseRecord[] = SYNTHETIC_COURSES.map((course, index) => ({
  ...course,
  id: `course-${index + 1}`,
}));

const harborCycle = CATALOG_CYCLES.find((cycle) => cycle.key === "harbor-spring-2027")!;
const unknownCycle = CATALOG_CYCLES.find((cycle) => cycle.key === "harbor-fall-2027")!;
const published = CATALOG_VERSIONS.find((version) => version.versionKey === "harbor-adn-2027.1")!;
const pinned = CATALOG_VERSIONS.find((version) => version.versionKey === "harbor-adn-2026.1")!;
const requirements = CATALOG_REQUIREMENTS.filter((row) => row.versionKey === published.versionKey);
const priorRequirements = CATALOG_REQUIREMENTS.filter((row) => row.versionKey === pinned.versionKey);

function cycleView(cycle: (typeof CATALOG_CYCLES)[number], id: string) {
  return {
    id,
    label: cycle.label,
    programName: cycle.programSlug === "harbor-adn" ? "Harbor College ADN" : "Mesa Ridge College LVN to RN",
    opensOn: cycle.opensOn,
    closesOn: cycle.closesOn,
    startsOn: cycle.startsOn,
    anchorOn: cycle.anchorOn,
    timeZone: cycle.timeZone,
    programVersionKey: cycle.programVersionKey,
  };
}

function evaluationView(
  versionKey: string,
  cycle: (typeof CATALOG_CYCLES)[number],
  cycleId: string,
  record: CourseRecord[] = courses,
) {
  const version = CATALOG_VERSIONS.find((row) => row.versionKey === versionKey)!;
  const reqs = versionKey === pinned.versionKey ? priorRequirements : requirements;
  const result = evaluate({
    policy: version,
    requirements: reqs,
    courses: record,
    cycle: { ...cycle, id: cycleId },
  });
  return {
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

const generated = generateTermPlan({
  policy: published,
  requirements,
  courses,
  cycle: { ...harborCycle, id: "cycle-spring" },
  simulated: true,
});

const plannedCourses: CourseRecord[] = generated.terms.flatMap((term, termIndex) =>
  term.courses.map((course, courseIndex) => ({
    id: `planned-${termIndex}-${courseIndex}`,
    institution: "Planned",
    code: course.code,
    title: course.title,
    units:
      requirements.find((row) => row.key === course.requirementKey)?.options.find((row) => row.code === course.code)
        ?.minUnits ?? null,
    grade: null,
    term: term.term,
    completedOn: null,
    status: "planned" as const,
    hasLab: true,
    labModality: "in_person" as const,
    combinedSequence: false,
    science: true,
    prerequisite: true,
    ge: false,
    degreeApplicable: true,
  })),
);

const baseCourses = courses.map((course) => ({
  id: course.id,
  code: course.code,
  title: course.title,
  status: course.status,
  grade: course.grade,
  provenance: "synthetic",
}));

export const EDUCATION_PLAN_FIXTURES = {
  empty: {
    displayName: "Avery Chen",
    planStatus: "empty",
    hasCourses: false,
    selectedCycleId: null,
    cycles: [cycleView(harborCycle, "cycle-spring"), cycleView(unknownCycle, "cycle-fall")],
    terms: [],
    assumptions: [],
    plannerNote: "",
    plannerSource: "deterministic",
    pinnedVersionKey: null,
    pinnedVersionTitle: null,
    evaluation: null,
    reminders: [],
    courses: [],
  } satisfies PlanView,

  incomplete: {
    displayName: "Avery Chen",
    planStatus: "empty",
    hasCourses: true,
    selectedCycleId: null,
    cycles: [
      cycleView(harborCycle, "cycle-spring"),
      cycleView(unknownCycle, "cycle-fall"),
      cycleView(CATALOG_CYCLES[2]!, "cycle-mesa"),
    ],
    terms: [],
    assumptions: [],
    plannerNote: "",
    plannerSource: "deterministic",
    pinnedVersionKey: null,
    pinnedVersionTitle: null,
    evaluation: null,
    reminders: [],
    courses: baseCourses,
  } satisfies PlanView,

  success: {
    displayName: "Avery Chen",
    planStatus: "draft",
    hasCourses: true,
    selectedCycleId: "cycle-spring",
    cycles: [
      cycleView(harborCycle, "cycle-spring"),
      cycleView(unknownCycle, "cycle-fall"),
      cycleView(CATALOG_CYCLES[2]!, "cycle-mesa"),
    ],
    terms: generated.terms,
    assumptions: generated.assumptions,
    plannerNote: generated.plannerNote,
    plannerSource: generated.plannerSource,
    pinnedVersionKey: published.versionKey,
    pinnedVersionTitle: published.title,
    evaluation: evaluationView(published.versionKey, harborCycle, "cycle-spring", [...courses, ...plannedCourses]),
    reminders: [
      {
        id: "rem-grade",
        kind: "grade",
        title: "Add the grade for BIOL 202",
        body: "Human Physiology is in progress and has no grade yet. A missing grade stays unknown.",
        dueOn: null,
      },
      {
        id: "rem-deadline",
        kind: "deadline",
        title: "Harbor spring 2027 closes on 2027-02-06",
        body: "The published closing date is 2027-02-06 (America/Los_Angeles).",
        dueOn: "2027-02-06",
      },
    ],
    courses: [
      ...baseCourses,
      ...plannedCourses.map((course) => ({
        id: course.id,
        code: course.code,
        title: course.title,
        status: course.status,
        grade: course.grade,
        provenance: "synthetic",
      })),
    ],
  } satisfies PlanView,

  unknownDates: {
    displayName: "Avery Chen",
    planStatus: "draft",
    hasCourses: true,
    selectedCycleId: "cycle-fall",
    cycles: [cycleView(harborCycle, "cycle-spring"), cycleView(unknownCycle, "cycle-fall")],
    terms: [],
    assumptions: ["Cycle dates are unknown and stay unknown."],
    plannerNote: "",
    plannerSource: "simulated",
    pinnedVersionKey: pinned.versionKey,
    pinnedVersionTitle: pinned.title,
    evaluation: evaluationView(pinned.versionKey, unknownCycle, "cycle-fall"),
    reminders: [
      {
        id: "rem-unknown",
        kind: "deadline",
        title: "Harbor fall 2027 closing date is unknown",
        body: "The closing date is unknown and stays unknown. No date was invented.",
        dueOn: null,
      },
    ],
    courses: baseCourses,
  } satisfies PlanView,
};
