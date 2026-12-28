import { calculation } from "./calculation.ts";
import { defineTable } from "convex/server";
import { v, type Infer } from "convex/values";
import { entryValue } from "../program-review/programCatalog.ts";

const text = v.string(),
  texts = v.array(text);
export const gradeScale = v.array(
  v.object({ grade: text, points: v.number() }),
);
const guidance = v.object({
  shortName: text,
  calculation: v.optional(calculation),
  scoring: v.optional(
    v.object({
      revision: text,
      scienceKeys: texts,
      quarterRatio: v.number(),
      gradeScale,
      partialScience: v.boolean(),
      teasMonths: v.number(),
      teasAttempt: v.union(
        v.literal("firstPassing"),
        v.literal("first"),
        v.literal("highest"),
        v.literal("latest"),
      ),
      remediationReview: v.boolean(),
      volunteerAggregate: v.union(v.literal("review"), v.literal("largest")),
    }),
  ),
  numberingUrl: v.optional(text),
  courseMappings: v.optional(
    v.array(
      v.object({
        requirement: text,
        code: text,
        estimateCampus: v.optional(text),
        renamed: v.optional(text),
        supplement: v.optional(text),
      }),
    ),
  ),
  defaultSender: text,
  subjects: v.array(
    v.object({
      title: text,
      descriptor: text,
      note: text,
      requirement: v.optional(text),
      description: v.optional(text),
      excludes: v.optional(texts),
      supplemental: v.optional(v.boolean()),
      listings: v.optional(
        v.array(v.object({ campus: text, code: text, title: text })),
      ),
    }),
  ),
  notes: v.array(
    v.object({
      category: text,
      title: text,
      text,
      status: v.union(v.literal("pending"), v.literal("confirmed")),
      // Only a published, confirmed rule can grant external course credit.
      completion: v.optional(
        v.object({ provider: text, course: text, aliases: v.optional(texts) }),
      ),
      match: v.optional(
        v.object({
          campus: text,
          code: text,
          title: text,
          target: text,
          requirement: text,
        }),
      ),
    }),
  ),
  ranking: v.object({ basis: text, exclude: texts }),
});
export type Guidance = Infer<typeof guidance>;
const entry = v.object({
  key: text,
  title: text,
  value: entryValue,
  issue: v.optional(text),
  evidence: v.array(v.object({ source: text, locator: text })),
});
const source = v.object({
  key: text,
  title: text,
  url: text,
  kind: v.union(v.literal("html"), v.literal("pdf")),
  state: v.union(
    v.literal("Captured"),
    v.literal("Context"),
    v.literal("Archived"),
  ),
  capturedAt: text,
});
export const guideFields = {
  slug: text,
  catalogVersion: text,
  guidance,
  sources: v.array(source),
  school: text,
  schoolCode: text,
  program: text,
  programCode: text,
  location: text,
  pathway: v.object({
    code: text,
    name: text,
    credential: text,
    zone: text,
    cohort: v.optional(text),
    entries: v.array(entry),
    gaps: texts,
    digest: text,
  }),
};
export const collegeFields = {
  college: text,
  subjects: v.array(
    v.object({
      descriptor: text,
      approvals: v.array(
        v.object({
          codes: texts,
          titles: texts,
          date: text,
          term: text,
          sequence: v.boolean(),
          hold: v.boolean(),
        }),
      ),
    }),
  ),
};
export const guideTables = {
  programGuides: defineTable({ ...guideFields, publishedAt: v.number() })
    .index("by_slug", ["slug"])
    .index("by_school_pathway", ["schoolCode", "pathway.code"]),
  guideCatalogs: defineTable({ version: text, ...collegeFields }).index(
    "by_version_college",
    ["version", "college"],
  ),
};
