import { tally } from "../../program-review/model.ts";
import type {
  ComparisonResult,
  FactorResult,
} from "../../program-review/record.ts";
import { supplemental } from "../../convex/intake.ts";

// Map intake choices to the published worksheet. Point values and limits come
// from the live guide. Never infer hours, test results or grades from a checkbox.
const bands: Record<string, Record<string, string>> = {
  "points-life": {
    income: "Low income",
    foster: "Foster care",
    first: "First-generation student",
    disability: "Disability",
  },
  "points-veteran": {
    veteran: "Honorable discharge",
    dependent: "Eligible spouse or dependent",
    calvet: "Cal Vet approval",
  },
  "points-courses": Object.fromEntries(
    supplemental.map((name, i) => ["course-" + i, name]),
  ),
};
function selectedCredit(
  { row, countedBands }: FactorResult,
  choices: Set<string>,
) {
  const f = row.value;
  const lookup = bands[row.key];
  if (lookup) {
    const indexes = f.bands.flatMap((b, i) =>
      Array.from(choices).some((c) => lookup[c] === b.label) ? [i] : [],
    );
    return tally(f, [...(countedBands ?? []), ...indexes]);
  }
  if (row.key === "points-degree") {
    // The questionnaire doesn't specify the level. Only project a degree
    // when all the eligible degree levels have the same weight.
    const levels = f.bands.filter((b) => !/certification/i.test(b.label));
    const sameWeight = new Set(levels.map((b) => b.points)).size === 1;
    return tally(
      f,
      f.bands.flatMap((b, i) =>
        (
          /certification/i.test(b.label)
            ? choices.has("certificate")
            : sameWeight && choices.has("degree")
        )
          ? [i]
          : [],
      ),
    );
  }
  if (
    ["points-language", "points-repeat", "points-location"].includes(row.key) &&
    f.bands.length === 1 &&
    choices.has(row.key.slice("points-".length))
  )
    return tally(f, [0]);
  return 0;
}

// Projection is a separate planning view. Never mutate comparison results
// or credit an unverified choice to the student's saved record.
export function reviewEstimate(result: ComparisonResult, choices: string[]) {
  if (!result.possible) return null;
  const selected = new Set(choices);
  const rows = result.results.map((f) => {
    const documented = f.points ?? 0;
    const projected = Math.max(documented, selectedCredit(f, selected));
    return {
      key: f.row.key,
      title:
        f.row.value.gpaScope === "programRelevant"
          ? "Relevant coursework GPA"
          : f.row.title,
      documented,
      projected,
      summary: f.summary,
      scored: f.points !== null,
    };
  });
  const documented = rows.reduce((v, r) => v + r.documented, 0);
  const projected = rows.reduce((v, r) => v + r.projected, 0);
  return {
    rows,
    documented,
    projected,
    maximum: result.possible,
    coverage: projected ? Math.round((100 * documented) / projected) : null,
    needsHours:
      selected.has("hours") &&
      !rows.find((r) => r.key === "points-hours")?.scored,
  };
}
