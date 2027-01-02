import { v, type Infer } from "convex/values";
import {
  defaults,
  factorKinds,
  policy,
  policyError,
  tokens,
  calculateGpa,
  zipMatch,
  type Grade,
} from "./programPolicy.ts";
export const stages = [
  "Onboarding",
  "Onboarding complete",
  "Application started",
  "Application in progress",
  "Submitted",
] as const;
export const steps = [
  "Program questions",
  "Coursework",
  "Supporting documents",
  "Review and sign",
] as const;
// Keep the legacy literals readable in stored progress records. New transitions use the current status set.
export const applicationStatus = v.union(
  v.literal("Draft"),
  v.literal("Submitted"),
  v.literal("Needs information"),
  v.literal("In review"),
  v.literal("Reviewed"),
  v.literal("Waitlisted"),
  v.literal("Rejected"),
  v.literal("Accepted"),
  v.literal("Seat confirmed"),
  v.literal("Session attended"),
  v.literal("Offer declined"),
);
export type StoredStatus = Infer<typeof applicationStatus>;
export function reviewStatus(status: StoredStatus) {
  switch (status) {
    case "Needs information":
    case "Reviewed":
      return "In review";
    case "Seat confirmed":
    case "Session attended":
      return "Accepted";
    default:
      return status;
  }
}
export type ReviewStatus = ReturnType<typeof reviewStatus>;
export function statusLabel(raw: Applicant["status"] | StoredStatus) {
  if (raw === "Prospect" || raw === "Ready to apply") return raw;
  const status = reviewStatus(raw);
  if (status === "Accepted") return "Admitted";
  if (status === "Rejected") return "Not admitted";
  return status;
}
export const criterion = v.object({
  sourceKey: v.optional(v.string()),
  title: v.string(),
  proof: v.string(),
  maximum: v.number(),
  mode: v.union(v.literal("add"), v.literal("chooseOne"), v.literal("range")),
  policy: v.optional(policy),
  bands: v.array(
    v.object({
      label: v.string(),
      points: v.number(),
      low: v.optional(v.number()),
      high: v.optional(v.number()),
      excludeLow: v.optional(v.boolean()),
      aliases: v.optional(v.string()),
      evidence: v.optional(v.string()),
    }),
  ),
});
export type Criterion = Infer<typeof criterion>;
export type Enrollment = {
  progressId: import("./_generated/dataModel").Id<"applicationProgress">;
  revision: number;
  confirmed: boolean;
};
export type Applicant = {
  outstandingNotes?: number;
  recordAccess?: "shared" | "limited" | "signed";
  enrollment?: Enrollment;
  attendedOn?: string | null;
  continuaId?: string;
  packetId?: import("./_generated/dataModel").Id<"applicationProgress">;
  id: string;
  name: string;
  programId: string | null;
  cohort: string | null;
  stage: number;
  detail: string;
  status: "Prospect" | "Ready to apply" | ReviewStatus;
  submittedAt: number | null;
  score: { documented: number; projected: number; maximum: number } | null;
  reason: string;
};
export function ruleError(rows: Criterion[]) {
  if (!rows.length || rows.length > 40)
    return "Include between 1 and 40 criteria.";
  const titles = new Set<string>();
  for (const r of rows) {
    const name = r.title.trim().toLowerCase();
    if (!name || name.length > 110 || titles.has(name))
      return "Use a different name for every criterion.";
    titles.add(name);
    if (!r.proof.trim() || r.proof.length > 600)
      return "Describe the evidence needed for every criterion.";
    if (!Number.isFinite(r.maximum) || r.maximum <= 0 || r.maximum > 1000)
      return "Each maximum must be above 0 and at most 1,000.";
    if (!r.bands.length || r.bands.length > 40)
      return "Add between 1 and 40 scoring options per criterion.";
    const error = policyError(r.policy);
    if (error) return r.title + " · " + error;
    if (
      (r.policy?.kind === "gpa" || r.policy?.kind === "exam") &&
      r.mode !== "range"
    )
      return "Use numeric ranges for GPAs and exams.";
    if (r.policy?.kind === "zip" && r.bands.length !== 1)
      return "Use a single option for a ZIP match.";
    const names = new Set<string>();
    for (const band of r.bands) {
      const label = band.label.trim().toLowerCase();
      if (!label || label.length > 180 || names.has(label))
        return "Name each scoring option once per criterion.";
      names.add(label);
      if (
        (band.evidence?.length ?? 0) > 500 ||
        (band.aliases?.length ?? 0) > 800
      )
        return "Shorten the option evidence or equivalents.";
      if (
        r.mode === "range" &&
        (r.policy || band.low !== undefined || band.high !== undefined)
      ) {
        const ceiling =
          r.policy?.kind === "gpa" ? 4 : r.policy?.kind === "exam" ? 100 : 1e7;
        if (
          band.low === undefined ||
          !Number.isFinite(band.low) ||
          band.low < 0 ||
          band.low > ceiling ||
          (band.high !== undefined &&
            (!Number.isFinite(band.high) ||
              band.high < band.low ||
              band.high > ceiling ||
              (band.excludeLow && band.high === band.low)))
        )
          return "Check the numeric bounds for " + r.title + ".";
      }
      if (
        !Number.isFinite(band.points) ||
        band.points < 0 ||
        band.points > r.maximum
      )
        return "Option points must be between zero and the criterion maximum.";
    }
  }
  return "";
}
export function simulate(row: Criterion, indices: number[]) {
  const scores = [...new Set(indices)].map((i) => row.bands[i]?.points ?? 0);
  return Math.min(
    row.maximum,
    row.mode === "add"
      ? scores.reduce((a, b) => a + b, 0)
      : Math.max(0, ...scores),
  );
}

