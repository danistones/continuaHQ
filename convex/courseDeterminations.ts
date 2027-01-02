import { v, type Infer } from "convex/values";
import { defineTable } from "convex/server";
import type { QueryCtx } from "./_generated/server.js";
import type { Doc } from "./_generated/dataModel";
import type { ReviewData } from "./reviewModel.ts";

export const matchInput = v.object({
  index: v.number(),
  target: v.string(),
  action: v.union(
    v.literal("confirm"),
    v.literal("deny"),
    v.literal("withdraw"),
    v.literal("reuse"),
    v.literal("retire"),
  ),
  publish: v.boolean(),
  basis: v.optional(v.string()),
  expected: v.optional(v.id("courseEquivalencies")),
});
export type MatchInput = Infer<typeof matchInput>;
export const determination = v.object({
  index: v.number(),
  target: v.string(),
  title: v.string(),
  label: v.string(),
  action: matchInput.fields.action,
  publish: v.boolean(),
  reference: v.optional(v.id("courseEquivalencies")),
});
export type Determination = Infer<typeof determination>;
// A precedent carries no applicant ID, grades, document references or free text.
// Retirements are new entries, so an applied precedent remains auditable.
export const equivalencyTable = defineTable({
  programId: v.id("programs"),
  practice: v.boolean(),
  release: v.string(),
  identity: v.string(),
  target: v.string(),
  active: v.boolean(),
  member: v.id("programMemberships"),
  at: v.number(),
}).index("by_match", ["programId", "practice", "release", "identity"]);
export const canPublish = (role: string) =>
  ["program_administrator", "program_director", "program_co_director"].includes(
    role,
  );
export type MatchOption = { key: string; title: string };
export type MatchRow = {
  index: number;
  identity: string;
  saved?: {
    reference: NonNullable<MatchInput["expected"]>;
    target: string;
    at: number;
  };
  current?: Determination;
};
export type Matching = {
  release: string;
  practice: boolean;
  options: MatchOption[];
  rows: MatchRow[];
  canPublish: boolean;
};
const clean = (s: string) =>
  s.normalize("NFC").trim().replace(/\s+/g, " ").toUpperCase();
export function identity(
  c: ReviewData["courses"][number],
  collegeId: string | undefined,
) {
  if (
    !collegeId ||
    c.manual ||
    c.sources.length !== 1 ||
    c.sources[0].corrected ||
    c.value === null ||
    !c.units ||
    [c.school, c.code, c.title, collegeId].some(
      (x) =>
        !x?.trim() ||
        x === "—" ||
        x.length > 250 ||
        /^(unknown|other|unspecified)\b/i.test(x),
    )
  )
    return "";
  return JSON.stringify([
    collegeId,
    clean(c.school),
    clean(c.code),
    clean(c.title),
    c.units,
    c.quarter,
  ]);
}
export async function latestMatch(
  ctx: QueryCtx,
  programId: Doc<"programs">["_id"],
  practice: boolean,
  release: string,
  identity: string,
) {
  return ctx.db
    .query("courseEquivalencies")
    .withIndex("by_match", (q) =>
      q
        .eq("programId", programId)
        .eq("practice", practice)
        .eq("release", release)
        .eq("identity", identity),
    )
    .order("desc")
    .first();
}
export async function applied(
  ctx: QueryCtx,
  grant: Doc<"recordShares">,
  cohort: string,
  version: string,
  courses: ReviewData["courses"],
) {
  const events = ctx.db
    .query("applicantReviews")
    .withIndex("by_determination", (q) =>
      q
        .eq("share", grant._id)
        .eq("cohort", cohort)
        .eq("version", version)
        .gt("determination.index", -1),
    )
    .order("desc");
  const decisions = new Map<number, Determination>();
  for await (const { determination: d } of events) {
    if (!d || d.action === "retire" || decisions.has(d.index)) continue;
    decisions.set(d.index, d);
    const c = courses[d.index];
    if (!c || c.excludedByReview || d.action === "withdraw") continue;
    const matches = new Set(c.requirementKeys);
    if (d.action === "deny") matches.delete(d.target);
    else matches.add(d.target);
    c.requirementKeys = [...matches];
  }
  return decisions;
}
