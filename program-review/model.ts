import { gradeWeights, normalizeGrade } from "./grading.ts";
import { rangeGpa } from "../convex/programPolicy.ts";
import type { EntryValue } from "./programCatalog.ts";
export type Value<K extends EntryValue["kind"]> = Extract<
  EntryValue,
  { kind: K }
>;
export type Entry<K extends EntryValue["kind"] = EntryValue["kind"]> = {
  key: string;
  title: string;
  value: EntryValue & { kind: K };
  issue?: string;
  evidence: { source: string; locator: string }[];
};
export type Capture = {
  key: string;
  title: string;
  url: string;
  kind: "html" | "pdf";
  hash?: string;
  rawHash?: string;
  capturedAt?: string;
  pages?: number;
  text?: string;
};
export type Baseline = Record<string, { url: string; hash: string }>;
export type Source = Omit<Capture, "text"> & {
  state: "Captured" | "Missing" | "Changed" | "Archived" | "Context";
};
export type Program = {
  school: string;
  schoolCode: string;
  program: string;
  programCode: string;
  location: string;
  paths: Path[];
};
export type Path = {
  sources?: Source[];
  code: string;
  name: string;
  credential: string;
  cohort?: string;
  zone: string;
  entries: Entry[];
  gaps: string[];
  digest: string;
};
export type RecordSet = { program: Program; sources: Source[] };
export function ofKind<K extends EntryValue["kind"]>(p: Path, kind: K) {
  return p.entries.filter((e) => e.value.kind === kind) as Entry<K>[];
}
export function useSources(rows: Capture[], baseline: Baseline) {
  const sources = Object.entries(baseline).map<Source>(([key, expected]) => {
    const matches = rows.filter((r) => r.key === key);
    const row =
      matches.length === 1 && matches[0].url === expected.url
        ? matches[0]
        : undefined;
    const state =
      !row?.text ||
      !row.rawHash ||
      !row.capturedAt ||
      !Number.isFinite(Date.parse(row.capturedAt))
        ? "Missing"
        : row.hash !== expected.hash
          ? "Changed"
          : key === "archive"
            ? "Archived"
            : key === "military"
              ? "Context"
              : "Captured";
    return {
      key,
      title: row?.title ?? key,
      url: expected.url,
      kind: expected.url.endsWith(".pdf") ? "pdf" : "html",
      hash: row?.hash,
      rawHash: row?.rawHash,
      capturedAt: row?.capturedAt,
      pages: row?.pages,
      state,
    };
  });
  const read = (key: string) =>
    sources.find((s) => s.key === key)?.state === "Captured"
      ? (rows.find((r) => r.key === key)?.text ?? "")
      : "";
  return { sources, read };
}
export type Ref = [source: string, locator: string, pattern: RegExp];
export function builder(path: Path, read: (key: string) => string) {
  return (
    key: string,
    title: string,
    value: EntryValue,
    refs: Ref[],
    issue?: string,
  ) => {
    if (
      !refs.length ||
      refs.some(([source, , pattern]) => !pattern.test(read(source)))
    ) {
      path.gaps.push(title);
      return;
    }
    path.entries.push({
      key,
      title,
      value,
      evidence: refs.map(([source, locator]) => ({ source, locator })),
      ...(issue ? { issue } : {}),
    });
  };
}
export type Add = ReturnType<typeof builder>;
export function scoreBand(f: Value<"factor">, input: string) {
  if (!input.trim()) return { note: "", points: null };
  const raw = Number(input);
  if (
    !/^\d+(\.\d+)?$/.test(input) ||
    !Number.isFinite(raw) ||
    raw < 0 ||
    (f.upperLimit !== undefined && raw > f.upperLimit)
  )
    return { note: "Check the value.", points: null };
  const n = f.gpaScope ? rangeGpa(raw, f.precision) : raw;
  const matches = f.bands.filter(
    (b) =>
      (b.low === undefined || (b.excludeLow ? n > b.low : n >= b.low)) &&
      (b.high === undefined || (b.excludeHigh ? n < b.high : n <= b.high)),
  );
  if (matches.length !== 1)
    return {
      note: matches.length
        ? "Overlapping bands. Ask the program."
        : "No published band. Check with the program.",
      points: null,
    };
  return { note: "", points: matches[0].points, band: matches[0].label };
}
export function tally(f: Value<"factor">, indexes: number[]) {
  const selected = [...new Set(indexes)].map((i) => f.bands[i]?.points ?? 0);
  return Math.min(
    f.max,
    f.calculation === "add"
      ? selected.reduce((a, b) => a + b, 0)
      : Math.max(0, ...selected),
  );
}
export type Check = {
  origin: "home" | "external";
  code: string;
  grade: string;
  lab: string;
  age: string;
};
export function checkCourse(
  course: Value<"course">,
  data: Check,
  held: boolean,
  weights = gradeWeights(),
) {
  const code = (s: string) => s.replace(/\s+/g, "").toUpperCase();
  const match = course.options.find(
    (o) => code(o.code) === code(data.code) && !!code(data.code),
  );
  const notes: string[] = [];
  if (held) notes.push("The school needs to clarify part of this rule.");
  if (!data.code.trim())
    notes.push("Enter the course code from your transcript.");
  else if (data.origin === "external" || !match) notes.push(course.transfer);
  else if (match.relation === "recommended" || match.relation === "example")
    notes.push(
      "Listed as " +
        (match.relation === "example" ? "an example" : "a recommendation") +
        ". Check the GE area for your catalog year.",
    );
  else
    notes.push(
      "The course code matches a listing. This is a planning check only.",
    );
  if (course.grade === "Pass" && !data.grade)
    notes.push("Verify that the grade is passing.");
  if (course.grade && course.grade !== "Pass") {
    const grade = normalizeGrade(data.grade);
    if (!grade) notes.push("Check your final grade against the minimum.");
    else if (
      !Object.hasOwn(weights, grade) ||
      !Object.hasOwn(weights, course.grade)
    )
      notes.push("Ask how this grade is evaluated.");
    else if (weights[grade] < weights[course.grade])
      notes.push("Below the listed minimum of " + course.grade + ".");
  }
  if (course.lab === "inPerson" && data.lab !== "yes")
    notes.push(
      data.lab === "no"
        ? "Online labs do not meet this rule."
        : "Verify that the lab was in person.",
    );
  if (course.years !== undefined && data.age === "older")
    notes.push(
      "Outside the listed recency window. Ask about options before retaking.",
    );
  else if (course.years !== undefined && data.age !== "within")
    notes.push("Check completion against the application deadline.");
  return notes;
}
export type Decision = {
  key: string;
  decision: "confirm" | "correct" | "hold";
  note: string;
  at: number;
};
export type ReviewLog = { digest: string; history: Decision[] };
export function decisions(p: Path, log: ReviewLog) {
  if (log.digest !== p.digest || !p.digest)
    throw Error("Review belongs to a different revision");
  const current = new Map<string, Decision>();
  for (const item of log.history) {
    const row = p.entries.find((e) => e.key === item.key);
    if (
      !row ||
      !["confirm", "correct", "hold"].includes(item.decision) ||
      !Number.isFinite(item.at) ||
      typeof item.note !== "string" ||
      item.note.length > 700
    )
      throw Error("Invalid review");
    if (row.issue && item.decision === "confirm")
      throw Error("Resolve source conflict in a new revision");
    if (item.decision === "correct" && !item.note.trim())
      throw Error("Describe the requested correction");
    current.set(item.key, item);
  }
  const count = p.entries.filter(
    (e) => current.get(e.key)?.decision === "confirm" && !e.issue,
  ).length;
  return {
    current,
    count,
    ready:
      count === p.entries.length && count > 0 && !p.gaps.length && !!p.cohort,
  };
}

