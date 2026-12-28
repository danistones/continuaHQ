import reference from "./published/guidance.json" with { type: "json" };

export type GradeScale = { grade: string; points: number }[];
// The reference uses UCLA's 4.0 convention for signed letter grades.
// A published program or archived cohort can supply different weights.
export const defaultGradeScale: GradeScale = reference.scoring.gradeScale;

export function normalizeGrade(grade: string) {
  return grade
    .trim()
    .toUpperCase()
    .replace(/[−–‐‑﹣－]/g, "-")
    .replace(/＋/g, "+");
}

export function gradeWeights(
  scale = defaultGradeScale,
): Record<string, number> {
  return Object.fromEntries(scale.map((g) => [g.grade, g.points]));
}

export function gradeScaleError(scale: GradeScale) {
  if (
    scale.length !== defaultGradeScale.length ||
    scale.some((g, i) => g.grade !== defaultGradeScale[i].grade)
  )
    return "Include each letter grade once, in order from A+ through F.";
  for (const [i, { grade, points }] of scale.entries()) {
    if (
      !Number.isFinite(points) ||
      points < 0 ||
      points > 4 ||
      Number(points.toFixed(3)) !== points
    )
      return (
        "Enter a value from 0 to 4 with up to three decimal places for " +
        grade +
        "."
      );
    if (i && points > scale[i - 1].points)
      return grade + " cannot be worth more than " + scale[i - 1].grade + ".";
    if (grade === "F" && points !== 0)
      return "F must be worth zero grade points.";
  }
  return "";
}

// Only use for a new draft or an explicit upgrade. Never extend an archived
// cohort's scale while reading it.
export function completeGradeScale(scale?: GradeScale): GradeScale {
  return defaultGradeScale.map(({ grade, points }) => ({
    grade,
    points: scale?.find((g) => g.grade === grade)?.points ?? points,
  }));
}
