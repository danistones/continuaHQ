import { tally, factorTitle } from "../../program-review/model.ts";
import type {
  ComparisonResult,
  FactorResult,
} from "../../program-review/record.ts";
import type { Calculation } from "../../convex/calculation.ts";

// Bind saved IDs to this release only. Never infer numeric hours or grades.
function selectedCredit(
  { row, countedBands }: FactorResult,
  choices: Set<string>,
  calculation: Calculation,
) {
  const f = row.value;
  const selected = calculation.groups
    .flatMap((g) => g.options)
    .filter((o) => o.factor === row.key && choices.has(o.id));
  const degreeBands = calculation.awards
    .filter((a) => a.level !== "certificate")
    .map((a) => a.band);
  const levels = f.bands.filter((b) => degreeBands.includes(b.label));
  const uniform = new Set(levels.map((b) => b.points)).size === 1;
  const indices = f.bands.flatMap((b, i) =>
    selected.some((o) => {
      switch (o.projection) {
        case "band":
          return o.band === b.label;
        case "degree":
          return uniform && degreeBands.includes(b.label);
        case "single":
          return f.bands.length === 1;
        default:
          return false;
      }
    })
      ? [i]
      : [],
  );
  return {
    points: indices.length
      ? tally(f, [...(countedBands ?? []), ...indices])
      : 0,
    labels: selected.map((o) => o.label),
  };
}

// Projection is a separate planning view. Never mutate comparison results
// or credit an unverified choice to the student's saved record.
export function reviewEstimate(result: ComparisonResult, choices: string[]) {
  if (!result.possible) return null;
  const selected = new Set(choices);
  const rows = result.results.map((f) => {
    const documented = f.points ?? 0;
    const credit = selectedCredit(f, selected, result.calculation);
    const projected = Math.max(documented, credit.points);
    return {
      key: f.row.key,
      labels: credit.labels,
      title: factorTitle(f.row),
      documented,
      projected,
      summary: f.summary,
      scored: f.points !== null,
    };
  });
  const documented = result.subtotal ?? 0;
  const projected = rows.reduce((v, r) => v + r.projected, 0);
  return {
    rows,
    documented,
    projected,
    maximum: result.possible,
    coverage: projected ? Math.round((100 * documented) / projected) : null,
    needsHours: result.calculation.groups
      .flatMap((g) => g.options)
      .some(
        (o) =>
          o.credit === "hours" &&
          selected.has(o.id) &&
          !rows.find((r) => r.key === o.factor)?.scored,
      ),
  };
}
