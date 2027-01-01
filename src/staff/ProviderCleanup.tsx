import { useEffect, useRef, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import type { internal } from "../../convex/_generated/api";
import type { ProviderIssue } from "../../convex/providerIssue";
import { GridPending } from "../auth/SessionPending";
import { Badge, Button, Icon, Input, Select, timestamp } from "../ui";
import "./providerCleanup.css";

type Page = FunctionReturnType<typeof internal.providerTasks.dashboard>;
type Task = Page["rows"][number];
type Call = <T>(
  op: "providerCleanup",
  args: { cursor: string | null },
) => Promise<T>;
const pageSize = 10;
const reasons: Record<ProviderIssue, [string, string]> = {
  configuration: [
    "API key missing",
    "Check the Reducto configuration for this environment.",
  ],
  reference: [
    "Invalid reference",
    "Verify the saved reference format with Reducto before retrying.",
  ],
  unreadable: [
    "Reference unreadable",
    "Check whether the cleanup key changed. Verify the original key before any retry.",
  ],
  unauthorized: [
    "Authentication failed · 401",
    "Verify the Reducto credentials used for this task.",
  ],
  forbidden: [
    "Access denied · 403",
    "Check the Reducto workspace and deletion permissions.",
  ],
  not_found: [
    "Reference not found · 404",
    "Ask Reducto to confirm deletion. A missing record alone does not confirm erasure.",
  ],
  rejected: [
    "Request rejected · 422",
    "Check whether the plan supports deletion and whether Reducto accepts this request.",
  ],
  receipt: [
    "Receipt mismatch",
    "Verify the Reducto receipt matches the original task before closing it.",
  ],
  temporary: [
    "Request interrupted",
    "Check Reducto availability and the connection before retrying.",
  ],
};

function diagnosis(task: Task): [string, string] {
  if (!task.local)
    return [
      "Environment mismatch",
      "Check the original environment before taking any action.",
    ];
  if (!task.hasReference && task.state === "review")
    return [
      "Missing reference",
      "Continua has no saved Reducto ID for this task. Ask Reducto to check the creation time above. Never resend the document to recover an ID.",
    ];
  if (task.issue) return reasons[task.issue];
  if (task.state === "pending")
    return task.checking
      ? [
          "Awaiting confirmation",
          "Continua will check the job again for confirmation.",
        ]
      : [
          task.hasReference ? "Cleanup scheduled" : "Waiting for reference",
          "Continua checks this task automatically. No action is needed yet.",
        ];
  if (task.attempts >= 7)
    return [
      "Retry limit reached",
      "Check Reducto availability and access before another attempt.",
    ];
  return [
    "Reason not recorded",
    "Check that your Reducto plan allows deletion. Use the creation time to ask Reducto for confirmation before retrying.",
  ];
}
function TaskRow({ task }: { task: Task }) {
  const [label, action] = diagnosis(task);
  const review = task.state === "review";
  return (
    <li>
      <details>
        <summary className="pcq-row">
          <span className="pcq-identity">
            <strong>{task.kind === "job" ? "Processing job" : "Upload"}</strong>
            <small>#{task.ref}</small>
          </span>
          <span className="pcq-request">
            {task.receipt ? (
              <>
                <span>#{task.receipt}</span>
                <small>
                  {task.deleted ? "Account deleted" : "Deletion open"}
                </small>
              </>
            ) : (
              <small>No linked request</small>
            )}
          </span>
          <span className="pcq-state">
            <Badge tone={review ? "warning" : "accent"}>
              {review ? "Needs review" : "In progress"}
            </Badge>
          </span>
          <span className="pcq-reason">{label}</span>
          <span className="pcq-created">{timestamp(task.created)}</span>
          <span className="pcq-expand">
            <Icon name="chevron-down" size={18} />
          </span>
        </summary>
        <div className="pcq-more">
          <dl>
            <div>
              <dt>Reducto reference</dt>
              <dd>{task.hasReference ? "Saved" : "Unavailable"}</dd>
            </div>
            <div>
              <dt>Created (UTC)</dt>
              <dd>
                {new Date(task.created)
                  .toISOString()
                  .slice(0, 19)
                  .replace("T", " ")}
              </dd>
            </div>
            <div>
              <dt>Retries</dt>
              <dd>{task.attempts}</dd>
            </div>
            <div>
              <dt>Next check</dt>
              <dd>{task.due ? timestamp(task.due) : "None scheduled"}</dd>
            </div>
          </dl>
          <p>{action}</p>
        </div>
      </details>
    </li>
  );
}
const filters = [
  ["All tasks", (_: Task) => true],
  ["Needs review", (t: Task) => t.state === "review"],
  ["In progress", (t: Task) => t.state === "pending"],
  ["Missing references", (t: Task) => !t.hasReference && t.state === "review"],
] as const;
export function ProviderCleanup({
  call,
  receipt = "",
}: {
  call: Call;
  receipt?: string;
}) {
  const [snapshot, setSnapshot] = useState<Page>();
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const refresh = useRef<() => void>(() => {});
  const [query, setQuery] = useState(receipt ? "#" + receipt : "");
  const [filter, choose] = useState(0);
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(0);
  useEffect(() => {
    let live = true,
      inFlight = false;
    async function load() {
      if (inFlight || !live) return;
      inFlight = true;
      setBusy(true);
      try {
        const rows: Task[] = [];
        let cursor: string | null = null;
        let result: Page;
        do {
          result = await call<Page>("providerCleanup", { cursor });
          if (!live) return;
          rows.push(...result.rows);
          cursor = result.next;
        } while (cursor);
        setSnapshot({ ...result, rows });
        setFailed(false);
      } catch {
        if (live) setFailed(true);
      } finally {
        inFlight = false;
        if (live) setBusy(false);
      }
    }
    refresh.current = load;
    void load();
    const update = () => {
      if (document.visibilityState === "visible") void load();
    };
    const timer = window.setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => {
      live = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [call]);
  const term = query.trim().replace(/^#/, "").toLowerCase();
  const matching = (snapshot?.rows ?? []).filter(
    (t) =>
      !term ||
      t.ref.toLowerCase().includes(term) ||
      t.receipt?.toLowerCase().includes(term),
  );
  const scoped = matching.filter((t) => kind === "all" || t.kind === kind);
  const visible = scoped.filter(filters[filter][1]);
  const uploads = visible.filter((t) => t.kind === "upload").length;
  const jobs = visible.length - uploads;
  const pages = Math.ceil(visible.length / pageSize);
  const current = Math.min(page, Math.max(0, pages - 1));
  const count = (type: string) =>
    matching.filter((t) => t.kind === type).length;
  const filtered = !!query || filter !== 0 || kind !== "all";
  const clear = () => {
    setQuery("");
    choose(0);
    setKind("all");
    setPage(0);
  };
  return (
    <section className="pcq sw-panel" aria-label="Reducto cleanup">
      <div className="pcq-heading">
        <div>
          <h2>Reducto</h2>
          <p>
            {snapshot
              ? "Last checked " + timestamp(snapshot.asOf)
              : failed
                ? "Queue unavailable"
                : "Checking tasks…"}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          leading={<Icon name="Refresh" size={15} />}
          disabled={busy}
          onClick={() => refresh.current()}
        >
          Refresh
        </Button>
      </div>
      {failed && (
        <p role="alert" className="pcq-notice text-fu-negative-text">
          Couldn’t refresh cleanup tasks.{" "}
          {snapshot ? "Showing the last successful check. " : ""}Try refreshing
          again.
        </p>
      )}
      {!snapshot && busy && <GridPending label="Checking Reducto cleanup" />}
      {snapshot && (
        <>
          <div className="pcq-tools">
            <Input
              id="pcq-query"
              type="search"
              aria-label="Request or task number"
              placeholder="Request or task number"
              leadingIcon="search"
              value={query}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
            <Select
              ariaLabel="Task type"
              value={kind}
              options={[
                { value: "all", label: "All types" },
                { value: "upload", label: "Uploads (" + count("upload") + ")" },
                {
                  value: "job",
                  label: "Processing jobs (" + count("job") + ")",
                },
              ]}
              onValueChange={(v) => {
                setKind(v);
                setPage(0);
              }}
            />
            <Button variant="ghost" disabled={!filtered} onClick={clear}>
              Reset
            </Button>
          </div>
          <div
            className="pcq-metrics"
            role="group"
            aria-label="Filter cleanup tasks"
          >
            {filters.map(([label, predicate], i) => (
              <button
                key={label}
                type="button"
                aria-pressed={filter === i}
                onClick={() => {
                  choose(i);
                  setPage(0);
                }}
              >
                <span>{label}</span>
                <strong>{scoped.filter(predicate).length}</strong>
              </button>
            ))}
          </div>
          {visible.length > 0 && (
            <div className="pcq-breakdown" aria-live="polite">
              {uploads} {uploads === 1 ? "upload" : "uploads"} · {jobs}{" "}
              {jobs === 1 ? "processing job" : "processing jobs"}
            </div>
          )}
          {visible.length > 0 ? (
            <>
              <div className="pcq-row pcq-head" aria-hidden="true">
                <span>Task</span>
                <span>Deletion request</span>
                <span>Status</span>
                <span>Last result</span>
                <span>Created</span>
              </div>
              <ul aria-label="Outstanding tasks">
                {visible
                  .slice(current * pageSize, (current + 1) * pageSize)
                  .map((t) => (
                    <TaskRow key={t.ref + "-" + t.created} task={t} />
                  ))}
              </ul>
            </>
          ) : (
            <p className="pcq-empty">
              {filtered
                ? "No tasks match these filters."
                : "No outstanding Reducto tasks."}
            </p>
          )}
          <div className="pcq-footer">
            <p>Confirmed deletions leave this queue.</p>
            {pages > 1 && (
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!current}
                  onClick={() => setPage(current - 1)}
                >
                  Previous
                </Button>
                <span>
                  {current + 1} / {pages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={current + 1 >= pages}
                  onClick={() => setPage(current + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
