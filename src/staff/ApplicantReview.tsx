import { DecisionTime } from "./DocumentHistory";
import { CourseMatch, type Determine } from "./CourseMatch";
import { FileActions, FileDesk, type Mode, type Write } from "./FileDesk";
import { eventTitles } from "../../convex/profileEvent";
import { useEffect, useContext, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ApplicantActionTarget } from "./ApplicantActionTarget";
import { ConvexError } from "convex/values";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  DropdownMenu,
  Icon,
  IconButton,
  Tooltip,
  SearchField,
  Select,
  Tabs,
} from "../ui";
import { RequestTable } from "../ingot/spendix/RequestTable";
import {
  average,
  countSummary,
  exclusionReason,
  documentSections,
  selectionEdits,
  scopes,
  type Selection,
  type Scope,
  type ReviewData,
} from "../../convex/reviewModel";
import { displayPhone } from "../../convex/setup";
import { roles } from "../../convex/staffChecks";
import { courseList } from "./reviewCourses";
import type { PersonalInfo, ReviewHistory } from "../../convex/reviewModel";
import { day } from "./model";
import { termIndex } from "../../program-review/transfer";
import { zipPacket } from "./packet";
import "./review.css";

import "../points/points.css";
type Preview = (
  index: number,
  page?: number,
  search?: string,
  mode?: Mode,
  note?: number,
) => void;
type Props = {
  write?: Write;
  determine?: Determine;
  openSubmission?: () => void;
  data: ReviewData;
  save: (selection: Selection) => Promise<void>;
  load: (
    index: number,
    purpose?: "original" | "annotated",
  ) => Promise<ArrayBuffer>;
};
const titles = {
  science: "Science GPA",
  relevant: "Relevant coursework GPA",
  overall: "Overall GPA",
};
const format = (n: number | null) => (n === null ? "—" : n.toFixed(2));
const compact = (n: number) => String(Number(n.toFixed(4)));
const pageSize = 8;
const same = (a: number[], b: number[]) =>
  a.length === b.length && a.every((x) => b.includes(x));
