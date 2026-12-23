import { useState } from "react";
import { Button, Badge, Icon, Input, Panel, PillMeter } from "../src/ui";
import {
  decisions,
  type Decision,
  type Path,
  type Entry,
  type ReviewLog,
} from "./model.ts";
import { dossier, short, Refs, Attention, Out } from "./content";
const key = (path: Path) => "continua:founder:" + path.digest;
function initial(path: Path): ReviewLog {
  const base =
    dossier.log?.digest === path.digest
      ? dossier.log
      : { digest: path.digest, history: [] };
  try {
    const stored = localStorage.getItem(key(path));
    if (stored) {
      const data = JSON.parse(stored);
      decisions(path, data);
      return data;
    }
  } catch {}
  return base;
}
const labels = {
  confirm: "Confirmed",
  hold: "On hold",
  correct: "Correction requested",
} as const;
function ActionRow({
  row,
  prior,
  record,
}: {
  row: Entry;
  prior?: Decision;
  record: (action: Decision) => void;
}) {
  const [note, set] = useState(prior?.note ?? "");
  const [warn, msg] = useState("");
  function act(decision: Decision["decision"]) {
    if (decision === "correct" && !note.trim()) {
      msg("Describe the correction first.");
      return;
    }
    msg("");
    record({ key: row.key, decision, note: note.trim(), at: Date.now() });
  }
  return (
    <section className="decision">
      <div className="between">
        <h3>{row.title}</h3>
        <Badge
          tone={
            prior?.decision === "confirm"
              ? "positive"
              : row.issue || prior
                ? "warning"
                : "neutral"
          }
        >
          {prior ? labels[prior.decision] : row.issue ? "Conflict" : "Pending"}
        </Badge>
      </div>
      <p>{short(row.value)}</p>
      <Refs entry={row} />
      {row.issue && (
        <Attention>
          {row.issue} A revised draft is required before confirmation.
        </Attention>
      )}
      <Input
        id={"comment-" + row.key}
        aria-label={"Review note for " + row.title}
        value={note}
        maxLength={700}
        placeholder="Correction or review note"
        onChange={(e) => set(e.target.value)}
      />
      {warn && <p role="alert">{warn}</p>}
      <div className="buttons">
        <Button
          size="sm"
          disabled={!!row.issue}
          leading={<Icon name="check" size={15} />}
          onClick={() => act("confirm")}
        >
          Confirm
        </Button>
        <Button size="sm" variant="secondary" onClick={() => act("correct")}>
          Request correction
        </Button>
        <Button size="sm" variant="ghost" onClick={() => act("hold")}>
          Hold
        </Button>
      </div>
    </section>
  );
}
export function Verification({ path }: { path: Path }) {
  const [log, save] = useState(() => initial(path));
  const [filter, pick] = useState("All");
  const [status, report] = useState(
    "Decisions stay in this browser. Export a copy for the next import.",
  );
  const { current, count, ready } = decisions(path, log);
  function record(action: Decision) {
    const next = { digest: path.digest, history: [...log.history, action] };
    save(next);
    try {
      localStorage.setItem(key(path), JSON.stringify(next));
      report(
        "Saved locally. Export to carry your decisions to another device.",
      );
    } catch {
      report("Browser storage unavailable. Export before leaving this view.");
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(log, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.download =
      "Continua-" + path.code + "-" + path.digest.slice(0, 8) + ".json";
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }
  const rows = path.entries.filter(
    (r) =>
      filter === "All" ||
      (filter === "Conflicts" && r.issue) ||
      (filter === "Unconfirmed" && current.get(r.key)?.decision !== "confirm"),
  );
  return (
    <div className="columns">
      <Panel title="Founder review" action={<Badge>{path.name}</Badge>}>
        <p>
          Compare the extracted data with each source. Confirm a match or record
          a correction. Conflicting rules stay blocked until fresh evidence
          resolves them.
        </p>
        <div className="buttons">
          {["All", "Unconfirmed", "Conflicts"].map((label) => (
            <Button
              key={label}
              size="sm"
              aria-pressed={filter === label}
              variant={filter === label ? "primary" : "secondary"}
              onClick={() => pick(label)}
            >
              {label}
            </Button>
          ))}
        </div>
        {rows.map((r) => (
          <ActionRow
            row={r}
            key={r.key}
            prior={current.get(r.key)}
            record={record}
          />
        ))}
        {!rows.length && <p>No entries in this view.</p>}
      </Panel>
      <Panel title="Review progress" cls="estimate">
        <div className="score" role="status">
          <strong>{count}</strong>
          <span> / {path.entries.length} confirmed</span>
        </div>
        <PillMeter
          value={count}
          max={Math.max(path.entries.length, 1)}
          color="#1477cb"
          label="Founder review"
        />
        <p>
          {path.entries.filter((r) => r.issue).length} conflicts ·{" "}
          {path.gaps.length} missing items
        </p>
        {path.gaps.map((g) => (
          <Attention key={g}>{g}</Attention>
        ))}
        <ol className="stages">
          <li>Source capture</li>
          <li>
            {ready ? "Founder review complete" : "Founder review in progress"}
          </li>
          <li>School confirmation · Later</li>
          <li>Student publication · Locked</li>
        </ol>
        <Button
          className="wide"
          variant="secondary"
          leading={<Icon name="download" size={16} />}
          onClick={download}
        >
          Export review
        </Button>
        <p role="status">{status}</p>
        <small>
          Version {path.digest.slice(0, 10)} · Nothing is sent to the school.
        </small>
        <details>
          <summary>Review history ({log.history.length})</summary>
          {log.history
            .slice()
            .reverse()
            .map((item, i) => (
              <p key={i}>
                {path.entries.find((r) => r.key === item.key)?.title} ·{" "}
                {labels[item.decision]} · {new Date(item.at).toLocaleString()}{" "}
                {item.note}
              </p>
            ))}
        </details>
      </Panel>
    </div>
  );
}
export function Registry() {
  const { sources } = dossier;
  return (
    <div className="stack">
      <Panel title="Sources" action={<Badge>{sources.length} records</Badge>}>
        <p>
          Every program entry refers to a specific capture. Changed or missing
          text holds affected entries for review.
        </p>
        {sources.map((s) => (
          <details key={s.key}>
            <summary>
              {s.title} · {s.state}
            </summary>
            <p>
              {s.capturedAt
                ? new Date(s.capturedAt).toLocaleString()
                : "Capture unavailable"}{" "}
              · {s.kind === "pdf" ? s.pages + " page PDF" : "Web"}
            </p>
            <code>{s.hash}</code>
            <Out href={s.url}>Open original</Out>
          </details>
        ))}
      </Panel>
    </div>
  );
}
