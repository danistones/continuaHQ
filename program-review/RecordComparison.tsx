import { draftEmail } from "./caseNotes.ts";
import { useState, useRef, Fragment } from "react";
import { Badge, Button, Icon, Input, Panel, type IconName } from "../src/ui";
import {
  fileLabel,
  cite,
  type ComparisonResult,
  type FactorResult,
  type Status,
} from "./record.ts";

const styles: Record<Status, [string, IconName]> = {
  met: ["Met", "CircleCheck"],
  review: ["Review", "AlertTriangleBulk"],
  planned: ["Planned", "ClockBulk"],
  missing: ["Missing", "AlertCircleBulk"],
  unmet: ["Not met", "AlertCircleBulk"],
};
const order: Status[] = ["unmet", "missing", "planned", "review", "met"];
function StatusMark({ state }: { state: Status }) {
  const [label, icon] = styles[state];
  return (
    <span className={"resultTag " + state}>
      <Icon name={icon} size={14} />
      {label}
    </span>
  );
}
function CourseRow({ match }: { match: ComparisonResult["matches"][number] }) {
  const [opened, toggle] = useState(false);
  const {
    row,
    attempt: a,
    courseStatus: status,
    detail,
    reason,
    crosswalk,
  } = match;
  const v = row.value;
  const need = [
    v.area ??
      v.options.map((o) => o.code).join(v.rule === "all" ? " + " : " or "),
    v.grade && v.grade + " min",
    v.years && v.years + " yr",
    v.lab === "inPerson" && "On-site lab",
  ]
    .filter(Boolean)
    .join(" · ");
  const detailId = "match-" + row.key;
  return (
    <Fragment>
      <tr className={"matchRow " + status} data-slot="table-row">
        <th scope="row">
          <button
            type="button"
            aria-expanded={opened}
            aria-controls={opened ? detailId : undefined}
            onClick={() => toggle(!opened)}
            aria-label={"Review " + row.title}
          >
            <span>{row.title}</span>
            <small>{need}</small>
          </button>
        </th>
        <td className="academic">
          {a ? (
            <>
              <span>
                {a.code}{" "}
                {a.grade ? (
                  <b
                    className={
                      status === "unmet"
                        ? "below"
                        : /^[ABC]$/.test(a.grade)
                          ? "posted"
                          : "unconfirmed"
                    }
                  >
                    {a.grade}
                  </b>
                ) : (
                  <b className="inProgress">In progress</b>
                )}
              </span>
              <small>
                {a.campus} · {a.term}
                {match.basis && (
                  <span className="matchBasis">{match.basis}</span>
                )}
              </small>
            </>
          ) : (
            <>
              <span>No match</span>
              <small>In available files</small>
            </>
          )}
        </td>
        <td className="decisionCell">
          <StatusMark state={status} />
          <small>
            {status === "met" && match.labOnly
              ? "Confirm in-person lab"
              : reason}
          </small>
          <span className="disclose">
            <Icon name={opened ? "chevron-down" : "chevron-right"} size={16} />
          </span>
        </td>
      </tr>
      {opened && (
        <tr className="sourceLine" id={detailId}>
          <td colSpan={3}>
            <p>{detail}</p>
            {a && (
              <small>
                {cite(a)} · {a.units} units ·{" "}
                {a.grade ? "Grade " + a.grade : "No final grade"}
              </small>
            )}
            {match.mapping?.map((ref) => (
              <small key={ref}>{ref}</small>
            ))}
            {match.question && <small>See the questions below.</small>}
            {crosswalk && (
              <a href={crosswalk} target="_blank" rel="noreferrer">
                College course numbering{" "}
                <Icon name="arrow-up-right" size={14} />
              </a>
            )}
          </td>
        </tr>
      )}
    </Fragment>
  );
}
function Matrix({ result }: { result: ComparisonResult }) {
  const [filter, choose] = useState<Status | "all">("all");
  const sorted = [...result.matches].sort(
    (a, b) => order.indexOf(a.courseStatus) - order.indexOf(b.courseStatus),
  );
  const count = (status: Status) =>
    sorted.filter((r) => r.courseStatus === status).length;
  const shown = sorted.filter(
    (r) => filter === "all" || r.courseStatus === filter,
  );
  const choices: Status[] = [
    "met",
    "review",
    "planned",
    "missing",
    ...(count("unmet") ? ["unmet" as const] : []),
  ];
  return (
    <Panel cls="recordTable">
      <div className="between matrixHead">
        <h2>Course requirements</h2>
        <small>
          {count("met")} of {sorted.length} met
        </small>
      </div>
      <div
        className="matrixFilters"
        role="group"
        aria-label="Filter by course status"
      >
        <button aria-pressed={filter === "all"} onClick={() => choose("all")}>
          All <b>{sorted.length}</b>
        </button>
        {choices.map((key) => (
          <button
            className={key}
            key={key}
            onClick={() => choose(filter === key ? "all" : key)}
            aria-pressed={filter === key}
          >
            <i />
            {styles[key][0]} <b>{count(key)}</b>
          </button>
        ))}
      </div>
      {shown.length ? (
        <table
          data-slot="workflows-table"
          aria-label="Academic requirements and transcript matches"
        >
          <thead>
            <tr>
              <th>Requirement</th>
              <th>Student record</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((m) => (
              <CourseRow key={m.row.key} match={m} />
            ))}
          </tbody>
        </table>
      ) : (
        <div className="noRows">
          <p>
            {sorted.length
              ? "No courses in this category."
              : "Course requirements are awaiting review."}
          </p>
          {!!sorted.length && (
            <Button variant="secondary" size="sm" onClick={() => choose("all")}>
              Show all courses
            </Button>
          )}
        </div>
      )}
      <small className="matrixNote">
        Met means the coursework matches. {result.shortName} confirms transfer
        credit and labs.
      </small>
    </Panel>
  );
}
function Thresholds({ result: r }: { result: ComparisonResult }) {
  const grades = [
    {
      name: "Cumulative GPA",
      n: r.overall?.value ?? r.knownOverall?.value,
      provisional: !r.overall && !!r.knownOverall,
      min: r.minimum.overall,
      reason: r.knownOverall ? "Partial" : "Transcript needed",
    },
    {
      name: "Science GPA",
      provisional: !r.scienceReady,
      n: r.scienceGPA?.value,
      min: r.minimum.science,
      reason:
        r.graded === r.scienceCount
          ? "Review needed"
          : r.graded + " of " + r.scienceCount + " grades",
    },
    {
      name: "TEAS 7",
      n: r.exam?.score ?? r.exams[0]?.score,
      min: r.minimum.teas,
      reason: "Report needed",
    },
  ];
  return (
    <Panel cls="thresholds" title="Academic minimums">
      <div className="limits">
        {grades.map(({ name, n, min, reason, provisional }, i) => {
          const fmt = (n: number) =>
            i === 2
              ? n + "%"
              : Number(n.toFixed(2)) === n
                ? n.toFixed(2)
                : n.toFixed(4);
          const state =
            n === undefined || min === undefined || provisional
              ? "pending"
              : n >= min
                ? "met"
                : "unmet";
          return (
            <div className={state} key={name}>
              <small>{name}</small>
              <strong>{n === undefined ? "Pending" : fmt(n)}</strong>
              <small>
                {min !== undefined ? "Min " + fmt(min) : "Check minimum"} ·{" "}
                {state === "pending"
                  ? reason
                  : state === "met"
                    ? "Meets"
                    : "Below"}
              </small>
            </div>
          );
        })}
      </div>
      {r.transcriptLines.length > 0 && (
        <details className="gpaBreakdown">
          <summary>How these GPAs are calculated</summary>
          <p>GPA = grade points ÷ graded units. Planned courses don’t count.</p>
          <p>
            <b>Cumulative</b> · All graded coursework
            {r.incomplete ? " so far. Records are missing." : "."}
          </p>
          <p>
            <b>Science</b> · Anatomy, physiology and microbiology ({r.graded} of{" "}
            {r.scienceCount} graded).
          </p>
          {r.showRankingGpa && (
            <p>
              <b>Relevant coursework</b> · Matched prerequisites and
              supplemental courses. Estimated for points.
            </p>
          )}
          <details className="gpaSources">
            <summary>Transcript totals</summary>
            {r.transcriptLines.map((t) => (
              <small key={t}>{t}</small>
            ))}
            {r.hasQuarter && (
              <small>
                Quarter units and points × ⅔. Transfer grades count once, at the
                original school.
              </small>
            )}
            {r.hasRepeat && (
              <small>
                One transcript excludes a repeat. Confirm the repeat policy with
                {r.shortName}.
              </small>
            )}
          </details>
        </details>
      )}
    </Panel>
  );
}
function Factor({ factor: f }: { factor: FactorResult }) {
  return (
    <details className="autoFactor">
      <summary>
        <span>
          <b>
            {f.row.value.gpaScope === "programRelevant"
              ? "Relevant coursework GPA"
              : f.row.title}
          </b>
          <small>{f.summary}</small>
          {f.provisional && f.points !== null && (
            <small className="provisionalPoints">Provisional</small>
          )}
        </span>
        <span className="earned">
          {f.points === null ? "—" : f.points}
          <small> / {f.row.value.max}</small>
        </span>
      </summary>
      <div>
        <p>{f.why}</p>
        {f.references.map((ref, i) => (
          <small key={i}>{ref}</small>
        ))}
        {f.points !== null && f.row.value.calculation === "range" && (
          <small>
            {f.row.value.bands
              .filter((b) => b.points === f.points)
              .map((b) => b.label)
              .join(" or ")}{" "}
            {f.row.value.unit === "percent" ? "%" : f.row.value.unit} ·{" "}
            {f.points} pts
          </small>
        )}
      </div>
    </details>
  );
}
function Score({ result: r }: { result: ComparisonResult }) {
  const counted = r.results.filter((f) => f.points !== null);
  const waiting = r.results.filter((f) => f.points === null);
  const priority = waiting.filter(
    (f) =>
      !f.row.value.optional ||
      ["points-courses", "points-degree"].includes(f.row.key),
  );
  const optional = waiting.filter((f) => !priority.includes(f));
  return (
    <Panel cls="recordScore">
      <div className="scoreLead">
        <div className="between">
          <h2>Selection points</h2>
          <Badge tone="accent">Estimate</Badge>
        </div>
        <div className="recordTotal" aria-live="polite">
          <strong>{r.subtotal ?? "—"}</strong>
          <span>{r.possible ? " / " + r.possible : ""}</span>
        </div>
        <div className="recordBar" aria-hidden="true">
          {counted.map((f) => (
            <i
              key={f.row.key}
              style={{
                width: (100 * (f.points ?? 0)) / (r.possible ?? 1) + "%",
              }}
            />
          ))}
        </div>
        <p>
          {r.scored} of {r.results.length} criteria scored.{" "}
          {r.subtotal === null
            ? "More evidence is needed."
            : r.results.some((f) => f.provisional && f.points !== null)
              ? "Includes provisional points."
              : "Pending criteria are excluded."}
        </p>
      </div>
      <div className="scoreRows">
        {counted.map((f) => (
          <Factor key={f.row.key} factor={f} />
        ))}
        {priority.map((f) => (
          <Factor key={f.row.key} factor={f} />
        ))}
        {!!optional.length && (
          <details className="moreCriteria">
            <summary>Other criteria ({optional.length})</summary>
            {optional.map((f) => (
              <Factor key={f.row.key} factor={f} />
            ))}
          </details>
        )}
        <small className="pointNote">
          Based on available evidence. Confirm all transcripts and the first
          passing TEAS attempt. {r.shortName} determines the official score.
        </small>
      </div>
    </Panel>
  );
}

