import { recordItems } from "./recordFields.ts";
import type { Reading } from "./readings.ts";
import { rowsFor, docLabel, type StudentData } from "../src/record/model.ts";
import { ofKind, scoreBand, type Path } from "../program-review/model.ts";
import type { Catalog } from "../program-review/transfer.ts";
import type { ComparisonResult } from "../program-review/record.ts";
import { reviewEstimate } from "../src/onboarding/reviewEstimate.ts";
import { documentName } from "./documentIdentity.ts";
import { rangeGpa } from "./programPolicy.ts";

export const scopes = ["science", "relevant"] as const;
export type Scope = (typeof scopes)[number];
export type Selection = Record<Scope, number[]>;
export type ReviewFile = {
  key?: string;
  name: string;
  label: string;
  type: string;
  at: number;
  available: boolean;
  status: string;
  details?: ReturnType<typeof recordItems>;
  previewOnly?: boolean;
};
export type ReviewHistory = {
  revision: number;
  at: number;
  reason?: string;
  reviewer: string;
  values: (number | null)[];
  current: boolean;
  included: string[];
};
export type ReviewData = ReturnType<typeof academicReview> & {
  files: ReviewFile[];
  version: string;
  selection: Selection;
  history: ReviewHistory[];
  canEdit: boolean;
  ruleRevision: number | null;
  archive: string;
};
export function reviewNames(
  person: { firstName?: string; lastName?: string },
  record: StudentData,
) {
  const used = new Set<string>();
  const nameFor = (target: Parameters<typeof documentName>[1]) => {
    const base = documentName(person, target).slice(0, -4);
    let name = base + ".pdf",
      index = 1;
    while (used.has(name.toLowerCase())) {
      const tail = " (" + ++index + ").pdf";
      let prefix = Array.from(base);
      while (new TextEncoder().encode(prefix.join("") + tail).length > 255)
        prefix.pop();
      name = prefix.join("") + tail;
    }
    used.add(name.toLowerCase());
    return name;
  };
  const files: ReviewFile[] = record.documents.flatMap((d) =>
    d.uploadedAt === null
      ? []
      : [
          {
            name: nameFor(d.target),
            label: docLabel(d),
            at: d.uploadedAt,
            type:
              d.target.kind === "school"
                ? "Transcript"
                : d.target.kind === "teas"
                  ? "Exam"
                  : "Supporting",
            available: false,
            status:
              !d.readable || d.needsAttention
                ? "Check file"
                : d.items.some((item) => item.change)
                  ? "Corrected"
                  : "On file",
          },
        ],
  );
  for (const s of record.syllabi) {
    const label = [s.code, s.school, s.term].join(" · ");
    files.push({
      name: nameFor({ kind: "supplemental", label: "Syllabus - " + label }),
      label,
      type: "Syllabus",
      at: s.uploadedAt,
      status: "On file",
      available: false,
    });
  }
  return {
    files,
    archive: documentName(person, {
      kind: "supplemental",
      label: "Application documents",
    }).replace(/\.pdf$/, ".zip"),
  };
}

