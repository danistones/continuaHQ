import type {
  CourseRecord,
  CycleRecord,
  Evaluation,
  GeneratedPlan,
  PlanTerm,
  PolicyRules,
  RequirementRecord,
} from "./types";
import { evaluate } from "./evaluate";

function termLabel(index: number, cycle: CycleRecord): string {
  if (cycle.startsOn) return `Term ${index} before ${cycle.startsOn}`;
  return `Upcoming term ${index}`;
}

function optionFor(requirement: RequirementRecord, preferred?: string) {
  if (preferred) {
    const match = requirement.options.find((option) => option.code === preferred);
    if (match) return match;
  }
  return requirement.options[0];
}

/**
 * Deterministic term-by-term planner used as the AG-003 simulated response.
 * It does not call a model. Planned courses stay planned.
 */
export function generateTermPlan(input: {
  policy: PolicyRules;
  requirements: RequirementRecord[];
  courses: CourseRecord[];
  cycle: CycleRecord;
  simulated?: boolean;
}): GeneratedPlan {
  const current = evaluate(input);
  const open = current.requirements.filter(
    (row) => row.status === "missing" || row.status === "needs_review" || row.status === "planned",
  );

  const byKey = new Map(input.requirements.map((row) => [row.key, row]));
  const remaining = open
    .map((row) => byKey.get(row.key))
    .filter((row): row is RequirementRecord => Boolean(row));

  const placed = new Set<string>();
  const sequence: RequirementRecord[] = [];
  const visit = (requirement: RequirementRecord) => {
    if (placed.has(requirement.key)) return;
    if (requirement.sequenceAfter) {
      const prior = byKey.get(requirement.sequenceAfter);
      if (prior && remaining.some((row) => row.key === prior.key)) visit(prior);
    }
    placed.add(requirement.key);
    sequence.push(requirement);
  };
  for (const requirement of remaining) visit(requirement);

  const terms: PlanTerm[] = [];
  let bucket: PlanTerm = { term: termLabel(1, input.cycle), courses: [] };
  for (const requirement of sequence) {
    const option = optionFor(requirement, current.requirements.find((row) => row.key === requirement.key)?.countedOption);
    if (!option) continue;
    if (bucket.courses.length >= 2) {
      terms.push(bucket);
      bucket = { term: termLabel(terms.length + 1, input.cycle), courses: [] };
    }
    bucket.courses.push({
      code: option.code,
      title: option.title,
      requirementKey: requirement.key,
      assumption: `Assumes ${option.code} is completed with at least ${input.policy.minGrade}. Availability is not verified with the college schedule.`,
    });
  }
  if (bucket.courses.length > 0) terms.push(bucket);

  const assumptions = [
    "Planned courses are not met.",
    `A planned course is assumed to earn at least ${input.policy.minGrade}. That assumption is not a recorded grade.`,
    "Course availability is not verified with the college schedule.",
    input.cycle.opensOn || input.cycle.closesOn || input.cycle.anchorOn
      ? "Known cycle dates are used as published. Missing dates stay unknown."
      : "Cycle dates are unknown and stay unknown.",
    "This plan is advisory. It does not guarantee registration, admission, or future eligibility.",
  ];

  const projectedCourses: CourseRecord[] = [
    ...input.courses,
    ...terms.flatMap((term, termIndex) =>
      term.courses.map((course, courseIndex) => ({
        id: `planned-${termIndex}-${courseIndex}`,
        institution: "Planned",
        code: course.code,
        title: course.title,
        units: byKey.get(course.requirementKey)?.options.find((row) => row.code === course.code)?.minUnits ?? null,
        grade: null,
        term: term.term,
        completedOn: null,
        status: "planned" as const,
        hasLab: true,
        labModality: input.policy.requireInPersonLab ? ("in_person" as const) : ("online" as const),
        combinedSequence: false,
        science: true,
        prerequisite: true,
        ge: false,
        degreeApplicable: true,
      })),
    ),
  ];
  const projected = evaluate({ ...input, courses: projectedCourses });
  const stillMetFromPlan = projected.requirements.some(
    (row) => row.status === "met" && row.evidence.some((item) => item.basis === "planned"),
  );

  const note = input.simulated
    ? `Simulated planner response. No model was called. Projected readiness is ${projected.overall}. Planned courses are not met.`
    : `Deterministic planner. Projected readiness is ${projected.overall}. Planned courses are not met.`;

  return {
    terms,
    assumptions: stillMetFromPlan
      ? [...assumptions, "A planned course was incorrectly treated as met and must be reviewed."]
      : assumptions,
    plannerSource: input.simulated ? "simulated" : "deterministic",
    plannerNote: note,
  };
}
