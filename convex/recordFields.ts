import { ConvexError, v, type Infer } from "convex/values";
import type { Reading } from "./readings.ts";
import { college, normalize } from "../program-review/transfer.ts";

export const courseRef = v.union(
  v.object({ manualId: v.id("recordCourses"), updatedAt: v.number() }),
  v.object({
    school: v.string(),
    uploadedAt: v.number(),
    key: v.string(),
    previous: v.union(v.number(), v.null()),
  }),
);
export type CourseRef = Infer<typeof courseRef>;
export function courseAnchor(ref: CourseRef) {
  return "manualId" in ref
    ? "manual:" + ref.manualId
    : JSON.stringify([ref.school, ref.uploadedAt, ref.key]);
}

export const edit = v.object({
  key: v.string(),
  values: v.record(v.string(), v.string()),
  note: v.string(),
  at: v.number(),
});
export type Edit = Infer<typeof edit>;
export const coursework = v.object({
  collegeId: v.string(),
  term: v.string(),
  code: v.string(),
  title: v.string(),
  units: v.number(),
  unitSystem: v.union(v.literal("semester"), v.literal("quarter")),
  lab: v.union(
    v.literal("Unknown"),
    v.literal("In person"),
    v.literal("Online"),
    v.literal("No lab"),
  ),
  status: v.union(
    v.literal("In progress"),
    v.literal("Planned"),
    v.literal("Completed"),
  ),
  grade: v.string(),
});
export type Coursework = Infer<typeof coursework>;
export const grades = [
  "A+",
  "A",
  "A-",
  "B+",
  "B",
  "B-",
  "C+",
  "C",
  "C-",
  "D+",
  "D",
  "D-",
  "F",
  "P",
  "NP",
  "CR",
  "NC",
  "S",
  "U",
  "W",
  "EW",
  "MW",
  "I",
  "IP",
  "AU",
  "RD",
];
export const labs = ["Unknown", "In person", "Online", "No lab"];
const fields = {
  campus: "College or campus",
  code: "Course code",
  title: "Title",
  term: "Term",
  units: "Units",
  grade: "Grade",
  lab: "Lab format",
  unitSystem: "Unit system",
  date: "Date",
  score: "TEAS score (%)",
  level: "Credential",
  field: "Field",
  points: "Grade points",
  hours: "Hours",
  course: "Course",
  provider: "Provider",
  holder: "Name on document",
  issuer: "Issuing institution",
  kind: "Evidence type",
  page: "Page",
};
export type Field = keyof typeof fields;
export const fieldNames = fields;
export const fieldOptions: Partial<Record<Field, string[]>> = {
  grade: grades,
  lab: labs,
  unitSystem: ["semester", "quarter"],
  level: ["AS", "BS", "MS", "certificate", "other"],
  field: ["healthcare", "other", "unknown"],
  kind: [
    "veteran",
    "hours",
    "foster",
    "certificate",
    "financial",
    "language",
    "disability",
    "dependent",
    "repeat",
    "school",
    "license",
  ],
};
export type Values = Partial<Record<Field, string>>;
export type RecordItem = {
  key: string;
  label: string;
  original: Values;
  values: Values;
  change?: Edit;
};

// Keys are local to one immutable file version. Only expose editable fields,
// never the raw extraction, provider response, consent or storage ID.
export function recordItems(
  r: Reading,
  changes: Edit[] = [],
  staff = false,
  school?: string,
) {
  const list: RecordItem[] = [];
  const add = (
    key: string,
    label: string,
    data: Partial<Record<Field, unknown>>,
  ) => {
    const original: Values = Object.fromEntries(
      Object.entries(data).map(([k, v]) => [k, String(v ?? "")]),
    );
    const change = changes.find((x) => x.key === key);
    list.push({
      key,
      label,
      original,
      values: { ...original, ...change?.values },
      change,
    });
  };
  const a = r.record;
  if (!staff)
    add("document", "Document details", { holder: r.holder, issuer: r.issuer });
  a?.courses.forEach((c, i) =>
    add("course-" + i, "Course", {
      campus: a.kind === "ucla" && school ? school : c.campus,
      code: c.code,
      title: c.title,
      term: c.term,
      units: c.units,
      grade:
        c.grade ?? (c.inProgress || a.kind === "schedule" ? "IP" : undefined),
      lab: "Unknown",
      unitSystem: a.unitSystem ?? (a.kind === "ucla" ? "quarter" : "semester"),
      page: c.page,
    }),
  );
  a?.exams?.forEach((e, i) =>
    add("exam-" + i, "ATI TEAS", {
      date: e.date,
      score: e.score,
      page: e.page,
    }),
  );
  a?.awards?.forEach((x, i) =>
    add("award-" + i, "Posted award", {
      title: x.title,
      level: x.level,
      field: x.field,
      date: x.date,
      page: x.page,
    }),
  );
  if (a?.total)
    add("total", "Transcript totals", {
      units: a.total.units,
      points: a.total.points,
      unitSystem: a.unitSystem ?? (a.kind === "ucla" ? "quarter" : "semester"),
      page: a.total.page,
    });
  a?.transfers?.forEach((x, i) =>
    add("transfer-" + i, "Transfer credit", { campus: x.campus, page: x.page }),
  );
  r.history?.forEach((x, i) =>
    add("history-" + i, "Program history", {
      title: x.title,
      date: x.date,
      page: x.page,
    }),
  );
  r.certificates?.forEach((x, i) =>
    add("cert-" + i, "Course certificate", { course: x.course, page: x.page }),
  );
  if (r.completion)
    add("completion", "Completion", {
      provider: r.completion.provider,
      title: r.completion.title,
      page: r.completion.page,
    });
  r.clues.forEach((x, i) =>
    add("clue-" + i, "Supporting evidence", {
      kind: x.kind,
      ...(x.kind === "hours" ? { hours: x.hours } : {}),
      page: x.page,
    }),
  );
  return list;
}

