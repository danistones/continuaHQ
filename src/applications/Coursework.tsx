import type { Packet } from "../../convex/applicationModel";
import { Badge, Icon } from "../ui";

export function Classes({ packet }: { packet: Packet }) {
  const { conditions, metrics } = packet;
  const checks = conditions.filter((c) => !c.course);
  const courses = conditions
    .filter((c) => c.course)
    .sort(
      (a, b) => Number(b.state === "blocked") - Number(a.state === "blocked"),
    );
  const needsAttention = checks.some((c) => c.state === "blocked");
  return (
    <>
      {!!metrics?.length && (
        <section
          className="apply-metrics"
          aria-label="Estimated points by criterion"
        >
          {metrics.map((m, i) => (
            <div key={i}>
              <span>{m.title}</span>
              <div>
                <b>{m.value}</b>
                {m.points !== null && (
                  <span>
                    {m.points} / {m.maximum} pts
                  </span>
                )}
              </div>
              {m.provisional && <small>Provisional</small>}
            </div>
          ))}
        </section>
      )}
      {checks.length > 0 && (
        <details
          open={needsAttention || !metrics?.length}
          className="apply-limits"
        >
          <summary>
            {needsAttention
              ? "Check GPA or test requirements"
              : metrics?.length
                ? "GPA and test minimums"
                : "Eligibility requirements"}
          </summary>
          {checks.map((r, i) => (
            <div className="apply-line" key={i}>
              <span>{r.title}</span>
              <span
                className={r.state === "blocked" ? "text-fu-negative-text" : ""}
              >
                {r.detail}
                {r.state === "blocked"
                  ? " · Action needed"
                  : r.state === "review" && !metrics
                    ? " · Pending"
                    : ""}
              </span>
            </div>
          ))}
        </details>
      )}
      {!!courses.length && (
        <section className="apply-courses" aria-label="Prerequisite matches">
          <b>Prerequisites</b>
          {courses.map((r, i) => {
            const course = r.course!;
            const blocked = r.state === "blocked";
            return (
              <details key={r.title + i}>
                <summary>
                  <div>
                    <b>{r.title}</b>
                    <span>{course.source || course.note}</span>
                    {blocked && course.source && <small>{course.note}</small>}
                  </div>
                  <Badge
                    tone={
                      blocked
                        ? "negative"
                        : course.matched
                          ? "positive"
                          : "warning"
                    }
                  >
                    {blocked
                      ? "Action needed"
                      : course.matched
                        ? "Matched"
                        : "Check course"}
                  </Badge>
                  <Icon name="chevron-right" size={16} />
                </summary>
                <p>{course.rule}</p>
                {course.source && !blocked && <p>{course.note}</p>}
              </details>
            );
          })}
          {courses.some((c) => c.course?.matched && c.state === "review") && (
            <p>
              Course matches are provisional. The college confirms transfer
              credit and labs.
            </p>
          )}
        </section>
      )}
    </>
  );
}
