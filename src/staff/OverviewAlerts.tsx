import { useEffect, useState } from "react";
import { Button, Dialog, Icon } from "../ui";
import {
  affectedReads,
  attention,
  minProfiles,
  minShare,
  names,
  stages,
  type ReaderIssue,
} from "./attention";
import type { Report } from "./Overview";

const checks = {
  "personal-information":
    "Try saving the personal information form on mobile. Check phone formatting, birth date and required address fields, then reload to confirm the answers were saved.",
  colleges:
    "Check that the expected colleges appear in the list. Save a selection and confirm it is still selected after reloading.",
  pathways:
    "Check that each selected college offers the expected pathways and that selecting one enables the next step.",
  documents:
    "Check the upload and transcript requirements. Test an upload and confirm the reader result appears after a reload.",
  review:
    "Check which items block completion. Confirm that required corrections link back to the right step and that Complete saves the profile.",
};
type Item = ReturnType<typeof attention>[number];
const format = (n: number) => n.toLocaleString("en-US");
function describe(item: Item, days: number) {
  const { kind, count, outOf } = item;
  const period = days ? "Last " + days + " days" : "All time";
  const ratio = format(count) + " of " + format(outOf);
  if (kind === "failed")
    return {
      title: "Failed document reads",
      icon: "AlertCircleBulk",
      action: "Review failures",
      summary: ratio + (outOf === 1 ? " attempt · " : " attempts · ") + period,
      check:
        "Check reader errors for the affected processes. Confirm whether a later attempt succeeded before requesting another upload.",
    } as const;
  if (kind === "cleanupIssues")
    return {
      title: "Initial cleanup issues",
      icon: "ShieldBulk",
      action: "Check cleanup",
      summary: ratio + (outOf === 1 ? " attempt · " : " attempts · ") + period,
      check:
        "Check open Reducto tasks and deletion receipts. This count records issues at read time and stays the same after a successful retry.",
    } as const;
  return {
    title: "Onboarding · " + stages[kind],
    icon: "Users",
    action: "Review step",
    summary:
      ratio +
      " unfinished profiles (" +
      Math.round((count * 100) / outOf) +
      "%)",
    check: checks[kind],
  } as const;
}

function ReaderDetails({
  groups,
  issue,
  inspect,
}: {
  groups: ReturnType<typeof affectedReads>;
  inspect: (code: string) => void;
  issue: ReaderIssue;
}) {
  const [limit, show] = useState(8);

  return (
    <div className="ov-affected">
      <div className="ov-issue-line">
        <span>Process</span>
        <span>{issue === "failed" ? "Failed" : "Flagged"} / attempts</span>
      </div>
      {groups.map((row) => (
        <details key={row.process} open={groups.length === 1}>
          <summary>
            <span>{names[row.process]}</span>
            <b>
              {format(row.count)} / {format(row.attempts)}
            </b>
          </summary>
          {!!row.codes.length && (
            <div className="ov-issue-line">
              Student code · select to see costs
            </div>
          )}
          {row.codes.slice(0, limit).map((entry) => (
            <div className="ov-issue-line" key={entry.student}>
              <Button
                size="sm"
                variant="ghost"
                aria-label={"View processing costs for " + entry.student}
                onClick={() => inspect(entry.student)}
              >
                <code>{entry.student}</code>
              </Button>
              <span>
                {format(entry.count)} / {format(entry.attempts)}
              </span>
            </div>
          ))}
          {row.codes.length > limit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => show((n) => n + 20)}
            >
              Show more codes
            </Button>
          )}
          {!!row.unlinked && (
            <p>{format(row.unlinked)} without a student code</p>
          )}
        </details>
      ))}
    </div>
  );
}

function Review({
  item,
  report,
  close,
  failures,
  inspect,
}: {
  item: Item;
  report: Report;
  close: () => void;
  failures: () => void;
  inspect: (code: string) => void;
}) {
  const { kind } = item;
  const { title, summary, check } = describe(item, report.days);
  const [copied, copy] = useState<"ready" | "done" | "manual">("ready");
  const date = (ms: number) =>
    new Date(ms).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  const reader = kind === "failed" || kind === "cleanupIssues";
  const groups = reader ? affectedReads(report.usage, kind) : [];
  const when =
    reader && report.days
      ? date(report.asOf - report.days * 86400000) + " – " + date(report.asOf)
      : "As of " + date(report.asOf);
  const note = [
    title,
    summary,
    when,
    ...(reader
      ? groups.map(
          (r) => names[r.process] + " · " + r.count + " of " + r.attempts,
        )
      : []),
    check,
  ].join("\n");
  return (
    <Dialog
      open
      title={title}
      description={summary}
      className="sw-modal ov-inspect"
      onOpenChange={(open) => {
        if (!open) close();
      }}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(note);
                copy("done");
              } catch {
                copy("manual");
              }
            }}
          >
            {copied === "done" ? "Copied" : "Copy summary"}
          </Button>
          <Button onClick={close}>Done</Button>
        </>
      }
    >
      <div className="ov-checks">
        {reader ? (
          <ReaderDetails groups={groups} issue={kind} inspect={inspect} />
        ) : (
          <p>
            Flagged when at least {minProfiles} profiles are at this step and
            make up {minShare}% or more of unfinished profiles. Time at this
            step isn’t tracked.
          </p>
        )}
        <div>
          <strong>What to check</strong>
          <p>{check}</p>
        </div>
        {kind === "documents" && report.usage.total.failed > 0 && (
          <Button variant="secondary" size="sm" onClick={failures}>
            Review failures
          </Button>
        )}
        <small>{when}</small>
        {copied === "manual" && (
          <textarea
            aria-label="Select and copy summary"
            readOnly
            onFocus={(e) => e.target.select()}
            rows={5}
            value={note}
          />
        )}
      </div>
    </Dialog>
  );
}

export function OverviewAlerts({
  report,
  inspect,
}: {
  report: Report;
  inspect: (code: string) => void;
}) {
  const items = attention(report);
  const [selected, select] = useState<Item["kind"]>();
  const current = items.find((item) => item.kind === selected);
  useEffect(() => {
    if (!current) select(undefined);
  }, [current?.kind]);
  if (!items.length) return null;
  return (
    <section className="sw-panel ov-alerts" aria-label="Needs attention">
      <h2>Needs attention</h2>
      {items.map((item) => {
        const { title, summary, icon, action } = describe(item, report.days);
        return (
          <div className="ov-alert" key={item.kind} data-issue={item.kind}>
            <Icon name={icon} size={18} />
            <div>
              <strong>{title}</strong>
              <span>{summary}</span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              aria-label={action + " · " + title}
              onClick={() => select(item.kind)}
            >
              {action}
            </Button>
          </div>
        );
      })}
      {current && (
        <Review
          key={current.kind}
          item={current}
          report={report}
          close={() => select(undefined)}
          failures={() => select("failed")}
          inspect={(code) => {
            select(undefined);
            inspect(code);
          }}
        />
      )}
    </section>
  );
}