export function academicReview(
  record: StudentData,
  guide: { path: Path; catalog: Catalog } | undefined,
  result: ComparisonResult | null,
  choices: string[],
  now: Date,
  fileMap?: number[],
) {
  const uploaded = record.documents.filter((d) => d.uploadedAt !== null);
  const path = guide?.path,
    policy = guide?.catalog.guidance?.scoring;
  const grades = new Map(
    policy?.gradeScale.map((g) => [g.grade, g.points]) ??
      Object.entries({ A: 4, B: 3, C: 2, D: 1, F: 0 }),
  );
  const factors = path ? ofKind(path, "factor") : [];
  const rule = (scope: Scope) =>
    factors.find(
      (f) =>
        f.key === (scope === "science" ? "points-science" : "points-overall"),
    )?.value;
  const source = rowsFor(
    record,
    guide && { program: { paths: [guide.path] }, catalog: guide.catalog },
    now,
  );
  const courses = source.rows.map((r) => {
    const units = r.values.units?.trim() ? Number(r.values.units) : NaN;
    const value = grades.get(r.values.grade?.trim().toUpperCase() ?? "");
    const eligible =
      !!r.reading &&
      r.reading.doc.target.kind === "school" &&
      !r.conflicts.length &&
      ["Completed", "No credit"].includes(r.status) &&
      value !== undefined &&
      Number.isFinite(units) &&
      units > 0 &&
      ["semester", "quarter"].includes(r.values.unitSystem ?? "");
    const matches = path
      ? ofKind(path, "course").filter((e) =>
          r.links.some(
            (l) =>
              l.kind === "Prerequisite" && l.title === e.title && !l.caution,
          ),
        )
      : [];
    const keys = matches.map((e) => e.key);
    const applies = (scope: Scope) => {
      const f = rule(scope);
      if (f?.gpaScope === "allCollege") return true;
      if (f?.gpaCourseKeys?.length)
        return keys.some((k) => f.gpaCourseKeys!.includes(k));
      if (scope === "science" || f?.gpaScope === "lifeScience")
        return keys.some(
          (k) => policy?.scienceKeys.includes(k) ?? k.startsWith("science-"),
        );
      return r.links.some((l) => !l.caution);
    };
    return {
      code: r.values.code || "—",
      title: r.values.title || "",
      school: r.school,
      term: r.term,
      status: r.status,
      grade: r.values.grade || "",
      units: Number.isFinite(units) ? units : null,
      quarter: r.values.unitSystem === "quarter",
      weight: eligible
        ? units *
          (r.values.unitSystem === "quarter"
            ? (policy?.quarterRatio ?? 2 / 3)
            : 1)
        : 0,
      value: eligible ? value : null,
      links: r.links.map((l) => l.title + (l.caution ? " · " + l.caution : "")),
      science: applies("science"),
      relevant: applies("relevant"),
      attempt: r.attempts?.index ?? null,
      manual: !r.reading,
      sources: r.sources.map((s) => ({
        index: uploaded.indexOf(s.doc),
        label: docLabel(s.doc),
        page: s.item.values.page ?? "",
        corrected: !!s.item.change,
        original: s.item.change ? (s.item.original.grade ?? null) : null,
      })),
    };
  });
  // Ambiguous repeated attempts require a human choice. Keep all attempts visible.
  const indices = (scope: Scope) =>
    courses.flatMap((r, i) =>
      r.value !== null &&
      r[scope] &&
      !r.attempt &&
      !r.sources.some((s) => s.corrected)
        ? [i]
        : [],
    );
  const baseline = {
    science: indices("science"),
    relevant: indices("relevant"),
  };
  const estimate = result && reviewEstimate(result, choices);
  const points = estimate && {
    documented: estimate.documented,
    projected: estimate.projected,
    maximum: estimate.maximum,
    rows: estimate.rows.map((r, i) => {
      const f = result!.results[i];
      return {
        ...r,
        maximum: f.row.value.max,
        why: f.why,
        band: f.band ?? null,
        formula: f.formula ?? null,
        proof: f.row.value.proof,
        question: f.question ?? null,
        provisional: !!f.provisional,
        facts: (f.trace ?? []).map((t) => ({
          index:
            t.fileIndex === undefined
              ? null
              : fileMap
                ? (fileMap[t.fileIndex] ?? null)
                : t.fileIndex,
          search: t.search ?? null,
          label: t.label,
          detail: t.detail,
          usage: t.usage,
          page: t.page ?? null,
          calculation: t.calculation ?? null,
        })),
      };
    }),
  };
  const exams = record.documents
    .flatMap((d) =>
      d.target.kind === "teas"
        ? d.items
            .filter((x) => x.key.startsWith("exam-"))
            .map((x) => ({
              score: Number(x.values.score),
              date: x.values.date ?? "",
            }))
        : [],
    )
    .filter((e) => Number.isFinite(e.score) && e.score >= 0 && e.score <= 100)
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    courses,
    baseline,
    points,
    rules: {
      science: rule("science") ?? null,
      relevant: rule("relevant") ?? null,
    },
    uncertain:
      !rule("relevant")?.gpaCourseKeys?.length &&
      rule("relevant")?.gpaScope !== "allCollege",
    exam: result?.exam
      ? { score: result.exam.score, date: result.exam.date, matched: true }
      : exams.length
        ? { ...exams[0], matched: false }
        : null,
    exams,
    incomplete:
      !!result?.incomplete ||
      uploaded.some(
        (d) =>
          d.target.kind === "school" && !d.items.some((i) => i.key === "total"),
      ),
    overall: result?.knownOverall?.value ?? null,
  };
}
type Academic = ReturnType<typeof academicReview>;
export function includedCourses(
  data: Pick<Academic, "courses">,
  selection: Selection,
) {
  return scopes.flatMap((key) =>
    selection[key].map((i) => {
      const c = data.courses[i];
      return [
        key === "science" ? "Science" : "Relevant",
        c.code,
        c.school,
        c.term,
        c.grade,
        String(c.units) + (c.quarter ? " qtr" : " sem"),
      ].join(" · ");
    }),
  );
}
export function average(
  data: Pick<Academic, "courses" | "rules">,
  scope: Scope | "overall",
  indices: number[],
) {
  const f = scope === "overall" ? null : data.rules[scope];
  const equal = f?.weighting === "equal";
  let total = 0,
    weight = 0;
  if (new Set(indices).size !== indices.length)
    throw Error("Duplicate course.");
  for (const i of indices) {
    const c = data.courses[i];
    if (!Number.isInteger(i) || c?.value == null || c.weight <= 0)
      throw Error("Use a graded transcript course.");
    const units = equal ? 1 : c.weight;
    total += units * c.value;
    weight += units;
  }
  const raw = weight ? total / weight : null;
  const value = raw === null ? null : rangeGpa(raw, f?.precision);
  const band =
    f?.calculation === "range" && raw !== null
      ? scoreBand(f, String(raw))
      : null;
  return { total, weight, value, equal, band };
}

export type SubmittedSource = {
  target: StudentData["documents"][number]["target"];
  key: string;
  uploadedAt: number;
  reading: Reading;
};
export function submittedRecord(
  person: { firstName: string; lastName: string },
  sources: SubmittedSource[],
  guide: Parameters<typeof academicReview>[1],
  result: ComparisonResult | null,
  choices: string[],
  now: Date,
) {
  // Only include the readings covered by the student's signature. Draft edits,
  // later replacements and self-reported plans do not belong to this packet.
  const record: StudentData = {
    studentName: person.firstName + " " + person.lastName,
    setupPending: false,
    programs: [],
    syllabi: [],
    plans: [],
    documents: sources.map(({ target, reading, uploadedAt }) => ({
      target,
      linked: [],
      requirement: undefined,
      uploadedAt,
      readable: reading.method !== "unreadable",
      needsAttention:
        target.kind === "school"
          ? !reading.record?.courses.length
          : target.kind === "teas"
            ? !reading.record?.exams?.length
            : false,
      items: recordItems(
        reading,
        [],
        true,
        target.kind === "school" ? target.school : undefined,
      ),
    })),
  };
  const { files, archive } = reviewNames(person, record);
  return {
    ...academicReview(record, guide, result, choices, now),
    archive,
    files: files.map((file, i) => ({
      ...file,
      available: true,
      key: sources[i].key,
    })),
  };
}
