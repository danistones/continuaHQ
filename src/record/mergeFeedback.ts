import type { Feedback } from "./ProgramFeedback";
import type { reviewEstimate } from "../onboarding/reviewEstimate";

// Reconcile by criterion key. Never apply an estimate from another rule release.
export function mergeFeedback(
  base: ReturnType<typeof reviewEstimate>,
  review: Feedback | undefined,
  digest: string | undefined,
) {
  if (!base || !review || !digest || review.digest !== digest) return base;
  const points = review.points;
  if (!points || points.maximum !== base.maximum) return null;
  const byKey = new Map(points.rows.map((r) => [r.key, r]));
  if (
    base.rows.length !== byKey.size ||
    base.rows.some((row) => !byKey.has(row.key))
  )
    return null;
  return {
    ...base,
    ...points,
    coverage: points.projected
      ? Math.round((100 * points.documented) / points.projected)
      : null,
    rows: base.rows.map((row) => ({ ...row, ...byKey.get(row.key)! })),
  };
}

import type { ComparisonResult } from "../../program-review/record";
export function mergeComparison(
  result: ComparisonResult,
  review: Feedback | undefined,
  digest?: string,
) {
  if (!review || !digest || review.digest !== digest) return result;
  const points = review.points;
  if (!points || points.maximum !== result.possible) return null;
  const rows = new Map(points.rows.map((r) => [r.key, r]));
  if (
    result.results.length !== rows.size ||
    result.results.some((r) => !rows.has(r.row.key))
  )
    return null;
  const results = result.results.map((f) => {
    const r = rows.get(f.row.key)!;
    if (
      f.summary === r.summary &&
      f.points === (r.scored ? r.documented : null)
    )
      return f;
    return {
      ...f,
      summary: r.summary,
      points: r.scored ? r.documented : null,
      band: r.band ?? undefined,
      why: r.why,
      provisional: true,
      numericValue: undefined,
      trace: [],
      formula: undefined,
      question: undefined,
      countedBands: undefined,
    };
  });
  const science = review.gpas.find((g) => g.scope === "science");
  const graded = science?.courses.filter((c) => c.counted).length ?? 0;
  return {
    ...result,
    results,
    subtotal: points.documented,
    scored: results.filter((r) => r.points !== null).length,
    graded,
    scienceReady: result.scienceReady && graded === result.scienceCount,
    scienceGPA:
      science?.value == null
        ? null
        : {
            value: science.value,
            units: science.units,
            points: science.qualityPoints,
          },
  };
}
