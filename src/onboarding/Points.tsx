import { estimate } from "./estimate";
import { catalog } from "../../program-review/catalogData";
import { dossier } from "../../program-review/content";

import { Badge } from "../ui";
const path = dossier.program.paths[0];

export default function Points({
  files,
  choices,
}: {
  files: Parameters<typeof estimate>[1];
  choices: string[];
}) {
  let factors;
  try {
    factors = estimate(path, files, choices, catalog);
  } catch {
    return (
      <p className="setup-info">
        We couldn’t reconcile these reports. Check your files before using the
        estimate.
      </p>
    );
  }
  if (!factors)
    return (
      <p className="setup-info">
        Multiple reports cover the same institution or district. Check for
        duplicates before estimating points.
      </p>
    );
  if (!factors.length)
    return (
      <p className="setup-info">
        No points estimated yet. Supporting letters and eligibility need review.
      </p>
    );
  const sum = factors.reduce((s, f) => s + (f.points ?? 0), 0);
  return (
    <details className="intake-points">
      <summary>
        LBCC · Generic ADN estimate <Badge tone="accent">{sum} / 100 pts</Badge>
      </summary>
      {factors.map((f) => (
        <div key={f.title} className="intake-factor">
          <span>
            {f.title}
            <small>{f.summary}</small>
          </span>
          <strong>+{f.points}</strong>
        </div>
      ))}
      <small>
        Based on details you confirmed. LBCC checks eligibility and decides the
        final score.
      </small>
    </details>
  );
}
