import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import {
  courseKey,
  termPeriod,
  type CourseRef,
  type RecordItem,
  type Values,
} from "../../convex/recordFields.ts";
import {
  campusNames,
  college,
  termIndex,
} from "../../program-review/transfer.ts";
import { recordLinks } from "../../program-review/record.ts";
import type { Guide } from "../../program-review/useGuide";

export type StudentData = FunctionReturnType<typeof api.records.mine>;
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
  return doc.target.kind + ":" + docLabel(doc);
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
  plan?: Plan;
};
const campusCodes = Object.entries(campusNames);
export function linkedCourse({ doc, item }: ReadingRow): CourseRef | undefined {
  return doc.target.kind === "school" &&
    doc.uploadedAt !== null &&
    item.key.startsWith("course-")
    ? {
        school: doc.target.school,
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
export function rowsFor(data: StudentData, guide?: Guide, now = new Date()) {
  const rows: ClassRow[] = [];
  const known = new Set<string>();
  function add(
    id: string,
    values: Values,
    status: string,
    reading?: ReadingRow,
    plan?: Plan,
  ) {
    const school = college(values.campus || "Unknown college");
    const campus =
      campusCodes.find(
        ([, n]) => n.toLowerCase() === school.toLowerCase(),
      )?.[0] ?? school;
    const term = values.term || "Unknown term";
    const links = guide
      ? recordLinks(guide.program.paths[0], guide.catalog, {
          code: values.code ?? "",
          title: values.title,
          campus,
          term,
          grade: values.grade === "IP" ? undefined : values.grade || undefined,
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
      status: currentStatus(status, term, now),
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
      known.add(courseKey(v));
      add(docKey(doc) + ":" + item.key, v, statusFor(v.grade), { doc, item });
    }
  const reconciled: Plan[] = [];
  for (const plan of data.plans) {
    const { code, title, term, units, grade, status, lab, unitSystem } =
      plan.course;
    const v = {
      campus: plan.school,
      code,
      title,
      term,
      units: String(units),
      grade,
      lab,
      unitSystem,
    };
    if (known.has(courseKey(v))) {
      reconciled.push(plan);
      continue;
    }
    add(
      plan.id,
      v,
      status === "Completed" ? statusFor(grade) : status,
      undefined,
      plan,
    );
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
