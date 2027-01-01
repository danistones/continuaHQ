import { GridPending } from "../auth/SessionPending";
import { compareSaved } from "./estimate";
import { reviewEstimate } from "./reviewEstimate";
import { usePlanGuide } from "../../program-review/useGuide";
import { Badge, Icon } from "../ui";
import { SourceInfo } from "./DocumentReading";

export default function Points({
  files,
  choices,
  program,
  slug,
  digest,
  cohort,
  track,
}: {
  program: string;
  slug: string;
  digest?: string;
  cohort?: string;
  track?: (id: string) => void;
  files: Parameters<typeof compareSaved>[1];
  choices: string[];
}) {
  const { guide, error } = usePlanGuide(program, slug, digest, cohort);
  if (!guide && !error)
    return <GridPending label="Loading selection criteria" />;
  if (!guide)
    return (
      <p className="setup-info" role="status">
        Program scoring is unavailable. Your files are saved.
      </p>
    );
  const { catalog } = guide,
    path = guide.program.paths[0];
  let result;
  try {
    result = compareSaved(path, files, choices, catalog, undefined, program);
  } catch {
    return (
      <p className="setup-info">
        We couldn’t reconcile these reports. Check your files before using the
        estimate.
      </p>
    );
  }
  if (!result)
    return (
      <p className="setup-info">
        Check your files for overlapping reports or conflicting course details
        before estimating points.
      </p>
    );
  const score = reviewEstimate(result, choices);
  if (!score)
    return (
      <p className="setup-info">
        The program’s scoring rules need confirmation. Your files are saved.
      </p>
    );
  const { documented, projected, maximum, coverage, rows, needsHours } = score;
  const extra = projected - documented;
  return (
    <section className="review-score" aria-label="Program points">
      <div className="score-heading">
        <h2>
          {result.shortName} · {path.name} estimate
          {path.cohort && " · " + path.cohort}
        </h2>
        <Badge tone="neutral">Provisional</Badge>
      </div>
      <div className="score-pair">
        <div>
          <h3>From documents</h3>
          <p>
            <strong>{documented}</strong> / {maximum} pts
          </p>
          <small>Grades, scores and other evidence.</small>
        </div>
        <div>
          <h3>With your selections</h3>
          <p>
            <strong>{projected}</strong> / {maximum} pts
          </p>
          <small>
            {extra
              ? "+" + extra + " pts if your selections qualify."
              : "No additional points projected."}
          </small>
        </div>
      </div>
      {coverage !== null ? (
        <div className="score-support">
          <Icon name="FileSearch" size={17} />
          <span>
            Documents support <strong>{coverage}%</strong> of projected points.
          </span>
          <SourceInfo
            label="How support is calculated"
            text={
              documented +
              " points from records divided by " +
              projected +
              " projected points, rounded to a whole percentage. This measures evidence coverage only."
            }
          />
        </div>
      ) : (
        <p className="score-support">No points can be estimated yet.</p>
      )}
      {needsHours && (
        <p className="score-exception">
          Volunteer points need a documented total that matches a scoring range.
        </p>
      )}
      {track && (
        <button
          type="button"
          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-fu-accent-text hover:underline cursor-pointer"
          onClick={() => track(program)}
          aria-label={"Track points for " + path.name}
        >
          Track points <Icon name="chevron-right" size={16} />
        </button>
      )}
      <details className="score-breakdown">
        <summary>Compare points by criterion</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Criterion</th>
              <th scope="col">Files</th>
              <th scope="col">Projected</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} data-changed={r.projected > r.documented}>
                <th scope="row">
                  {r.title}
                  {r.scored && (
                    <SourceInfo
                      label={r.title + " calculation"}
                      text={r.summary}
                    />
                  )}
                </th>
                <td>{r.scored ? r.documented : "—"}</td>
                <td>{r.scored || r.projected ? r.projected : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <small>
          Both use the same grades, TEAS scores and documented hours. Projected
          points assume your selections qualify and pending courses meet the
          grade minimum. Category limits apply. A dash means no estimate.
        </small>
      </details>
      <small>
        {result.shortName} determines eligibility and the final score.
      </small>
    </section>
  );
}
