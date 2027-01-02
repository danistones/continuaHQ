import type { DocumentEvent } from "./profileEvent.ts";
import {
  defaultGradeScale,
  normalizeGrade,
  type GradeScale,
} from "../program-review/grading.ts";
import { recordItems } from "./recordFields.ts";
import type { Reading } from "./readings.ts";
import { rowsFor, docLabel, type StudentData } from "../src/record/model.ts";
import {
  ofKind,
  scoreBand,
  factorTitle,
  type Path,
} from "../program-review/model.ts";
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
  requirement?: string;
  name: string;
  label: string;
  type: string;
  at: number;
  available: boolean;
  status: string;
  details?: ReturnType<typeof recordItems>;
  pages?: number;
  canDownload?: boolean;
  previewOnly?: boolean;
  decision?: DocumentEvent;
  pendingDeletes?: {
    revision: number;
    expiresAt: number;
    by: string;
    highlight: boolean;
  }[];
  activity?: {
    action: DocumentEvent["action"];
    revision: number;
    noteRevision?: number;
    reviewer: string;
    at: number;
    area?: DocumentEvent["area"];
    reason?: string;
  }[];
  notes?: {
    message: string;
    resolved?: { by: string; at: number };
    highlightRemoved?: true;
    area?: DocumentEvent["area"];
    reviewer: string;
    at: number;
    revision: number;
  }[];
  sections?: string[];
};
export type PersonalInfo = {
  name: string;
  continuaId: string;
  preferred?: string;
  collegeId?: string;
  email?: string;
  phone?: string;
  mailing?: string;
};
export type ReviewHistory = {
  determination?: import("./courseDeterminations.ts").Determination;
  courseTargets?: number[];
  document?: DocumentEvent & { label: string };
  role?: keyof typeof import("./staffChecks.ts").roles;
  before?: (number | null)[];
  added?: string[];
  removed?: string[];
  revision: number;
  at: number;
  reason?: string;
  reviewer: string;
  values: (number | null)[];
  current: boolean;
  included: string[];
};
export type ReviewData = ReturnType<typeof academicReview> & {
  matching?: import("./courseDeterminations.ts").Matching;
  revision?: number;
  scienceSources?: Record<string, number>;
  unresolvedScience?: number;
  access?: "signed" | "counselor" | "notice" | "contact" | "shared";
  personal?: PersonalInfo;
  sections?: { key: string; title: string }[];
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
            ...(d.requirement ? { requirement: d.requirement } : {}),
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
  scale?: GradeScale,
) {
  const uploaded = record.documents.filter((d) => d.uploadedAt !== null);
  const path = guide?.path,
    policy = guide?.catalog.guidance?.scoring;
  const grades = new Map(
    (scale ?? policy?.gradeScale ?? defaultGradeScale).map((g) => [
      g.grade,
      g.points,
    ]),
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
    const value = grades.get(normalizeGrade(r.values.grade ?? ""));
    const eligible =
      (!r.reading || r.reading.doc.target.kind === "school") &&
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
      excludedByReview: false,
      links: r.links.map((l) => l.title + (l.caution ? " · " + l.caution : "")),
      requirementKeys: keys,
      selectedScienceKey: null as string | null,
      science: applies("science"),
      relevant: applies("relevant"),
      attempt: r.attempts?.index ?? null,
      manual: !r.reading,
      sources: r.sources.map((s) => ({
        index: uploaded.indexOf(s.doc),
        itemKey: s.item.key,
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
      !r.manual &&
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
export function countSummary({
  counted,
  pending,
}: {
  counted: number;
  pending: number;
}) {
  return (
    counted +
    (counted === 1 ? " course counted" : " courses counted") +
    (pending ? " · " + pending + " excluded" : "")
  );
}
export function exclusionReason(c: Academic["courses"][number]) {
  if (c.value !== null && c.weight > 0) return "";
  if (c.excludedByReview) return "Pre-declined transcript";
  if (c.status === "Check sources")
    return "Check conflicting transcript entries";
  if (!["Completed", "No credit"].includes(c.status)) return c.status;
  if (!c.grade) return "Grade pending";
  if (!c.units || c.units < 0) return "Check course units";
  if (["P", "NP", "S", "U", "CR", "NC"].includes(c.grade))
    return "Non-GPA grade";
  return "Check grade scale or transcript source";
}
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
        c.grade || c.status,
        c.units === null
          ? "Units pending"
          : String(c.units) + (c.quarter ? " qtr" : " sem"),
        ...(c.value === null
          ? ["Planned", "In progress", "Grade pending"].includes(c.status)
            ? ["Pending"]
            : ["Not counted", exclusionReason(c)]
          : c.manual
            ? ["Self-reported"]
            : []),
      ].join(" · ");
    }),
  );
}
// Use positions within this exact record version, even for identical course codes.
export function selectionEdits(before: Selection, after: Selection) {
  return scopes.flatMap((scope) => {
    const from = new Set(before[scope]),
      to = new Set(after[scope]);
    return [
      ...after[scope]
        .filter((i) => !from.has(i))
        .map((index) => ({ scope, index, added: true })),
      ...before[scope]
        .filter((i) => !to.has(i))
        .map((index) => ({ scope, index, added: false })),
    ];
  });
}
export function reviewChanges(
  data: Pick<Academic, "courses" | "rules">,
  before: Selection,
  after: Selection,
) {
  const edits = selectionEdits(before, after);
  const difference = (added: boolean) => {
    const selection: Selection = { science: [], relevant: [] };
    for (const edit of edits)
      if (edit.added === added) selection[edit.scope].push(edit.index);
    return includedCourses(data, selection);
  };
  return {
    before: scopes.map((k) => average(data, k, before[k]).value),
    added: difference(true),
    removed: difference(false),
  };
}

