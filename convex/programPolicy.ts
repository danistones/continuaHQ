import { v, type Infer } from "convex/values";

export const sciences = "ANATOMY 1, PHYSIOLOGY 1, BIOLOGY 2";
const gpa = v.object({
  kind: v.literal("gpa"),
  scope: v.union(v.literal("all"), v.literal("relevant"), v.literal("science")),
  included: v.string(),
  excluded: v.string(),
  repeats: v.union(
    v.literal("all"),
    v.literal("latest"),
    v.literal("highest"),
    v.literal("review"),
  ),
  weighting: v.union(v.literal("units"), v.literal("equal")),
  precision: v.union(
    v.literal("exact"),
    v.literal("truncate"),
    v.literal("round"),
  ),
});
export const policy = v.union(
  gpa,
  v.object({
    kind: v.literal("degree"),
    fields: v.string(),
    posted: v.boolean(),
    accreditation: v.string(),
  }),
  v.object({ kind: v.literal("courses"), minimumGrade: v.string() }),
  v.object({
    kind: v.literal("language"),
    languages: v.string(),
    issuers: v.string(),
    letterhead: v.boolean(),
    contact: v.boolean(),
  }),
  v.object({
    kind: v.literal("zip"),
    codes: v.string(),
    source: v.string(),
    asOf: v.string(),
    approved: v.boolean(),
  }),
  v.object({
    kind: v.literal("exam"),
    attempt: v.union(
      v.literal("firstPassing"),
      v.literal("highest"),
      v.literal("latest"),
    ),
    minimum: v.number(),
  }),
  v.object({ kind: v.literal("document") }),
);
export type Policy = Infer<typeof policy>;
export const requirement = v.object({
  sourceKey: v.optional(v.string()),
  title: v.string(),
  evidence: v.string(),
  due: v.union(v.literal("application"), v.literal("afterOffer")),
  conditional: v.boolean(),
  kind: v.union(
    v.literal("course"),
    v.literal("gpa"),
    v.literal("exam"),
    v.literal("document"),
    v.literal("attendance"),
  ),
  courses: v.optional(v.string()),
  grade: v.optional(v.string()),
  years: v.optional(v.number()),
  inPersonLab: v.optional(v.boolean()),
  sameCalendarYear: v.optional(v.boolean()),
  inPersonSession: v.optional(v.boolean()),
  minimum: v.optional(v.number()),
});
export type Requirement = Infer<typeof requirement>;

// Earlier published guides described attendance validity in the session instructions.
export function currentYearSession(rule: Requirement) {
  return (
    rule.kind === "attendance" &&
    (rule.sameCalendarYear ??
      /valid (?:only )?for (?:that|the same) calendar year/i.test(
        rule.evidence,
      ))
  );
}

// The two original Nursing releases stated their format in the title or
// evidence. A saved program setting takes precedence over these legacy labels.
export function requiresInPersonSession(rule: Requirement) {
  return (
    rule.kind === "attendance" &&
    (rule.inPersonSession ??
      (rule.title === "In-person information session" ||
        rule.evidence === "Attend an in-person session before applying."))
  );
}