function DraftQuestions({ result: r }: { result: ComparisonResult }) {
  const [signature, setSignature] = useState("");
  const { text: draft, count, subject, body } = draftEmail(r, signature);
  const [feedback, setFeedback] = useState("");
  const [manual, showManual] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setFeedback("Email copied.");
    } catch {
      showManual(true);
      requestAnimationFrame(() => {
        box.current?.select();
        setFeedback("Copy the selected text.");
      });
    }
  }
  if (!count) return null;
  return (
    <Panel cls="draftQuestions">
      <details>
        <summary>
          Questions for {r.shortName} ({count})
        </summary>
        <div className="mailPreview">
          <b>{subject}</b>
          <p>{body}</p>
          <Input
            aria-label="Email signature"
            placeholder="Your name"
            value={signature}
            autoComplete="off"
            maxLength={90}
            className="mailName"
            onChange={(e) => {
              setSignature(e.target.value);
              setFeedback("");
              showManual(false);
            }}
          />
        </div>
        {manual && (
          <textarea
            ref={box}
            readOnly
            aria-label="Email to copy"
            value={draft}
            rows={5}
          />
        )}
        <div className="between">
          <Button variant="secondary" size="sm" onClick={copy}>
            Copy email
          </Button>
          <small role="status">
            {feedback || "Draft only · Nothing is sent"}
          </small>
        </div>
      </details>
    </Panel>
  );
}
// A read-only surface with no dependency on preview controls or a signed-in role.
export function RecordComparison({ result }: { result: ComparisonResult }) {
  return (
    <div className="recordComparison">
      {(result.absent.length > 0 || result.incomplete) && (
        <div className="evidenceGap" role="status">
          <Icon name="AlertCircleBulk" size={18} />
          <div>
            <b>
              {result.transferGaps.length
                ? "Missing original transcript"
                : "Incomplete record"}
            </b>
            {result.transferGaps.map((x, i) => (
              <p key={i}>
                {x.ref} lists credit from <strong>{x.campus}</strong>. Add the
                original transcript to include its grades.
              </p>
            ))}
            {result.absent.length > 0 && (
              <p>
                Missing files ·{" "}
                {result.absent.map((k) => fileLabel[k]).join(" · ")}
              </p>
            )}
            {result.uncovered
              .filter((c) => !result.transferGaps.some((t) => t.campus === c))
              .map((c) => (
                <p key={c}>Missing transcript · {c}</p>
              ))}
            {result.incomplete && !result.transferGaps.length && (
              <p>
                Check transcript coverage and totals. The cumulative GPA is
                incomplete.
              </p>
            )}
          </div>
        </div>
      )}
      <div className="compareGrid">
        <div className="stack">
          <Matrix
            key={result.revision + result.absent.join(",")}
            result={result}
          />
          <Thresholds result={result} />
          <DraftQuestions
            result={result}
            key={
              result.revision +
              result.absent.join(",") +
              draftEmail(result).text
            }
          />
        </div>
        <Score result={result} />
      </div>
    </div>
  );
}
