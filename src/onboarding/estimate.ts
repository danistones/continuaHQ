import { evaluate, type SourceDoc } from "../../program-review/record.ts";
import { scoreBand, tally, type Path } from "../../program-review/model.ts";
import type { Catalog } from "../../program-review/transfer.ts";
import type { Reading } from "../../convex/readings.ts";
import { offerings, lbccId, generic } from "../../convex/intake.ts";

type Source = { label?: string; reading: Reading; confirmedAt?: number };
const options = offerings([lbccId])
  .find((p) => p.id === generic)!
  .questions.flatMap((q) => q.options);

export function estimate(
  path: Path,
  files: Source[],
  choices: string[],
  catalog?: Catalog,
) {
  const confirmed = files.filter((f) => f.confirmedAt);
  const docs = confirmed.flatMap((f) =>
    f.reading.record ? [f.reading.record as SourceDoc] : [],
  );
  if (new Set(docs.map((r) => r.kind)).size !== docs.length) return null;
  function evidence(id: string, kind = id) {
    if (!choices.includes(id)) return;
    const label = options.find((o) => o.id === id)?.proof;
    if (label)
      return confirmed
        .find((f) => f.label === label)
        ?.reading.clues.find((c) => c.kind === kind);
  }
  const results = evaluate(
    path,
    { docs, expected: ["teas"] },
    [],
    [],
    catalog,
  ).results;
  return results.flatMap(({ row, points, summary }) => {
    if (points !== null) return [{ title: row.title, points, summary }];
    // A student's confirmation can support a planning estimate. Issuer,
    // recency, address and eligibility determinations remain with admissions.
    const f = row.value;
    let credit: number | null = null;
    if (row.key === "points-degree" && evidence("certificate"))
      credit = tally(f, [3]);
    if (row.key === "points-veteran" && evidence("veteran"))
      credit = tally(f, [0]);
    if (row.key === "points-life" && evidence("foster")) credit = tally(f, [1]);
    if (row.key === "points-hours") {
      const hours = evidence("hours")?.hours;
      if (hours) credit = scoreBand(f, String(hours)).points;
    }
    return credit === null
      ? []
      : [
          {
            title: row.title,
            points: credit,
            summary: "Document matched · eligibility pending",
          },
        ];
  });
}
