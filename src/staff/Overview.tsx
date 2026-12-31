import { useEffect, useRef, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { internal } from "../../convex/_generated/api";
import {
  Badge,
  Button,
  Dialog,
  Icon,
  Input,
  SearchField,
  SegmentedControl,
  Select,
  Skeleton,
  type IconName,
} from "../ui";
import { RequestTable } from "../ingot/spendix/RequestTable";
import type { Board } from "./model";
import type { DirectoryProps } from "./StaffDirectory";
import { names, stages } from "./attention";
import { OverviewAlerts } from "./OverviewAlerts";
import "./overview.css";

export type Report = FunctionReturnType<typeof internal.metrics.overview>;
type Usage = Report["usage"];
type Rate = Usage["rate"];
export type Reports = {
  load: (days: number) => Promise<Report>;
  save: (rate: Rate) => Promise<unknown>;
};
const usd = (n: number, unit = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: unit || (n > 0 && n < 0.01) ? 6 : 2,
  });
const percent = (n: number, of: number) =>
  of ? Math.round((100 * n) / of) + "%" : "—";
const amount = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 4 });
const averageTime = (row: Usage["total"]) =>
  row.measured ? (row.duration / row.measured / 1000).toFixed(1) + " s" : "—";
const estimate = (
  row: Pick<Usage["total"], "runs" | "priced" | "usd">,
  divisor = 1,
) =>
  row.priced && divisor
    ? usd(row.usd / divisor) + (row.priced < row.runs ? "*" : "")
    : "—";

function Stat({
  icon,
  label,
  value,
  detail,
}: {
  icon: IconName;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div>
      <span>
        {label}
        <Icon name={icon} size={18} />
      </span>
      <b>{value}</b>
      <small>{detail}</small>
    </div>
  );
}
export function OverviewLoading() {
  return (
    <div
      className="ov-stack"
      role="status"
      aria-label="Loading dashboard"
      aria-busy="true"
    >
      <div className="ov-tiles ap-stats skeleton" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
      <div className="ov-pair" aria-hidden="true">
        {[0, 1].map((i) => (
          <section key={i} className="sw-panel ov-loading">
            <Skeleton rows={4} />
          </section>
        ))}
      </div>
      <section className="sw-panel ov-loading" aria-hidden="true">
        <Skeleton rows={3} />
      </section>
    </div>
  );
}

function RateForm({
  rate,
  save,
  close,
}: {
  rate: Usage["rate"];
  save: Reports["save"];
  close: (refresh?: boolean) => void;
}) {
  const [unit, select] = useState<Rate["unit"]>(rate.unit);
  const [price, set] = useState(rate.usd.toString());
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const value = Number(price);
  return (
    <Dialog
      open
      title="Reducto pricing"
      className="sw-modal"
      description="Enter your effective USD rate. This recalculates all displayed periods and does not change your provider plan."
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
      footer={
        <>
          <Button variant="secondary" disabled={busy} onClick={() => close()}>
            Cancel
          </Button>
          <Button
            disabled={
              busy ||
              !price.trim() ||
              !Number.isFinite(value) ||
              value < 0 ||
              value > 10000
            }
            onClick={async () => {
              wait(true);
              try {
                await save({ unit, usd: value });
                close(true);
              } catch (e) {
                fail(
                  e instanceof ConvexError
                    ? String(e.data)
                    : "Couldn’t save pricing. Try again.",
                );
                wait(false);
              }
            }}
          >
            {busy ? "Saving…" : "Save rate"}
          </Button>
        </>
      }
    >
      <div className="pc-stack">
        <Select
          ariaLabel="Billing unit"
          disabled={busy}
          value={unit}
          options={[
            { label: "Per page", value: "page" },
            { label: "Per credit", value: "credit" },
          ]}
          onValueChange={(u) => {
            select(u as Rate["unit"]);
            set("");
          }}
        />
        <Input
          label={"USD per " + unit}
          type="number"
          step="any"
          min="0"
          max="10000"
          value={price}
          disabled={busy}
          onChange={(e) => set(e.target.value)}
          error={error}
          hint="Reads without reported units stay unpriced."
        />
      </div>
    </Dialog>
  );
}

