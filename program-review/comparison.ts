import type { Entry } from "./model.ts";

// The caller may pass an approved destination course after checking the catalog.
export type Attempt = {
  code: string;
  origin: "home" | "transfer";
  grade: string;
  completed: string;
  completionYear?: number;
  inPersonLab?: boolean;
  confirmedArea?: string;
};
const review = (note: string) => ({ state: "Review" as const, note });
const dateOK = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export function compareCourse(
  entry: Entry<"course">,
  attempt: Attempt | undefined,
  deadline?: string,
  weights?: Record<string, number>,
) {
  const r = entry.value;
  if (entry.issue) return review("The college needs to clarify this rule.");
  if (!attempt)
    return {
      state: "Missing" as const,
      note:
        "Check for an unlisted transfer course before planning " +
        entry.title.toLowerCase() +
        ".",
    };
  if (attempt.origin === "transfer") return review(r.transfer);
  const option = r.options.find((o) => o.code === attempt.code);
  if (r.rule === "area") {
    if (!r.area || attempt.confirmedArea !== r.area)
      return review(
        "Verify the general education area for the year you took this course.",
      );
  } else if (
    !option ||
    !["listed", "approvedAlternative"].includes(option.relation) ||
    (r.rule === "all" && r.options.length > 1)
  )
    return review(r.transfer);
  if (option?.minUnits !== undefined || r.restrictions.length > 0)
    return review("Confirm the unit and course restrictions.");
  if (
    !r.grade ||
    (weights
      ? !Object.hasOwn(weights, r.grade) ||
        !Object.hasOwn(weights, attempt.grade)
      : !/^[ABCDF]$/.test(r.grade) || !/^[ABCDF]$/.test(attempt.grade))
  )
    return review("Confirm the final grade.");
  if (
    weights
      ? weights[attempt.grade] < weights[r.grade]
      : attempt.grade > r.grade
  )
    return review(
      "Below the minimum grade of " +
        r.grade +
        ". Discuss repeat rules with a counselor.",
    );
  if (
    r.lab === "unknown" ||
    (r.lab === "inPerson" && !attempt.inPersonLab) ||
    (r.lab === "any" && attempt.inPersonLab === undefined)
  )
    return review("Verify that the lab format meets this requirement.");
  if (
    !attempt.completed &&
    (r.rule === "area" || r.years !== undefined) &&
    attempt.completionYear &&
    deadline &&
    dateOK(deadline) &&
    attempt.completionYear < Number(deadline.slice(0, 4)) &&
    (r.years === undefined ||
      attempt.completionYear > Number(deadline.slice(0, 4)) - r.years)
  )
    return {
      state: "Looks aligned" as const,
      note: "Course and grade match. The completed term is within the window.",
    };
  if (
    !deadline ||
    !dateOK(deadline) ||
    !dateOK(attempt.completed) ||
    attempt.completed > deadline
  )
    return review("Check the completion date against the application window.");
  if (r.years !== undefined) {
    const cutoff = new Date(deadline);
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - r.years);
    if (new Date(attempt.completed) <= cutoff)
      return review(
        "At or beyond the recency boundary. Confirm the exact cutoff with the program.",
      );
  }
  return {
    state: "Looks aligned" as const,
    note:
      r.rule === "area"
        ? "The college course number maps to this general education requirement."
        : r.lab === "inPerson"
          ? "In-person lab and timing match the listed rules."
          : "Course and grade match the listing.",
  };
}
