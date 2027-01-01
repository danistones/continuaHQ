import { GridPending } from "../auth/SessionPending";
import type { FunctionReturnType } from "convex/server";
import type { api, internal } from "../../convex/_generated/api";
import { EmptyState, formatDay } from "../ui";
import "./conversion.css";

type Counts = FunctionReturnType<typeof internal.infoSessions.conversion>;
type Reports = FunctionReturnType<typeof api.infoSessions.directorConversions>;
export function Conversion({ counts }: { counts: Counts }) {
  const stages = [
    ["Attended", counts.attendees],
    ["Started application", counts.started],
    ["Submitted application", counts.submitted],
    ["Received offers", counts.offered],
  ] as const;
  return (
    <dl className="sc-metrics" aria-label="Session conversion">
      {stages.map(([label, n], index) => {
        const percent = counts.attendees
          ? Math.round((n * 100) / counts.attendees)
          : 0;
        return (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {n}
              {index > 0 && <span>{percent}%</span>}
            </dd>
            <div className="sc-track" aria-hidden="true">
              <div style={{ width: percent + "%" }} />
            </div>
          </div>
        );
      })}
    </dl>
  );
}
export function SessionOutcomes({ rows }: { rows?: Reports }) {
  if (!rows) return <GridPending label="Loading outcomes" />;
  if (!rows.length)
    return (
      <EmptyState
        title="No attendance yet"
        icon="UserCheckBulk"
        description="Session outcomes will appear when students attend for this pathway."
      />
    );
  return (
    <div className="sc-list">
      {rows.map((r, i) => (
        <section className="sw-panel sc-panel" key={i}>
          <h2>{r.title}</h2>
          <p>
            {formatDay(r.date)} ·{" "}
            {new Date("2000-01-01T" + r.start + ":00Z").toLocaleTimeString(
              "en-US",
              { hour: "numeric", minute: "2-digit", timeZone: "UTC" },
            )}{" "}
            PT · {r.mode}
          </p>
          <Conversion counts={r.counts} />
        </section>
      ))}
    </div>
  );
}
