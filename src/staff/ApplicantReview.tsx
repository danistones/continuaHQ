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
  Icon,
  SearchField,
  Select,
  Tabs,
} from "../ui";
import { RequestTable } from "../ingot/spendix/RequestTable";
import {
  average,
  scopes,
  type Selection,
  type Scope,
  type ReviewData,
} from "../../convex/reviewModel";
import { day } from "./model";
import { zipPacket } from "./packet";
import "./review.css";

import "../points/points.css";
const PdfReader = lazy(() => import("../points/PdfReader"));
type Preview = (index: number, page?: number, search?: string) => void;
type Props = {
  signed?: ReactNode;
  data: ReviewData;
  save: (selection: Selection, reason: string) => Promise<void>;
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
        {format(v.value)} · {selection[scope].length} courses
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
        {count} {noun}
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
        <div className="ar-draft">
          <b>Staff review · Separate from the file estimate</b>
          <div className="ar-line">
            {scopes.map((k) => metric(data, data.selection, k))}
          </div>
        </div>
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
function Documents({
  data,
  busy,
  download,
  open,
}: Pick<Props, "data"> & {
  open: Preview;
  busy: boolean;
  download: (i: number) => void;
}) {
  const [page, set] = useState(0),
    files = data.files;
  if (!files.length)
    return <p className="ar-empty">No documents on file for this program.</p>;
  return (
    <>
      {files.some((f) => !f.available) && (
        <p className="ar-note">
          Original PDFs are available to admissions staff after a signed
          submission.
        </p>
      )}
      <div className="ar-scroll">
        <RequestTable aria-label="Application documents">
          <thead>
            <tr>
              <th>Document</th>
              <th>Type</th>
              <th>Uploaded</th>
              <th>Review</th>
              <th>PDF</th>
            </tr>
          </thead>
          <tbody>
            {files.slice(page * pageSize, (page + 1) * pageSize).map((f, i) => (
              <tr key={f.name}>
                <td>
                  <b>{f.label}</b>
                  <small>{f.name}</small>
                </td>
                <td data-label="Type">{f.type}</td>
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
                        onClick={() => open(i + page * pageSize)}
                      >
                        View
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        aria-label={"Download " + f.name}
                        onClick={() => download(i + page * pageSize)}
                      >
                        Download
                      </Button>
                    </div>
                  ) : (
                    <Badge>Private</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </RequestTable>
      </div>
      <Pages count={files.length} index={page} change={set} noun="documents" />
    </>
  );
}

export function ApplicantReview({ data, load, save, signed }: Props) {
  const [section, show] = useState("Courses"),
    [query, search] = useState(""),
    [filter, choose] = useState("all"),
    [status, setStatus] = useState("All statuses"),
    [page, go] = useState(0);
  const [draft, set] = useState<Selection | null>(null),
    [confirm, ask] = useState(false),
    [reason, note] = useState(""),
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
  const allowed = files.flatMap((file, i) => (file.available ? [i] : []));
  async function download(index?: number) {
    if (progress) return;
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
  const graded = data.courses.flatMap((c, i) => (c.value !== null ? [i] : []));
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
          (filter === "overall" && c.value !== null) ||
          (filter === "repeat" && c.attempt) ||
          (filter === "science" && selected.science.includes(i)) ||
          (filter === "relevant" && selected.relevant.includes(i))) &&
        (status === "All statuses" || c.status === status) &&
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
    note("");
    fail("");
  }
  async function submit() {
    if (!reason.trim() || saving) return;
    if (startRevision.current !== (data.history[0]?.revision ?? 0)) {
      fail(
        "A colleague saved a newer review. Cancel your edits and reopen Review GPAs.",
      );
      return;
    }
    wait(true);
    fail("");
    try {
      await save(selected, reason.trim());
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
      <div className="ar-filters">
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
        <Button size="sm" variant="ghost" onClick={() => focus("all")}>
          Reset
        </Button>
        {data.canEdit && !draft && (
          <Button
            size="sm"
            variant="secondary"
            leading={<Icon name="Pencil" size={15} />}
            onClick={() => {
              startRevision.current = data.history[0]?.revision ?? 0;
              set(fields(selected));
              focus("all");
              announce("");
            }}
          >
            Review GPAs
          </Button>
        )}
      </div>
      {draft && (
        <div className="ar-draft">
          <div className="ar-line">
            {scopes.map((scope) => metric(data, selected, scope))}
            <div className="ar-flex">
              <Button size="sm" variant="ghost" onClick={cancel}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => set(fields(data.baseline))}
              >
                Use defaults
              </Button>
              <Button
                size="sm"
                onClick={() => ask(true)}
                disabled={!changed && !data.uncertain}
              >
                Save review
              </Button>
            </div>
          </div>
          <p>
            Choose graded transcript courses. Check repeat attempts and
            equivalents before saving. Any band preview is provisional.
          </p>
        </div>
      )}
      {data.incomplete && (
        <p className="ar-note">
          A transcript or its totals are missing. Confirm full coverage before
          using these GPAs.
        </p>
      )}
      {data.courses.some(
        (c) => c.attempt || c.sources.some((s) => s.corrected),
      ) &&
        !data.history[0]?.current && (
          <p className="ar-note">
            Repeated and corrected courses need review before inclusion in
            either GPA.
          </p>
        )}
      {data.uncertain && !data.history[0]?.current && (
        <p className="ar-note">
          The program hasn’t specified every relevant course. The suggested list
          needs staff review.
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
                      <b>{c.grade === "IP" ? "—" : c.grade || "—"}</b>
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
                        {draft && c.value !== null ? (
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
                        ) : selected[k].includes(i) ? (
                          <Badge tone="positive">Included</Badge>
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
          <p>{h.reason}</p>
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
      <div className="ar-line ar-tools">
        <span>
          {data.ruleRevision === null
            ? "Published rules unavailable"
            : "Program rules · " +
              (data.ruleRevision
                ? "Revision " + data.ruleRevision
                : "Reference")}{" "}
          · {files.length} documents
        </span>
        <div className="ar-flex">
          {signed}
          <Button
            size="sm"
            variant="secondary"
            disabled={!!progress || !allowed.length}
            onClick={() => download()}
          >
            {progress ||
              (!allowed.length || allowed.length === files.length
                ? "Download all documents (.zip)"
                : "Download " + allowed.length + " approved PDFs (.zip)")}
          </Button>
        </div>
      </div>
      {!!files.length && !allowed.length && (
        <small>This shared record excludes original PDFs.</small>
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
            selected[k].length +
              " courses · " +
              (draft
                ? "Preview"
                : data.history[0]?.current
                  ? "Reviewed"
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
          title="Save GPA review?"
          open
          onOpenChange={(v) => {
            if (!v && !saving) ask(false);
          }}
          className="sw-modal pc-dialog"
        >
          <div className="ar-history">
            {scopes.map((k, i) => (
              <article key={k}>
                <b>
                  {titles[k]} ·{" "}
                  {format(average(data, k, data.selection[k]).value)} →{" "}
                  {format(average(data, k, selected[k]).value)}
                </b>
                {data.courses.map((c, n) =>
                  selected[k].includes(n) ===
                  data.selection[k].includes(n) ? null : (
                    <small key={n}>
                      {selected[k].includes(n) ? "Added" : "Removed"} · {c.code}{" "}
                      · {c.school} · {c.term} · {c.grade}
                    </small>
                  ),
                )}
              </article>
            ))}
          </div>
          <p className="ar-note">
            This saves the staff review only. The transcript, student estimate
            and admission status stay unchanged.
          </p>
          <label className="block text-sm">
            Review reason
            <textarea
              autoFocus
              className="ar-reason"
              value={reason}
              maxLength={500}
              onChange={(e) => note(e.target.value)}
              placeholder="Explain the course selection or equivalency"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="ar-flex">
            <Button
              size="sm"
              variant="secondary"
              disabled={saving}
              onClick={() => ask(false)}
            >
              Back
            </Button>
            <Button
              size="sm"
              disabled={!reason.trim() || saving}
              onClick={submit}
            >
              {saving ? "Saving…" : "Confirm review"}
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
