// Reusable program data. A revision owns all the rows a student would see together.
// Validators only. No student or public client can insert a decision or release.
import { defineTable } from "convex/server";
import { v, type Infer } from "convex/values";
const choices = <T extends string>(...values: T[]) =>
  v.union(...values.map((t) => v.literal(t)));
const optionalText = v.optional(v.string());
// Admission cutoffs and ranking can use different coursework in the same cycle.
// Keys point to requirements in this revision, never to applicant records.
const gpaFields = {
  gpaScope: v.optional(
    choices("allCollege", "programRelevant", "lifeScience", "explicit"),
  ),
  gpaCourseKeys: v.optional(v.array(v.string())),
};
const selectionStep = v.object({
  method: choices(
    "points",
    "lottery",
    "screen",
    "gpaPools",
    "interview",
    "other",
  ),
  description: v.string(),
  minimumPoints: v.optional(v.number()),
  seatShare: v.optional(v.number()),
});
const courseOption = v.object({
  code: v.string(),
  title: v.string(),
  relation: choices("listed", "example", "recommended", "approvedAlternative"),
  minUnits: v.optional(v.number()),
});
const band = v.object({
  label: v.string(),
  points: v.number(),
  low: v.optional(v.number()),
  high: v.optional(v.number()),
  excludeLow: v.optional(v.boolean()),
  excludeHigh: v.optional(v.boolean()),
});
export const entryValue = v.union(
  v.object({
    kind: v.literal("course"),
    group: choices("prerequisite", "proficiency", "graduation"),
    rule: choices("all", "any", "area"),
    options: v.array(courseOption),
    area: optionalText,
    grade: optionalText,
    years: v.optional(v.number()),
    lab: choices("inPerson", "any", "none", "unknown"),
    due: choices("application", "admission", "graduation"),
    advice: v.string(),
    transfer: v.string(),
    restrictions: v.array(v.string()),
  }),
  v.object({
    kind: v.literal("selection"),
    method: choices(
      "points",
      "lottery",
      "hybrid",
      "gpaPools",
      "other",
      "unknown",
    ),
    stages: v.array(selectionStep),
    maxPoints: v.optional(v.number()),
    tieBreak: optionalText,
    drawRules: optionalText,
    summary: v.string(),
  }),
  v.object({
    kind: v.literal("factor"),
    ...gpaFields,
    precision: v.optional(choices("exact", "round", "truncate")),
    weighting: v.optional(choices("units", "equal")),
    minimumGrade: optionalText,
    awardScope: v.optional(choices("healthcare", "anyField")),
    max: v.number(),
    calculation: choices("range", "chooseOne", "add"),
    bands: v.array(band),
    proof: v.string(),
    guidance: v.string(),
    optional: v.boolean(),
    unit: v.optional(choices("GPA", "percent", "hours")),
    upperLimit: v.optional(v.number()),
  }),
  v.object({
    kind: v.literal("condition"),
    ...gpaFields,
    applicability: v.optional(
      choices("required", "conditional", "recommended"),
    ),
    due: choices("application", "admission", "afterOffer", "graduation"),
    category: choices(
      "gpa",
      "exam",
      "document",
      "attendance",
      "license",
      "other",
    ),
    minimum: v.optional(v.number()),
    scope: optionalText,
    guidance: v.string(),
  }),
  v.object({
    kind: v.literal("window"),
    opensOn: v.string(),
    closesOn: v.string(),
    opensAtLocal: optionalText,
    closesAtLocal: optionalText,
  }),
  v.object({
    kind: v.literal("session"),
    date: v.string(),
    starts: v.string(),
    ends: v.string(),
    location: v.string(),
    mode: choices("online", "inPerson", "hybrid"),
    registrationUrl: optionalText,
  }),
  v.object({
    kind: v.literal("detail"),
    category: choices("partner", "contact", "resource", "overview", "document"),
    text: v.string(),
    link: optionalText,
  }),
  v.object({
    kind: v.literal("cost"),
    currency: v.string(),
    min: v.number(),
    max: v.number(),
    note: v.string(),
  }),
  v.object({
    kind: v.literal("outcome"),
    period: v.string(),
    sample: v.number(),
    percent: v.number(),
  }),
);
export type EntryValue = Infer<typeof entryValue>;
const recordFields = {
  key: v.string(),
  title: v.string(),
  value: entryValue,
  issue: optionalText,
};
const evidence = v.array(
  v.object({ versionId: v.id("sourceVersions"), locator: v.string() }),
);
export const catalogTables = {
  programPathways: defineTable({
    programId: v.id("programs"),
    code: v.string(),
    name: v.string(),
    credential: v.string(),
  }).index("by_program_code", ["programId", "code"]),
  admissionCycles: defineTable({
    pathwayId: v.id("programPathways"),
    cohort: v.string(),
    timeZone: v.string(),
  }).index("by_pathway_cohort", ["pathwayId", "cohort"]),
  programSources: defineTable({
    programId: v.id("programs"),
    url: v.string(),
    title: v.string(),
    kind: choices("html", "pdf", "staff"),
    use: choices("candidate", "context", "archive"),
  }).index("by_program_url", ["programId", "url"]),
  sourceVersions: defineTable({
    sourceId: v.id("programSources"),
    capturedAt: v.number(),
    rawHash: v.string(),
    textHash: v.string(),
    artifact: v.optional(v.id("_storage")),
  })
    .index("by_source_hash", ["sourceId", "rawHash"])
    .index("by_capture", ["sourceId", "capturedAt"]),
  programRevisions: defineTable({
    pathwayId: v.id("programPathways"),
    cycleId: v.optional(v.id("admissionCycles")),
    digest: v.string(),
    capturedAt: v.number(),
    previousId: v.optional(v.id("programRevisions")),
    gaps: v.array(v.string()),
  })
    .index("by_pathway_digest", ["pathwayId", "digest"])
    .index("by_scope", ["pathwayId", "cycleId", "capturedAt"]),
  programEntries: defineTable({
    revisionId: v.id("programRevisions"),
    ...recordFields,
    evidence,
  }).index("by_revision_key", ["revisionId", "key"]),
  // Published articulations apply to a sending institution, catalog and requirement.
  // An individual student's exception must never become a general equivalency.
  courseArticulations: defineTable({
    entryId: v.id("programEntries"),
    fromInstitutionId: v.id("institutions"),
    fromCodes: v.array(v.string()),
    catalogYear: v.string(),
    validThrough: optionalText,
    decision: choices("equivalent", "notEquivalent", "review"),
    evidence,
  }).index("by_requirement_school", [
    "entryId",
    "fromInstitutionId",
    "catalogYear",
  ]),
  entryReviews: defineTable({
    entryId: v.id("programEntries"),
    reviewerId: v.id("users"),
    stage: choices("founder", "school"),
    decision: choices("confirm", "correct", "hold"),
    note: optionalText,
    reviewedAt: v.number(),
  }).index("by_entry_stage", ["entryId", "stage", "reviewedAt"]),
  programReleases: defineTable({
    revisionId: v.id("programRevisions"),
    cycleId: v.id("admissionCycles"),
    reviewIds: v.array(v.id("entryReviews")),
    publishedBy: v.id("users"),
    publishedAt: v.number(),
    supersedes: v.optional(v.id("programReleases")),
  })
    .index("by_cycle", ["cycleId", "publishedAt"])
    .index("by_revision", ["revisionId"]),
};
