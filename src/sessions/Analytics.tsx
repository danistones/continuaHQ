import { useState, useRef, useEffect } from "react";
import type {
  AttendanceReport,
  Counts,
  Period,
} from "../../convex/sessionAnalytics";
import { Button, EmptyState, Select, Skeleton, formatDay } from "../ui";
import "./analytics.css";

const stages = [
  ["began", "Started onboarding"],
  ["completed", "Completed onboarding"],
  ["started", "Started application"],
  ["submitted", "Applied"],
  ["accepted", "Accepted"],
  ["enrolled", "Enrolled"],
] as const;

const pct = (n: number, base: number) =>
  base ? Math.round((100 * n) / base) + "%" : "—";
const number = (n: number) => n.toLocaleString("en-US");
function Result({
  counts,
  stage,
}: {
  counts: Counts;
  stage: (typeof stages)[number][0];
}) {
  const n = counts[stage],
    total = counts.students;
  return (
    <td>
      <div>
        <strong>{number(n)}</strong> <span>{pct(n, total)}</span>
      </div>
      <div className="sa-track" aria-hidden="true">
        <div style={{ width: total ? (100 * n) / total + "%" : "0%" }} />
      </div>
    </td>
  );
}
type Scope = { days: Period; setDays: (days: Period) => void };
export function Analytics({
  report,
  days,
  setDays,
  retry,
}: Scope & { report?: AttendanceReport; retry?: () => void }) {
  const [basis, setBasis] = useState("all");
  const counts = basis === "since" ? report?.since : report?.all;
  const total = counts?.all.students ?? 0;
  return (
    <section className="sa" aria-label="Attendee analytics">
      <div className="sa-head">
        <h2>Attendee analytics</h2>
        <Select
          ariaLabel="Attendance period"
          value={String(days)}
          onValueChange={(v) => setDays(Number(v) as Period)}
          options={[
            { value: "0", label: "All time" },
            { value: "90", label: "Last 90 days" },
            { value: "30", label: "Last 30 days" },
          ]}
        />
      </div>
      {retry ? (
        <div className="sa-error" role="alert">
          Couldn’t load attendee analytics.{" "}
          <Button size="sm" variant="secondary" onClick={retry}>
            Retry
          </Button>
        </div>
      ) : !report || !counts ? (
        <div role="status" className="sa-loading">
          <Skeleton />
          <span className="sr-only">Loading attendee analytics</span>
        </div>
      ) : !total ? (
        <EmptyState
          icon="UserCheckBulk"
          title="No verified attendance"
          description={
            days
              ? "Try a longer period to see more sessions."
              : "Attendance will appear here once a student verifies their details."
          }
        />
      ) : (
        <>
          <div className="sa-summary">
            <div className="sa-total">
              <span>Unique attendees</span>
              <strong>{number(total)}</strong>
              <p>
                {number(report.attendances)}{" "}
                {report.attendances === 1 ? "visit" : "visits"} across{" "}
                {number(report.meetings.length)}{" "}
                {report.meetings.length === 1 ? "session" : "sessions"}
              </p>
            </div>
            <div className="sa-breakdown">
              <div className="sa-legend">
                <div>
                  <span>First-time</span>
                  <strong>
                    {number(counts.first.students)}{" "}
                    <small>{pct(counts.first.students, total)}</small>
                  </strong>
                </div>
                <div>
                  <span>Returning</span>
                  <strong>
                    {number(counts.returning.students)}{" "}
                    <small>{pct(counts.returning.students, total)}</small>
                  </strong>
                </div>
              </div>
              <div className="sa-split" aria-hidden="true">
                <div
                  style={{ width: (100 * counts.first.students) / total + "%" }}
                />
              </div>
              <p>
                Returning students attended at least two sessions, including
                earlier dates.
              </p>
            </div>
          </div>
          <div className="sa-head">
            <h3>Student progress</h3>
            <Select
              ariaLabel="Milestone timing"
              value={basis}
              onValueChange={setBasis}
              options={[
                { value: "all", label: "All progress" },
                { value: "since", label: "Since first visit" },
              ]}
            />
          </div>
          <p className="sa-note">
            {basis === "all"
              ? "Each student counts once per milestone, including progress before attendance."
              : "Each milestone counts independently when its date is known to follow the first visit. Earlier or undated starts are excluded."}{" "}
            Percentages use each column’s attendee count.
          </p>
          <table
            className="sa-table"
            aria-label="Student progress by attendance history"
          >
            <thead>
              <tr>
                <th scope="col">Milestone</th>
                <th scope="col">
                  All <span>({number(total)})</span>
                </th>
                <th scope="col">
                  First-time <span>({number(counts.first.students)})</span>
                </th>
                <th scope="col">
                  Returning <span>({number(counts.returning.students)})</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {stages.map(([stage, title]) => (
                <tr key={stage}>
                  <th scope="row">{title}</th>
                  <Result stage={stage} counts={counts.all} />
                  <Result stage={stage} counts={counts.first} />
                  <Result stage={stage} counts={counts.returning} />
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sa-note">
            Applied means submitted. Accepted counts admission offers, including
            declined offers. Enrollment requires college confirmation.
          </p>
          <details className="sa-sessions">
            <summary>
              Attendance by session <span>({report.meetings.length})</span>
            </summary>
            <p className="sa-note">
              Each visit is classified on the session date. A student can be a
              first-time attendee at one session and return at another.
            </p>
            <table
              className="sa-table"
              aria-label="First-time and returning visits on each date"
            >
              <thead>
                <tr>
                  <th scope="col">Session</th>
                  <th scope="col">Visits</th>
                  <th scope="col">First-time</th>
                  <th scope="col">Returning</th>
                </tr>
              </thead>
              <tbody>
                {report.meetings.map((meeting, i) => (
                  <tr key={i}>
                    <th scope="row">
                      {formatDay(meeting.date)}
                      {meeting.start &&
                        " · " +
                          new Date(
                            "2000-01-01T" + meeting.start + ":00Z",
                          ).toLocaleTimeString("en-US", {
                            timeZone: "UTC",
                            hour: "numeric",
                            minute: "2-digit",
                          }) +
                          " PT"}
                      <small>{meeting.title}</small>
                    </th>
                    <td>{number(meeting.first + meeting.returning)}</td>
                    <td>{number(meeting.first)}</td>
                    <td>{number(meeting.returning)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
      {!!report?.pending && (
        <p className="sa-note">
          {report.pending} unverified{" "}
          {report.pending === 1 ? "entry is" : "entries are"} excluded until
          linked to a student.
        </p>
      )}
    </section>
  );
}

export function AdminAnalytics({
  load,
  refresh,
}: {
  load: (days: Period) => Promise<AttendanceReport>;
  refresh: number;
}) {
  const [days, period] = useState<Period>(0);
  const [data, update] = useState<AttendanceReport>();
  const [error, fail] = useState(false),
    [retry, bump] = useState(0);
  const request = useRef(load);
  request.current = load;
  useEffect(() => {
    let active = true,
      loading = false;
    async function read() {
      if (loading) return;
      loading = true;
      try {
        const result = await request.current(days);
        if (active) {
          update(result);
          fail(false);
        }
      } catch {
        if (active) fail(true);
      } finally {
        loading = false;
      }
    }
    void read();
    const timer = window.setInterval(() => {
      if (!document.hidden) void read();
    }, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [days, refresh, retry]);
  return (
    <Analytics
      report={data}
      days={days}
      setDays={(d) => {
        if (d !== days) {
          update(undefined);
          fail(false);
          period(d);
        }
      }}
      retry={
        error
          ? () => {
              fail(false);
              bump((n) => n + 1);
            }
          : undefined
      }
    />
  );
}