function Costs({
  usage,
  edit,
  initialStudent,
}: {
  usage: Usage;
  edit: () => void;
  initialStudent: string;
}) {
  const [view, change] = useState(initialStudent ? "By student" : "By process");
  const [filter, choose] = useState("all");
  const [page, move] = useState(0);
  const [student, find] = useState(initialStudent);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!initialStudent) return;
    const frame = requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [initialStudent]);
  const detail = view === "By student";
  const { rate, total } = usage;
  const rows = (detail ? usage.breakdown : usage.processes)
    .filter(
      (row) =>
        !("student" in row) ||
        ((filter === "all" || row.process === filter) &&
          row.student.includes(student.trim().toLowerCase())),
    )
    .sort(
      (a, b) =>
        b.usd - a.usd || b.runs - a.runs || a.process.localeCompare(b.process),
    );
  const subtotal = rows.reduce(
    (sum, row) => ({
      usd: sum.usd + row.usd,
      priced: sum.priced + row.priced,
      runs: sum.runs + row.runs,
    }),
    { usd: 0, priced: 0, runs: 0 },
  );
  const end = Math.max(0, Math.ceil(rows.length / 10) - 1);
  const current = Math.min(page, end);
  return (
    <section className="sw-panel ov-cost">
      <div className="sw-head">
        <div>
          <h2 tabIndex={-1} ref={heading}>
            Agent costs
          </h2>
          <p>
            Reducto R-1 · {usd(rate.usd, true)} per {rate.unit}
            {usage.provisional && " · Provisional rate"}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="ml-auto"
          onClick={edit}
        >
          Edit rate
        </Button>
      </div>
      <div className="ov-controls">
        <SegmentedControl
          defaultValue={view}
          options={["By process", "By student"]}
          onChange={(v) => {
            change(v);
            move(0);
          }}
        />
        {detail && (
          <SearchField
            aria-label="Find student code"
            placeholder="Find student code"
            shortcut=""
            value={student}
            onChange={(e) => {
              find(e.target.value);
              move(0);
            }}
          />
        )}
        {detail && (
          <Select
            ariaLabel="Filter by process"
            value={filter}
            options={[
              { value: "all", label: "All processes" },
              ...Object.entries(names).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
            onValueChange={(v) => {
              choose(v);
              move(0);
            }}
          />
        )}
        {detail && (filter !== "all" || student) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              find("");
              choose("all");
              move(0);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      {rows.length ? (
        <>
          {detail && (
            <p className="ov-selection" role="status">
              {subtotal.runs} {subtotal.runs === 1 ? "read" : "reads"} in
              selection · {estimate(subtotal)} estimated
            </p>
          )}
          <div
            className="ap-scroll"
            tabIndex={0}
            role="region"
            aria-label="Agent cost details"
          >
            <RequestTable aria-label={"Agent costs " + view.toLowerCase()}>
              <thead>
                <tr>
                  {detail && <th>Student code</th>}
                  <th>Process</th>
                  {!detail && <th>Students</th>}
                  <th>Reads</th>
                  <th>Failed</th>
                  <th>Pages</th>
                  <th>Credits</th>
                  <th>Avg. time</th>
                  {!detail && <th>Per student</th>}
                  <th>Est. cost</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(current * 10, current * 10 + 10).map((r) => (
                  <tr key={r.process + ("student" in r ? r.student : "")}>
                    {"student" in r && (
                      <td>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="ov-code"
                          aria-label={"Show all processes for " + r.student}
                          onClick={() => {
                            find(r.student);
                            choose("all");
                            move(0);
                          }}
                        >
                          <code>{r.student}</code>
                        </Button>
                      </td>
                    )}
                    <td data-label={detail ? "Process" : undefined}>
                      {names[r.process]}
                    </td>
                    {"students" in r && (
                      <td data-label="Students">{amount(r.students)}</td>
                    )}
                    <td data-label="Reads">{amount(r.runs)}</td>
                    <td data-label="Failed">
                      {r.failed ? (
                        <Badge tone="warning">{r.failed}</Badge>
                      ) : r.measured ? (
                        0
                      ) : (
                        "—"
                      )}
                    </td>
                    <td data-label="Pages">
                      {r.pageReports
                        ? amount(r.pages) + (r.pageReports < r.runs ? "*" : "")
                        : "—"}
                    </td>
                    <td data-label="Credits">
                      {r.creditReports
                        ? amount(r.credits) +
                          (r.creditReports < r.runs ? "*" : "")
                        : "—"}
                    </td>
                    <td data-label="Avg. time">{averageTime(r)}</td>
                    {"students" in r && (
                      <td data-label="Per student">
                        {estimate(r, r.students)}
                      </td>
                    )}
                    <td data-label="Est. cost">{estimate(r)}</td>
                  </tr>
                ))}
              </tbody>
            </RequestTable>
          </div>
          {end > 0 && (
            <div className="ap-pages">
              Page {current + 1} of {end + 1}
              <div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!current}
                  onClick={() => move(current - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={current === end}
                  onClick={() => move(current + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="ov-note">No reads recorded for this selection.</p>
      )}
      <div className="ov-note">
        {usage.provisional && (
          <p>
            Confirm your rate against your Reducto plan. Estimates exclude any
            fixed charges.
          </p>
        )}
        {!!total.runs && (
          <p>
            {total.priced} of {total.runs} reads priced.{" "}
            {detail
              ? "Select a student code to see their total across all processes."
              : "Per student uses distinct students in each process."}{" "}
            {total.historical > 0 &&
              "Earlier reads use saved page counts. Historical credits are unavailable."}
          </p>
        )}
        {((total.pageReports > 0 && total.pageReports < total.runs) ||
          (total.creditReports > 0 && total.creditReports < total.runs)) && (
          <p>* Partial total. Some reads lack reported units.</p>
        )}
      </div>
    </section>
  );
}

export function Details({
  report,
  edit,
}: {
  report: Report;
  edit: () => void;
}) {
  const [lookup, inspect] = useState({ code: "", revision: 0 });
  const { students: s, usage: u, days } = report;
  const r = u.total;
  const pending = s.total - s.completed;
  const successful = r.measured - r.failed;
  const partialCost = r.priced > 0 && r.priced < r.runs;
  const successRate = percent(successful, r.measured);
  return (
    <div className="ov-stack">
      <div className="ap-stats ov-tiles">
        <Stat
          icon="Users"
          label="Active students"
          value={amount(s.total)}
          detail={
            days
              ? amount(s.joined) + " new in " + days + " days"
              : amount(pending) + " still onboarding"
          }
        />
        <Stat
          icon="CircleCheck"
          label="Onboarding complete"
          value={percent(s.completed, s.total)}
          detail={amount(s.completed) + " of " + amount(s.total) + " profiles"}
        />
        <Stat
          icon="FileSearch"
          label="Document reads"
          value={amount(r.runs)}
          detail={
            r.pageReports || !r.runs
              ? amount(r.pages) + " reported pages"
              : "No page counts reported"
          }
        />
        <Stat
          icon="wallet"
          label={partialCost ? "Partial spend estimate" : "Estimated spend"}
          value={partialCost ? usd(r.usd) : estimate(r)}
          detail={
            partialCost
              ? amount(r.priced) + " of " + amount(r.runs) + " reads priced"
              : r.priced
                ? estimate(r, u.students) + " per student with reads"
                : "No priced reads"
          }
        />
      </div>
      {!!u.testing?.runs && (
        <p className="text-sm text-fu-muted">
          Tester activity excluded above · {amount(u.testing.runs)} document
          reads · {estimate(u.testing)} estimated spend
        </p>
      )}
      <OverviewAlerts
        report={report}
        inspect={(code) =>
          inspect((prev) => ({ code, revision: prev.revision + 1 }))
        }
      />
      <div className="ov-pair">
        <section className="sw-panel ov-group">
          <div className="sw-head">
            <h2>Onboarding progress</h2>
            <Badge>{pending} in progress</Badge>
          </div>
          <p>Students at each unfinished step</p>
          <div className="ov-steps">
            {s.steps.map((item) => (
              <div key={item.step}>
                <span>{stages[item.step]}</span>
                <div
                  className="ov-track"
                  role="meter"
                  aria-label={stages[item.step]}
                  aria-valuenow={item.count}
                  aria-valuemin={0}
                  aria-valuemax={pending || 1}
                >
                  <i
                    style={{ width: (100 * item.count) / (pending || 1) + "%" }}
                  />
                </div>
                <b>{amount(item.count)}</b>
              </div>
            ))}
          </div>
          <p className="ov-bottom">
            {days
              ? amount(s.finished) +
                " completed onboarding in the last " +
                days +
                " days."
              : amount(s.completed) + " completed onboarding."}
          </p>
        </section>
        <section className="sw-panel ov-group">
          <div className="sw-head">
            <h2>Document processing</h2>
            <Badge>{days ? days + " days" : "All time"}</Badge>
          </div>
          <p>
            {amount(r.measured)} live attempts
            {r.historical > 0 &&
              " · " + amount(r.historical) + " historical reads excluded"}
          </p>
          <div className="ov-reader">
            <div className="ov-ring">
              <svg
                width="120"
                height="120"
                viewBox="0 0 120 120"
                aria-hidden="true"
              >
                <circle cx="60" cy="60" r="54" />
                {!!r.measured && successful > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    pathLength="100"
                    strokeDasharray={(100 * successful) / r.measured + " 100"}
                    transform="rotate(-90 60 60)"
                  />
                )}
              </svg>
              <b>{successRate}</b>
              <span>Success rate</span>
            </div>
            <div className="ov-list">
              <div>
                Students with reads<b>{amount(u.students)}</b>
              </div>
              <div>
                Successful reads<b>{r.measured ? amount(successful) : "—"}</b>
              </div>
              <div>
                Failed reads<b>{r.measured ? amount(r.failed) : "—"}</b>
              </div>
              <div>
                Average time<b>{averageTime(r)}</b>
              </div>
            </div>
          </div>
          <p className="ov-bottom">
            {partialCost && u.students
              ? usd(r.usd / u.students) +
                " per student with reads, based on priced attempts."
              : r.runs
                ? amount(r.priced) +
                  " of " +
                  amount(r.runs) +
                  " reads included in estimated spend."
                : "No reads recorded in this period."}
          </p>
        </section>
      </div>
      <Costs
        key={lookup.revision}
        initialStudent={lookup.code}
        usage={u}
        edit={edit}
      />
    </div>
  );
}

export function Overview({
  reports,
  board,
  directory,
}: {
  reports?: Reports;
  board: Board;
  directory: DirectoryProps;
}) {
  const [days, select] = useState(7);
  const [busy, wait] = useState(false);
  const [refresh, retry] = useState(0);
  const [report, show] = useState<Report>();
  const [error, fail] = useState("");
  const [editing, edit] = useState(false);
  const load = reports?.load;
  useEffect(() => {
    if (!load) return;
    let active = true;
    let running = false;
    let due = 0;
    let timer: number;
    async function update() {
      if (!active || !load || running || document.hidden) return;
      running = true;
      wait(true);
      try {
        const data = await load(days);
        if (active) {
          show(data);
          fail("");
        }
      } catch (e) {
        if (active)
          fail(
            e instanceof ConvexError
              ? String(e.data)
              : "Couldn’t load student and reader metrics.",
          );
      } finally {
        running = false;
        if (active) {
          wait(false);
          due = Date.now() + 120_000;
          schedule();
        }
      }
    }
    function schedule() {
      window.clearTimeout(timer);
      if (!document.hidden && !running)
        timer = window.setTimeout(update, Math.max(0, due - Date.now()));
    }
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [load, days, refresh]);
  // Older deployments treat unknown operations as failed owner confirmations.
  // Never send a metrics request until the directory advertises support.
  if (!reports)
    return (
      <>
        <div className="ap-stats ov-tiles">
          <Stat
            icon="Users"
            label="Staff access"
            value={amount(
              directory.rows.filter((r) => r.state === "active").length,
            )}
            detail="Active assignments"
          />
          <Stat
            icon="BookBulk"
            label="Pathways"
            value={amount(directory.programs.length)}
            detail="Across all colleges"
          />
          <Stat
            icon="CalendarCheckBulk"
            label="Cohorts"
            value={amount(board.cohorts.length)}
            detail={board.name}
          />
          <Stat
            icon="ClipboardBulk"
            label="Seats held"
            value={amount(board.cohorts.reduce((n, c) => n + c.held, 0))}
            detail={board.name}
          />
        </div>
        <p className="sw-panel ov-note" role="status">
          Student and agent metrics will appear when the analytics service is
          connected.
        </p>
      </>
    );
  return (
    <>
      <div className="ov-toolbar">
        <h2>All programs</h2>
        <Select
          ariaLabel="Reporting period"
          options={[0, 7, 30, 90].map((n) => ({
            value: String(n),
            label: n ? "Last " + n + " days" : "All time",
          }))}
          value={String(days)}
          onValueChange={(value) => {
            if (Number(value) !== days) {
              fail("");
              show(undefined);
              select(Number(value));
            }
          }}
        />
        {report && (
          <small>
            Updated{" "}
            {new Date(report.asOf).toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </small>
        )}
        <Button
          size="sm"
          variant="secondary"
          className="ov-refresh"
          disabled={busy}
          onClick={() => retry((n) => n + 1)}
          leading={<Icon name="Refresh" size={15} />}
        >
          {busy ? "Updating…" : error ? "Retry" : "Refresh"}
        </Button>
      </div>
      {error && (
        <p className="sw-panel ov-note" role="alert">
          {error} {report && "Showing the last successful update."}
        </p>
      )}
      {report && report.days === days ? (
        <Details report={report} edit={() => edit(true)} />
      ) : error ? null : (
        <OverviewLoading />
      )}
      {editing && report && (
        <RateForm
          rate={report.usage.rate}
          save={reports.save}
          close={(changed) => {
            edit(false);
            if (changed) retry((n) => n + 1);
          }}
        />
      )}
    </>
  );
}
