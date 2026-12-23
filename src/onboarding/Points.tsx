import { estimate } from "./estimate";
import { useGuide } from "../../program-review/useGuide";
import { pilotSlug } from "../guideRoutes";
import { ofKind } from "../../program-review/model";

import { Badge } from "../ui";

export default function Points({
  files,
  choices,
}: {
  files: Parameters<typeof estimate>[1];
  choices: string[];
}) {
  const { guide, error } = useGuide(pilotSlug);
  if (!guide)
    return (
      <p className="setup-info">
        {error
          ? "Program scoring is unavailable. Your files are saved."
          : "Loading selection criteria…"}
      </p>
    );
  const { catalog } = guide,
    path = guide.program.paths[0];
  const maximum = ofKind(path, "selection")[0]?.value.maxPoints;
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
        {catalog.guidance?.shortName} · {path.name} estimate{" "}
        <Badge tone="accent">
          {sum}
          {maximum ? " / " + maximum : ""} pts
        </Badge>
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
        Based on details you confirmed. The college checks eligibility and
        decides the final score.
      </small>
    </details>
  );
}
