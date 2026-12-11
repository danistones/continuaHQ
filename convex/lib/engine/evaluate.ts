import { isAfter, yearsBetween } from "./dates";
import { isPassGrade, meetsMinimumGrade, normalizeCode } from "./grades";
import { computeGpas } from "./gpa";
import { simulatePoints } from "./points";
import type {
  CourseRecord,
  CycleRecord,
  Evaluation,
  OverallStatus,
  PolicyRules,
  RequirementRecord,
  RequirementResult,
  RequirementStatus,
} from "./types";

function codesMatch(course: CourseRecord, code: string): boolean {
  return normalizeCode(course.code) === normalizeCode(code);
}

function titleHint(course: CourseRecord, title: string): boolean {
  const left = course.title.trim().toLowerCase();
  const right = title.trim().toLowerCase();
  if (!left || !right || left === right) return false;
  return left.includes(right) || right.includes(left);
}

function candidatesFor(requirement: RequirementRecord, courses: CourseRecord[]): CourseRecord[] {
  const distinctNeeded = requirement.kind === "distinct" || (requirement.distinctFrom?.length ?? 0) > 0;
  return courses.filter((course) => {
    if (course.status === "withdrawn") return false;
    if (requirement.options.some((option) => codesMatch(course, option.code))) return true;
    return course.combinedSequence && distinctNeeded;
  });
}

function ruleCheck(
  course: CourseRecord,
  requirement: RequirementRecord,
  policy: PolicyRules,
  cycle: CycleRecord,
): { status: RequirementStatus; reason: string } | { ok: true } {
  const option = requirement.options.find((row) => codesMatch(course, row.code));
  if (!option) {
    return { status: "needs_review", reason: `${course.code} is not a listed option for ${requirement.label}.` };
  }

  if (option.minUnits !== null) {
    if (course.units === null) {
      return {
        status: "needs_review",
        reason: `${course.code} has unknown units, so ${requirement.label} needs review.`,
      };
    }
    if (course.units < option.minUnits) {
      return {
        status: "missing",
        reason: `${course.code} has ${course.units} units, below the ${option.minUnits} units required for ${requirement.label}.`,
      };
    }
  }

  if (option.requiresLab) {
    if (course.hasLab === null) {
      return {
        status: "needs_review",
        reason: `${course.code} has an unknown lab, so ${requirement.label} needs review.`,
      };
    }
    if (course.hasLab === false) {
      return {
        status: "missing",
        reason: `${course.code} has no lab, and ${requirement.label} requires a lab.`,
      };
    }
    if (policy.requireInPersonLab) {
      if (course.labModality === null) {
        return {
          status: "needs_review",
          reason: `${course.code} has an unknown lab modality, so ${requirement.label} needs review.`,
        };
      }
      if (course.labModality === "online") {
        return {
          status: "missing",
          reason: `${course.code} used an online lab, which this policy does not accept for ${requirement.label}.`,
        };
      }
    }
  }

  if (course.status === "completed") {
    if (course.grade === null) {
      return {
        status: "needs_review",
        reason: `${course.code} is completed without a grade, so ${requirement.label} needs review.`,
      };
    }
    if (isPassGrade(course.grade)) {
      if (policy.acceptsPass === null) {
        return {
          status: "needs_review",
          reason: `${course.code} has a pass grade, and this policy does not say whether a pass meets ${requirement.label}.`,
        };
      }
      if (policy.acceptsPass === false) {
        return {
          status: "missing",
          reason: `${course.code} has a pass grade, which this policy does not accept for ${requirement.label}.`,
        };
      }
    } else {
      const gradeOk = meetsMinimumGrade(course.grade, policy.minGrade);
      if (gradeOk === null) {
        return {
          status: "needs_review",
          reason: `${course.code} has a grade that cannot be compared with the minimum ${policy.minGrade}.`,
        };
      }
      if (!gradeOk) {
        return {
          status: "missing",
          reason: `${course.code} has grade ${course.grade}, below the minimum ${policy.minGrade} for ${requirement.label}.`,
        };
      }
    }
  }

  if (option.science && policy.scienceRecencyYears !== null) {
    if (cycle.anchorOn === null) {
      return {
        status: "needs_review",
        reason: `The cycle anchor date is unknown, so recency for ${requirement.label} stays unknown.`,
      };
    }
    if (course.status === "completed") {
      if (course.completedOn === null) {
        return {
          status: "needs_review",
          reason: `${course.code} has no completion date, so recency for ${requirement.label} needs review.`,
        };
      }
      const age = yearsBetween(course.completedOn, cycle.anchorOn);
      if (age === null) {
        return {
          status: "needs_review",
          reason: `${course.code} has a completion date that cannot be compared, so recency needs review.`,
        };
      }
      if (age > policy.scienceRecencyYears) {
        return {
          status: "missing",
          reason: `${course.code} was completed more than ${policy.scienceRecencyYears} years before the cycle anchor.`,
        };
      }
    }
  }

  if (policy.completeByAnchor && course.status === "planned") {
    if (cycle.anchorOn === null) {
      return {
        status: "needs_review",
        reason: `The complete-by date is unknown, so the planned ${course.code} stays unresolved.`,
      };
    }
    if (course.completedOn) {
      const late = isAfter(course.completedOn, cycle.anchorOn);
      if (late === null) {
        return {
          status: "needs_review",
          reason: `${course.code} has a planned date that cannot be compared with the complete-by date.`,
        };
      }
      if (late) {
        return {
          status: "planned",
          reason: `${course.code} is planned after the complete-by date and is not met.`,
        };
      }
    }
  }

  return { ok: true };
}

