// Only the program's evidence-backed catalog can supply these decisions.
// Never accept an approval from an uploaded transcript or a student's answer.
import type { Course } from "./record.ts";
import type { Entry } from "./model.ts";

export type Articulation = {
  revision: string;
  requirement: string;
  institution: string;
  fromCodes: string[];
  catalogYear: string;
  validThrough?: string;
  decision: "equivalent" | "notEquivalent" | "review";
  evidence: string[];
};
export function catalogYear(c: Course) {
  if (c.catalogYear) return c.catalogYear;
  const term = /^(Winter|Spring|Fall) (20\d\d)$/.exec(c.term);
  if (!term) return undefined;
  const year = Number(term[2]) - (term[1] === "Fall" ? 0 : 1);
  return year + "-" + (year + 1);
}
const normalize = (s: string) => s.toUpperCase().trim().replace(/\s+/g, " ");
export function mappedRules(
  rules: Articulation[],
  revision: string,
  key: string,
  c: Course,
) {
  return rules.filter(
    (r) =>
      revision &&
      r.revision === revision &&
      r.requirement === key &&
      r.institution === c.campus &&
      r.fromCodes.some((code) => normalize(code) === normalize(c.code)),
  );
}
export function resolveRule(
  rules: Articulation[],
  c: Course,
  deadline?: string,
) {
  const applicable = rules.filter(
    (r) =>
      r.catalogYear === catalogYear(c) &&
      (!r.validThrough ||
        (deadline &&
          /^\d{4}-\d{2}-\d{2}$/.test(r.validThrough) &&
          Number.isFinite(Date.parse(r.validThrough)) &&
          new Date(r.validThrough).toISOString().startsWith(r.validThrough) &&
          r.validThrough >= deadline)),
  );
  if (!applicable.length)
    return { state: rules.length ? "outsideCatalog" : "unknown" } as const;
  const evidence = [...new Set(applicable.flatMap((r) => r.evidence))];
  if (
    applicable.some(
      (r) =>
        r.fromCodes.length !== 1 ||
        !r.evidence.length ||
        r.evidence.some((e) => !e.trim()) ||
        r.decision === "review",
    ) ||
    new Set(applicable.map((r) => r.decision)).size !== 1
  )
    return { state: "conflict", evidence } as const;
  return { state: applicable[0].decision, evidence } as const;
}
// Draft text only. Omit grades, names, record IDs, location and file contents.
export function questionFor(
  row: Entry<"course">,
  course: Course,
  approved: boolean,
) {
  const courseName =
    course.code +
    " at " +
    course.campus +
    " (" +
    course.term +
    ", " +
    course.units +
    " units)";
  const target =
    row.value.area ?? row.value.options.map((o) => o.code).join(" or ");
  const lab = row.value.lab === "inPerson" && course.inPersonLab === undefined;
  const prompt = approved
    ? ""
    : "Does " +
      courseName +
      " satisfy " +
      row.title +
      " (" +
      target +
      ") for Generic ADN?";
  return [
    prompt,
    lab
      ? "What documentation do you need to confirm the in-person lab for " +
        (approved ? courseName : "this course") +
        "?"
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