const fields = (values: Selection): Selection => ({
  science: [...values.science],
  relevant: [...values.relevant],
});
const filterOptions = [
  { value: "all", label: "All courses" },
  { value: "program", label: "Program courses" },
  { value: "overall", label: "Graded courses" },
  { value: "science", label: "Science GPA" },
  { value: "relevant", label: "Relevant GPA" },
];
const courseCount = (n: number) => n + (n === 1 ? " course" : " courses");
function metric(data: ReviewData, selection: Selection, scope: Scope) {
  const v = average(data, scope, selection[scope]);
  return (
    <div key={scope}>
      <strong>{titles[scope]}</strong>
      <p>
        {format(v.value)} · {countSummary(v)}
      </p>
      <small>
        {v.weight
          ? compact(v.total) +
            " ÷ " +
            compact(v.weight) +
            (v.equal ? " courses" : " semester units")
          : "No graded courses selected"}
      </small>
      {v.value !== null && (
        <small>
          {data.rules[scope]?.precision === "truncate"
            ? "Truncated to two decimals"
            : data.rules[scope]?.precision === "round"
              ? "Rounded to two decimals"
              : "Uses the unrounded GPA"}
        </small>
      )}
      {v.band && (
        <small>
          {v.band.points === null
            ? v.band.note
            : "Band preview · " + v.band.points + " pts · " + v.band.band}
        </small>
      )}
    </div>
  );
}
function Pages({
  count,
  index,
  change,
  noun,
  size = pageSize,
}: {
  count: number;
  index: number;
  change: (n: number) => void;
  noun: string;
  size?: number;
}) {
  const total = Math.ceil(count / size);
  const start = index * size + 1,
    end = Math.min((index + 1) * size, count);
  if (!count) return null;
  return (
    <div className="ar-line ar-pages">
      <span aria-live="polite">
        {start === end ? start : start + "–" + end} of {count}{" "}
        {count === 1 ? noun.slice(0, -1) : noun}
      </span>
      {total > 1 && (
        <div className="ar-flex">
          <Button
            size="sm"
            variant="secondary"
            disabled={!index}
            onClick={() => change(index - 1)}
          >
            Previous
          </Button>
          <span>
            Page {index + 1} of {total}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={index + 1 >= total}
            onClick={() => change(index + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
function ReviewComparison({
  data,
  selected,
  edits,
}: {
  data: ReviewData;
  selected: Selection;
  edits: ReturnType<typeof selectionEdits>;
}) {
  const [page, setPage] = useState(0);

  const both = new Set(edits.map((e) => e.scope)).size > 1;
  const size = 3;
  const at = Math.min(page, Math.max(0, Math.ceil(edits.length / size) - 1));
  return (
    <div className="ar-comparison">
      {scopes.map((k) => {
        const before = data.selection[k],
          after = selected[k];
        if (same(before, after)) return null;
        const from = average(data, k, before),
          to = average(data, k, after);
        return (
          <section key={k}>
            <h3>{titles[k]}</h3>
            <div className="ar-before-after">
              {[from, to].map((value, i) => (
                <div key={i}>
                  <small>{i ? "After" : "Before"}</small>
                  <strong>{format(value.value)}</strong>
                  <span>
                    {countSummary(value)}
                    {value.band?.points != null &&
                      " · " + value.band.points + " pts"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {!edits.length && <p>The selected courses and GPAs are unchanged.</p>}
      {edits.length > size && (
        <Pages
          count={edits.length}
          size={size}
          index={at}
          change={setPage}
          noun="changes"
        />
      )}
      {edits
        .slice(at * size, (at + 1) * size)
        .map(({ index: n, scope, added }) => {
          const c = data.courses[n];
          return (
            <div key={scope + n} className="ar-difference">
              <Badge tone={added ? "positive" : "negative"}>
                {added ? "Added" : "Removed"}
              </Badge>
              <div>
                {both && <small className="ar-scope">{titles[scope]}</small>}
                <b>{c.code}</b>
                {c.title && " · " + c.title}
                <small>
                  {c.school} · {c.term} ·{" "}
                  {c.units === null
                    ? "Units pending"
                    : c.units + (c.quarter ? " qtr" : " sem") + " units"}
                  {added &&
                    c.value === null &&
                    " · Not counted · " + exclusionReason(c)}
                </small>
              </div>
              <b>{c.grade || c.status}</b>
            </div>
          );
        })}
    </div>
  );
}

function Points({ data, open }: { data: ReviewData; open: Preview }) {
  const p = data.points;
  if (!p)
    return (
      <p className="ar-empty">
        No point estimate is available. Check the program rubric and supporting
        files.
      </p>
    );
  return (
    <div className="ar-points">
      <div className="ar-line">
        <strong>
          {p.documented} of {p.maximum} from files
        </strong>
        <span>{p.projected} projected · Student estimate</span>
      </div>
      <p className="ar-note">
        {p.rows.length
          ? "Expand a criterion for its calculation and evidence. A dash means points could not be determined."
          : "This earlier application includes signed totals only."}
      </p>
      {data.history[0]?.current && (
        <details>
          <summary>Saved GPA calculations</summary>
          <div className="ar-line ar-explain">
            {scopes.map((k) => metric(data, data.selection, k))}
          </div>
        </details>
      )}
      {p.rows.map((r) => (
        <details key={r.key}>
          <summary>
            <span>{r.title}</span>
            <b>
              {r.scored ? r.documented : "—"} / {r.maximum}
            </b>
          </summary>
          <div className="ar-explain">
            <p>{r.summary}</p>
            {r.band && (
              <p>
                <b>Band</b> · {r.band}
              </p>
            )}
            {r.formula && <p>{r.formula}</p>}
            {r.why && r.why !== r.summary && <p>{r.why}</p>}
            {r.proof && (
              <p>
                <b>Evidence required</b> · {r.proof}
              </p>
            )}
            {r.facts.map((t, i) => (
              <div className="ar-fact" key={i}>
                <Badge
                  tone={
                    t.usage === "basis"
                      ? "positive"
                      : t.usage === "review"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {t.usage === "basis"
                    ? "Counted"
                    : t.usage === "review"
                      ? "Check"
                      : "Excluded"}
                </Badge>
                <div>
                  {t.label}
                  {t.page ? " · p. " + t.page : ""}
                  <small>{t.detail}</small>
                  {t.calculation && <small>{t.calculation}</small>}
                  {t.index !== null && data.files[t.index]?.available && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        open(t.index!, t.page ?? 1, t.search ?? undefined)
                      }
                    >
                      View source{t.page ? " · p. " + t.page : ""}
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {r.projected > r.documented && (
              <p>
                Projected {r.projected} pts · {r.labels.join(", ")}
              </p>
            )}
            {(r.question || r.provisional) && (
              <p className="ar-note">
                {r.question || "Requires program confirmation."}
              </p>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.hidden = true;
  try {
    (document.querySelector(".ar-reader") ?? document.body).append(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
function Facet({
  name,
  placeholder,
  value,
  values,
  change,
}: {
  name: string;
  placeholder: string;
  value: string;
  values: string[];
  change: (value: string) => void;
}) {
  const unique = Array.from(new Set(values)).sort((a, b) => {
    if (name === "Term") return (termIndex(b) ?? -1) - (termIndex(a) ?? -1);
    return a.localeCompare(b);
  });
  return (
    <Select
      ariaLabel={name}
      value={value}
      options={[
        { value: "", label: placeholder },
        ...unique.map((v) => ({ value: v, label: v })),
      ]}
      onValueChange={change}
    />
  );
}
function AccessNotice({
  access,
  files = false,
}: {
  access: ReviewData["access"];
  files?: boolean;
}) {
  const message =
    access === "notice"
      ? "An earlier permission limits access. The student can open Student record, select Review updated file access and confirm full access for this program."
      : access === "counselor"
        ? "Counselors can review coursework and evidence summaries. Contact details and original PDFs are limited to admissions staff."
        : access === "contact" && !files
          ? "The student’s contact permission is missing. They can review it in Personal information."
          : null;
  return message ? <p className="ar-access">{message}</p> : null;
}

function Documents({
  data,
  selected,
  open,
  editable,
  download,
  busy,
}: Pick<Props, "data"> & {
  selected: Selection;
  open: Preview;
  editable: boolean;
  download: (i: number, annotated: boolean) => void;
  busy: boolean;
}) {
  const [page, set] = useState(0);
  const empty = {
    query: "",
    type: "",
    support: "",
  };
  const [filter, update] = useState(empty);
  const files = data.files;
  const latestFiles = useRef(files);
  latestFiles.current = files;
  const sections = documentSections(data, selected);
  const section = sections.find((s) => s.key === filter.support);
  const needle = filter.query.trim().toLowerCase();
  const indexed = files
    .map((file, i) => ({
      file,
      i,
      support: [
        ...new Set(sections.filter((s) => s.files.has(i)).map((s) => s.title)),
      ],
    }))
    .filter(({ file, support }) =>
      [file.label, file.type, day(file.at), ...support]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  const byType = indexed.filter(
    ({ file }) => !filter.type || file.type === filter.type,
  );
  const bySection = indexed.filter(({ i }) => !section || section.files.has(i));
  const matches = byType.filter(({ i }) => !section || section.files.has(i));
  const at = Math.min(
    page,
    Math.max(0, Math.ceil(matches.length / pageSize) - 1),
  );
  function revise(k: keyof typeof filter, v: string) {
    update({ ...filter, [k]: v });
    set(0);
  }
  if (!files.length)
    return <p className="ar-empty">No documents on file for this program.</p>;
  return (
    <>
      <AccessNotice access={data.access} files />
      {data.access !== "counselor" &&
        data.access !== "notice" &&
        files.some((f) => !f.available) && (
          <p className="ar-access">
            Files marked “No preview” have no verified original available for
            this record.
          </p>
        )}
      <div className="ar-filters ar-document-filters">
        <SearchField
          shortcut=""
          aria-label="Search documents"
          placeholder="Document or requirement"
          value={filter.query}
          onChange={(e) => revise("query", e.target.value)}
        />
        <Select
          ariaLabel="Document type"
          value={filter.type}
          onValueChange={(v) => revise("type", v)}
          options={[
            { value: "", label: "All types (" + bySection.length + ")" },
            ...[...new Set(files.map((f) => f.type))].map((value) => ({
              value,
              label:
                (value === "Supporting" ? "Supporting documents" : value) +
                " (" +
                bySection.filter(({ file }) => file.type === value).length +
                ")",
            })),
          ]}
        />
        <Select
          ariaLabel="Selection criteria section"
          value={section?.key ?? ""}
          options={[
            { label: "All requirements (" + byType.length + ")", value: "" },
            ...sections.map((s) => ({
              value: s.key,
              label:
                s.title +
                " (" +
                byType.filter(({ i }) => s.files.has(i)).length +
                ")",
            })),
          ]}
          onValueChange={(value) => revise("support", value)}
        />
      </div>
      <Pages count={matches.length} index={at} change={set} noun="documents" />
      {matches.length === 0 ? (
        <p className="ar-empty">
          {section && !section.files.size
            ? "No documents are linked to " + section.title + "."
            : "No documents match these filters."}
        </p>
      ) : (
        <div className="ar-scroll">
          <RequestTable aria-label="Profile documents" className="ar-doc-table">
            <colgroup>
              <col />
              <col />
              <col />
              <col />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th>Document</th>
                <th>Type</th>
                <th>Supports</th>
                <th>Uploaded</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {matches
                .slice(at * pageSize, (at + 1) * pageSize)
                .map(({ file: f, i, support }) => (
                  <tr key={f.name}>
                    <td>
                      <div className="ar-doc-title">
                        <b className="ar-doc-copy" title={f.label}>
                          {f.label}
                        </b>
                        {f.decision && (
                          <Tooltip content={eventTitles[f.decision.action]}>
                            <span
                              tabIndex={0}
                              className="ar-state"
                              data-state={f.decision.action}
                              role="img"
                              aria-label={eventTitles[f.decision.action]}
                            >
                              <Icon
                                name={
                                  f.decision.action === "approve"
                                    ? "check"
                                    : "x"
                                }
                                size={17}
                              />
                            </span>
                          </Tooltip>
                        )}
                        {f.decision && <DecisionTime file={f} />}
                        {!!f.notes?.length && (
                          <Tooltip
                            content={
                              "Comments (" +
                              f.notes.filter((n) => !n.area).length +
                              ") · Highlights (" +
                              f.notes.filter((n) => n.area).length +
                              ")"
                            }
                          >
                            <button
                              type="button"
                              className="ar-count"
                              aria-label={
                                "View " +
                                f.notes.length +
                                " annotations for " +
                                f.label
                              }
                              onClick={() =>
                                open(
                                  i,
                                  f.notes?.[0]?.area?.page,
                                  undefined,
                                  "open",
                                  f.notes?.[0]?.revision,
                                )
                              }
                            >
                              {f.notes.length}
                            </button>
                          </Tooltip>
                        )}
                      </div>
                    </td>
                    <td data-label="Type">{f.type}</td>
                    <td data-label="Supports" className="ar-evidence">
                      <div className="ar-doc-copy" title={support.join(" · ")}>
                        {support.join(" · ") || "—"}
                      </div>
                    </td>
                    <td data-label="Uploaded">{day(f.at)}</td>
                    <td data-label="Action">
                      {f.available ? (
                        <FileActions
                          file={f}
                          edit={editable && !!f.key}
                          open={(m) => open(i, 1, undefined, m)}
                          download={
                            !f.previewOnly || f.canDownload
                              ? (annotated) => download(i, annotated)
                              : undefined
                          }
                          busy={busy}
                        />
                      ) : (
                        <Badge>
                          {data.access === "notice"
                            ? "Limited access"
                            : data.access === "counselor"
                              ? "Restricted"
                              : "No preview"}
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </RequestTable>
        </div>
      )}
    </>
  );
}

function Personal({ data }: { data: ReviewData }) {
  const { personal: p, access } = data;
  if (!p)
    return <p className="ar-empty">Personal information is unavailable.</p>;
  const limited =
    access === "notice" || access === "counselor" || access === "contact";
  const fields = [
    ["Legal name", p.name],
    ...(p.preferred ? [["Preferred name", p.preferred]] : []),
    ["Continua ID", p.continuaId],
    ...(p.collegeId ? [["College student ID", p.collegeId]] : []),
    ...(limited
      ? []
      : [
          ["Email", p.email],
          ["Phone", p.phone && displayPhone(p.phone)],
          ["Mailing address", p.mailing],
        ]),
  ];
  return (
    <>
      <AccessNotice access={access} />
      <dl className="ar-person" data-fields={fields.length} data-private="">
        {fields.map(([label, value]) => (
          <div
            key={label}
            className={label === "Mailing address" ? "ar-address" : undefined}
          >
            <dt>{label}</dt>
            <dd>{value || "Not provided"}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function History({
  data,
  open,
  course,
}: {
  data: ReviewData;
  open: Preview;
  course: (i: number) => void;
}) {
  const [page, setPage] = useState(0);
  const size = 3;
  const count = data.history.length;
  if (!count) return <p className="ar-empty">No profile activity yet.</p>;
  const index = Math.min(page, Math.ceil(count / size) - 1);
  return (
    <div className="ar-history">
      {count === 12 && <small>Showing the latest 12 reviews</small>}
      {count > size && (
        <Pages
          count={count}
          size={size}
          index={index}
          change={setPage}
          noun="reviews"
        />
      )}
      {data.history.slice(index * size, (index + 1) * size).map((h) => (
        <HistoryEntry
          key={h.revision}
          entry={h}
          person={data.personal}
          open={open}
          files={data.files}
          course={course}
        />
      ))}
    </div>
  );
}

function HistoryEntry({
  entry: h,
  person,
  open,
  files,
  course,
}: {
  open: Preview;
  files: ReviewData["files"];
  course: (i: number) => void;
  entry: ReviewHistory;
  person?: PersonalInfo;
}) {
  const [expanded, toggle] = useState(false);
  const changes = h.before
    ? [
        ...(h.added ?? []).map((text) => ({ action: "Added", text })),
        ...(h.removed ?? []).map((text) => ({ action: "Removed", text })),
      ]
    : [];
  const doc = h.document;
  const fileIndex = doc
    ? files.findIndex((f) => f.available && f.key === doc.key)
    : -1;
  const file = files[fileIndex];
  const noteId =
    doc?.action === "comment" || doc?.action === "highlight"
      ? h.revision
      : doc?.noteRevision;
  const linkedNote = file?.notes?.find((n) => n.revision === noteId);
  const docName = file
    ? file.type === "Transcript"
      ? "transcript from " + file.label
      : file.label + " · " + file.type
    : doc?.label;
  const det = h.determination;
  const summary = det
    ? {
        confirm: det.publish
          ? "Confirmed and saved equivalency"
          : "Confirmed equivalency",
        deny: "Marked not equivalent",
        reuse: "Used saved equivalency",
        withdraw: "Withdrew course decision",
        retire: "Retired saved match",
      }[det.action] +
      " · " +
      det.label +
      " → " +
      det.title
    : doc
      ? ((doc.action === "resolve" || doc.action === "reopenNote") &&
        !linkedNote?.area &&
        !linkedNote?.highlightRemoved
          ? "Changed a previous note status on"
          : doc.action === "comment" && doc.area
            ? "Highlighted"
            : eventTitles[doc.action]) +
        " " +
        docName
      : !h.before
        ? "Saved GPA selections"
        : changes.length
          ? "Changed GPA selections"
          : "Confirmed GPA selections";
  const limit = 3;
  return (
    <article data-private="">
      <div className="ar-line">
        <div className="ar-activity-name">
          <b>{summary}</b>
          {det && h.current && (
            <Tooltip content="Show course">
              <IconButton
                label="Show course decision"
                size="sm"
                icon="arrow-up-right"
                onClick={() => course(det.index)}
              />
            </Tooltip>
          )}
          {doc && file && (
            <Tooltip
              content={noteId ? "Show annotation in document" : "Open document"}
            >
              <IconButton
                type="button"
                className="ar-icon"
                icon="arrow-up-right"
                size="sm"
                label={(noteId ? "Show annotation in " : "Open ") + file.label}
                onClick={() =>
                  open(
                    fileIndex,
                    linkedNote?.area?.page ?? doc.area?.page,
                    undefined,
                    "open",
                    noteId,
                  )
                }
              />
            </Tooltip>
          )}
        </div>
        <small>
          <time dateTime={new Date(h.at).toISOString()}>
            {new Date(h.at).toLocaleString()}
          </time>
          {!h.current && " · Earlier record"}
        </small>
      </div>
      <dl className="ar-people">
        <div>
          <dt>Staff</dt>
          <dd>
            <b>{h.reviewer}</b> · {h.role ? roles[h.role] : "Role unavailable"}
          </dd>
        </div>
        {person && (
          <div>
            <dt>Student</dt>
            <dd>
              <b>{person.name}</b> · Continua ID {person.continuaId}
            </dd>
          </div>
        )}
      </dl>
      {det ? null : h.document ? (
        (h.document.message || linkedNote) && (
          <p className="ar-note">
            {noteId ? "Staff only · " : "Student feedback · "}
            {h.document.message ||
              linkedNote?.message ||
              "Highlight on page " + linkedNote?.area?.page}
          </p>
        )
      ) : (
        <div className="ar-values">
          {scopes.map((scope, i) => (
            <span key={scope}>
              {titles[scope]}{" "}
              <b>
                {h.before && format(h.before[i]) + " → "}
                {format(h.values[i])}
              </b>
            </span>
          ))}
        </div>
      )}
      {!det && !h.document && !h.before && (
        <small>
          Course changes couldn’t be verified for this earlier review.
        </small>
      )}
      {h.reason && <p>{h.reason}</p>}
      {changes
        .slice(0, expanded ? undefined : limit)
        .map(({ action, text }, i) => (
          <div className="ar-change" key={i}>
            <Badge tone={action === "Added" ? "positive" : "negative"}>
              {action}
            </Badge>
            <span>{text}</span>
            {h.current && h.courseTargets?.[i] !== undefined && (
              <Tooltip content="Show course">
                <IconButton
                  type="button"
                  icon="arrow-up-right"
                  label={"Show course " + text}
                  className="ar-icon"
                  size="sm"
                  onClick={() => course(h.courseTargets![i])}
                />
              </Tooltip>
            )}
          </div>
        ))}
      {changes.length > limit && (
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={expanded}
          onClick={() => toggle(!expanded)}
        >
          {expanded ? "Show less" : "Show more"}
        </Button>
      )}
    </article>
  );
}
export function ApplicantReview({
  data,
  load,
  save,
  write,
  determine,
  openSubmission,
}: Props) {
  const actionTarget = useContext(ApplicantActionTarget);
  const [section, show] = useState("Personal information"),
    [order, setOrder] = useState("newest"),
    [query, search] = useState(""),
    [filter, choose] = useState("all"),
    [status, setStatus] = useState("All statuses"),
    [term, setTerm] = useState(""),
    [school, setSchool] = useState(""),
    [page, go] = useState(0);
  const [draft, set] = useState<Selection | null>(null),
    [confirm, ask] = useState(false),
    [saving, wait] = useState(false),
    [error, fail] = useState(""),
    [notice, announce] = useState("");
  const [match, setMatch] =
    useState<import("../../convex/courseDeterminations").MatchRow>();
  const [progress, track] = useState("");
  const [preview, view] = useState<{
    index: number;
    identity: string;
    mode: Mode;
    note?: number;
    page: number;
    search?: string;
  }>();
  const open: Preview = (index, page = 1, search, mode = "open", note) =>
    view({
      index,
      mode,
      note,
      page,
      search,
      identity: data.files[index].key ?? data.files[index].name,
    });
  const activeFile = preview && data.files[preview.index];
  const canPreview =
    activeFile?.available &&
    (activeFile.key ?? activeFile.name) === preview?.identity;
  useEffect(() => {
    if (preview && !canPreview) view(undefined);
  }, [preview, canPreview]);
  const startRevision = useRef(0);
  const alive = useRef(false);
  const consent = JSON.stringify(
    data.files.map((f) => [
      f.available,
      f.key,
      f.canDownload,
      f.notes?.[0]?.revision,
    ]),
  );
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const current = useRef(consent);
  current.current = consent;
  const files = data.files;
  const latestFiles = useRef(files);
  latestFiles.current = files;
  const allowed = files.flatMap((file, i) =>
    file.available && !file.previewOnly ? [i] : [],
  );
  const [downloadStatus, setDownloadStatus] = useState("");
  async function downloadFile(i: number, annotated = false) {
    if (progress) return;
    const file = files[i];
    if (!file.available || (file.previewOnly && !file.canDownload)) return;
    if (annotated && !file.notes?.length) return;
    setDownloadStatus("");
    track(annotated ? "Preparing staff copy…" : "Downloading…");
    fail("");
    let hint =
      "Couldn’t retrieve this PDF. Reopen the file to check access, then retry.";
    try {
      // Re-authorize and audit both formats on every request. Never reuse viewer
      // bytes, which PDF.js can transfer to its worker and detach.
      const source = await load(i, annotated ? "annotated" : "original");
      if (!source?.byteLength) throw Error("Empty file");
      hint = "Couldn’t add annotations to this PDF. Try Original PDF.";
      const bytes = annotated
        ? Uint8Array.from(
            await (await import("./reviewPdf")).reviewPdf(source, file),
          ).buffer
        : source;
      if (!alive.current) return;
      const latest = latestFiles.current.find((f) =>
        file.key ? f.key === file.key : f.name === file.name,
      );
      hint = "This file or its access changed. Reopen the document and retry.";
      if (
        !latest?.available ||
        (latest.previewOnly && !latest.canDownload) ||
        (annotated &&
          JSON.stringify(latest.notes) !== JSON.stringify(file.notes))
      )
        throw Error("File changed");
      hint =
        "Couldn’t save the PDF. Check your browser’s download permissions.";
      const name = (file.name || file.label || "Document")
        .replace(/\.pdf$/i, "")
        .replace(/[/\\:*?"<>|]/g, "-");
      saveBlob(
        new Blob([bytes], { type: "application/pdf" }),
        name + (annotated ? " - Staff annotations.pdf" : ".pdf"),
      );
      if (!preview) announce("Downloaded " + file.label + ".");
    } catch (e) {
      if (e instanceof ConvexError)
        hint =
          "Download access could not be verified. Reopen the document to check sharing.";
      else if (!navigator.onLine)
        hint = "You’re offline. Reconnect and retry the download.";
      if (preview) setDownloadStatus(hint);
      else fail(hint);
    } finally {
      track("");
    }
  }
  const editable =
    !!write && data.canEdit && data.access !== "signed" && !draft;
  async function download() {
    if (progress || !allowed.length) return;
    fail("");
    announce("");
    const valid = () => {
      if (!alive.current || current.current !== consent) throw Error("Expired");
    };
    try {
      track("Preparing…");
      const zip = await zipPacket(
        allowed.map((i) => files[i]),
        async (i) => {
          valid();
          track("Preparing " + (i + 1) + " of " + allowed.length);
          return load(allowed[i]);
        },
      );
      valid();
      saveBlob(zip, data.archive);
    } catch {
      fail("Couldn’t finish the download. Check access and try again.");
    } finally {
      track("");
    }
  }
  const selected = draft ?? data.selection;
  const graded = data.courses.flatMap((c, i) =>
    c.value !== null && !c.manual ? [i] : [],
  );
  const overall = average(data, "overall", graded);
  const belongs = (
    { c, i }: { c: ReviewData["courses"][number]; i: number },
    filter: string,
  ) =>
    filter === "all" ||
    (filter === "program" &&
      (c.links.length > 0 ||
        selected.science.includes(i) ||
        selected.relevant.includes(i))) ||
    (filter === "overall" && c.value !== null && !c.manual) ||
    (filter === "science" && selected.science.includes(i)) ||
    (filter === "relevant" && selected.relevant.includes(i));
  const searched = data.courses
    .map((c, i) => ({ c, i }))
    .filter(
      ({ c }) =>
        (!school || school === (c.school || "Unknown college")) &&
        (!term || term === (c.term || "Unknown term")) &&
        [c.title, c.code, c.term, c.school, ...c.links]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  const candidates = searched.filter((r) => belongs(r, filter));
  const { rows: courseRows, statusOptions } = courseList(
    candidates,
    status,
    order,
  );
  const pageAt = Math.min(
    page,
    Math.max(0, Math.ceil(courseRows.length / pageSize) - 1),
  );
  const changes = selectionEdits(data.selection, selected);
  const changed = changes.length > 0;
  function focus(value: string) {
    show("Courses");
    choose(value);
    go(0);
    search("");
    setStatus("All statuses");
    setTerm("");
    setSchool("");
  }
  const [linkedCourse, linkCourse] = useState<number>();
  const courseRegion = useRef<HTMLDivElement>(null);
  function jumpCourse(index: number) {
    const rows = courseList(
      data.courses.map((c, i) => ({ c, i })),
      "All statuses",
      order,
    ).rows;
    const at = rows.findIndex((r) => r.i === index);
    if (at < 0) return;
    focus("all");
    go(Math.floor(at / pageSize));
    linkCourse(index);
  }
  useEffect(() => {
    if (linkedCourse === undefined) return;
    if (section !== "Courses") {
      linkCourse(undefined);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const el =
        courseRegion.current?.querySelector<HTMLElement>("[data-linked=true]");
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
    const timer = setTimeout(() => linkCourse(undefined), 3400);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [linkedCourse, section]);
  function update(scope: Scope, index: number) {
    const ids = selected[scope];
    set({
      ...selected,
      [scope]: ids.includes(index)
        ? ids.filter((i) => i !== index)
        : [...ids, index].sort((a, b) => a - b),
    });
  }
  function cancel() {
    set(null);
    ask(false);
    fail("");
  }
  async function submit() {
    if (saving) return;
    if (
      startRevision.current !==
      (data.revision ?? data.history[0]?.revision ?? 0)
    ) {
      fail(
        "A colleague saved a newer review. Cancel your edits and reopen Review GPAs.",
      );
      return;
    }
    wait(true);
    fail("");
    try {
      await save(selected);
      cancel();
      announce(
        data.access === "signed"
          ? "Review saved for the signed record."
          : "GPAs saved. The student’s program estimate has been updated.",
      );
    } catch (e) {
      fail(
        e instanceof ConvexError
          ? String(e.data)
          : "Couldn’t save the GPA review. Check the record and try again.",
      );
    } finally {
      wait(false);
    }
  }
  const tile = (
    title: string,
    value: string,
    caption: string,
    click: () => void,
    active = false,
  ) => (
    <button
      type="button"
      key={title}
      className="ar-kpi"
      aria-pressed={active}
      onClick={click}
    >
      <span>{title}</span>
      <strong>{value}</strong>
      <small>{caption}</small>
    </button>
  );
  function matchButton(index: number) {
    const row = data.matching?.rows.find((r) => r.index === index);
    if (
      !row ||
      !determine ||
      draft ||
      !data.canEdit ||
      !data.matching?.options.length
    )
      return null;
    const label = row.current
      ? row.current.action === "deny"
        ? "Not equivalent"
        : "Confirmed"
      : row.saved
        ? "Saved match"
        : "Check equivalency";
    return (
      <button
        className="ar-course-match"
        type="button"
        onClick={() => setMatch(row)}
      >
        {label}
      </button>
    );
  }
  const courses = (
    <>
      <div
        className="ar-filters ar-course-filters"
        data-extended={data.canEdit}
      >
        <SearchField
          shortcut=""
          aria-label="Search courses"
          placeholder="Course, college or term"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            go(0);
          }}
        />
        <Facet
          name="College"
          placeholder="All colleges"
          values={data.courses.map((c) => c.school || "Unknown college")}
          value={school}
          change={(v) => {
            setSchool(v);
            go(0);
          }}
        />
        <Facet
          name="Term"
          placeholder="All terms"
          values={data.courses.map((c) => c.term || "Unknown term")}
          value={term}
          change={(v) => {
            setTerm(v);
            go(0);
          }}
        />
        <Select
          ariaLabel="Course group"
          value={filter}
          options={filterOptions.map((o) => ({
            ...o,
            label:
              o.label +
              " (" +
              courseList(
                searched.filter((r) => belongs(r, o.value)),
                status,
                order,
              ).rows.length +
              ")",
          }))}
          onValueChange={(v) => {
            choose(v);
            go(0);
          }}
        />
        <Select
          ariaLabel="Course status"
          value={status}
          options={statusOptions}
          onValueChange={(v) => {
            setStatus(v);
            go(0);
          }}
        />
        <Select
          ariaLabel="Course order"
          value={order}
          options={[
            { label: "Newest first", value: "newest" },
            { label: "Oldest first", value: "oldest" },
          ]}
          onValueChange={(v) => {
            setOrder(v);
            go(0);
          }}
        />
        {draft && (
          <DropdownMenu
            trigger={
              <Button
                size="sm"
                disabled={saving}
                trailing={<Icon name="chevron-down" size={16} />}
              >
                Actions
              </Button>
            }
            items={[
              {
                label: "Save review",
                disabled: !changed && !data.uncertain,
                onSelect: () => ask(true),
              },
              {
                label: "Use defaults",
                onSelect: () => set(fields(data.baseline)),
              },
              "separator",
              { label: "Cancel", onSelect: cancel },
            ]}
          />
        )}
        {data.canEdit && !draft && (
          <Button
            size="sm"
            variant="secondary"
            leading={<Icon name="Pencil" size={15} />}
            onClick={() => {
              startRevision.current =
                data.revision ?? data.history[0]?.revision ?? 0;
              set(fields(selected));
              if (filter === "science" || filter === "relevant") {
                choose("all");
                go(0);
              }
              announce("");
              fail("");
            }}
          >
            Review GPAs
          </Button>
        )}
      </div>
      {!!data.unresolvedScience && (
        <p className="ar-note" role="status">
          The uploaded record or program rules changed. Verify{" "}
          {data.unresolvedScience} unmatched science selection(s) before using
          this estimate.
        </p>
      )}
      {data.history.length > 0 && !data.history[0].current && (
        <p className="ar-note">
          The record or rules changed. Earlier GPA selections are in History and
          no longer apply.
        </p>
      )}
      {courseRows.length ? (
        <div
          className="ar-scroll"
          role="region"
          ref={courseRegion}
          aria-label="Course history"
          tabIndex={0}
        >
          <RequestTable aria-label="Applicant courses">
            <thead>
              <tr>
                <th>Course</th>
                <th>College / term</th>
                <th>Units</th>
                <th>Grade</th>
                <th>Status</th>
                <th>Science</th>
                <th>Relevant</th>
              </tr>
            </thead>
            <tbody>
              {courseRows
                .slice(pageAt * pageSize, (pageAt + 1) * pageSize)
                .map(({ c, i }) => (
                  <tr
                    key={i}
                    data-linked={linkedCourse === i}
                    tabIndex={linkedCourse === i ? -1 : undefined}
                  >
                    <td>
                      <b>{c.code}</b>
                      <small>{c.title}</small>
                      {matchButton(i)}
                    </td>
                    <td data-label="College / term">
                      {c.school}
                      <small>{c.term}</small>
                    </td>
                    <td data-label="Units">
                      {c.units ?? "—"}
                      {c.quarter ? " qtr" : ""}
                    </td>
                    <td data-label="Grade">
                      <b>{c.grade || "—"}</b>
                    </td>
                    <td data-label="Status">
                      <Badge
                        tone={
                          c.status === "In progress"
                            ? "accent"
                            : c.status === "Check sources" || c.attempt
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {c.attempt ? "Attempt " + c.attempt : c.status}
                      </Badge>
                      {c.attempt && <small>{c.status}</small>}
                      {c.manual && <small>Self-reported</small>}
                      {c.sources.some((s) => s.corrected) && (
                        <small>Correction · Check original</small>
                      )}
                    </td>
                    {scopes.map((k) => (
                      <td key={k} data-label={titles[k]}>
                        {draft ? (
                          <>
                            <Checkbox
                              checked={selected[k].includes(i)}
                              label={
                                <span className="sr-only">
                                  {titles[k] +
                                    " · " +
                                    c.code +
                                    " " +
                                    c.term +
                                    " " +
                                    c.school}
                                </span>
                              }
                              onCheckedChange={() => update(k, i)}
                            />
                            {c.value === null && selected[k].includes(i) && (
                              <small>Not counted · {exclusionReason(c)}</small>
                            )}
                          </>
                        ) : selected[k].includes(i) ? (
                          <Badge
                            tone={c.value === null ? "neutral" : "positive"}
                          >
                            {c.value === null ? "Not counted" : "Counted"}
                          </Badge>
                        ) : (
                          <span className="ar-dash" aria-label="Excluded">
                            —
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </RequestTable>
        </div>
      ) : (
        <p className="ar-empty">
          {data.courses.length
            ? "No courses match these filters."
            : "No coursework has been shared."}
        </p>
      )}
      <Pages
        count={courseRows.length}
        index={pageAt}
        change={go}
        noun="courses"
      />
    </>
  );
  const panes: Record<string, ReactNode> = {
    "Personal information": <Personal data={data} />,
    Courses: courses,
    Documents: (
      <Documents
        data={data}
        selected={selected}
        open={open}
        editable={editable}
        download={downloadFile}
        busy={!!progress}
      />
    ),
    Points: <Points data={data} open={open} />,
    History: <History data={data} open={open} course={jumpCourse} />,
  };
  return (
    <section className="ar-profile" aria-label="Academic review">
      {actionTarget &&
        (openSubmission || !!allowed.length) &&
        createPortal(
          <DropdownMenu
            trigger={
              <Button
                size="sm"
                variant="secondary"
                disabled={!!progress}
                trailing={<Icon name="chevron-down" size={16} />}
              >
                {progress || "Profile actions"}
              </Button>
            }
            items={[
              ...(openSubmission
                ? [
                    {
                      label: "View signed application",
                      onSelect: openSubmission,
                    },
                  ]
                : []),
              ...(allowed.length
                ? [
                    {
                      label: "Download documents (.zip)",
                      onSelect: () => download(),
                    },
                  ]
                : []),
            ]}
          />,
          actionTarget,
        )}
      <div className="sw-panel ar-metrics">
        {tile(
          titles.overall,
          format(data.overall ?? overall.value),
          data.incomplete
            ? "Partial record"
            : data.overall !== null
              ? "Transcript totals"
              : courseCount(overall.counted),
          () => focus("overall"),
          section === "Courses" && filter === "overall",
        )}
        {scopes.map((k) => {
          const v = average(data, k, selected[k]);
          return tile(
            titles[k],
            format(v.value),
            courseCount(v.counted),
            () => focus(k),
            section === "Courses" && filter === k,
          );
        })}
        {tile(
          "TEAS score",
          data.exam ? data.exam.score + "%" : "—",
          data.exam
            ? (data.exam.matched ? "" : "On file · ") + data.exam.date
            : "No report",
          () => show("Documents"),
        )}
        {tile(
          "Points from files",
          data.points
            ? data.points.documented + " / " + data.points.maximum
            : "—",
          data.points ? data.points.projected + " projected" : "No estimate",
          () => show("Points"),
          section === "Points",
        )}
      </div>
      {error && !confirm && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <div className="sw-panel ar-tabs">
        <Tabs
          ariaLabel="Applicant record"
          value={section}
          onValueChange={show}
          items={Object.entries(panes).map(([value, content]) => ({
            value,
            label:
              value === "Documents"
                ? value + " (" + files.length + ")"
                : value === "Courses"
                  ? value + " (" + data.courses.length + ")"
                  : value,
            content,
          }))}
        />
      </div>
      {preview && canPreview && activeFile && (
        <FileDesk
          key={preview.identity}
          file={activeFile}
          load={() => load(preview.index)}
          revision={data.revision ?? 0}
          initial={preview.mode}
          initialNote={preview.note}
          busy={!!progress}
          downloadStatus={progress || downloadStatus}
          page={preview.page}
          search={preview.search}
          close={() => {
            view(undefined);
            setDownloadStatus("");
          }}
          write={editable ? write : undefined}
          download={
            !activeFile.previewOnly || activeFile.canDownload
              ? (annotated) => downloadFile(preview.index, annotated)
              : undefined
          }
        />
      )}
      {match && determine && data.matching && (
        <CourseMatch
          data={data}
          row={match}
          determine={determine}
          close={(msg) => {
            setMatch(undefined);
            if (msg) announce(msg);
          }}
        />
      )}
      {confirm && (
        <Dialog
          title="Review GPA changes"
          open
          onOpenChange={(v) => {
            if (!v && !saving) ask(false);
          }}
          className="sw-modal ar-confirm"
          footer={
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={saving}
                onClick={() => ask(false)}
              >
                Back
              </Button>
              <Button size="sm" disabled={saving} onClick={submit}>
                {saving
                  ? "Saving…"
                  : changes.length > 3
                    ? "Confirm all " + changes.length + " changes"
                    : "Confirm review"}
              </Button>
            </>
          }
        >
          <ReviewComparison data={data} selected={selected} edits={changes} />
          <p className="ar-note">
            {data.access === "signed"
              ? "This review preserves the signed application."
              : "The student will see the updated GPA and points for this program. Their transcript and admission status stay the same."}
          </p>
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
    </section>
  );
}
