import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ConvexError } from "convex/values";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  DropdownMenu,
  Icon,
  SearchField,
  Select,
  Tabs,
} from "../ui";
import { RequestTable } from "../ingot/spendix/RequestTable";
import {
  average,
  documentSupport,
  documentSections,
  scopes,
  type Selection,
  type Scope,
  type ReviewData,
} from "../../convex/reviewModel";
import { fieldNames, type Field } from "../../convex/recordFields";
import { day } from "./model";
import { termIndex } from "../../program-review/transfer";
import { zipPacket } from "./packet";
import "./review.css";

import "../points/points.css";
const PdfReader = lazy(() => import("../points/PdfReader"));
type Preview = (index: number, page?: number, search?: string) => void;
type Props = {
  openSubmission?: () => void;
  data: ReviewData;
  save: (selection: Selection) => Promise<void>;
  load: (index: number) => Promise<ArrayBuffer>;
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
  { value: "repeat", label: "Repeated courses" },
];
const statusOptions = [
  "All statuses",
  "In progress",
  "Completed",
  "Grade pending",
  "Planned",
  "No credit",
  "Withdrawn",
  "Check sources",
  "Audit",
].map((label) => ({ label, value: label }));
function metric(data: ReviewData, selection: Selection, scope: Scope) {
  const v = average(data, scope, selection[scope]);
  return (
    <div key={scope}>
      <strong>{titles[scope]}</strong>
      <p>
        {format(v.value)} · {v.counted} counted
        {v.pending > 0 && " · " + v.pending + " pending"}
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
}: {
  count: number;
  index: number;
  change: (n: number) => void;
  noun: string;
}) {
  const total = Math.ceil(count / pageSize);
  if (!count) return null;
  return (
    <div className="ar-line ar-pages">
      <span aria-live="polite">
        {index * pageSize + 1}–{Math.min((index + 1) * pageSize, count)} of{" "}
        {count} {count === 1 ? noun.slice(0, -1) : noun}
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
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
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
    if (name === "Upload year") return b.localeCompare(a);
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
function Documents({
  data,
  selected,
  busy,
  download,
  open,
}: Pick<Props, "data"> & {
  selected: Selection;
  open: Preview;
  busy: boolean;
  download: (i: number) => void;
}) {
  const [page, set] = useState(0);
  const empty = {
    query: "",
    type: "",
    support: "",
    status: "",
    access: "",
    year: "",
  };
  const [filter, update] = useState(empty);
  const files = data.files,
    supports = documentSupport(data, selected);
  const sections = documentSections(data, selected);
  const section = sections.find((s) => s.key === filter.support);
  const needle = filter.query.trim().toLowerCase();
  // Keep the matching requirement visible even for transcripts with many links.
  const priority = (label: string) =>
    section &&
    (label === section.title || label === section.title + " · Review")
      ? 2
      : needle && label.toLowerCase().includes(needle)
        ? 1
        : 0;
  const rows = files.map((file, i) => ({
    file,
    i,
    support: [
      ...new Set([
        ...supports[i],
        ...sections
          .filter(
            (s) =>
              s.files.has(i) && !supports[i].includes(s.title + " · Review"),
          )
          .map((s) => s.title),
      ]),
    ].sort((a, b) => priority(b) - priority(a)),
    year: String(new Date(file.at).getFullYear()),
    access: file.available
      ? file.previewOnly
        ? "View only"
        : "Available"
      : "Private",
  }));
  const mixedAccess = new Set(rows.map((r) => r.access)).size > 1;
  const matches = rows.filter(
    ({ file: f, i, year, support, access }) =>
      (!filter.type || filter.type === f.type) &&
      (!filter.year || filter.year === year) &&
      (!filter.access || filter.access === access) &&
      (!filter.status || filter.status === f.status) &&
      (!section || section.files.has(i)) &&
      [f.label, f.type, f.name, f.status, day(f.at), ...support]
        .join(" ")
        .toLowerCase()
        .includes(needle),
  );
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
      <div
        className="ar-filters ar-document-filters"
        data-extended={mixedAccess}
      >
        <SearchField
          shortcut=""
          aria-label="Search documents"
          placeholder="Document or requirement"
          value={filter.query}
          onChange={(e) => revise("query", e.target.value)}
        />
        <Facet
          name="Document type"
          placeholder="All types"
          values={files.map((f) => f.type)}
          value={filter.type}
          change={(v) => revise("type", v)}
        />
        <Select
          ariaLabel="Selection criteria section"
          value={section?.key ?? ""}
          options={[
            { label: "All requirements", value: "" },
            ...sections.map((s) => ({ value: s.key, label: s.title })),
          ]}
          onValueChange={(value) => revise("support", value)}
        />
        <Facet
          name="Document review"
          placeholder="All statuses"
          values={files.map((f) => f.status)}
          value={filter.status}
          change={(v) => revise("status", v)}
        />
        <Facet
          name="Upload year"
          placeholder="All years"
          values={rows.map((r) => r.year)}
          value={filter.year}
          change={(v) => revise("year", v)}
        />
        {mixedAccess && (
          <Facet
            name="File access"
            placeholder="All access"
            values={rows.map((r) => r.access)}
            value={filter.access}
            change={(v) => revise("access", v)}
          />
        )}
      </div>
      {matches.length === 0 ? (
        <p className="ar-empty">
          {section && !section.files.size
            ? "No documents are linked to " + section.title + "."
            : "No documents match these filters."}
        </p>
      ) : (
        <div className="ar-scroll">
          <RequestTable aria-label="Application documents">
            <thead>
              <tr>
                <th>Document</th>
                <th>Type</th>
                <th>Supports</th>
                <th>Uploaded</th>
                <th>Review</th>
                <th>PDF</th>
              </tr>
            </thead>
            <tbody>
              {matches
                .slice(at * pageSize, (at + 1) * pageSize)
                .map(({ file: f, i, support }) => (
                  <tr key={f.name}>
                    <td>
                      <b>{f.label}</b>
                      {!!f.details?.length && (
                        <details className="ar-file-info">
                          <summary>View details</summary>
                          {f.details.map((item) => (
                            <div key={item.key}>
                              <b>{item.label}</b>
                              {Object.entries(item.values).map(
                                ([name, value]) => {
                                  if (!value) return null;
                                  const key = name as Field;
                                  const changed = item.original[key] !== value;
                                  return (
                                    <small key={key}>
                                      {fieldNames[key]} ·{" "}
                                      {changed && (
                                        <>
                                          <del>
                                            {item.original[key] || "Blank"}
                                          </del>{" "}
                                          →{" "}
                                        </>
                                      )}
                                      {value}
                                    </small>
                                  );
                                },
                              )}
                              {item.change && <small>Student correction</small>}
                            </div>
                          ))}
                        </details>
                      )}
                    </td>
                    <td data-label="Type">{f.type}</td>
                    <td data-label="Supports" className="ar-evidence">
                      {support.slice(0, 2).map((label) => (
                        <span key={label}>{label}</span>
                      ))}
                      {support.length > 2 && (
                        <details>
                          <summary>+{support.length - 2} more</summary>
                          {support.slice(2).map((label) => (
                            <span key={label}>{label}</span>
                          ))}
                        </details>
                      )}
                    </td>
                    <td data-label="Uploaded">{day(f.at)}</td>
                    <td data-label="Review">
                      <Badge
                        tone={f.status === "Check file" ? "warning" : "neutral"}
                      >
                        {f.status}
                      </Badge>
                    </td>
                    <td data-label="PDF">
                      {f.available ? (
                        <div className="ar-flex">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => open(i)}
                          >
                            View
                          </Button>
                          {!f.previewOnly && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={busy}
                              aria-label={"Download " + f.label}
                              onClick={() => download(i)}
                            >
                              Download
                            </Button>
                          )}
                        </div>
                      ) : (
                        <Badge>PDF not shared</Badge>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </RequestTable>
        </div>
      )}
      <Pages count={matches.length} index={at} change={set} noun="documents" />
    </>
  );
}

export function ApplicantReview({ data, load, save, openSubmission }: Props) {
  const [section, show] = useState("Courses"),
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
  const [progress, track] = useState("");
  const [preview, view] = useState<{
    index: number;
    page: number;
    search?: string;
  }>();
  const open: Preview = (index, page = 1, search) =>
    view({ index, page, search });
  useEffect(() => {
    if (preview && !data.files[preview.index]?.available) view(undefined);
  }, [preview, data.files]);
  const startRevision = useRef(0);
  const alive = useRef(false);
  const consent = JSON.stringify(data.files.map((f) => f.available));
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const current = useRef(consent);
  current.current = consent;
  const files = data.files;
  const allowed = files.flatMap((file, i) =>
    file.available && !file.previewOnly ? [i] : [],
  );
  async function download(index?: number) {
    if (
      progress ||
      !allowed.length ||
      (index !== undefined && !allowed.includes(index))
    )
      return;
    fail("");
    announce("");
    const valid = () => {
      if (!alive.current || current.current !== consent) throw Error("Expired");
    };
    try {
      track("Preparing…");
      if (index !== undefined) {
        const bytes = await load(index);
        valid();
        saveBlob(
          new Blob([bytes], { type: "application/pdf" }),
          files[index].name,
        );
      } else {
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
      }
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
  const courseRows = data.courses
    .map((c, i) => ({ c, i }))
    .filter(
      ({ c, i }) =>
        (filter === "all" ||
          (filter === "program" &&
            (c.links.length > 0 ||
              selected.science.includes(i) ||
              selected.relevant.includes(i))) ||
          (filter === "overall" && c.value !== null && !c.manual) ||
          (filter === "repeat" && c.attempt) ||
          (filter === "science" && selected.science.includes(i)) ||
          (filter === "relevant" && selected.relevant.includes(i))) &&
        (status === "All statuses" || c.status === status) &&
        (!school || school === (c.school || "Unknown college")) &&
        (!term || term === (c.term || "Unknown term")) &&
        [c.title, c.code, c.term, c.school, ...c.links]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  const pageAt = Math.min(
    page,
    Math.max(0, Math.ceil(courseRows.length / pageSize) - 1),
  );
  const changed = scopes.some((k) => !same(selected[k], data.selection[k]));
  function focus(value: string) {
    show("Courses");
    choose(value);
    go(0);
    search("");
    setStatus("All statuses");
    setTerm("");
    setSchool("");
  }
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
    if (startRevision.current !== (data.history[0]?.revision ?? 0)) {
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
      announce("GPA review saved. Student estimates are unchanged.");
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
          options={filterOptions}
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
              startRevision.current = data.history[0]?.revision ?? 0;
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
                  <tr key={i}>
                    <td>
                      <details>
                        <summary>
                          <b>{c.code}</b>
                        </summary>
                        <div className="ar-source">
                          {c.sources.map((s, j) => (
                            <small key={j}>
                              {s.label}
                              {s.page ? " · p. " + s.page : ""}
                              {s.corrected
                                ? " · Corrected (original grade " +
                                  (s.original || "—") +
                                  ")"
                                : ""}
                              {data.files[s.index]?.available && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    open(s.index, Number(s.page) || 1, c.code)
                                  }
                                >
                                  View source
                                </Button>
                              )}
                            </small>
                          ))}
                          {c.manual && (
                            <small>Student entry · Transcript needed</small>
                          )}
                          {c.links.map((l) => (
                            <small key={l}>{l}</small>
                          ))}
                          {c.attempt && (
                            <small>Attempt {c.attempt} · Check repeats</small>
                          )}
                          {c.value !== null && (
                            <small>
                              {c.value} grade points × {compact(c.weight)}{" "}
                              semester units
                            </small>
                          )}
                        </div>
                      </details>
                      <small>{c.title}</small>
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
                              <small>Pending</small>
                            )}
                          </>
                        ) : selected[k].includes(i) ? (
                          <Badge
                            tone={c.value === null ? "neutral" : "positive"}
                          >
                            {c.value === null ? "Pending" : "Included"}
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
  const history = data.history.length ? (
    <div className="ar-history">
      {data.history.length === 12 && (
        <small>Showing the latest 12 reviews</small>
      )}
      {data.history.map((h) => (
        <article key={h.revision}>
          <b>
            Review {h.revision} · {h.reviewer}
          </b>
          <small>
            {new Date(h.at).toLocaleString()} ·{" "}
            {h.current ? "Current record" : "Earlier record"}
          </small>
          <p>
            Science {format(h.values[0])} · Relevant {format(h.values[1])}
          </p>
          {h.reason && <p>{h.reason}</p>}
          <details>
            <summary>Included courses</summary>
            {h.included.map((line, i) => (
              <small key={i}>{line}</small>
            ))}
          </details>
        </article>
      ))}
    </div>
  ) : (
    <p className="ar-empty">No GPA reviews saved yet.</p>
  );
  const panes: Record<string, ReactNode> = {
    Courses: courses,
    Documents: (
      <Documents
        data={data}
        selected={selected}
        open={open}
        busy={!!progress}
        download={download}
      />
    ),
    Points: <Points data={data} open={open} />,
    History: history,
  };
  return (
    <section className="ar-profile" aria-label="Academic review">
      {!draft && (openSubmission || !!allowed.length) && (
        <div className="ar-flex ar-tools">
          <DropdownMenu
            trigger={
              <Button
                size="sm"
                variant="secondary"
                disabled={!!progress}
                trailing={<Icon name="chevron-down" size={16} />}
              >
                {progress || "Actions"}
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
          />
        </div>
      )}
      {error && !confirm && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <div className="sw-panel ar-metrics">
        {tile(
          titles.overall,
          format(data.overall ?? overall.value),
          data.incomplete
            ? "Partial record"
            : data.overall !== null
              ? "Transcript totals"
              : graded.length + " graded attempts",
          () => focus("overall"),
          section === "Courses" && filter === "overall",
        )}
        {scopes.map((k) => {
          const v = average(data, k, selected[k]);
          return tile(
            titles[k],
            format(v.value),
            v.pending
              ? v.counted + " counted · " + v.pending + " pending"
              : selected[k].length +
                  " courses · " +
                  (draft
                    ? "Preview"
                    : data.history[0]?.current
                      ? "Saved"
                      : k === "relevant" && data.uncertain
                        ? "Suggested"
                        : "Estimate"),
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
      <div className="sw-panel ar-tabs">
        <Tabs
          ariaLabel="Applicant record"
          value={section}
          onValueChange={show}
          items={Object.entries(panes).map(([value, content]) => ({
            value,
            label: value,
            content,
          }))}
        />
      </div>
      {preview && files[preview.index]?.available && (
        <Dialog
          open
          className="sw-modal ar-reader"
          onOpenChange={(v) => {
            if (!v) view(undefined);
          }}
          title={files[preview.index].name}
        >
          <div className="pt-reader">
            <Suspense fallback={<p role="status">Preparing preview…</p>}>
              <PdfReader
                load={() => load(preview.index)}
                fact={{
                  label: files[preview.index].label,
                  detail: "",
                  usage: "review",
                  page: preview.page,
                  search: preview.search,
                }}
              />
            </Suspense>
          </div>
        </Dialog>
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
                {saving ? "Saving…" : "Confirm review"}
              </Button>
            </>
          }
        >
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
                          {(i ? after : before).length}{" "}
                          {(i ? after : before).length === 1
                            ? "course"
                            : "courses"}
                          {value.band?.points != null &&
                            " · " + value.band.points + " pts"}
                        </span>
                      </div>
                    ))}
                  </div>
                  {data.courses.map((c, n) => {
                    const added = after.includes(n);
                    if (added === before.includes(n)) return null;
                    return (
                      <div key={n} className="ar-difference">
                        <Badge tone={added ? "positive" : "negative"}>
                          {added ? "Added" : "Removed"}
                        </Badge>
                        <div>
                          <b>{c.code}</b>
                          {c.title && " · " + c.title}
                          <small>
                            {c.school} · {c.term} · {c.units}{" "}
                            {c.quarter ? "qtr" : "sem"} units
                            {added &&
                              c.value === null &&
                              " · Pending grade or units"}
                          </small>
                        </div>
                        <b>{c.grade || c.status}</b>
                      </div>
                    );
                  })}
                </section>
              );
            })}
            {!changed && <p>The selected courses and GPAs are unchanged.</p>}
          </div>
          <p className="ar-note">
            Only the staff review changes. The student’s transcript, estimate
            and admission status stay the same.
          </p>
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
    </section>
  );
}
