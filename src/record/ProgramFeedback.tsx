import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import "./programFeedback.css";

export type Feedback = FunctionReturnType<
  typeof api.applicantReview.mine
>[number];

export function ProgramFeedback({ entries }: { entries: Feedback[] }) {
  if (!entries.length) return null;
  return (
    <section className="program-feedback" aria-label="Program feedback">
      {entries.map((item) => (
        <article key={item.program}>
          <header>
            <div>
              <span>Program review</span>
              <h2>
                {[item.college, item.name, item.cohort]
                  .filter(Boolean)
                  .join(" · ")}
              </h2>
            </div>
            {item.points && (
              <div>
                <span>Estimated points</span>
                <strong>
                  {item.points.documented} / {item.points.maximum}
                </strong>
              </div>
            )}
          </header>
          <div className="pf-gpas">
            {item.gpas.map((g) => (
              <details key={g.scope}>
                <summary>
                  {g.scope === "science" ? "Science" : "Relevant coursework"}{" "}
                  GPA <b>{g.value?.toFixed(2) ?? "—"}</b>
                </summary>
                {g.courses.map((c, i) => (
                  <p key={i}>
                    {c.code} · {c.term}
                    {!c.counted ? " · Not counted" : ""}
                  </p>
                ))}
                {!g.courses.length && <p>No courses selected</p>}
              </details>
            ))}
          </div>
          {item.courseDecisions?.map((d, i) => (
            <div key={"course-" + i} className="pf-file">
              <strong>{d.course}</strong>
              <span>
                {d.confirmed ? "Equivalent to" : "Not equivalent to"}{" "}
                {d.requirement}
              </span>
            </div>
          ))}
          {item.documents.map((d, i) => (
            <div className="pf-file" key={i}>
              <strong>{d.name}</strong>
              <span>
                {d.decision === "approve" ? "Pre-approved" : "Pre-declined"}
              </span>
              {d.feedback && <p>{d.feedback}</p>}
            </div>
          ))}
          <small>
            Preliminary review for this program. Your original files and signed
            applications stay unchanged.
          </small>
        </article>
      ))}
    </section>
  );
}
export function StudentFeedback() {
  const entries = useQuery(api.applicantReview.mine, {});
  return entries ? (
    <ProgramFeedback
      entries={entries.filter((e) => e.reviewedAt !== undefined)}
    />
  ) : null;
}

export function useReviewedProgram(program: string, cohort?: string) {
  const rows = useQuery(api.applicantReview.mine, {});
  return rows?.find(
    (r) => r.program === program && r.cohort === (cohort ?? ""),
  );
}
