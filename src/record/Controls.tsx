import { GridPending } from "../auth/SessionPending";
import { useState } from "react";
import { usePaginatedQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { schools } from "../../convex/adnSchools";
import { offerings } from "../../convex/intake";
import { fieldNames, type Field } from "../../convex/recordFields";
import { Button, Dialog, Icon, Select } from "../ui";
import { CollegeSearch } from "../onboarding/SchoolPicker";
import type { StudentData } from "./model";

export type Program = StudentData["programs"][number];
function programsAt(college: string) {
  return offerings([college])
    .filter((p) => !p.unavailable)
    .map(({ id, college, name }) => ({ id, college, name }));
}
export function FitPicker({
  current,
  select,
}: {
  current?: Program;
  select: (p?: Program) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [college, setCollege] = useState("");
  const [program, setProgram] = useState("");
  const choices = programsAt(college);
  const selected = choices.find((p) => p.id === program);
  function choose(p?: Program) {
    select(p);
    setOpen(false);
  }
  return (
    <>
      <Button
        variant="secondary"
        leading={<Icon name="BuildingBankBulk" size={17} />}
        onClick={() => {
          setCollege(current?.id.split(":")[0] ?? "");
          setProgram(current?.id ?? "");
          setQuery("");
          setOpen(true);
        }}
      >
        {current ? "Change program" : "Select program"}
      </Button>
      {open && (
        <Dialog
          open
          onOpenChange={setOpen}
          title="Program fit"
          description="Compare courses without changing your saved interests."
          className="sr-dialog"
        >
          <div className="sr-college">
            <span>College</span>
            {college ? (
              <div className="sr-split">
                <b>{schools.find((s) => s.id === college)?.name}</b>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCollege("");
                    setProgram("");
                  }}
                >
                  Change
                </Button>
              </div>
            ) : (
              <CollegeSearch
                label="Search colleges"
                items={schools}
                chosen={[]}
                query={query}
                setQuery={setQuery}
                onSelect={(s) => {
                  setCollege(s.id);
                  const opts = programsAt(s.id);
                  setProgram(opts.length === 1 ? opts[0].id : "");
                }}
              />
            )}
          </div>
          {college && (
            <div className="sr-pick sr-path">
              <span>Program</span>
              <Select
                ariaLabel="Program"
                value={program}
                options={[
                  ...(!program
                    ? [{ label: "Choose a program", value: "" }]
                    : []),
                  ...choices.map((p) => ({ label: p.name, value: p.id })),
                ]}
                onValueChange={setProgram}
              />
            </div>
          )}
          <div className="sr-form-end">
            {current && (
              <Button size="sm" variant="ghost" onClick={() => choose()}>
                Clear program
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!selected}
              onClick={() => choose(selected)}
            >
              Show fit
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
const labels: Record<string, string> = {
  ...fieldNames,
  status: "Status",
  note: "Note",
};
export function CourseHistory() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.records.history,
    {},
    { initialNumItems: 15 },
  );
  return (
    <div className="sr-files">
      <h3 className="sr-history-title">Course history</h3>
      {status === "LoadingFirstPage" ? (
        <GridPending label="Loading changes" />
      ) : !results.length ? (
        <p className="sr-hint">
          Course edits and restorations will appear here.
        </p>
      ) : null}
      {results.map(({ id, at, action, before, after, manualId }) => {
        const current = after.code ? after : before;
        const fields = [
          ...new Set([...Object.keys(before), ...Object.keys(after)]),
        ].filter(
          (k) => k !== "collegeId" && (before[k] || "") !== (after[k] || ""),
        );
        return (
          <details key={id} className="sr-file">
            <summary>
              <Icon name="chevron-down" size={16} />
              <div>
                <b>
                  {current.code} ·{" "}
                  {action === "Corrected" || action === "Edited"
                    ? fields.map((k) => labels[k] ?? k).join(", ") || action
                    : action}
                </b>
                <div className="sr-desc">
                  {current.campus} · {current.term}
                </div>
              </div>
              <span className="sr-desc">
                {manualId ? "Manual entry" : "Transcript correction"} ·{" "}
                {new Date(at).toLocaleString()}
              </span>
            </summary>
            <div className="sr-file-body">
              {fields.map((k) => (
                <div className="sr-delta" key={k}>
                  <span>{labels[k] ?? fieldNames[k as Field] ?? k}</span>
                  <del>{before[k] || "—"}</del>
                  <span aria-label="changed to">→</span>
                  <b>{after[k] || "—"}</b>
                </div>
              ))}
              {!fields.length && <p className="sr-desc">No fields changed.</p>}
            </div>
          </details>
        );
      })}
      {status === "CanLoadMore" && (
        <Button variant="ghost" onClick={() => loadMore(15)}>
          Show older changes
        </Button>
      )}
    </div>
  );
}