function statusForCourse(course: CourseRecord): RequirementStatus {
  if (course.status === "planned") return "planned";
  if (course.status === "in_progress") return "in_progress";
  return "met";
}

function evaluateOne(
  requirement: RequirementRecord,
  requirements: RequirementRecord[],
  courses: CourseRecord[],
  policy: PolicyRules,
  cycle: CycleRecord,
  claimed: Map<string, string>,
): RequirementResult {
  const alternatives = requirement.options.map((option) => ({
    code: option.code,
    title: option.title,
    counts: false,
  }));

  const matches = candidatesFor(requirement, courses);
  const hintCourse = courses.find(
    (course) =>
      course.status !== "withdrawn" &&
      !requirement.options.some((option) => codesMatch(course, option.code)) &&
      requirement.options.some((option) => titleHint(course, option.title)),
  );

  const base = {
    key: requirement.key,
    label: requirement.label,
    group: requirement.group,
    kind: requirement.kind,
    alternatives,
    hint: hintCourse
      ? `Possible match: ${hintCourse.code} ${hintCourse.title}. A hint does not count as a match.`
      : undefined,
  };

  if (requirement.kind === "all_of" || requirement.kind === "distinct" || requirement.kind === "degree" || requirement.kind === "ge") {
    if (requirement.kind === "ge" || requirement.kind === "degree" || requirement.kind === "all_of") {
      const parts = requirement.options.map((option) => {
        const found = courses.find((course) => course.status !== "withdrawn" && codesMatch(course, option.code));
        return { option, found };
      });
      const missing = parts.filter((part) => !part.found);
      if (missing.length === parts.length) {
        return {
          ...base,
          status: "missing",
          reason: `${requirement.label} has no matching completed, in-progress, or planned course.`,
          evidence: [],
        };
      }
      const checked = parts
        .filter((part) => part.found)
        .map((part) => ({ part, rule: ruleCheck(part.found!, requirement, policy, cycle) }));
      const blocked = checked.find((row) => !("ok" in row.rule));
      if (blocked && !("ok" in blocked.rule)) {
        return {
          ...base,
          status: blocked.rule.status === "planned" ? "planned" : blocked.rule.status,
          reason: blocked.rule.reason,
          evidence: blocked.part.found
            ? [{ kind: "course", refId: blocked.part.found.id, basis: blocked.part.found.status, grade: blocked.part.found.grade ?? undefined }]
            : [],
        };
      }
      if (missing.length > 0) {
        const planned = checked.some((row) => row.part.found?.status === "planned");
        const progress = checked.some((row) => row.part.found?.status === "in_progress");
        return {
          ...base,
          status: planned ? "planned" : progress ? "in_progress" : "missing",
          reason: `${requirement.label} is still missing ${missing.map((part) => part.option.code).join(", ")}.`,
          evidence: checked.flatMap((row) =>
            row.part.found
              ? [{ kind: "course" as const, refId: row.part.found.id, basis: row.part.found.status }]
              : [],
          ),
        };
      }
      const statuses = checked.map((row) => statusForCourse(row.part.found!));
      const status: RequirementStatus = statuses.includes("planned")
        ? "planned"
        : statuses.includes("in_progress")
          ? "in_progress"
          : "met";
      return {
        ...base,
        status,
        reason:
          status === "met"
            ? `${requirement.label} is met by completed courses.`
            : `${requirement.label} is ${status.replace("_", " ")} and is not met.`,
        evidence: checked.flatMap((row) =>
          row.part.found ? [{ kind: "course" as const, refId: row.part.found.id, basis: row.part.found.status }] : [],
        ),
        countedOption: parts.map((part) => part.option.code).join(", "),
        alternatives: alternatives.map((option) => ({ ...option, counts: true })),
      };
    }
  }

  // distinct and any_of share candidate matching, with distinct-course rules applied first.
  const usable: Array<{ course: CourseRecord; rule: ReturnType<typeof ruleCheck> }> = [];
  let combinedNote: RequirementResult | null = null;

  for (const course of matches) {
    const distinctNeeded = requirement.kind === "distinct" || (requirement.distinctFrom?.length ?? 0) > 0;
    if (course.combinedSequence && distinctNeeded) {
      if (policy.rejectCombinedForDistinct) {
        combinedNote = {
          ...base,
          status: "needs_review",
          reason: `${course.code} is a combined course and does not meet two distinct requirements.`,
          evidence: [{ kind: "course", refId: course.id, basis: "combined" }],
        };
        continue;
      }
      if (policy.combinedUnknownNeedsReview) {
        combinedNote = {
          ...base,
          status: "needs_review",
          reason: `${course.code} is a combined course. Whether it can meet ${requirement.label} stays unresolved.`,
          evidence: [{ kind: "course", refId: course.id, basis: "combined" }],
        };
        continue;
      }
    }

    const owner = claimed.get(course.id);
    if (owner && owner !== requirement.key && (requirement.kind === "distinct" || requirement.group === "eligibility")) {
      const other = requirements.find((row) => row.key === owner);
      if (other && (other.kind === "distinct" || requirement.kind === "distinct")) {
        continue;
      }
    }

    usable.push({ course, rule: ruleCheck(course, requirement, policy, cycle) });
  }

  const passing = usable.filter((row) => "ok" in row.rule);
  const completed = passing.find((row) => row.course.status === "completed");
  const progress = passing.find((row) => row.course.status === "in_progress");
  const planned = passing.find((row) => row.course.status === "planned");
  const chosen = completed ?? progress ?? planned;

  if (chosen) {
    if (requirement.kind === "distinct" || requirement.group === "eligibility") {
      claimed.set(chosen.course.id, requirement.key);
    }
    const status = statusForCourse(chosen.course);
    const optionCode = requirement.options.find((option) => codesMatch(chosen.course, option.code))?.code;
    return {
      ...base,
      status,
      reason:
        status === "met"
          ? `${requirement.label} is met by ${chosen.course.code}.`
          : `${chosen.course.code} is ${status.replace("_", " ")} and does not meet ${requirement.label}.`,
      evidence: [
        {
          kind: "course",
          refId: chosen.course.id,
          basis: chosen.course.status,
          grade: chosen.course.grade ?? undefined,
          term: chosen.course.term ?? undefined,
        },
      ],
      countedOption: optionCode,
      alternatives: alternatives.map((option) => ({
        ...option,
        counts: optionCode ? normalizeCode(option.code) === normalizeCode(optionCode) : false,
      })),
    };
  }

  const review = usable.find((row) => !("ok" in row.rule) && row.rule.status === "needs_review");
  if (review && !("ok" in review.rule)) {
    return {
      ...base,
      status: "needs_review",
      reason: review.rule.reason,
      evidence: [{ kind: "course", refId: review.course.id, basis: review.course.status }],
    };
  }

  const failed = usable.find((row) => !("ok" in row.rule));
  if (failed && !("ok" in failed.rule)) {
    return {
      ...base,
      status: failed.rule.status,
      reason: failed.rule.reason,
      evidence: [{ kind: "course", refId: failed.course.id, basis: failed.course.status }],
    };
  }

  if (combinedNote) return combinedNote;

  return {
    ...base,
    status: "missing",
    reason: `${requirement.label} has no matching course.`,
    evidence: [],
  };
}

