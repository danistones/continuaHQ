import type { CourseRecord, GpaResult, PolicyRules } from "./types";
import { gradePoints, isPassGrade } from "./grades";

type Scope = GpaResult["scope"];

function inScope(course: CourseRecord, scope: Scope): boolean {
  if (course.status !== "completed") return false;
  if (scope === "cumulative") return true;
  if (scope === "prerequisites") return course.prerequisite;
  return course.science;
}

/**
 * GPA for one scope. Planned and in-progress courses are excluded.
 * A missing grade or units on an included course yields null, not a fabricated figure.
 * Each course counts once.
 */
export function computeGpa(courses: CourseRecord[], scope: Scope, policy: PolicyRules): GpaResult {
  const minimum =
    scope === "cumulative"
      ? policy.cumulativeGpaMin
      : scope === "prerequisites"
        ? policy.prerequisiteGpaMin
        : policy.scienceGpaMin;

  const included = courses.filter((course) => inScope(course, scope));
  const seen = new Set<string>();
  const unique: CourseRecord[] = [];
  for (const course of included) {
    const key = `${course.institution.trim().toLowerCase()}|${course.code.trim().toUpperCase()}|${course.term ?? ""}`;
    if (seen.has(course.id) || seen.has(key)) continue;
    seen.add(course.id);
    seen.add(key);
    unique.push(course);
  }

  if (unique.length === 0) {
    return {
      scope,
      value: null,
      reason: "No completed courses are in this GPA scope, so the figure stays unknown.",
      courseIds: [],
      minimum,
    };
  }

  let quality = 0;
  let units = 0;
  const courseIds: string[] = [];

  for (const course of unique) {
    if (course.grade && isPassGrade(course.grade)) {
      continue;
    }
    if (course.grade === null || course.units === null) {
      return {
        scope,
        value: null,
        reason: `${course.code} is missing a grade or units, so this GPA stays unknown.`,
        courseIds: unique.map((row) => row.id),
        minimum,
      };
    }
    const points = gradePoints(course.grade);
    if (points === null) {
      return {
        scope,
        value: null,
        reason: `${course.code} has a grade that is not on the letter scale, so this GPA stays unknown.`,
        courseIds: unique.map((row) => row.id),
        minimum,
      };
    }
    if (course.units <= 0) {
      return {
        scope,
        value: null,
        reason: `${course.code} has no usable units, so this GPA stays unknown.`,
        courseIds: unique.map((row) => row.id),
        minimum,
      };
    }
    quality += points * course.units;
    units += course.units;
    courseIds.push(course.id);
  }

  if (units === 0 || courseIds.length === 0) {
    return {
      scope,
      value: null,
      reason: "Letter-graded units are missing, so this GPA stays unknown.",
      courseIds,
      minimum,
    };
  }

  const value = quality / units;
  const floorNote =
    minimum === null
      ? "No minimum is published for this scope."
      : value + 1e-9 >= minimum
        ? `The unrounded figure meets the published minimum of ${minimum.toFixed(2)}.`
        : `The unrounded figure is below the published minimum of ${minimum.toFixed(2)}.`;

  return {
    scope,
    value,
    reason: floorNote,
    courseIds,
    minimum,
  };
}

export function computeGpas(courses: CourseRecord[], policy: PolicyRules): GpaResult[] {
  return [
    computeGpa(courses, "cumulative", policy),
    computeGpa(courses, "prerequisites", policy),
    computeGpa(courses, "science", policy),
  ];
}