// Invalidate the full pathway when even one source or requirement changes.
// Differences are for an operator's desk, never inserted into the program page.
export function compareVersions(before: RecordSet, after: RecordSet) {
  return after.program.paths.map((p) => {
    const old = before.program.paths.find((x) => x.code === p.code);
    const affected = [];
    for (const row of old?.entries ?? []) {
      const current = p.entries.find((e) => e.key === row.key);
      if (!current || JSON.stringify(row) !== JSON.stringify(current)) {
        affected.push({
          key: row.key,
          title: row.title,
          action: current ? "recheck" : "withheld",
          evidence: row.evidence.map((x) => x.source),
          previous: row.value,
          proposed: current?.value,
        });
      }
    }
    for (const row of p.entries) {
      if (!old?.entries.some((e) => e.key === row.key))
        affected.push({
          key: row.key,
          title: row.title,
          action: "new",
          evidence: row.evidence.map((x) => x.source),
          proposed: row.value,
        });
    }
    return { pathway: p.code, affected };
  });
}

// The original worksheet calls this "Overall GPA". Keep explicit published
// staff labels intact across the guide, comparison and student estimates.
export function factorTitle(row: Entry<"factor">) {
  return row.title === "Overall GPA" && row.value.gpaScope === "programRelevant"
    ? "Relevant coursework GPA"
    : row.title;
}
