import { v } from "convex/values";

export const policyStatus = v.union(
  v.literal("draft"),
  v.literal("published"),
  v.literal("superseded"),
);

export const reviewStatus = v.union(
  v.literal("discovered"),
  v.literal("source_reviewed"),
  v.literal("needs_review"),
  v.literal("awaiting_confirmation"),
);

export const certificationStatus = v.union(
  v.literal("uncertified"),
  v.literal("institution_certified"),
);

export const selectionMethod = v.union(
  v.literal("points"),
  v.literal("lottery"),
  v.literal("first_come"),
  v.literal("multi_criteria"),
  v.literal("blend"),
);

export const requirementKind = v.union(
  v.literal("course"),
  v.literal("gpa"),
  v.literal("exam"),
  v.literal("attendance"),
  v.literal("document"),
  v.literal("other"),
);

export const infoKind = v.union(
  v.literal("cost"),
  v.literal("contact"),
  v.literal("form"),
  v.literal("faq"),
);

export const sourceKind = v.union(v.literal("web"), v.literal("document"), v.literal("table"));

export const sourceImportStatus = v.union(
  v.literal("registered"),
  v.literal("pending_review"),
  v.literal("accepted"),
  v.literal("rejected"),
);

export const cyclePublication = v.union(v.literal("draft"), v.literal("published"));

export const restrictionSeverity = v.union(
  v.literal("block"),
  v.literal("warn"),
  v.literal("manual"),
);

export type SelectionMethod =
  | "points"
  | "lottery"
  | "first_come"
  | "multi_criteria"
  | "blend";
