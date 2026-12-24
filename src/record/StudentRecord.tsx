import { useState, useMemo, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { generic } from "../../convex/intake";
import {
  courseAnchor,
  fieldNames,
  type Field,
  type RecordItem,
} from "../../convex/recordFields";
import { useGuide, type Guide } from "../../program-review/useGuide";
import { pilotSlug } from "../guideRoutes";
import {
  Badge,
  Button,
  Icon,
  SearchField,
  Select,
  Tabs,
  Tile,
  Toast,
} from "../ui";
import { SourceInfo } from "../onboarding/DocumentReading";
import { CourseHistory, FitPicker, type Program } from "./Controls";
import { SyllabusList } from "./Syllabi";
import { Editors } from "./Editors";
import {
  linkedCourse,
  manualCourse,
  docKey,
  docLabel,
  groupRows,
  rowsFor,
  source,
  type Action,
  type ClassRow,
  type DocumentRow,
  type ReadingRow,
  type StudentData,
} from "./model";
import "./record.css";

type Access = { home: () => void; documents: () => void };
type Edit = ((action: Action) => void) | undefined;
type PageProps = { data: StudentData; access?: Access };
const options = (labels: string[]) =>
  labels.map((label) => ({ value: label, label }));
function Loading() {
  return (
    <p className="setup-summary" role="status">
      Loading student record…
    </p>
  );
}
export default function StudentRecord(access: Access) {
  const data = useQuery(api.records.mine, {});
  return data ? <RecordPage data={data} access={access} /> : <Loading />;
}
export function StaffRecords({ programId }: { programId: Id<"programs"> }) {
  const [selected, set] = useState<Id<"recordShares">>();
  const [search, filter] = useState("");
  const roster = useQuery(api.records.roster, { programId });
  const record = useQuery(
    api.records.shared,
    selected ? { programId, shareId: selected } : "skip",
  );
  if (!roster) return <Loading />;
  if (selected && roster.some((x) => x.shareId === selected) && record !== null)
    return (
      <>
        <Button
          className="justify-self-start"
          variant="ghost"
          leading={<Icon name="ChevronLeft" size={16} />}
          onClick={() => set(undefined)}
        >
          Shared records
        </Button>
        {record ? <RecordPage key={selected} data={record} /> : <Loading />}
      </>
    );
  const list = roster.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase().trim()),
  );
  return (
    <section className="sr-panel sr-roster">
      <div className="sr-split">
        <h2>Shared student records</h2>
        {!!roster.length && (
          <SearchField
            shortcut=""
            placeholder="Find a student"
            aria-label="Find a student"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        )}
      </div>
      {!list.length && (
        <p className="sr-hint">
          {roster.length
            ? "No matching students."
            : "No students have shared a record with this program."}
        </p>
      )}
      {list.map((row) => (
        <div key={row.shareId} className="sr-entry sr-split">
          <b>{row.name}</b>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => set(row.shareId)}
          >
            View record
          </Button>
        </div>
      ))}
    </section>
  );
}
// Only published mappings are eligible for the selected pathway.
function GuideRecord(props: PageProps) {
  const { guide, error } = useGuide(pilotSlug);
  return (
    <RecordView
      {...props}
      guide={guide}
      loading={!guide && !error}
      failed={error}
    />
  );
}
function RecordPage(props: PageProps) {
  return props.access || props.data.programs.some((p) => p.id === generic) ? (
    <GuideRecord {...props} />
  ) : (
    <RecordView {...props} />
  );
}

