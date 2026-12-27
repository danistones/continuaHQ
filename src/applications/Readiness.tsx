import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { Button, Icon } from "../ui";
type Review = NonNullable<FunctionReturnType<typeof api.applications.review>>;

export function Readiness({
  data,
  step,
  go,
  busy,
  blocked,
  showPoints,
  togglePoints,
  changedFiles,
}: {
  data: Review;
  step: number;
  go: (step: number) => void;
  busy: boolean;
  blocked: boolean;
  showPoints: boolean;
  togglePoints: () => void;
  changedFiles: boolean;
}) {
  const { packet, readiness } = data;
  const { score, conditions } = packet;
  const courses = readiness.courseIndexes.map((i) => conditions[i]);
  const matched = courses.filter(
    (r) => r.course?.matched ?? r.state === "matched",
  ).length;
  const action = (courses.length ? courses : conditions).some(
    (r) => r.state === "blocked",
  );
  return (
    <>
      <section aria-label="Application readiness" className="apply-overview">
        <Button
          type="button"
          variant="ghost"
          className="apply-score"
          disabled={!score || !data.breakdown.length || busy}
          aria-expanded={showPoints}
          onClick={togglePoints}
          title="Point breakdown"
        >
          <span>{changedFiles ? "Saved estimate" : "Estimated points"}</span>
          <span>
            {score ? (
              <>
                <strong>{score.documented}</strong> / {score.maximum}
              </>
            ) : data.scoring ? (
              "Pending"
            ) : (
              "N/A"
            )}
            {score && <Icon name="chevron-right" size={14} />}
          </span>
        </Button>
        <div className="apply-checks">
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => go(3)}
            data-tone={blocked ? "negative" : "positive"}
          >
            <span>Documents</span>
            <b>{blocked ? "Check files" : "All attached"}</b>
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => go(2)}
            data-tone={
              action
                ? "negative"
                : matched === courses.length
                  ? "positive"
                  : "warning"
            }
          >
            <span>{courses.length ? "Prerequisites" : "Coursework"}</span>
            <b>
              {courses.length
                ? matched + " / " + courses.length + " matched"
                : action
                  ? "Check results"
                  : "View results"}
            </b>
          </Button>
        </div>
      </section>
      <nav className="apply-steps" aria-label="Application steps">
        {["Questions", "Coursework", "Documents", "Review"].map((label, i) => (
          <Button
            key={label}
            type="button"
            variant="ghost"
            size="sm"
            aria-current={step === i + 1 ? "step" : undefined}
            disabled={busy || (i === 3 && blocked)}
            title={
              i === 3 && blocked
                ? "Complete your documents before review"
                : undefined
            }
            onClick={() => go(i + 1)}
          >
            {label}
          </Button>
        ))}
      </nav>
    </>
  );
}

export function PointBreakdown({ data }: { data: Review }) {
  const {
    packet: { score },
    breakdown,
  } = data;
  if (!score) return null;
  return (
    <section className="apply-rubric" aria-label="Point breakdown">
      <b>Point breakdown</b>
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
    </section>
  );
}
