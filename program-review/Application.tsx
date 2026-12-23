import { useState } from "react";
import { Badge, Button, Checkbox, Icon, Panel, PillMeter } from "../src/ui";
import { ofKind, type Path, type Entry } from "./model.ts";
import {
  useDossier,
  first,
  resource,
  Out,
  prettyDate,
  range,
  short,
  time,
} from "./content";

type Draft = { added: boolean; checked: string[] };
export function useDraft(path: Path, persist = true) {
  const key = "continua:explorer:draft:" + path.digest;
  const [persistent, remember] = useState(true);
  const [state, set] = useState<Draft>(() => {
    try {
      const saved = persist && JSON.parse(localStorage.getItem(key) ?? "null");
      if (
        typeof saved?.added === "boolean" &&
        Array.isArray(saved.checked) &&
        saved.checked.every((x: unknown) => typeof x === "string")
      )
        return saved;
    } catch {
      /* Storage can be disabled for local files. */
    }
    return { added: false, checked: [] };
  });
  function update(patch: Partial<Draft>) {
    const next = { ...state, ...patch };
    set(next);
    if (!persist) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
      remember(true);
    } catch {
      remember(false);
    }
  }
  return {
    ...state,
    persistent,
    persist,
    toggle: () => update({ added: !state.added }),
    check: (id: string, on: boolean) =>
      update({
        checked: on
          ? [...new Set([...state.checked, id])]
          : state.checked.filter((k) => k !== id),
      }),
  };
}
function Sessions({ path, now }: { path: Path; now: string }) {
  const all = ofKind(path, "session").sort((a, b) =>
    a.value.date.localeCompare(b.value.date),
  );
  const old = all.filter((e) => e.value.date < now),
    upcoming = all.filter((e) => e.value.date >= now);
  const window = first(path, "window")?.value;
  const source = resource(path, "schedule");
  return (
    <div className="schedule">
      {upcoming.map(({ key, value: v }) => (
        <div className="eventLine" key={key}>
          <Icon name="CalendarCheckBulk" size={20} />
          <div>
            <b>{prettyDate(v.date, true)}</b> · {time(v.starts)}–{time(v.ends)}{" "}
            <small>{v.location} · Local time</small>
            {window && v.date > window.closesOn && (
              <small>After this application window</small>
            )}
          </div>
        </div>
      ))}
      {!upcoming.length && (
        <p>No upcoming dates listed. Check the official schedule.</p>
      )}
      <div className="between">
        <Out href={source}>Schedule and registration</Out>
        {old.length > 0 && (
          <details>
            <summary>Past dates ({old.length})</summary>
            {old.map((e) => (
              <p key={e.key}>{short(e.value)}</p>
            ))}
          </details>
        )}
      </div>
    </div>
  );
}
type Task = {
  key: string;
  name: string;
  note: string;
  source?: Entry<"condition">;
};
export function Application({
  path,
  now,
  draft,
  go,
}: {
  path: Path;
  now: string;
  draft: ReturnType<typeof useDraft>;
  go: (s: string) => void;
}) {
  const window = first(path, "window")?.value;
  const conditions = ofKind(path, "condition");
  const courses = ofKind(path, "course").filter(
    (x) => x.value.due === "application",
  );
  const tasks: Task[] = conditions
    .filter((c) => c.value.due === "application")
    .map((e) => ({
      key: e.key,
      name: e.title,
      note: short(e.value),
      source: e,
    }));
  if (courses.length)
    tasks.push({
      key: "courses",
      name: "Complete prerequisite courses",
      note: courses.map((c) => c.title).join(", ") + ".",
    });
  const order = [
    "attendance",
    "id",
    "courses",
    "gpa-cumulative",
    "gpa-life",
    "teas",
    "files",
    "school",
    "sealed",
    "support",
    "contact-check",
  ];
  tasks.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const core = tasks.filter(
    (t) => !t.source || t.source.value.applicability === "required",
  );
  const other = tasks.filter((t) => !core.includes(t));
  const done = core.filter((t) => draft.checked.includes(t.key)).length;
  const later = conditions.filter((e) => e.value.due !== "application");
  const dossier = useDossier();
  const save = !draft.persist ? (
    <small>Checklist for this tab only. Apply through the college.</small>
  ) : (
    <>
      <Button
        disabled={!window}
        className="wide"
        variant={draft.added ? "secondary" : "primary"}
        onClick={draft.toggle}
        leading={<Icon name={draft.added ? "check" : "plus"} size={16} />}
      >
        {draft.added ? "Remove from my applications" : "Add to my applications"}
      </Button>
      <small role="status">
        {draft.added ? "Added to this preview. " : ""}
        {draft.persistent
          ? "Saved in this browser only."
          : "Changes last until reload."}{" "}
        Nothing is submitted to {dossier.program.school}.
      </small>
    </>
  );
  const row = (task: Task) => {
    const c = task.source?.value,
      checked = draft.checked.includes(task.key);
    return (
      <div key={task.key} className="todo" data-checked={checked}>
        <div className="between">
          <Checkbox
            label={task.name}
            checked={checked}
            onCheckedChange={(v) => draft.check(task.key, v)}
          />
          {c?.category === "attendance" && (
            <Badge tone="accent">
              {c.applicability === "required"
                ? "Required"
                : c.applicability === "recommended"
                  ? "Recommended"
                  : c.applicability === "conditional"
                    ? "Conditional"
                    : "Check policy"}
            </Badge>
          )}
          {task.source?.issue && (
            <Badge tone="warning">Confirm with college</Badge>
          )}
          {task.key === "courses" && (
            <Button size="sm" variant="ghost" onClick={() => go("courses")}>
              View courses
            </Button>
          )}
        </div>
        <p>{task.note}</p>
        {c?.category === "attendance" && <Sessions path={path} now={now} />}
      </div>
    );
  };
  return (
    <div className="columns application">
      <div className="stack">
        <Panel
          title="Before you apply"
          action={
            <Badge
              tone={done === core.length && done > 0 ? "positive" : "accent"}
            >
              {done} of {core.length} checked
            </Badge>
          }
        >
          <div data-slot="tray-checklist">
            {core.length > 0 && (
              <PillMeter
                label="Personal checklist progress"
                value={done}
                max={core.length}
                pills={core.length}
                color="#1074cc"
              />
            )}
            <p className="guideNote">
              Use this list to track your preparation. The college verifies
              eligibility.
            </p>
            <div className="saveNarrow">{save}</div>
            {core.map(row)}
          </div>
        </Panel>
        {other.length > 0 && (
          <Panel title="Other steps to review">
            <p>
              Check the items that apply to you. These don’t affect the count
              above.
            </p>
            {other.map(row)}
          </Panel>
        )}
      </div>
      <div className="stack">
        <Panel
          cls="summaryBox applyBox"
          title={path.cohort ?? "Application dates"}
          action={<Badge>{path.name}</Badge>}
        >
          <h3>{range(path)}</h3>
          <p>
            {window
              ? (now < window.opensOn
                  ? "Upcoming"
                  : now > window.closesOn
                    ? "Window passed"
                    : "Check the portal for availability") +
                " · " +
                (window.closesAtLocal
                  ? "Closes at " + window.closesAtLocal + " campus time"
                  : "Closing time unconfirmed")
              : "Check with the college for the next application period."}
          </p>
          <div className="saveWide">{save}</div>
          <div className="portal">
            {resource(path, "portal") ? (
              <Out href={resource(path, "portal")}>Open application portal</Out>
            ) : (
              <b>Portal link under review</b>
            )}
            <small>
              Submit through the college during the application window.
            </small>
          </div>
        </Panel>
        {later.length > 0 && (
          <Panel title="After you apply">
            {later.map((e) => (
              <div className="docRow" key={e.key}>
                <b>{e.title}</b>
                <small>
                  {
                    {
                      afterOffer: "After an offer",
                      graduation: "For graduation",
                      admission: "Before admission",
                      application: "At application",
                    }[e.value.due]
                  }
                </small>
                <p>{e.value.guidance}</p>
              </div>
            ))}
          </Panel>
        )}
      </div>
    </div>
  );
}