export function text(value: string, max = 150) {
  const clean = value.trim().replace(/\s+/g, " ");
  if (clean.length > max || /[\u0000-\u001F]/.test(clean))
    throw new ConvexError("Use up to " + max + " characters.");
  return clean;
}
function term(value: string) {
  if (!/^(Winter|Spring|Summer|Fall) (19|20)\d\d$/.test(value))
    throw new ConvexError("Enter a term such as Fall 2027.");
}
export function cleanCourse(input: Coursework) {
  const code = text(input.code, 40).toUpperCase(),
    title = text(input.title);
  if (!/[A-Z0-9]/.test(code) || !title)
    throw new ConvexError("Enter the course code and title.");
  term(input.term);
  if (input.status === "In progress" && termPeriod(input.term) !== "current")
    throw new ConvexError(
      "In progress is for courses you’re taking now. Check the term or choose another status.",
    );
  if (!Number.isFinite(input.units) || input.units <= 0 || input.units > 60)
    throw new ConvexError("Enter units above 0 and up to 60.");
  if (
    input.status === "Completed" &&
    (!grades.includes(input.grade) || ["I", "IP"].includes(input.grade))
  )
    throw new ConvexError("Enter a final grade.");
  if (input.status !== "Completed" && input.grade)
    throw new ConvexError("Only completed coursework can have a final grade.");
  return { ...input, code, title };
}
export function courseKey(c: Values) {
  return [
    college(c.campus ?? "")
      .toLowerCase()
      .trim(),
    (c.term ?? "").toLowerCase().trim(),
    normalize(c.code ?? ""),
  ].join("|");
}
export function correction(
  item: RecordItem,
  values: Record<string, string>,
  note: string,
  pages: number,
) {
  const changes: Values = {};
  for (const [k, raw] of Object.entries(values)) {
    if (!Object.hasOwn(item.original, k) || !Object.hasOwn(fields, k))
      throw new ConvexError("Unknown record field.");
    const key = k as Field;
    const value = text(raw, 200);
    if (raw === item.original[key] || value === item.original[key]) continue;
    if (
      !value &&
      !["grade", "holder", "issuer", "title", "date", "provider"].includes(key)
    )
      throw new ConvexError("Enter " + fields[key].toLowerCase() + ".");
    if (value && fieldOptions[key] && !fieldOptions[key].includes(value))
      throw new ConvexError(
        "Choose a listed " + fields[key].toLowerCase() + ".",
      );
    if (key === "term") term(value);
    if (key === "code" && !/[A-Z0-9]/i.test(value))
      throw new ConvexError("Enter a course code.");
    if (key === "date" && value) {
      const iso =
        value.length === 7
          ? value + "-01"
          : value.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$1-$2");
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(iso) ||
        !Number.isFinite(Date.parse(iso)) ||
        new Date(iso).toISOString().slice(0, 10) !== iso
      )
        throw new ConvexError("Use YYYY-MM or YYYY-MM-DD.");
    }
    const limit = (
      {
        page: pages,
        score: 100,
        units: item.key === "total" ? 5000 : 60,
        hours: 100000,
        points: 20000,
      } as Partial<Record<Field, number>>
    )[key];
    if (
      limit !== undefined &&
      (!/^\d+(\.\d{1,4})?$/.test(value) ||
        Number(value) > limit ||
        (key === "page" &&
          (!Number.isInteger(Number(value)) || Number(value) < 1)))
    )
      throw new ConvexError("Check " + fields[key].toLowerCase() + ".");
    changes[key] = value;
  }
  const reason = text(note, 400);
  if (!Object.keys(changes).length && !reason)
    throw new ConvexError("Change a field or add a correction note.");
  return { key: item.key, values: changes, note: reason };
}

// Bound undated terms conservatively. Only an explicit enrollment can be in progress.
// These windows are for the record display, never for admissions recency or credit.
const windows = {
  Winter: [1, 3],
  Spring: [1, 6],
  Summer: [5, 9],
  Fall: [8, 12],
} as const;
export function termPeriod(term: string, now = new Date()) {
  const [season, year] = term.split(" ");
  if (!Object.hasOwn(windows, season) || !/^\d{4}$/.test(year ?? ""))
    return "unknown";
  const [start, end] = windows[season as keyof typeof windows];
  const month =
    (now.getUTCFullYear() - Number(year)) * 12 + now.getUTCMonth() + 1;
  return month < start ? "future" : month > end ? "past" : "current";
}
export function defaultTerm(now = new Date()) {
  const month = now.getUTCMonth() + 1;
  return (
    (month <= 2
      ? "Winter"
      : month <= 5
        ? "Spring"
        : month <= 8
          ? "Summer"
          : "Fall") +
    " " +
    now.getUTCFullYear()
  );
}
