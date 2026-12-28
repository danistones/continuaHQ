import {
  currentYearSession,
  requiresInPersonSession,
} from "../../convex/programPolicy";
import { ruleSummary, optionLabel, reviewNote } from "./ruleSummary";
import type { Snapshot } from "../../convex/cohorts";
export function SavedRules({
  snapshot,
  title,
}: {
  snapshot: Snapshot;
  title: string;
}) {
  const flags = snapshot.criteria.filter((r) => reviewNote(r));
  return (
    <details>
      <summary>
        {title}
        <span className="pc-rule-counts">
          <span> · </span>
          {snapshot.requirements.length} requirements ·{" "}
          {snapshot.criteria.reduce((sum, r) => sum + r.maximum, 0)} possible
          points
        </span>
      </summary>
      {!!flags.length && (
        <p className="pc-warning">
          Manual review ·{" "}
          {flags.map((r) => r.title + " (" + reviewNote(r) + ")").join(" · ")}
        </p>
      )}
      {snapshot.gradeScale && (
        <p className="pc-saved-grades">
          <strong>Grading scale</strong>{" "}
          {snapshot.gradeScale.map((g) => g.grade + " " + g.points).join(" · ")}
        </p>
      )}
      <div className="pc-grid">
        <div>
          <h3>Eligibility</h3>
          {snapshot.requirements.map((r) => (
            <p key={r.title}>
              <strong>{r.title}</strong>{" "}
              {r.minimum !== undefined ? " ≥ " + r.minimum : ""}{" "}
              {[
                r.courses,
                r.grade ? "Grade " + r.grade + " or higher" : "",
                r.years ? r.years + " years" : "",
                requiresInPersonSession(r) ? "In-person attendance only" : "",
                r.inPersonLab ? "In-person lab" : "",
                r.kind === "attendance" &&
                r.due === "application" &&
                currentYearSession(r)
                  ? "Application year only"
                  : "",
                r.conditional ? "Conditional" : "Required",
                r.due === "application"
                  ? "Before submission"
                  : "After acceptance",
                r.evidence,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ))}
        </div>
        <div>
          <h3>Scoring</h3>
          {snapshot.criteria.map((r) => (
            <p key={r.title}>
              <strong>
                {r.title} · {r.maximum} pts
              </strong>{" "}
              {r.proof} {ruleSummary(r)}
              <br />
              {r.bands.map((b) => optionLabel(r, b)).join(" · ")}
            </p>
          ))}
        </div>
      </div>
    </details>
  );
}