function overallOf(results: RequirementResult[], group?: RequirementResult["group"]): OverallStatus {
  const rows = results.filter((row) => (group ? row.group === group : row.group === "eligibility"));
  if (rows.length === 0) return "needs_review";
  if (rows.some((row) => row.status === "missing")) return "not_yet";
  if (rows.some((row) => row.status === "needs_review")) return "needs_review";
  if (rows.some((row) => row.status === "in_progress" || row.status === "planned")) return "on_track";
  return "eligible";
}

/**
 * One eligibility evaluation. No database access and no model calls.
 * Planned and in-progress courses never become met.
 * The result is pinned to the policy version passed in.
 */
export function evaluate(input: {
  policy: PolicyRules;
  requirements: RequirementRecord[];
  courses: CourseRecord[];
  cycle: CycleRecord;
}): Evaluation {
  const claimed = new Map<string, string>();
  const ordered = [...input.requirements].sort((a, b) => {
    if (a.kind === "distinct" && b.kind !== "distinct") return -1;
    if (b.kind === "distinct" && a.kind !== "distinct") return 1;
    return 0;
  });
  const byKey = new Map<string, RequirementResult>();
  for (const requirement of ordered) {
    byKey.set(
      requirement.key,
      evaluateOne(requirement, input.requirements, input.courses, input.policy, input.cycle, claimed),
    );
  }
  const requirements = input.requirements.map((requirement) => byKey.get(requirement.key)!);
  const eligibility = overallOf(requirements, "eligibility");
  const gpas = computeGpas(input.courses, input.policy);
  const points = simulatePoints(gpas, input.cycle);
  const projectedOverall = overallOf(
    requirements.map((row) =>
      row.status === "planned" || row.status === "in_progress"
        ? { ...row, status: row.status }
        : row,
    ),
    "eligibility",
  );

  return {
    policyVersionKey: input.policy.versionKey,
    policyTitle: input.policy.title,
    cycleId: input.cycle.id,
    cycleLabel: input.cycle.label,
    overall: eligibility,
    readiness: eligibility,
    admissionEligibility: eligibility,
    requirements,
    gpas,
    points,
    projected: {
      overall: projectedOverall,
      note: "Projected readiness treats planned courses as planned. Planned courses are not met.",
    },
  };
}

export function plannedCoursesAreNotMet(evaluation: Evaluation): boolean {
  return evaluation.requirements.every((row) => row.status !== "met" || row.evidence.every((item) => item.basis !== "planned"));
}
