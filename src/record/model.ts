import type { recordFor } from "../../convex/records";
import {
  courseKey,
  termPeriod,
  type CourseRef,
  type RecordItem,
  type Values,
} from "../../convex/recordFields.ts";
import { campusNames, termIndex } from "../../program-review/transfer.ts";
import {
  academicTerm,
  postedGrade,
  subjectKey,
  teachingCollege,
} from "../../program-review/courseIdentity.ts";
import { recordLinks } from "../../program-review/record.ts";
import type { Path } from "../../program-review/model";
import type { Catalog } from "../../program-review/transfer";

export type StudentData = Awaited<ReturnType<typeof recordFor>>;
export type DocumentRow = StudentData["documents"][number];
export type Plan = StudentData["plans"][number];
export type ReadingRow = { doc: DocumentRow; item: RecordItem };
export type Action =
  | { kind: "plan"; plan?: Plan }
  | { kind: "correction"; row: ReadingRow }
  | { kind: "share" };
export function docLabel({ target }: DocumentRow) {
  return target.kind === "school"
    ? target.school
    : target.kind === "teas"
      ? "ATI TEAS report"
      : target.label;
}
export function docKey(doc: DocumentRow) {
  return (
    doc.target.kind +
    ":" +
    docLabel(doc) +
    (doc.target.fileKey ? ":" + doc.target.fileKey : "")
  );
}
export function source({ doc, item }: ReadingRow) {
  return [
    doc.name ?? docLabel(doc),
    item.values.page && "Page " + item.values.page,
  ]
    .filter(Boolean)
    .join(" · ");
}
export const statusFor = (grade?: string) => {
  switch (grade?.toUpperCase().trim()) {
    case "IP":
    case "IN PROGRESS":
      return "In progress";
    case "W":
    case "EW":
    case "MW":
      return "Withdrawn";
    case "I":
    case "RD":
    case "":
    case undefined:
      return "Grade pending";
    case "F":
    case "NP":
    case "NC":
    case "U":
      return "No credit";
    case "AU":
      return "Audit";
    default:
      return "Completed";
  }
};
export type ClassRow = {
  id: string;
  school: string;
  term: string;
  values: Values;
  status: string;
  links: ReturnType<typeof recordLinks>;
  reading?: ReadingRow;
  sources: ReadingRow[];
  manualSources: Plan[];
  conflicts: string[];
  attempts?: { index: number; terms: string[] };
  plan?: Plan;
};
const campusCodes = Object.entries(campusNames);
export function linkedCourse({ doc, item }: ReadingRow): CourseRef | undefined {
  return doc.target.kind === "school" &&
    doc.uploadedAt !== null &&
    item.key.startsWith("course-")
    ? {
        school: doc.target.school,
        ...(doc.target.fileKey ? { fileKey: doc.target.fileKey } : {}),
        uploadedAt: doc.uploadedAt,
        key: item.key,
        previous: item.change?.at ?? null,
      }
    : undefined;
}
export function manualCourse(plan: Plan): CourseRef {
  return { manualId: plan.id, updatedAt: plan.updatedAt };
}
export function currentStatus(status: string, term: string, now: Date) {
  const period = termPeriod(term, now);
  if (status === "In progress")
    return period === "future"
      ? "Planned"
      : period === "current"
        ? "In progress"
        : "Grade pending";
  if (status === "Grade pending" && period === "future") return "Planned";
  return status;
}
export function rowsFor(
  data: StudentData,
  guide?: {
    program: { paths: Path[] };
    catalog: Catalog;
  },
  now = new Date(),
) {
  const rows: ClassRow[] = [];
  const known = new Map<string, ReadingRow[]>();
  function add(
    id: string,
    values: Values,
    status: string,
    sources: ReadingRow[],
    manualSources: Plan[],
  ) {
    const reading = sources[0];
    const plan = reading ? undefined : manualSources[0];
    const observations = reading
      ? sources.map((r) => r.item.values)
      : manualSources.map(manualValues);
    const conflicts: string[] = [];
    // A contradictory report never supplies a winning grade, credit or lab.
    for (const field of ["grade", "units", "unitSystem", "lab"] as const) {
      const distinct = new Set(
        observations
          .map((observation) => {
            const value = observation[field];
            return field === "grade"
              ? postedGrade(value)
              : value === "Unknown"
                ? undefined
                : value;
          })
          .filter(Boolean),
      );
      if (distinct.size > 1) {
        conflicts.push(field);
        values = { ...values, [field]: "" };
      }
    }
    const school = teachingCollege(values.campus) || "Unknown college";
    const campus =
      campusCodes.find(
        ([, n]) => n.toLowerCase() === school.toLowerCase(),
      )?.[0] ?? school;
    const term = academicTerm(values.term) || "Unknown term";
    const links =
      guide && !conflicts.length
        ? recordLinks(guide.program.paths[0], guide.catalog, {
            code: values.code ?? "",
            title: values.title,
            campus,
            term,
            grade:
              values.grade === "IP" ? undefined : values.grade || undefined,
            units: Number(values.units),
            page: Number(values.page ?? 1),
            inPersonLab:
              values.lab === "In person"
                ? true
                : values.lab === "Online" || values.lab === "No lab"
                  ? false
                  : undefined,
          })
        : [];
    rows.push({
      id,
      values,
      status: conflicts.length
        ? "Check sources"
        : currentStatus(status, term, now),
      sources,
      manualSources,
      conflicts,
      links,
      reading,
      plan,
      school,
      term,
    });
  }
  for (const doc of data.documents)
    for (const item of doc.items) {
      if (!item.key.startsWith("course-")) continue;
      const v = item.values;
      // Unknown terms or campuses cannot establish the same attempt.
      const key = courseKey(v) ?? docKey(doc) + ":" + item.key;
      const group = known.get(key) ?? [];
      group.push({ doc, item });
      known.set(key, group);
    }
  // Prefer posted transcript evidence over a schedule or an empty grade.
  // A manual correction cannot silently outrank a posted grade in another file.
  function priority(r: ReadingRow) {
    return (
      Number(r.doc.target.kind === "school") * 16 +
      Number(!!postedGrade(r.item.original.grade)) * 8 +
      Number(!!postedGrade(r.item.values.grade)) * 4 +
      Number(!!r.item.change) * 2 +
      Number(!!r.item.values.grade)
    );
  }
  function manualValues({ school, course }: Plan): Values {
    const { code, title, term, units, grade, lab, unitSystem } = course;
    return {
      campus: school,
      code,
      title,
      term,
      units: String(units),
      grade,
      lab,
      unitSystem,
    };
  }
  // Older saved plans can predate the normalized uniqueness check.
  const manual = new Map<string, Plan[]>();
  for (const plan of data.plans) {
    const key = courseKey(manualValues(plan)) ?? plan.id;
    const group = manual.get(key) ?? [];
    group.push(plan);
    manual.set(key, group);
  }
  const reconciled: Plan[] = [];
  for (const [key, group] of known) {
    group.sort(
      (a, b) =>
        priority(b) - priority(a) ||
        (b.doc.uploadedAt ?? 0) - (a.doc.uploadedAt ?? 0),
    );
    const { doc, item } = group[0];
    const plans = manual.get(key) ?? [];
    manual.delete(key);
    reconciled.push(...plans);
    add(
      docKey(doc) + ":" + item.key,
      item.values,
      statusFor(item.values.grade),
      group,
      plans,
    );
  }
  for (const plans of manual.values()) {
    plans.sort(
      (a, b) =>
        Number(!!postedGrade(b.course.grade)) -
          Number(!!postedGrade(a.course.grade)) || b.updatedAt - a.updatedAt,
    );
    const plan = plans[0];
    const { grade, status } = plan.course;
    reconciled.push(...plans.slice(1));
    add(
      plan.id,
      manualValues(plan),
      status === "Completed" ? statusFor(grade) : status,
      [],
      plans,
    );
  }
  // Number attempts before filtering so searching one term retains context.
  const bySubject = new Map<string, ClassRow[]>();
  for (const row of rows) {
    if (row.status === "Planned") continue;
    const key = subjectKey(row.values);
    if (!key || termIndex(row.term) === null) continue;
    const group = bySubject.get(key) ?? [];
    group.push(row);
    bySubject.set(key, group);
  }
  for (const group of bySubject.values()) {
    if (group.length < 2) continue;
    group.sort((a, b) => termIndex(a.term)! - termIndex(b.term)!);
    const terms = group.map(
      (row) => row.term + " · " + (row.values.grade || row.status),
    );
    group.forEach((row, index) => {
      row.attempts = { index: index + 1, terms };
    });
  }
  return { rows, reconciled };
}
export function groupRows(rows: ClassRow[], fitFirst = false) {
  const groups = new Map<string, Map<string, ClassRow[]>>();
  for (const row of rows) {
    let terms = groups.get(row.school);
    if (!terms) {
      terms = new Map();
      groups.set(row.school, terms);
    }
    const list = terms.get(row.term) ?? [];
    list.push(row);
    terms.set(row.term, list);
  }
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([school, byTerm]) => ({
      school,
      terms: [...byTerm]
        .sort(
          ([a], [b]) =>
            (termIndex(b) ?? 0) - (termIndex(a) ?? 0) || b.localeCompare(a),
        )
        .map(([term, classes]) => ({
          term,
          classes: classes.sort(
            (a, b) =>
              (fitFirst
                ? Number(!!b.links.length) - Number(!!a.links.length)
                : 0) ||
              Number(b.status === "Check sources") -
                Number(a.status === "Check sources") ||
              Number(b.status === "Grade pending") -
                Number(a.status === "Grade pending") ||
              (a.values.code ?? "").localeCompare(
                b.values.code ?? "",
                undefined,
                { numeric: true },
              ),
          ),
        })),
    }));
}
