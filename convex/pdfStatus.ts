import { v, type Infer } from "convex/values";
import { checks } from "./pdfHealth.ts";

export const failure = v.union(
  v.literal("probe"),
  ...checks.map((check) => v.literal(check)),
);
export const incident = v.object({
  since: v.number(),
  lastFailedAt: v.number(),
  count: v.number(),
  failed: v.array(failure),
  recoveredAt: v.optional(v.number()),
});
export const pdfStatusFields = {
  startedAt: v.number(),
  checkedAt: v.number(),
  lastPassedAt: v.optional(v.number()),
  incident: v.optional(incident),
};
export type PdfFailure = Infer<typeof failure>;
export type PdfSnapshot = {
  asOf: number;
  checkedAt?: number;
  lastPassedAt?: number;
  incident?: Infer<typeof incident>;
};
