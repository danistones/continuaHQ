import { useState, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import {
  defaultTerm,
  termPeriod,
  fieldNames,
  fieldOptions,
  grades,
  labs,
  type Field,
  type Coursework,
} from "../../convex/recordFields";
import type { Id } from "../../convex/_generated/dataModel";
import { Button, Dialog, Input, Select, Badge, Checkbox } from "../ui";
import { CollegeSearch } from "../onboarding/SchoolPicker";
import { SyllabusUpload } from "./Syllabi";
import {
  manualCourse,
  linkedCourse,
  source,
  type Plan,
  type ReadingRow,
  type Action,
} from "./model";

type Close = { close: (changed?: boolean) => void };
function useSave(close?: Close["close"]) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(save: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await save();
      close?.(true);
    } catch (e) {
      setError(
        e instanceof ConvexError
          ? String(e.data)
          : "Unable to save. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return {
    run,
    busy,
    error: error && (
      <p className="sr-message" role="alert">
        {error}
      </p>
    ),
  };
}
function Pick({
  label,
  choices,
  value,
  change,
}: {
  label: string;
  choices: string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <div className="sr-pick">
      <span>{label}</span>
      <Select
        ariaLabel={label}
        value={value}
        options={[...new Set([...choices, value])].map((v) => ({
          label: v || "Not listed",
          value: v,
        }))}
        onValueChange={change}
      />
    </div>
  );
}
function Editor({
  title,
  detail,
  children,
  save,
  submit,
  close,
  other,
  busy,
  error,
}: {
  title: string;
  detail: string;
  children: ReactNode;
  save: () => void;
  submit: string;
  other?: ReactNode;
  busy: boolean;
  error: ReactNode;
} & Close) {
  return (
    <Dialog
      className="sr-dialog"
      open
      onOpenChange={(o) => {
        if (!o && !busy) close();
      }}
      title={title}
      description={detail}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <fieldset disabled={busy}>{children}</fieldset>
        {error}
        <div className="sr-form-end">
          {other}
          <Button
            disabled={busy}
            type="button"
            variant="ghost"
            onClick={() => close()}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : submit}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
function CourseEditor({ plan, close }: { plan?: Plan } & Close) {
  const save = useMutation(api.records.saveCourse),
    remove = useMutation(api.records.removeCourse);
  const { run, busy, error } = useSave(close);
  const [confirm, setConfirm] = useState(false);
  const [query, setQuery] = useState("");
  const schools = useQuery(api.collegeDirectory.search, { text: query });
  const [school, setSchool] = useState(plan?.school ?? "");
  const [uploading, setUploading] = useState(false);
  const [course, set] = useState<Coursework>(
    plan?.course ?? {
      collegeId: "",
      code: "",
      title: "",
      term: defaultTerm(),
      units: 0,
      grade: "",
      unitSystem: "semester",
      lab: "Unknown",
      status: "In progress",
    },
  );
  const [season, y] = course.term.split(" ");
  const change = (next: Partial<Coursework>) => {
    set({ ...course, ...next });
    setConfirm(false);
  };
  const [units, setUnits] = useState(plan ? String(plan.course.units) : "");
  const version = plan ? { id: plan.id, updatedAt: plan.updatedAt } : {};
  return (
    <Editor
      title={plan ? "Edit course" : "Add course"}
      detail="Student-reported coursework stays separate from transcript grades and points."
      close={close}
      busy={busy || uploading}
      error={error}
      save={() =>
        run(() =>
          save({ ...version, course: { ...course, units: Number(units) } }),
        )
      }
      submit={plan ? "Save changes" : "Save course"}
      other={
        plan && (
          <Button
            type="button"
            variant={confirm ? "danger" : "ghost"}
            disabled={busy || uploading}
            onClick={() =>
              confirm
                ? run(() => remove({ id: plan.id, updatedAt: plan.updatedAt }))
                : setConfirm(true)
            }
          >
            {confirm ? "Confirm removal" : "Remove"}
          </Button>
        )
      }
    >
      <div className="sr-wide sr-college">
        <span>College</span>
        {school ? (
          <div className="sr-split">
            <b>{school}</b>
            <Button
              variant="ghost"
              type="button"
              size="sm"
              onClick={() => {
                setSchool("");
                change({ collegeId: "" });
              }}
            >
              Change
            </Button>
          </div>
        ) : (
          <CollegeSearch
            label="Search colleges"
            remote
            items={schools}
            chosen={[]}
            query={query}
            setQuery={setQuery}
            onSelect={(s) => {
              setSchool(s.name);
              change({ collegeId: s.id });
            }}
          />
        )}
      </div>
      <Pick
        label="Status"
        value={course.status}
        choices={["In progress", "Planned", "Completed"]}
        change={(status) =>
          change({ status: status as Coursework["status"], grade: "" })
        }
      />
      <Input
        label="Course code"
        placeholder="e.g. ENGL C1000"
        required
        maxLength={40}
        value={course.code}
        onChange={(e) => change({ code: e.target.value })}
      />
      <Input
        className="sr-wide"
        label="Course title"
        required
        maxLength={150}
        value={course.title}
        onChange={(e) => change({ title: e.target.value })}
      />
      <Pick
        label="Term"
        value={season}
        choices={["Winter", "Spring", "Summer", "Fall"]}
        change={(v) => change({ term: v + " " + y })}
      />
      <Input
        label="Year"
        type="number"
        required
        min={1900}
        max={2099}
        value={y}
        onChange={(e) => change({ term: season + " " + e.target.value })}
      />
      {course.status === "In progress" &&
        termPeriod(course.term) !== "current" && (
          <p className="sr-wide sr-caution" role="status">
            {termPeriod(course.term) === "future"
              ? "Choose Planned for a future term."
              : "In progress is for classes you’re taking now. Check the term."}
          </p>
        )}
      <Input
        label="Units"
        type="number"
        min={0.001}
        max={60}
        step="any"
        required
        value={units}
        onChange={(e) => setUnits(e.target.value)}
      />
      <Pick
        label="Unit system"
        choices={["semester", "quarter"]}
        value={course.unitSystem}
        change={(v) => change({ unitSystem: v as Coursework["unitSystem"] })}
      />
      <Pick
        label="Lab format"
        choices={labs}
        value={course.lab}
        change={(v) => change({ lab: v as Coursework["lab"] })}
      />
      {course.status === "Completed" && (
        <Pick
          label="Final grade"
          choices={["", ...grades.filter((g) => g !== "I" && g !== "IP")]}
          value={course.grade}
          change={(grade) => change({ grade })}
        />
      )}
      {plan && (
        <SyllabusUpload course={manualCourse(plan)} setBusy={setUploading} />
      )}
    </Editor>
  );
}
function CampusEditor({
  value,
  change,
}: {
  value: string;
  change: (v: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const schools = useQuery(
    api.collegeDirectory.search,
    open ? { text: query } : "skip",
  );
  return (
    <div className="sr-wide sr-college">
      <span>{fieldNames.campus}</span>
      {!open ? (
        <div className="sr-split">
          <b>{value}</b>
          <Button
            variant="ghost"
            type="button"
            size="sm"
            onClick={() => setOpen(true)}
          >
            Change
          </Button>
        </div>
      ) : (
        <>
          <CollegeSearch
            label="Search colleges"
            remote
            items={schools}
            chosen={[]}
            query={query}
            setQuery={setQuery}
            onSelect={(s) => {
              change(s.name);
              setOpen(false);
            }}
          />
          <Button
            size="sm"
            type="button"
            variant="ghost"
            onClick={() => setOpen(false)}
          >
            Keep current college
          </Button>
        </>
      )}
    </div>
  );
}
function CorrectEditor({ row, close }: { row: ReadingRow } & Close) {
  const { doc, item } = row;
  const [values, setValues] = useState(item.values),
    [note, setNote] = useState(item.change?.note ?? "");
  const [reset, setReset] = useState(false);
  const [uploading, setUploading] = useState(false);
  const course = linkedCourse(row);
  const correct = useMutation(api.records.correct);
  const { run, busy, error } = useSave(close);
  const save = (restore = false) =>
    run(() =>
      correct({
        target: doc.target,
        uploadedAt: doc.uploadedAt,
        key: item.key,
        previous: item.change?.at ?? null,
        values,
        note,
        reset: restore,
      }),
    );
  return (
    <Editor
      title={"Correct " + item.label.toLowerCase()}
      detail={source(row)}
      close={close}
      busy={busy || uploading}
      error={error}
      save={() => save()}
      submit="Save correction"
      other={
        item.change && (
          <Button
            variant="ghost"
            type="button"
            disabled={busy || uploading}
            onClick={() => (reset ? save(true) : setReset(true))}
          >
            {reset ? "Confirm restore" : "Restore original"}
          </Button>
        )
      }
    >
      <p className="sr-wide sr-hint">
        Changes appear as student corrections. The uploaded file and admissions
        estimate stay unchanged.
      </p>
      {(Object.keys(item.original) as Field[]).map((key) => {
        const value = values[key] ?? "",
          choices = fieldOptions[key],
          label = fieldNames[key];
        const change = (v: string) => {
          setValues({ ...values, [key]: v });
          setReset(false);
        };
        const original = item.original[key] ?? "";
        return (
          <div
            key={key}
            className={
              ["title", "holder", "issuer", "campus"].includes(key)
                ? "sr-wide"
                : ""
            }
          >
            {key === "campus" ? (
              <CampusEditor value={value} change={change} />
            ) : choices ? (
              <Pick
                label={label}
                choices={key === "grade" ? ["", ...choices] : choices}
                value={value}
                change={change}
              />
            ) : (
              <Input
                label={label}
                maxLength={200}
                placeholder={
                  key === "term"
                    ? "Fall 2027"
                    : key === "date"
                      ? "YYYY-MM-DD"
                      : undefined
                }
                value={value}
                onChange={(e) => change(e.target.value)}
              />
            )}
            {value !== original && (
              <small>Original · {original || "Blank"}</small>
            )}
          </div>
        );
      })}
      {course && <SyllabusUpload course={course} setBusy={setUploading} />}
      <Input
        className="sr-wide"
        label="Correction note (optional)"
        value={note}
        maxLength={400}
        onChange={(e) => setNote(e.target.value)}
      />
    </Editor>
  );
}
function PDFPermissions({ programId }: { programId: Id<"programs"> }) {
  const files = useQuery(api.records.pdfAccess, { programId });
  const setAccess = useMutation(api.records.setPdfAccess);
  const { run, busy, error } = useSave();
  if (!files) return <small role="status">Checking PDF access…</small>;
  if (!files.length)
    return <small>No eligible PDFs linked to this program.</small>;
  const count = files.filter((f) => f.enabled).length;
  return (
    <details className="sr-pdf-share">
      <summary>
        Manage PDF access · {count ? count + " shared" : "None shared"}
      </summary>
      <p>
        Check a PDF to let this program’s admissions staff (administrators,
        directors and coordinators) view the entire file, including personal
        details. Uncheck it to end future previews. Replacements need new
        permission. Signed applications keep their own copies.
      </p>
      {files.map((f) => (
        <div key={f.key}>
          <Checkbox
            checked={f.enabled}
            disabled={busy}
            label={
              <span>
                {f.name}
                <small>Uploaded {new Date(f.at).toLocaleDateString()}</small>
              </span>
            }
            onCheckedChange={(enabled) =>
              run(() => setAccess({ programId, key: f.key, enabled }))
            }
          />
        </div>
      ))}
      {error}
    </details>
  );
}
function Sharing({ close }: Close) {
  const options = useQuery(api.records.sharing, {});
  const update = useMutation(api.records.setShared);
  const { run, busy, error } = useSave();
  return (
    <Dialog
      title="Record access"
      className="sr-dialog"
      open
      onOpenChange={(o) => {
        if (!o && !busy) close();
      }}
    >
      <p className="sr-hint">
        Staff in shared programs can view your name, target cohort, provisional
        points, coursework, corrections and relevant document details, including
        sensitive evidence and future updates. Access is read-only. You choose
        which original PDFs to share below.
      </p>
      {!options ? (
        <p role="status">Loading programs…</p>
      ) : options.length ? (
        options.map((o) => (
          <section className="sr-grant" key={o.programId}>
            <div className="sr-split">
              <div>
                <b>
                  {o.label}
                  {o.cohort && " · " + o.cohort}
                </b>{" "}
                {o.active !== false && !o.shared && <Badge>Private</Badge>}
              </div>
              {o.active === false ? (
                <Badge>Inactive</Badge>
              ) : o.shared ? (
                <Badge tone="positive">Shared</Badge>
              ) : (
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    run(() => update({ programId: o.programId, enabled: true }))
                  }
                >
                  Share record
                </Button>
              )}
            </div>
            {o.active && o.shared && <PDFPermissions programId={o.programId} />}
          </section>
        ))
      ) : (
        <p className="sr-grant">
          No programs currently have access to your record.
        </p>
      )}
      {error}
    </Dialog>
  );
}
export function Editors({ action, close }: { action: Action } & Close) {
  if (action.kind === "plan")
    return <CourseEditor plan={action.plan} close={close} />;
  if (action.kind === "correction")
    return <CorrectEditor row={action.row} close={close} />;
  return <Sharing close={close} />;
}
