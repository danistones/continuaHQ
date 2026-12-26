import { useState } from "react";
import { courses, statuses, type Applicant, type Program } from "./data/model";
import { useAdmissions } from "./data/client";
import {
  Panel,
  Button,
  Icon,
  Select,
  options,
  State,
  Input,
  Dates,
  Dialog,
  go,
  useUI,
  formatDay,
  IconButton,
  Tooltip,
  EmptyState,
  Switch,
  Checkbox,
  SegmentedControl,
  Donut,
  SearchField,
} from "./ui";
import { DataTable } from "./ingot/data-table";

export function IntakeChart({ records }: { records: Applicant[] }) {
  const colors = [
    "#a0a8ba",
    "#7161ef",
    "#4287db",
    "#efa342",
    "#25a982",
    "#9e75cd",
    "#dc666a",
  ];
  const data = statuses
    .map((label, i) => ({
      label,
      value: records.filter((r) => r.status === label).length,
      color: colors[i],
    }))
    .filter((x) => x.value);
  return data.length ? (
    <Donut data={data} caption="Applications" />
  ) : (
    <EmptyState
      title="No applications"
      description="Records will appear as students start applications."
    />
  );
}
function Settings({ p, offers }: { p: Program; offers: number }) {
  const [draft, set] = useState(p),
    [seats, setSeats] = useState(String(p.seats)),
    [error, setError] = useState("");
  const { save } = useUI();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\d{1,3}$/.test(seats) || Number(seats) < Math.max(offers, 1)) {
          setError("seats");
          return;
        }
        if (
          !draft.deadline ||
          draft.deadline >= draft.review ||
          draft.review >= draft.decision
        ) {
          setError("dates");
          return;
        }
        setError("");
        save(
          { type: "program", config: { ...draft, seats: Number(seats) } },
          "Program settings saved",
          "school/overview",
        );
      }}
    >
      <div className="two">
        <Panel title="Application cycle">
          <div className="fields">
            <Switch
              checked={draft.open}
              onCheckedChange={(open) => set({ ...draft, open })}
              label="Accept new applications"
            />
            <small>
              Pausing intake still allows requested corrections. Dates are
              illustrative. The switch controls intake.
            </small>
            <Input
              label="Available seats"
              inputMode="numeric"
              error={
                error === "seats"
                  ? "Use a whole number from " +
                    Math.max(offers, 1) +
                    " to 999."
                  : undefined
              }
              hint={offers + " offers already issued"}
              value={seats}
              onChange={(e) => {
                setSeats(e.target.value);
                setError("");
              }}
            />
            {(["deadline", "review", "decision"] as const).map((k, i) => (
              <Input
                key={k}
                type="date"
                label={
                  [
                    "Application deadline",
                    "Review begins",
                    "Decisions released",
                  ][i]
                }
                value={draft[k]}
                onChange={(e) => {
                  set({ ...draft, [k]: e.target.value });
                  setError("");
                }}
              />
            ))}
            {error === "dates" && (
              <div className="warn" role="alert">
                Enter all three dates in order, starting with the application
                deadline.
              </div>
            )}
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Prerequisite policy">
            <p className="hint">Minimum grade of C for each required course.</p>
            <div className="fields">
              {courses.slice(0, 4).map((c) => (
                <Checkbox key={c} label={c} checked disabled />
              ))}
              <Checkbox
                label={courses[4]}
                checked={draft.psychology}
                onCheckedChange={(psychology) => set({ ...draft, psychology })}
              />
              <small>
                Changes apply to drafts. Submitted applications keep their
                original course requirements.
              </small>
            </div>
          </Panel>
          <div className="actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => go("school/overview")}
            >
              Cancel
            </Button>
            <Button type="submit">Save settings</Button>
          </div>
        </div>
      </div>
    </form>
  );
}
export function School({ page }: { page: string }) {
  const { program: p, records } = useAdmissions(),
    offers = records.filter((r) => r.status === "Admitted").length;
  if (page === "settings") return <Settings p={p} offers={offers} />;
  return (
    <div className="stack">
      <Panel cls="program">
        <div className="between wrap">
          <div>
            <div className="eyebrow">Long Beach City College</div>
            <h2>Associate Degree in Nursing</h2>
            <p className="hint">
              Fall 2027 · {p.seats} seats · {offers} offers issued
            </p>
          </div>
          <Button
            leading={<Icon name="SettingsBulk" size={18} />}
            onClick={() => go("school/settings")}
          >
            Program settings
          </Button>
        </div>
      </Panel>
      <div className="two">
        <div className="stack">
          <Panel
            title="Applications by status"
            action={<State label={p.open ? "Open" : "Paused"} />}
          >
            <IntakeChart records={records} />
          </Panel>
          <Panel title="Course requirements">
            <p className="hint">
              Minimum grade of C · {p.psychology ? 5 : 4} required courses
            </p>
            <div className="rows">
              {courses.slice(0, p.psychology ? 5 : 4).map((c) => (
                <div key={c} className="item">
                  <Icon name="CircleCheck" className="success" />
                  <strong>{c}</strong>
                </div>
              ))}
            </div>
          </Panel>
        </div>
        <Dates p={p} full />
      </div>
    </div>
  );
}
const taskTemplates = [
  "Check transcript review guidelines",
  "Prepare the orientation agenda",
  "Confirm staff availability",
  "Review the prerequisite rubric",
  "Check the document queue",
  "Prepare decision notices",
];
export function Tasks() {
  const { tasks } = useAdmissions(),
    { save } = useUI();
  const [filter, setFilter] = useState("All"),
    [open, setOpen] = useState(false),
    [title, setTitle] = useState(taskTemplates[3]),
    [due, setDue] = useState("2027-01-20");
  const shown = tasks.filter(
    (t) => filter === "All" || t.done === (filter === "Done"),
  );
  return (
    <Panel
      title="My tasks"
      action={
        <Button
          leading={<Icon name="plus" size={17} />}
          onClick={() => setOpen(true)}
        >
          Add task
        </Button>
      }
    >
      <SegmentedControl
        options={["All", "Open", "Done"]}
        onChange={setFilter}
        defaultValue={filter}
        key={filter}
      />
      <div className="rows">
        {shown.map((t) => (
          <div className="item" key={t.id}>
            <div className={"grow " + (t.done ? "complete" : "")}>
              <Checkbox
                label={t.title}
                checked={t.done}
                onCheckedChange={() =>
                  save(
                    { type: "toggleTask", id: t.id },
                    t.done ? "Task reopened" : "Task completed",
                  )
                }
              />
              <small>Due {formatDay(t.due)}</small>
            </div>
            <Tooltip content="Remove task">
              <IconButton
                label={"Remove " + t.title}
                icon="Trash"
                onClick={() =>
                  save({ type: "deleteTask", id: t.id }, "Task removed")
                }
              />
            </Tooltip>
          </div>
        ))}
      </div>
      {!shown.length && (
        <EmptyState
          icon="Checklist"
          title="No tasks here"
          description="Add a task or change your filter."
        />
      )}
      {open && (
        <Dialog
          open
          title="New staff task"
          onOpenChange={setOpen}
          description="Choose a sample task for your personal list."
        >
          <div className="fields">
            <div className="field">
              Task
              <Select
                value={title}
                options={options(taskTemplates)}
                ariaLabel="Task"
                onValueChange={setTitle}
              />
            </div>
            <Input
              label="Due date"
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
            <Button
              disabled={!due}
              onClick={async () => {
                if (await save({ type: "task", title, due }, "Task added")) {
                  setOpen(false);
                  setFilter("All");
                }
              }}
            >
              Save task
            </Button>
          </div>
        </Dialog>
      )}
    </Panel>
  );
}
export function Queue({
  rows,
  onOpen,
}: {
  rows: Applicant[];
  onOpen: (r: Applicant) => void;
}) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("All statuses");
  const shown = rows.filter(
    (r) =>
      (filter === "All statuses" || filter === r.status) &&
      (r.name + " " + r.id).toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="stack compact">
      <div className="between filters">
        <SearchField
          placeholder="Search by name or ID"
          aria-label="Search applications"
          shortcut=""
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          value={filter}
          options={options(["All statuses", ...statuses.slice(1)])}
          ariaLabel="Filter by status"
          onValueChange={setFilter}
        />
      </div>
      {shown.length ? (
        <DataTable rows={shown} onOpen={onOpen} />
      ) : (
        <EmptyState
          icon="search"
          title="No matching applications"
          description="Try a different name or status."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setFilter("All statuses");
                setSearch("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      )}
    </div>
  );
}
