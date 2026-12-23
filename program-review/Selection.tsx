import { useState } from "react";
import {
  Button,
  Checkbox,
  Icon,
  Input,
  Panel,
  PillMeter,
  Badge,
} from "../src/ui";
import { ofKind, scoreBand, tally, type Entry, type Path } from "./model.ts";
import { Attention, first, Out, resource } from "./content";
export type Answers = Record<string, { raw: string; choices: number[] }>;
const factorName = (row: Entry<"factor">) =>
  row.value.gpaScope === "programRelevant"
    ? "Relevant coursework GPA"
    : row.title;
const empty = { raw: "", choices: [] as number[] };
function result(row: Entry<"factor">, answers: Answers) {
  const a = answers[row.key] ?? empty;
  if (row.value.calculation === "range") return scoreBand(row.value, a.raw);
  return {
    points: a.choices.length ? tally(row.value, a.choices) : null,
    note: "",
  };
}
function Criteria({
  row,
  answers,
  set,
}: {
  row: Entry<"factor">;
  answers: Answers;
  set: (a: Answers) => void;
}) {
  const f = row.value,
    a = answers[row.key] ?? empty,
    r = result(row, answers);
  function choose(i: number, checked: boolean) {
    const choices = checked
      ? f.calculation === "chooseOne"
        ? [i]
        : [...a.choices, i]
      : a.choices.filter((x) => x !== i);
    set({ ...answers, [row.key]: { ...a, choices } });
  }
  return (
    <section className="factor">
      <div className="between">
        <h3>{factorName(row)}</h3>
        <Badge tone="accent">
          Up to {f.max} {f.max === 1 ? "pt" : "pts"}
        </Badge>
      </div>
      <p>
        {f.gpaScope === "programRelevant"
          ? "For planning, use graded prerequisites and matched supplemental courses. The cumulative minimum uses all colleges. LBCC has not published the complete selection GPA list."
          : f.awardScope === "healthcare"
            ? "Only one posted health care degree or documented health care certification can earn points. Other degrees and general education certificates earn zero."
            : f.guidance}
      </p>
      {f.calculation === "range" && (
        <div className="inputLine">
          <Input
            id={row.key}
            aria-label={factorName(row)}
            placeholder={
              f.unit === "GPA"
                ? "Your GPA"
                : f.unit === "hours"
                  ? "Your hours"
                  : "Your score (%)"
            }
            inputMode="decimal"
            maxLength={8}
            value={a.raw}
            onChange={(e) =>
              set({ ...answers, [row.key]: { ...a, raw: e.target.value } })
            }
          />
          <span aria-live="polite">
            {r.points !== null ? r.points + " pts" : r.note}
          </span>
        </div>
      )}
      <div className="bandTable">
        {f.bands.map((b, i) => {
          const range = f.calculation === "range",
            selected = range ? r.points === b.points : a.choices.includes(i);
          return (
            <div key={b.label} className={selected ? "selected" : ""}>
              {range ? (
                <span>
                  {b.label}
                  {f.unit === "percent"
                    ? "%"
                    : f.unit === "hours"
                      ? " hours"
                      : ""}
                </span>
              ) : (
                <Checkbox
                  checked={selected}
                  onCheckedChange={(v) => choose(i, v)}
                  label={b.label}
                />
              )}
              <b>
                {b.points} {b.points === 1 ? "pt" : "pts"}
              </b>
            </div>
          );
        })}
      </div>
      <p className="proof">
        <b>Evidence</b> · {f.proof}
      </p>
      {row.issue && <Attention>{row.issue}</Attention>}
    </section>
  );
}
export function Selection({
  path,
  answers,
  set,
}: {
  path: Path;
  answers: Answers;
  set: (a: Answers) => void;
}) {
  const plan = first(path, "selection"),
    rows = ofKind(path, "factor");
  const [optional, filter] = useState(false);
  if (!plan)
    return (
      <Panel title="Selection">
        <Attention>Waiting for a verified method.</Attention>
      </Panel>
    );
  const method = plan.value;
  const calc =
    !!rows.length &&
    !!method.maxPoints &&
    rows.reduce((s, r) => s + r.value.max, 0) === method.maxPoints;
  const points = rows.map((e) => result(e, answers));
  const subtotal = points.reduce((s, p) => s + (p.points ?? 0), 0),
    scored = points.filter((p) => p.points !== null).length;
  return (
    <div className="columns">
      <div className="stack">
        <Panel
          title={plan.title}
          action={
            <Badge tone="accent">
              {method.maxPoints
                ? method.maxPoints + " points"
                : "Selection method"}
            </Badge>
          }
        >
          <p>{method.summary}</p>
          <ol className="stages">
            {method.stages.map((s, i) => (
              <li key={i}>
                {s.seatShare !== undefined && <b>{s.seatShare}% · </b>}
                {s.description}
                {s.minimumPoints !== undefined &&
                  " Minimum " + s.minimumPoints + " points."}
              </li>
            ))}
          </ol>
          {method.drawRules && <p>{method.drawRules}</p>}
          {method.tieBreak && <p>{method.tieBreak}</p>}
          {plan.issue && <Attention>{plan.issue}</Attention>}
          {method.maxPoints && (
            <div className="refs">
              <Out href={resource(path, "worksheet")}>Selection worksheet</Out>
            </div>
          )}
        </Panel>
        {calc && (
          <Panel cls="rubric">
            <div className="between">
              <h2>Points rubric</h2>
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={optional}
                onClick={() => filter(!optional)}
              >
                {optional ? "Show all criteria" : "Optional criteria only"}
              </Button>
            </div>
            <p>
              Enter sample values to explore the bands. Check only criteria you
              can document.
            </p>
            {rows
              .filter((r) => !optional || r.value.optional)
              .map((row) => (
                <Criteria key={row.key} row={row} answers={answers} set={set} />
              ))}
          </Panel>
        )}
        {!calc && method.maxPoints !== undefined && (
          <Attention>
            Scoring is on hold until all factors add up to the published
            maximum.
          </Attention>
        )}
      </div>
      {calc ? (
        <Panel
          cls="estimate"
          title="Your scenario"
          action={<Badge>Advisory</Badge>}
        >
          <div role="status" className="score">
            <strong>{subtotal}</strong>
            <span> / {method.maxPoints} pts</span>
          </div>
          <PillMeter
            color="#1573cc"
            value={subtotal}
            max={method.maxPoints}
            pills={28}
            label="Scenario subtotal"
          />
          <p>
            {scored} of {rows.length} factors counted. Blank, missing and
            ambiguous values are excluded.
          </p>
          <div className="scoreList">
            {rows.map((row, i) => (
              <div className="between" key={row.key}>
                <span>{factorName(row)}</span>
                <b>{points[i].points ?? (points[i].note ? "Check" : "—")}</b>
              </div>
            ))}
          </div>
          <p>
            Planning subtotal only. LBCC determines the final score. No
            admission odds or cutoff are implied.
          </p>
          <Button
            className="wide"
            variant="secondary"
            leading={<Icon name="Refresh" size={15} />}
            onClick={() => set({})}
          >
            Reset scenario
          </Button>
          <small>
            Entries clear on reload. No grades or supporting documents are
            saved.
          </small>
        </Panel>
      ) : (
        <Panel title="How to prepare">
          <p>
            Start with the requirements for this pathway. A seat cannot be
            predicted from the selection method alone.
          </p>
        </Panel>
      )}
    </div>
  );
}