export function guideCriteria(
  entries: readonly {
    key?: string;
    title: string;
    value: {
      kind: string;
      proof?: string;
      max?: number;
      calculation?: string;
      bands?: {
        label: string;
        points: number;
        low?: number;
        high?: number;
        excludeLow?: boolean;
      }[];
    };
  }[],
): Criterion[] {
  return entries.flatMap(({ key, title, value: v }) => {
    if (
      v.kind !== "factor" ||
      !v.bands ||
      v.max === undefined ||
      !v.proof ||
      !(
        v.calculation === "add" ||
        v.calculation === "range" ||
        v.calculation === "chooseOne"
      )
    )
      return [];
    return [
      {
        ...(key ? { sourceKey: key } : {}),
        title,
        proof: v.proof,
        maximum: v.max,
        mode: v.calculation,
        policy: defaults(
          factorKinds[key ?? ""] ?? "document",
          key === "points-science",
        ),
        bands: v.bands.map(({ label, points, low, high, excludeLow }) => ({
          label,
          points,
          ...(low != null ? { low } : {}),
          ...(high != null ? { high } : {}),
          ...(excludeLow ? { excludeLow } : {}),
        })),
      },
    ];
  });
}

// Draft calculations require resolved course codes and verified evidence.
// A gap or overlapping worksheet bands stays unresolved.
export function evaluate(
  row: Criterion,
  facts: {
    grades?: Grade[];
    residentialZip?: string;
    examAttempts?: number[];
    measurement?: number;
    completedCourses?: string[];
    awards?: {
      name: string;
      field: string;
      posted: boolean;
      accreditationVerified: boolean;
    }[];
    letter?: {
      issuer: string;
      language: string;
      contact: boolean;
      letterhead: boolean;
      healthcareFluent: boolean;
    };
  },
) {
  if (ruleError([row])) return null;
  const p = row.policy;
  const matches = (value: string, list: string) =>
    tokens(list).includes(value.trim().replace(/\s+/g, " ").toUpperCase());
  const options = (names: string[]) => {
    const indices: number[] = [];
    for (const name of names) {
      const hit = row.bands.flatMap((b, i) =>
        matches(name, b.label + "," + (b.aliases ?? "")) ? [i] : [],
      );
      if (hit.length > 1) return null;
      indices.push(...hit);
    }
    return simulate(row, indices);
  };
  let value = facts.measurement;
  if (p?.kind === "zip") {
    const ok = zipMatch(p, facts.residentialZip ?? "");
    return ok === null ? null : ok ? row.bands[0].points : 0;
  }
  if (p?.kind === "courses")
    return facts.completedCourses ? options(facts.completedCourses) : null;
  if (p?.kind === "degree")
    return facts.awards
      ? options(
          facts.awards
            .filter(
              (a) =>
                matches(a.field, p.fields) &&
                (!p.posted || a.posted) &&
                (!p.accreditation.trim() || a.accreditationVerified),
            )
            .map((a) => a.name),
        )
      : null;
  if (p?.kind === "language") {
    const l = facts.letter;
    if (!l || row.bands.length !== 1) return null;
    return l.healthcareFluent &&
      matches(l.issuer, p.issuers) &&
      matches(l.language, p.languages) &&
      (!p.contact || l.contact) &&
      (!p.letterhead || l.letterhead)
      ? row.bands[0].points
      : 0;
  }
  if (p?.kind === "gpa") value = calculateGpa(p, facts.grades ?? [])?.value;
  if (p?.kind === "exam") {
    const a = facts.examAttempts;
    if (!a?.length || a.some((n) => !Number.isFinite(n) || n < 0 || n > 100))
      return null;
    value =
      p.attempt === "firstPassing"
        ? a.find((n) => n >= p.minimum)
        : p.attempt === "highest"
          ? Math.max(...a)
          : a.at(-1);
    if (value === undefined || value < p.minimum) return 0;
  }
  if (row.mode !== "range" || value === undefined || !Number.isFinite(value))
    return null;
  const n = value;
  const hit = row.bands.filter(
    (b) =>
      b.low !== undefined &&
      (b.excludeLow ? n > b.low : n >= b.low) &&
      (b.high === undefined || n <= b.high),
  );
  return hit.length === 1 ? hit[0].points : null;
}
