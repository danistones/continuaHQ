/** Letter scale. A higher index is a lower grade. C- is below C. */
export const GRADE_ORDER = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"] as const;

export const GRADE_POINTS: Record<string, number> = {
  A: 4,
  "A-": 3.7,
  "B+": 3.3,
  B: 3,
  "B-": 2.7,
  "C+": 2.3,
  C: 2,
  "C-": 1.7,
  "D+": 1.3,
  D: 1,
  "D-": 0.7,
  F: 0,
};

export function normalizeCode(code: string): string {
  return code.trim().replace(/\s+/g, " ").toUpperCase();
}

export function normalizeGrade(grade: string): string {
  return grade.trim().toUpperCase();
}

export function gradeRank(grade: string): number | null {
  const index = GRADE_ORDER.indexOf(normalizeGrade(grade) as (typeof GRADE_ORDER)[number]);
  return index === -1 ? null : index;
}

/** True when the recorded grade meets or exceeds the minimum. */
export function meetsMinimumGrade(grade: string, minimum: string): boolean | null {
  const actual = gradeRank(grade);
  const floor = gradeRank(minimum);
  if (actual === null || floor === null) return null;
  return actual <= floor;
}

export function isPassGrade(grade: string): boolean {
  const normalized = normalizeGrade(grade);
  return normalized === "P" || normalized === "CR" || normalized === "PASS";
}

export function gradePoints(grade: string): number | null {
  const points = GRADE_POINTS[normalizeGrade(grade)];
  return points === undefined ? null : points;
}
