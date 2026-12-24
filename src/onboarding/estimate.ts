import { checkedReports } from "./reports.ts";
import type { CaseNotes } from "../../program-review/caseNotes.ts";
import { evaluate } from "../../program-review/record.ts";
import { scoreBand, tally, type Path } from "../../program-review/model.ts";
import type { Catalog } from "../../program-review/transfer.ts";
import type { Reading } from "../../convex/readings.ts";
import { offerings, lbccId, generic } from "../../convex/intake.ts";

type Source = {
  requirement?: { key: string; program: string };
  label?: string;
  reading: Reading;
  confirmedAt?: number;
  uploadedAt?: number;
  externalCourses?: string[];
};
const options = offerings([lbccId])
  .find((p) => p.id === generic)!
  .questions.flatMap((q) => q.options);

export function compareSaved(
  path: Path,
  files: Source[],
  choices: string[],
  catalog?: Catalog,
  notes?: CaseNotes,
) {
  const confirmed = files.filter((f) => f.uploadedAt || f.confirmedAt);
  const docs = checkedReports(confirmed);
  if (!docs) return null;
  function evidence(id: string, kind = id) {
    if (!choices.includes(id)) return;
    const label = options.find((o) => o.id === id)?.proof;
    if (label)
      return confirmed
        .filter(
          (f) =>
            f.label === label ||
            (f.requirement?.program === generic && f.requirement.key === id),
        )
        .flatMap((f) => f.reading.clues)
        .find((c) => c.kind === kind);
  }
  const result = evaluate(
    path,
    {
      docs,
      expected: ["teas"],
      notes,
      externalCourses: confirmed.flatMap((f) => f.externalCourses ?? []),
    },
    [],
    [],
    catalog,
  );
  for (const factor of result.results) {
    const { row, points } = factor;
    // A separate certification can still qualify when the posted degree is outside scope.
    if (points !== null && !(row.key === "points-degree" && points === 0))
      continue;
    // A matched document can support a planning estimate. Issuer,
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
    if (credit !== null) {
      factor.points = credit;
      factor.summary = "Document matched · eligibility pending";
      factor.why =
        "Supporting evidence found. Admissions will verify eligibility.";
      factor.provisional = true;
      delete factor.question;
      if (points === null) result.scored++;
      result.subtotal = (result.subtotal ?? 0) + credit;
    }
  }
  return result;
}
export function estimate(...args: Parameters<typeof compareSaved>) {
  const result = compareSaved(...args);
  return result
    ? result.results.flatMap(({ row, points, summary }) =>
        points === null ? [] : [{ title: row.title, points, summary }],
      )
    : null;
}
