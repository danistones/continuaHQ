import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { Packet } from "../../convex/applicationModel";
import { Button, Icon } from "../ui";
type Review = NonNullable<FunctionReturnType<typeof api.applications.review>>;

function academicStatus(rows: Packet["conditions"]) {
  const matched = rows.filter((r) => r.state === "matched").length;
  const blocked = rows.filter((r) => r.state === "blocked").length;
  const pending = rows.length - matched - blocked;
  return {
    tone: matched === rows.length ? "positive" : "neutral",
    value: (
      <>
        <span>
          {matched}/{rows.length} matched
        </span>
        {blocked > 0 && (
          <span className="text-fu-negative-text">
            {" "}
            · {blocked} {blocked === 1 ? "needs" : "need"} attention
          </span>
        )}
        {pending > 0 && (
          <span className="text-fu-warning-text">
            {" "}
            · {pending} for college review
          </span>
        )}
      </>
    ),
  };
}

export function Readiness({
  data,
  step,
  go,
  busy,
  changedFiles,
}: {
  data: Review;
  step: number;
  go: (step: number) => void;
  busy: boolean;
  changedFiles: boolean;
}) {
  const { packet, readiness, breakdown } = data;
  const { conditions, score } = packet;
  const courses = conditions.filter((_, i) =>
    readiness.courseIndexes.includes(i),
  );
  const other = conditions.filter(
    (_, i) => !readiness.courseIndexes.includes(i),
  );
  const documentIssues = readiness.documentIssues.length;
  const rows = [
    {
      label: "Required documents",
      step: 3,
      tone: changedFiles ? "warning" : documentIssues ? "negative" : "positive",
      value: changedFiles
        ? "Recheck on save"
        : documentIssues
          ? "Action needed"
          : "All attached",
    },
    ...(courses.length
      ? [{ label: "Prerequisites", step: 2, ...academicStatus(courses) }]
      : []),
    ...(other.length
      ? [{ label: "GPA & tests", step: 2, ...academicStatus(other) }]
      : []),
  ];
  return (
    <>
      <section aria-label="Application readiness" className="apply-readiness">
        <div className="apply-overview">
          <div className="apply-score">
            <span>Estimated points</span>
            {score ? (
              <>
                <div>
                  <strong>{score.documented}</strong> / {score.maximum}
                </div>
                <span>From saved files</span>
                {score.projected !== score.documented && (
                  <div>Projected · {score.projected}</div>
                )}
              </>
            ) : (
              <b>{data.scoring ? "Check documents" : "No points rubric"}</b>
            )}
          </div>
          <div className="apply-checks">
            {rows.map((row) => (
              <Button
                type="button"
                variant="ghost"
                key={row.label}
                disabled={busy}
                onClick={() => go(row.step)}
                data-tone={row.tone}
                trailing={<Icon name="chevron-right" size={16} />}
              >
                <b>{row.label}</b>
                <span>{row.value}</span>
              </Button>
            ))}
          </div>
        </div>
        {score && breakdown.length > 0 && (
          <details className="apply-rubric">
            <summary>Point breakdown</summary>
            <table>
              <thead>
                <tr>
                  <th>Criterion</th>
                  <th>Files</th>
                  <th>Projected</th>
                </tr>
              </thead>
              <tbody>
                {breakdown.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{r.title}</th>
                    <td>{r.scored ? r.documented : "—"}</td>
                    <td>{r.scored || r.projected ? r.projected : "—"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td>{score.documented}</td>
                  <td>{score.projected}</td>
                </tr>
              </tfoot>
            </table>
            <p>
              A dash means the files don’t support an estimate yet. Projections
              include your selections. The program confirms final points.
            </p>
          </details>
        )}
        {changedFiles && (
          <p className="apply-note">
            Save or switch steps to recalculate with your file changes.
          </p>
        )}
      </section>
      <nav className="apply-steps" aria-label="Application steps">
        {["Questions", "Coursework", "Documents", "Review"].map((label, i) => (
          <Button
            key={label}
            type="button"
            variant="ghost"
            size="sm"
            aria-current={step === i + 1 ? "step" : undefined}
            disabled={busy}
            onClick={() => go(i + 1)}
          >
            {label}
          </Button>
        ))}
      </nav>
    </>
  );
}
