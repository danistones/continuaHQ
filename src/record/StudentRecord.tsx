import { SessionPending, GridPending } from "../auth/SessionPending";
import { ContinuaId, ReceiptCodes } from "./RecordIdentity";
import { useState, useMemo, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { generic, pathwayLabel } from "../../convex/intake";
import {
  courseAnchor,
  fieldNames,
  type Field,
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
import { ChangeMarker } from "./ChangeMarker";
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
  type ReadingRow,
  type StudentData,
} from "./model";
import "./record.css";

type Access = { home: () => void; initialFile?: string };
type Edit = ((action: Action) => void) | undefined;
type PageProps = {
  data: StudentData & {
    continuaId?: string;
    receipts?: { code: string; date: string; program: string }[];
  };
  access?: Access;
};
const options = (labels: string[]) =>
  labels.map((label) => ({ value: label, label }));
function Loading() {
  return <GridPending label="Loading student record" />;
}
export default function StudentRecord(access: Access) {
  const data = useQuery(api.records.mine, {});
  return data ? <RecordPage data={data} access={access} /> : <SessionPending />;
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
            : "No student records are shared with this program yet."}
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
  const { guide, error } = useGuide(
    pilotSlug,
    props.data.programs.find((p) => p.id === generic)?.cohort,
  );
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
    case "Check sources":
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
  const item = reading?.item;
  const hasSyllabus =
    row.manualSources.some((p) => syllabi.has(courseAnchor(manualCourse(p)))) ||
    row.sources.some((source) => {
      const ref = linkedCourse(source);
      return ref && syllabi.has(courseAnchor(ref));
    });
  return (
    <tr data-state={status}>
      <td>
        <div className="sr-code">
          <b>{v.code}</b>
          <ChangeMarker
            item={item}
            fields={["code", "campus", "term"]}
            includeNote
          />
          {row.attempts && (
            <span className="sr-attempt">
              {"Attempt " +
                row.attempts.index +
                " of " +
                row.attempts.terms.length}
              <SourceInfo
                label={"Other terms · " + v.code}
                text={row.attempts.terms.join("\n")}
              />
            </span>
          )}
          {hasSyllabus && <Badge tone="neutral">Syllabus</Badge>}
        </div>
        <span className="sr-desc">{v.title || "Title unavailable"}</span>
        <ChangeMarker item={item} fields={["title"]} />
        {v.lab && v.lab !== "Unknown" && (
          <div className="sr-lab">
            {v.lab === "No lab" ? "No lab" : "Lab · " + v.lab}
            <ChangeMarker item={item} fields={["lab"]} />
          </div>
        )}
      </td>
      <td data-label="Units">
        {v.units && v.unitSystem ? (
          <>
            {v.units}{" "}
            <span className="sr-desc">
              {v.unitSystem === "quarter" ? "qtr" : "sem"}
            </span>
          </>
        ) : (
          "—"
        )}
        <ChangeMarker
          item={v.units && v.unitSystem ? item : undefined}
          fields={["units", "unitSystem"]}
        />
      </td>
      <td data-label="Grade">
        <b>{v.grade === "IP" ? "—" : v.grade || "—"}</b>
        {
          <ChangeMarker
            item={row.conflicts.includes("grade") ? undefined : item}
            fields={["grade"]}
          />
        }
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
          <span className="sr-desc">
            {row.conflicts.length && mapped
              ? "Pending"
              : mapped
                ? "No match"
                : "N/A"}
          </span>
        )}
      </td>
      <td data-label="Source">
        <div className="sr-code">
          {reading ? (
            <>
              {row.sources.length > 1
                ? row.sources.length + " sources"
                : reading.doc.target.kind === "school"
                  ? "Transcript"
                  : "Document"}
              <SourceInfo
                label={"Source for " + v.code}
                text={[
                  ...row.sources.map(source),
                  ...row.manualSources.map(
                    (p) => "Matched manual entry · " + p.course.code,
                  ),
                ].join("\n")}
              />
              <ChangeMarker item={item} fields={["page"]} />
            </>
          ) : (
            <>
              <div className="sr-manual">
                <b>
                  <Icon name="Pencil" size={15} />
                  Manual
                </b>
                <span className="sr-desc">No transcript yet</span>
              </div>
            </>
          )}
        </div>
      </td>
      {edit && (
        <td>
          {row.conflicts.length ? (
            <span className="sr-desc">See sources above</span>
          ) : (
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
          )}
        </td>
      )}
    </tr>
  );
}
function SourceReview({ rows, edit }: { rows: ClassRow[]; edit: Edit }) {
  const overlaps = rows
    .filter((r) => r.sources.length + r.manualSources.length > 1)
    .sort((a, b) => b.conflicts.length - a.conflicts.length);
  if (!overlaps.length) return null;
  const hasConflict = overlaps.some((r) => r.conflicts.length);
  return (
    <details
      key={String(hasConflict)}
      className="sr-overlaps"
      open={hasConflict}
    >
      <summary>
        <Icon name="chevron-down" size={16} />
        {hasConflict ? "Check conflicting sources" : "Matching sources"} ·{" "}
        {courseCountText(overlaps.length)}
      </summary>
      <p className="sr-hint">
        Each course counts once per college and term. Uploaded records take
        priority over manual entries.
      </p>
      {overlaps.map((row) => (
        <div key={row.id} className="sr-entry">
          <b>
            {row.values.code} · {row.school} · {row.term}
          </b>
          {row.conflicts.length > 0 && (
            <p className="sr-caution">
              Check{" "}
              {row.conflicts
                .map((k) => fieldNames[k as Field].toLowerCase())
                .join(", ")}
            </p>
          )}
          {row.sources.map((sourceRow) => {
            const { doc, item } = sourceRow;
            const v = item.values;
            return (
              <div className="sr-split" key={docKey(doc) + item.key}>
                <div>
                  <span>
                    {docLabel(doc)} · {v.code} {v.title} · Page {v.page} ·{" "}
                    {v.units} {v.unitSystem} units · {v.grade || "No grade"}
                    {v.lab && v.lab !== "Unknown" && " · " + v.lab}
                  </span>
                  <ChangeMarker item={item} />
                  <SourceInfo label="File details" text={source(sourceRow)} />
                </div>
                <EditLink edit={edit} row={sourceRow} />
              </div>
            );
          })}
          {row.manualSources.map((plan) => (
            <div className="sr-split" key={plan.id}>
              <div>
                Manual · {plan.course.code} {plan.course.title} ·{" "}
                {plan.course.units} {plan.course.unitSystem} units ·{" "}
                {plan.course.grade || plan.course.status}
                {plan.course.lab &&
                  plan.course.lab !== "Unknown" &&
                  " · " + plan.course.lab}
              </div>
              {edit && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => edit({ kind: "plan", plan })}
                >
                  Edit
                </Button>
              )}
            </div>
          ))}
        </div>
      ))}
    </details>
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
function Corrections({ changes, edit }: { changes: ReadingRow[]; edit: Edit }) {
  return (
    <div className="sr-files">
      {!changes.length ? (
        <p className="sr-empty">No corrections to uploaded records.</p>
      ) : (
        <p className="sr-hint">
          Student edits are shown alongside the original values. Estimates use
          the original documents.
        </p>
      )}
      {changes.map(({ doc, item }) => (
        <div key={docKey(doc) + item.key} className="sr-change">
          <div className="sr-split">
            <div className="sr-code">
              <b>{item.values.code || item.label}</b>
              <ChangeMarker item={item} />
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
function RecordAccessButton({ open }: { open: () => void }) {
  const options = useQuery(api.records.sharing, {});
  const pending = options?.some((o) => o.needsNotice);
  return (
    <Button
      variant={pending ? "secondary" : "ghost"}
      size="sm"
      leading={<Icon name="LockBulk" size={16} />}
      onClick={open}
    >
      {pending ? "Review updated file access" : "Record access"}
    </Button>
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
    [file, setFile] = useState(access?.initialFile ?? "");
  const [selection, setSelection] = useState<Program>();
  const [fitFirst, setFitFirst] = useState(false);
  const current = access
    ? (data.programs.find((p) => p.id === selection?.id) ?? selection)
    : data.programs[0];
  const syllabi = new Set(data.syllabi.map((f) => f.anchor));
  const active = current?.id === generic ? guide : undefined;
  const { rows } = useMemo(() => rowsFor(data, active), [data, active]);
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
      (!selectedDoc || r.sources.some((s) => s.doc === selectedDoc)) &&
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
            <b>{current.college}</b> · {pathwayLabel(current)}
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
            "Check sources",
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
      {changes.some(({ item }) => item.key.startsWith("course-")) && (
        <div className="sr-legend">
          <Icon name="Edit" size={15} /> Student edit · Hover or tap for the
          original value
        </div>
      )}
      {selectedDoc && (
        <div className="sr-notice">Courses from {docLabel(selectedDoc)}</div>
      )}
      <SourceReview rows={list} edit={edit} />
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
              ? "No courses yet. Add a course here or upload a transcript in your profile."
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
            <RecordAccessButton open={() => setAction({ kind: "share" })} />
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
            <ContinuaId value={data.continuaId} />
            <ReceiptCodes receipts={data.receipts} showProgram />
          </div>
        </div>
        <div className="sr-metrics">
          {[
            ["Courses", rows.length],
            ["Program related", active ? relevant : "N/A"],
            ["In progress", count("In progress")],
            ["Planned", count("Planned")],
            ["Grade pending", pending],
            [
              exams.length > 1 ? "TEAS attempts" : "TEAS score",
              exam ? exam.values.score + "%" : exams.length || "—",
            ],
          ].map(([k, n]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{n}</b>
              {k === "TEAS score" && <ChangeMarker item={exam} />}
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
          {current || !access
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