function statusTone(status: string) {
  switch (status) {
    case "Grade pending":
      return "warning";
    case "No credit":
      return "negative";
    case "Planned":
    case "In progress":
      return "accent";
    case "Completed":
      return "positive";
    default:
      return "neutral";
  }
}
function courseCountText(n: number) {
  return n === 1 ? "1 course" : n + " courses";
}
function Row({
  row,
  edit,
  mapped,
  syllabi,
}: {
  syllabi: Set<string>;
  row: ClassRow;
  edit: Edit;
  mapped: boolean;
}) {
  const { values: v, reading, plan, status, links } = row;
  const note = reading?.item.change;
  const ref = reading
    ? linkedCourse(reading)
    : plan
      ? manualCourse(plan)
      : undefined;
  const hasSyllabus = !!ref && syllabi.has(courseAnchor(ref));
  return (
    <tr data-state={status}>
      <td>
        <div className="sr-code">
          <b>{v.code}</b>
          {note && <Badge tone="warning">Corrected</Badge>}
          {hasSyllabus && <Badge tone="neutral">Syllabus</Badge>}
        </div>
        <span className="sr-desc">{v.title || "Title unavailable"}</span>
      </td>
      <td data-label="Units">
        {v.units}{" "}
        <span className="sr-desc">
          {v.unitSystem === "quarter" ? "qtr" : "sem"}
        </span>
      </td>
      <td data-label="Grade">
        <b>{v.grade === "IP" ? "—" : v.grade || "—"}</b>
      </td>
      <td data-label="Status">
        <Badge tone={statusTone(status)}>{status}</Badge>
      </td>
      <td data-label="Program">
        {links.length ? (
          links.map((l) => (
            <div key={l.kind + l.title}>
              <div className="sr-code">
                <Badge
                  tone={
                    l.caution
                      ? "warning"
                      : l.kind === "Supplemental"
                        ? "accent"
                        : "positive"
                  }
                >
                  {l.kind}
                </Badge>
                <SourceInfo
                  label={l.title + " match details"}
                  text={l.detail}
                />
              </div>
              <span className="sr-desc">{l.title}</span>
              {l.caution && <span className="sr-caution"> · {l.caution}</span>}
            </div>
          ))
        ) : (
          <span className="sr-desc">{mapped ? "No match" : "N/A"}</span>
        )}
      </td>
      <td data-label="Source">
        <div className="sr-code">
          {reading ? (
            <>
              {reading.doc.target.kind === "school" ? "Transcript" : "Document"}
              <SourceInfo
                label={"Source for " + v.code}
                text={[
                  source(reading),
                  v.lab && v.lab !== "Unknown" ? "Lab · " + v.lab : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            </>
          ) : (
            <>
              <div className="sr-manual">
                <b>
                  <Icon name="Pencil" size={15} />
                  Manual
                </b>
                <span className="sr-desc">No transcript yet</span>
                {v.lab && v.lab !== "Unknown" && (
                  <span className="sr-desc">{v.lab}</span>
                )}
              </div>
            </>
          )}
        </div>
      </td>
      {edit && (
        <td>
          <Button
            variant="ghost"
            size="sm"
            aria-label={
              (reading ? "Correct " : "Edit ") + v.code + " · " + row.term
            }
            onClick={() =>
              edit(
                reading
                  ? { kind: "correction", row: reading }
                  : { kind: "plan", plan },
              )
            }
          >
            {reading ? "Correct" : "Edit"}
          </Button>
        </td>
      )}
    </tr>
  );
}
function Classes({
  rows,
  edit,
  mapped,
  fitFirst,
  syllabi,
}: {
  fitFirst: boolean;
  syllabi: Set<string>;
  rows: ClassRow[];
  edit: Edit;
  mapped: boolean;
}) {
  return groupRows(rows, fitFirst).map(({ school, terms }) => (
    <details key={school} open className="sr-school">
      <summary>
        <Icon name="chevron-down" size={18} />
        <span>{school}</span>
        <small>
          {courseCountText(terms.reduce((n, t) => n + t.classes.length, 0))}
        </small>
      </summary>
      {terms.map(({ term, classes }) => (
        <details open key={term} className="sr-term">
          <summary>
            <Icon name="chevron-down" size={16} />
            {term}
            <small>{classes.length}</small>
          </summary>
          <table className="sr-table" aria-label={school + " · " + term}>
            <thead>
              <tr>
                <th>Course</th>
                <th>Units</th>
                <th>Grade</th>
                <th>Status</th>
                <th>Program fit</th>
                <th>Source</th>
                {edit && (
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {classes.map((row) => (
                <Row
                  key={row.id}
                  row={row}
                  edit={edit}
                  mapped={mapped}
                  syllabi={syllabi}
                />
              ))}
            </tbody>
          </table>
        </details>
      ))}
    </details>
  ));
}
function display(item: RecordItem) {
  const v = item.values;
  return (
    Object.entries(v)
      .filter(([key, x]) => x && key !== "page")
      .map(([k, x]) => {
        if (k === "score") return x + "%";
        if (k === "units") return x + " units";
        if (k === "points") return x + " grade points";
        if (k === "hours") return x + " hours";
        return x;
      })
      .join(" · ") || "No details detected"
  );
}
function EditLink({ edit, row }: { edit: Edit; row: ReadingRow }) {
  return edit ? (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => edit({ kind: "correction", row })}
    >
      Correct
    </Button>
  ) : null;
}
function Documents({
  docs,
  edit,
  program,
  show,
}: {
  docs: DocumentRow[];
  edit: Edit;
  program?: string;
  show: (key: string) => void;
}) {
  return (
    <div className="sr-files">
      {!docs.length && <p className="sr-empty">No documents yet.</p>}
      {docs.map((doc) => {
        const { target, items } = doc;
        const courseCount = items.filter((i) =>
          i.key.startsWith("course-"),
        ).length;
        const meta = items.filter((i) => !i.key.startsWith("course-"));
        const summary = meta
          .filter((i) => /^(exam|award)-/.test(i.key))
          .map((i) => (i.values.score ? i.values.score + "%" : i.values.title))
          .join(" · ");
        const warning =
          doc.nameMatch === "different"
            ? "Check name"
            : doc.uploadedAt === null
              ? "Missing"
              : !doc.readable
                ? "Check file"
                : doc.needsAttention
                  ? "Check details"
                  : "";
        return (
          <details key={docKey(doc)} className="sr-file">
            <summary>
              <Icon name="chevron-down" size={16} />
              <div>
                <b>{docLabel(doc)}</b>
                <div className="sr-desc">
                  {target.kind === "school"
                    ? "Transcript"
                    : target.kind === "teas"
                      ? "Entrance exam"
                      : "Supporting document"}
                  {courseCount > 0 && " · " + courseCountText(courseCount)}
                  {doc.uploadedAt !== null &&
                    " · " +
                      new Date(doc.uploadedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                </div>
                {doc.requirement && <div>For {doc.requirement}</div>}
                {summary && <div>{summary}</div>}
              </div>
              {program && doc.linked.includes(program) && (
                <Badge tone="accent">Program file</Badge>
              )}
              <Badge tone={warning ? "warning" : "positive"}>
                {warning || "Uploaded"}
              </Badge>
            </summary>
            <div className="sr-file-body">
              {doc.name && <div className="sr-desc">{doc.name}</div>}
              {warning && (
                <p className="sr-caution">
                  {warning === "Check name"
                    ? "The name read from this file differs from the profile."
                    : warning === "Missing"
                      ? "A transcript is still needed."
                      : warning === "Check details"
                        ? "No coursework or test scores could be read. Check the original file."
                        : "The reader could not verify this file."}
                </p>
              )}
              {courseCount > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => show(docKey(doc))}
                >
                  View courses
                </Button>
              )}
              {meta.map((item) => (
                <div className="sr-entry sr-split" key={item.key}>
                  <div>
                    <div className="sr-code">
                      <b>{item.label}</b>
                      {item.change && <Badge tone="warning">Corrected</Badge>}
                      <SourceInfo
                        label={"Source for " + item.label}
                        text={source({ doc, item })}
                      />
                    </div>
                    {display(item)}
                  </div>
                  <EditLink edit={edit} row={{ doc, item }} />
                </div>
              ))}
              {!meta.length && !courseCount && !warning && (
                <p className="sr-hint">No structured details available.</p>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
function Corrections({ changes, edit }: { changes: ReadingRow[]; edit: Edit }) {
  return (
    <div className="sr-files">
      {!changes.length ? (
        <p className="sr-empty">No corrections to uploaded records.</p>
      ) : (
        <p className="sr-hint">
          Student corrections appear in this record only. Original readings
          still determine estimated points.
        </p>
      )}
      {changes.map(({ doc, item }) => (
        <div key={docKey(doc) + item.key} className="sr-change">
          <div className="sr-split">
            <div className="sr-code">
              <b>{item.values.code || item.label}</b>
              <Badge tone="warning">Student correction</Badge>
              <SourceInfo
                label="Original document"
                text={source({ doc, item })}
              />
            </div>
            <EditLink edit={edit} row={{ doc, item }} />
          </div>
          <div className="sr-desc">
            {docLabel(doc)} · {new Date(item.change!.at).toLocaleDateString()}
          </div>
          {(Object.keys(item.change!.values) as Field[]).map((key) => (
            <div className="sr-delta" key={key}>
              <span>{fieldNames[key]}</span>
              <del>{item.original[key] || "Blank"}</del>
              <span aria-label="changed to">→</span>
              <b>{item.values[key] || "Blank"}</b>
            </div>
          ))}
          {item.change!.note && <p>{item.change!.note}</p>}
        </div>
      ))}
    </div>
  );
}
function RecordView({
  data,
  access,
  guide,
  loading,
  failed,
}: PageProps & { guide?: Guide; loading?: boolean; failed?: boolean }) {
  const [action, setAction] = useState<Action>();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const timeout = window.setTimeout(() => setSaved(false), 3000);
    return () => window.clearTimeout(timeout);
  }, [saved]);
  const [tab, setTab] = useState("courses");
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("All statuses"),
    [scope, setScope] = useState("All courses"),
    [file, setFile] = useState("");
  const [selection, setSelection] = useState<Program>();
  const [fitFirst, setFitFirst] = useState(false);
  const current = access ? selection : data.programs[0];
  const syllabi = new Set(data.syllabi.map((f) => f.anchor));
  const active = current?.id === generic ? guide : undefined;
  const { rows, reconciled } = useMemo(
    () => rowsFor(data, active),
    [data, active],
  );
  const changes = data.documents
    .flatMap((doc) =>
      doc.items.flatMap((item) => (item.change ? [{ doc, item }] : [])),
    )
    .sort((a, b) => b.item.change!.at - a.item.change!.at);
  const files = data.documents.filter((d) => d.uploadedAt !== null);
  const exams = files.flatMap((d) =>
    d.items.filter((i) => i.key.startsWith("exam-")),
  );
  const exam = exams.length === 1 ? exams[0] : undefined;
  const pending = rows.filter((r) => r.status === "Grade pending").length;
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const relevant = rows.filter((r) => r.links.length).length;
  const edit = access ? setAction : undefined;
  const selectedDoc = data.documents.find((d) => docKey(d) === file);
  const list = rows.filter(
    (r) =>
      (!selectedDoc || r.reading?.doc === selectedDoc) &&
      (status === "All statuses" || r.status === status) &&
      (scope === "All courses" ||
        !active ||
        r.links.some((l) => scope === "Program courses" || l.kind === scope)) &&
      [
        r.school,
        r.term,
        r.values.code,
        r.values.title,
        ...r.links.map((l) => l.title),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  function clear() {
    setQuery("");
    setFile("");
    setScope("All courses");
    setStatus("All statuses");
  }
  const classes = (
    <>
      {current && (
        <div className="sr-fit sr-split">
          <span>
            <b>{current.college}</b> · {current.name}
          </span>
          {active && (
            <Button
              size="sm"
              variant={fitFirst ? "secondary" : "ghost"}
              aria-pressed={fitFirst}
              leading={<Icon name="ArrowUpDownBulk" size={16} />}
              onClick={() => setFitFirst(!fitFirst)}
            >
              {fitFirst ? "Program fit first" : "Sort by program fit"}
            </Button>
          )}
        </div>
      )}
      <div className="sr-toolbar">
        <SearchField
          aria-label="Search coursework"
          shortcut=""
          placeholder="Course, college or term"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select
          ariaLabel="Program relevance"
          disabled={!active}
          value={active ? scope : "All courses"}
          options={options([
            "All courses",
            "Program courses",
            "Prerequisite",
            "Supplemental",
          ])}
          onValueChange={setScope}
        />
        <Select
          ariaLabel="Course status"
          value={status}
          options={options([
            "All statuses",
            "Grade pending",
            "In progress",
            "Planned",
            "Completed",
            "No credit",
            "Withdrawn",
            "Audit",
          ])}
          onValueChange={setStatus}
        />
        <span className="sr-desc" role="status">
          {list.length === rows.length
            ? courseCountText(rows.length)
            : list.length + " of " + courseCountText(rows.length)}
        </span>
        {(selectedDoc ||
          query ||
          status !== "All statuses" ||
          scope !== "All courses") && (
          <Button size="sm" variant="ghost" onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>
      {selectedDoc && (
        <div className="sr-notice">Courses from {docLabel(selectedDoc)}</div>
      )}
      {pending > 0 &&
        status !== "Grade pending" &&
        !selectedDoc &&
        !query &&
        status === "All statuses" &&
        scope === "All courses" && (
          <div className="sr-notice">
            <span>
              <b>
                {pending === 1
                  ? "1 grade pending"
                  : pending + " grades pending"}
              </b>{" "}
              · Check the original transcript for updates.
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStatus("Grade pending")}
            >
              Show courses
            </Button>
          </div>
        )}
      {!list.length ? (
        <div className="sr-empty">
          {rows.length
            ? "No courses match these filters."
            : access
              ? "No courses yet. Add coursework or upload a transcript in Documents."
              : "No courses available."}
        </div>
      ) : (
        <Classes
          rows={list}
          edit={edit}
          mapped={!!active}
          fitFirst={fitFirst && !!active}
          syllabi={syllabi}
        />
      )}
      {!!reconciled.length && (
        <details className="sr-reconciled">
          <summary>
            Also on a transcript · {reconciled.length} student entries
          </summary>
          <p className="sr-hint">
            The transcript takes priority. These entries are excluded from
            course counts.
          </p>
          {reconciled.map((plan) => (
            <div key={plan.id} className="sr-split sr-entry">
              <span>
                {plan.course.code} · {plan.school} · {plan.course.term} ·{" "}
                {plan.course.status}
              </span>
              {edit && (
                <Button
                  variant="ghost"
                  onClick={() => edit({ kind: "plan", plan })}
                >
                  Edit
                </Button>
              )}
            </div>
          ))}
        </details>
      )}
    </>
  );
  return (
    <div className="student-record">
      {access && (
        <div className="sr-split">
          <Button
            variant="secondary"
            leading={<Icon name="ChevronLeft" size={16} />}
            onClick={access.home}
          >
            {data.setupPending ? "Continue setup" : "Student profile"}
          </Button>
          {!data.setupPending && (
            <Button
              variant="ghost"
              size="sm"
              leading={<Icon name="LockBulk" size={16} />}
              onClick={() => setAction({ kind: "share" })}
            >
              Record access
            </Button>
          )}
        </div>
      )}
      <div className="sr-heading sr-split">
        <div>{access ? <h1>Student record</h1> : <h2>Student record</h2>}</div>
        {access ? (
          <div className="sr-buttons">
            <FitPicker
              current={current}
              select={(p) => {
                setSelection(p);
                setFitFirst(false);
                clear();
                setTab("courses");
              }}
            />
            <Button
              leading={<Icon name="plus" size={16} />}
              onClick={() => setAction({ kind: "plan" })}
            >
              Add course
            </Button>
          </div>
        ) : (
          <Badge tone="neutral">Read only</Badge>
        )}
      </div>
      <section className="sr-insights sr-panel" aria-label="Record overview">
        <div className="sr-program">
          <Tile icon="UserCheckBulk" />
          <div>
            <small>Legal name</small>
            <div>
              <b>{data.studentName || "Name pending"}</b>
            </div>
          </div>
        </div>
        <div className="sr-metrics">
          {[
            ["Courses", rows.length],
            ["Program related", active ? relevant : "N/A"],
            ["In progress", count("In progress")],
            ["Planned", count("Planned")],
            ["Documents", files.length + data.syllabi.length],
            [
              exams.length > 1
                ? "TEAS attempts"
                : exam?.change
                  ? "TEAS (edited)"
                  : "TEAS score",
              exam ? exam.values.score + "%" : exams.length || "—",
            ],
          ].map(([k, n]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{n}</b>
            </div>
          ))}
        </div>
      </section>
      {current && !active && (
        <p className="sr-hint" role="status">
          {current?.id === generic && loading
            ? "Checking program matches…"
            : current?.id === generic && failed
              ? "Couldn’t load program rules. Refresh to try again."
              : "Course matching is unavailable for this pathway."}
        </p>
      )}
      <section className="sr-panel sr-main">
        <Tabs
          ariaLabel="Student record sections"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: "courses", label: "Coursework", content: classes },
            {
              value: "docs",
              label: "Documents",
              content: (
                <>
                  {access && (
                    <div className="sr-split sr-manage">
                      <b>Uploaded documents</b>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={access.documents}
                      >
                        {data.setupPending
                          ? "Continue setup"
                          : "Manage documents"}
                      </Button>
                    </div>
                  )}
                  <Documents
                    docs={data.documents}
                    edit={edit}
                    program={current?.id}
                    show={(key) => {
                      clear();
                      setFile(key);
                      setTab("courses");
                    }}
                  />
                  <SyllabusList files={data.syllabi} owner={!!access} />
                </>
              ),
            },
            {
              value: "corrections",
              label:
                "Corrections" +
                (changes.length ? " (" + changes.length + ")" : ""),
              content: (
                <>
                  <Corrections changes={changes} edit={edit} />
                  {access && <CourseHistory />}
                </>
              ),
            },
          ]}
        />
      </section>
      {tab === "courses" && (
        <small className="sr-hint">
          {current
            ? "Student entries and corrections don’t change documented points."
            : "Select a college and program to see how your courses fit."}
        </small>
      )}
      {saved && !action && (
        <div className="sr-saved" role="status">
          <Toast message="Student record updated" />
        </div>
      )}
      {action && access && (
        <Editors
          action={action}
          close={(changed) => {
            if (changed) {
              if (
                action.kind === "plan" ||
                (tab === "courses" && !list.length)
              ) {
                clear();
                setTab("courses");
              }
              setSaved(true);
            }
            setAction(undefined);
          }}
        />
      )}
    </div>
  );
}