export function defaults(kind: Policy["kind"], science = false): Policy {
  switch (kind) {
    case "gpa":
      return {
        kind,
        scope: science ? "science" : "relevant",
        included: science ? sciences : "",
        excluded: "",
        weighting: "units",
        repeats: "review",
        precision: "exact",
      };
    case "language":
      return {
        kind,
        languages:
          "American Sign Language, Spanish, Tagalog, Arabic, Chinese, Farsi, Russian, Indian subcontinent languages, African languages, Southeast Asian languages",
        issuers: "Teacher, Employer",
        letterhead: true,
        contact: true,
      };
    case "degree":
      return {
        kind,
        fields: "Healthcare",
        accreditation: "Regionally accredited U.S. institution for degrees",
        posted: true,
      };
    case "courses":
      return { kind, minimumGrade: "Completed" };
    case "exam":
      return { kind, attempt: "firstPassing", minimum: 62 };
    case "zip":
      return { kind, codes: "", source: "", asOf: "", approved: false };
    default:
      return { kind: "document" };
  }
}
export const factorKinds: Record<string, Policy["kind"]> = {
  "points-science": "gpa",
  "points-overall": "gpa",
  "points-courses": "courses",
  "points-degree": "degree",
  "points-language": "language",
  "points-location": "zip",
  "points-teas": "exam",
};
type Entry = {
  key?: string;
  title: string;
  value: {
    kind: string;
    options?: { code: string }[];
    grade?: string;
    transfer?: string;
    years?: number;
    lab?: string;
    minimum?: number;
    category?: string;
    guidance?: string;
    due?: string;
    applicability?: string;
    gpaScope?: string;
  };
};
export function guideRequirements(entries: readonly Entry[]): Requirement[] {
  const science = entries
    .filter((e) => e.key?.startsWith("science-"))
    .flatMap((e) => e.value.options?.map((x) => x.code) ?? [])
    .join(", ");
  return entries.flatMap<Requirement>(({ title, key, value: p }) => {
    const common = {
      ...(key ? { sourceKey: key } : {}),
      title,
      due:
        p.due === "afterOffer"
          ? ("afterOffer" as const)
          : ("application" as const),
      conditional: p.applicability === "conditional",
    };
    if (p.kind === "course")
      return [
        {
          ...common,
          kind: "course",
          courses: p.options?.map((o) => o.code).join(", ") ?? "",
          grade: p.grade ?? "C",
          inPersonLab: p.lab === "inPerson",
          years: p.years ?? 0,
          evidence:
            (key?.startsWith("science-")
              ? "Transcript. "
              : "Transcript or approved proficiency. Listed codes are examples. ") +
            (p.transfer ?? ""),
        },
      ];
    if (p.kind !== "condition" || p.applicability === "recommended") return [];
    const evidence = p.guidance || title;
    if (p.category === "gpa" || p.category === "exam")
      return [
        {
          ...common,
          evidence,
          kind: p.category,
          minimum: p.minimum ?? 0,
          ...(p.category === "gpa"
            ? { courses: p.gpaScope === "lifeScience" ? science : "" }
            : {}),
        },
      ];
    return [
      {
        ...common,
        evidence,
        kind: p.category === "attendance" ? "attendance" : "document",
      },
    ];
  });
}
const norm = (s: string) => s.trim().replace(/\s+/g, " ").toUpperCase();
export const tokens = (s: string) => [
  ...new Set(
    s
      .split(/[,;\n]/)
      .map(norm)
      .filter(Boolean),
  ),
];
export const zips = (s: string) => [
  ...new Set(s.split(/[,\s;]+/).filter(Boolean)),
];
export function validDay(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  );
}
const between = (v: number, n: number) =>
  Number.isFinite(v) && v >= 0 && v <= n;