// Old reviews stored one label per selected position, science first. Only
// compare positions from identical academic versions, never course codes.
type SavedSelection = Selection &
  Pick<
    ReviewHistory,
    "revision" | "values" | "included" | "added" | "removed" | "before"
  > & { version: string };
export function historyChanges(
  data: Pick<Academic, "courses" | "rules" | "baseline"> & { version: string },
  row: SavedSelection,
  previous?: SavedSelection,
) {
  if (row.before && row.added && row.removed)
    return { before: row.before, added: row.added, removed: row.removed };
  if (previous && previous.revision + 1 !== row.revision) return {};
  if (!previous && row.revision !== 1) return {};
  if (previous?.version === row.version) {
    const labels = (r: SavedSelection) =>
      scopes.flatMap((k) => r[k].map((i) => k + ":" + i));
    const left = labels(previous),
      right = labels(row);
    if (
      right.length !== row.included.length ||
      left.length !== previous.included.length
    )
      return {};
    const a = new Set(left),
      b = new Set(right);
    return {
      before: previous.values,
      added: row.included.filter((_, i) => !a.has(right[i])),
      removed: previous.included.filter((_, i) => !b.has(left[i])),
    };
  }
  // The first review of a version starts from the program's baseline. We
  // cannot recreate an older baseline once its source has changed.
  if (row.version === data.version)
    return reviewChanges(data, data.baseline, row);
  return {};
}

export function average(
  data: Pick<Academic, "courses" | "rules">,
  scope: Scope | "overall",
  indices: number[],
) {
  const f = scope === "overall" ? null : data.rules[scope];
  const equal = f?.weighting === "equal";
  let total = 0,
    pending = 0,
    weight = 0;
  if (new Set(indices).size !== indices.length)
    throw Error("Duplicate course.");
  for (const i of indices) {
    const c = data.courses[i];
    if (!Number.isInteger(i) || !c) throw Error("Unknown course.");
    // Preserve a staff selection even if its grade hasn't posted. A pending
    // course contributes neither units nor quality points, unlike a graded F.
    if (c.value === null || c.weight <= 0) {
      pending++;
      continue;
    }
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
  return {
    total,
    weight,
    value,
    equal,
    band,
    pending,
    counted: indices.length - pending,
  };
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
  scale?: GradeScale,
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
    ...academicReview(record, guide, result, choices, now, undefined, scale),
    sections: rubricSections(guide?.path),
    archive,
    files: files.map((file, i) => ({
      ...file,
      available: true,
      key: sources[i].key,
    })),
  };
}

// The source index, not a filtered row number, identifies a submitted PDF.
// Never present an excluded scoring trace as evidence that earned credit.
export function documentSupport(
  data: ReviewData,
  selected: Selection = data.selection,
) {
  const links = data.files.map(
    (f) => new Set<string>(f.requirement ? [f.requirement] : []),
  );
  for (const [i, file] of data.files.entries()) {
    if (file.type === "Exam") links[i].add("TEAS score");
    if (file.type === "Syllabus") links[i].add("Course equivalency");
    if (file.type === "Transcript") links[i].add("Course history");
  }
  data.courses.forEach((c, n) => {
    for (const source of c.sources) {
      const items = links[source.index];
      if (!items) continue;
      if (c.value !== null) {
        items.add("Overall GPA");
        if (selected.science.includes(n)) items.add("Science GPA");
        if (selected.relevant.includes(n)) items.add("Relevant coursework GPA");
      }
      for (const requirement of c.links) items.add(requirement);
    }
  });
  for (const factor of data.points?.rows ?? []) {
    for (const fact of factor.facts) {
      if (fact.index !== null && fact.usage === "basis")
        links[fact.index]?.add(factor.title);
    }
  }
  return links.map((set) => (set.size ? [...set] : ["Additional evidence"]));
}

// Use the same release, keys and order as Points. A document may support
// several sections and a section may still be waiting for evidence.
export function rubricSections(path?: Path) {
  return path
    ? ofKind(path, "factor").map((f) => ({ key: f.key, title: factorTitle(f) }))
    : [];
}
export function documentSections(
  data: ReviewData,
  selected: Selection = data.selection,
) {
  const scored = data.points?.rows ?? [];
  const sections = data.sections?.length ? data.sections : scored;
  return sections.map(({ key, title }) => {
    const factor = scored.find((r) => r.key === key);
    const files = new Set<number>();
    const include = (i: number | null) => {
      if (i !== null && data.files[i]) files.add(i);
    };
    const scope =
      key === "points-science"
        ? "science"
        : key === "points-overall"
          ? "relevant"
          : undefined;
    if (scope) {
      for (const i of selected[scope]) {
        const c = data.courses[i];
        const exact =
          scope === "science" ? data.scienceSources?.[i] : undefined;
        for (const source of c?.sources ?? []) {
          if (exact === undefined || exact === source.index)
            include(source.index);
        }
      }
    } else {
      data.files.forEach((file, index) => {
        // Shared profiles carry authoritative links, including an empty set.
        if (file.sections) {
          if (file.sections.includes(key)) include(index);
          return;
        }
        if (
          (file.type === "Exam" && key === "points-teas") ||
          factor?.facts.some((f) => f.usage === "basis" && f.index === index) ||
          (file.type === "Supporting" &&
            (file.requirement === title ||
              (file.requirement && factor?.labels.includes(file.requirement))))
        )
          include(index);
      });
    }
    return { key, title, files };
  });
}