export function requirementsError(list: Requirement[]) {
  if (list.length > 60) return "Keep at most 60 requirements.";
  const used = new Set<string>();
  for (const r of list) {
    const title = norm(r.title);
    if (!title || title.length > 110 || used.has(title))
      return "Give each requirement a unique name.";
    used.add(title);
    if (!r.evidence.trim() || r.evidence.length > 900)
      return r.title + " needs evidence instructions of up to 900 characters.";
    if ((r.courses?.length ?? 0) > 2000) return "Shorten the course list.";
    if (
      r.kind === "course" &&
      (!tokens(r.courses ?? "").length ||
        !r.grade?.trim() ||
        r.grade.length > 30 ||
        !Number.isInteger(r.years) ||
        !between(r.years!, 100))
    )
      return r.title + " needs courses, a grade and a whole number of years.";
    if (
      (r.kind === "gpa" || r.kind === "exam") &&
      !between(r.minimum!, r.kind === "gpa" ? 4 : 100)
    )
      return "Check the minimum for " + r.title + ".";
  }
  return "";
}
export function policyError(p?: Policy) {
  if (!p) return "";
  if (
    Object.entries(p).some(
      ([k, x]) =>
        typeof x === "string" && x.length > (k === "codes" ? 30000 : 3000),
    )
  )
    return "Shorten the evidence list.";
  switch (p.kind) {
    case "gpa": {
      const list = tokens(p.included);
      if (p.scope === "science" && !list.length)
        return "Name the science courses.";
      if (p.scope !== "all" && list.some((c) => tokens(p.excluded).includes(c)))
        return "A course cannot be both included and excluded.";
      break;
    }
    case "degree":
      if (!tokens(p.fields).length) return "Enter a qualifying field.";
      break;
    case "courses":
      if (!p.minimumGrade.trim()) return "Enter a completion requirement.";
      break;
    case "exam":
      if (!between(p.minimum, 100))
        return "Enter an exam minimum from 0 to 100.";
      break;
    case "language":
      if (!tokens(p.issuers).length || !tokens(p.languages).length)
        return "List qualifying languages and at least one letter writer.";
      break;
    case "zip": {
      const pool = zips(p.codes);
      if (pool.some((x) => !/^\d{5}$/.test(x)))
        return "Enter five-digit ZIP codes, separated by spaces, commas or new lines.";
      if (
        (p.asOf && !validDay(p.asOf)) ||
        (p.approved && (!pool.length || !p.source.trim() || !validDay(p.asOf)))
      )
        return "Approval requires a ZIP list, source and version date.";
    }
  }
  return "";
}
// Null means review, never an automatic zero.
export function zipMatch(
  p: Extract<Policy, { kind: "zip" }>,
  residential: string,
) {
  if (
    !p.approved ||
    policyError(p) ||
    !/^\d{5}(-\d{4})?$/.test(residential.trim())
  )
    return null;
  return zips(p.codes).includes(residential.trim().slice(0, 5));
}
export type Grade = {
  code: string;
  units: number;
  gradePoints: number | null;
  term: number;
};
export function rangeGpa(
  value: number,
  precision?: "exact" | "round" | "truncate",
) {
  if (!precision || precision === "exact") return value;
  return (
    (precision === "truncate" ? Math.trunc : Math.round)(
      (value + Number.EPSILON) * 100,
    ) / 100
  );
}
export function calculateGpa(
  p: Extract<Policy, { kind: "gpa" }>,
  records: Grade[],
) {
  const include = tokens(p.included),
    exclude = tokens(p.excluded);
  if (policyError(p) || (p.scope !== "all" && !include.length)) return null;
  const groups = new Map<string, Grade[]>();
  for (const r of records) {
    const key = norm(r.code);
    if (
      exclude.includes(key) ||
      (p.scope !== "all" && !include.includes(key)) ||
      r.gradePoints === null
    )
      continue;
    if (
      !key ||
      !between(r.gradePoints, 4) ||
      !Number.isFinite(r.units) ||
      r.units <= 0 ||
      !Number.isFinite(r.term)
    )
      return null;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  if (
    !groups.size ||
    (p.scope === "science" && include.some((c) => !groups.has(c)))
  )
    return null;
  const used: Grade[] = [];
  for (const attempts of groups.values()) {
    if (attempts.length === 1 || p.repeats === "all") used.push(...attempts);
    else {
      if (p.repeats === "review") return null;
      const value = (g: Grade) =>
        p.repeats === "latest" ? g.term : g.gradePoints!;
      const bestValue = attempts.reduce(
        (best, g) => Math.max(best, value(g)),
        -Infinity,
      );
      const best = attempts.filter((g) => value(g) === bestValue);
      if (best.length !== 1) return null;
      used.push(best[0]);
    }
  }
  const weight = (g: Grade) => (p.weighting === "units" ? g.units : 1);
  const raw =
    used.reduce((sum, g) => sum + g.gradePoints! * weight(g), 0) /
    used.reduce((sum, g) => sum + weight(g), 0);
  return {
    used,
    raw,
    value: rangeGpa(raw, p.precision),
  };
}

// Older published course policies use "Completed" for the original passing
// grade convention. An explicit director-set minimum takes precedence.
const letterGrades = [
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
];
export function supplementalMinimum(value?: string) {
  const result = value?.trim().toUpperCase();
  if (!result || result === "COMPLETED") return "C";
  return letterGrades.includes(result) ? result : null;
}
export function meetsCourseMinimum(grade: string | undefined, value?: string) {
  const minimum = supplementalMinimum(value);
  const index = letterGrades.indexOf(grade ?? "");
  return !!minimum && index >= 0 && index <= letterGrades.indexOf(minimum);
}
