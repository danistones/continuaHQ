import { reviewNote } from "./ruleSummary";
import { useState } from "react";
import { Button, Dialog, Icon, Input, SearchField, Checkbox } from "../ui";
import { Choice, Lines, PolicyFields } from "./PolicyFields";
import { defaults, type Policy } from "../../convex/programPolicy";
import { library, termKey } from "../../convex/cohorts";
import type { Criterion } from "../../convex/poolModel";

const types: Record<Policy["kind"], string> = {
  gpa: "GPA",
  degree: "Degree or certification",
  courses: "Supplemental courses",
  exam: "Exam score",
  language: "Language proficiency",
  zip: "Residential ZIP",
  document: "Other evidence",
};
const templates: Criterion[] = [
  {
    title: "Healthcare work experience",
    maximum: 5,
    mode: "range",
    proof: "Employer verification of patient care hours.",
    policy: defaults("document"),
    bands: [{ label: "At least 500 hours", low: 500, points: 5 }],
  },
  {
    title: "Active professional license",
    maximum: 3,
    mode: "chooseOne",
    proof: "Current license and board verification.",
    policy: defaults("document"),
    bands: [{ label: "Verified license", points: 3 }],
  },
];
export function CriterionLibrary({
  active,
  stored,
  reference,
  add,
  close,
}: {
  active: Criterion[];
  stored: Criterion[];
  reference: Criterion[];
  add: (row: Criterion) => void;
  close: () => void;
}) {
  const [search, filter] = useState(""),
    [choice, pick] = useState<Criterion>();
  const list = library([...reference, ...templates], stored).filter((item) =>
    item.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <Dialog
      className="sw-modal pc-dialog"
      open
      onOpenChange={(o) => {
        if (!o) close();
      }}
      title="Add criterion"
      description="Copy a saved criterion or start from a template. Copies can be edited independently."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={!choice}
            onClick={() => {
              if (choice) add(structuredClone(choice));
            }}
          >
            Add to draft
          </Button>
        </>
      }
    >
      <div className="pc-stack">
        <SearchField
          aria-label="Search criteria"
          placeholder="Search criteria"
          shortcut=""
          value={search}
          onChange={(e) => {
            filter(e.target.value);
            pick(undefined);
          }}
        />
        <div className="pc-library">
          {list.map((item) => {
            const exists = active.some(
              (r) => termKey(r.title) === termKey(item.title),
            );
            return (
              <button
                key={item.title}
                disabled={exists}
                aria-pressed={choice === item}
                onClick={() => pick(item)}
              >
                <span>
                  {item.title}
                  <small>
                    {stored.includes(item)
                      ? "Saved in this program"
                      : templates.includes(item)
                        ? "Example template"
                        : "Program reference"}
                  </small>
                </span>
                <span>{exists ? "In use" : item.maximum + " pts"}</span>
              </button>
            );
          })}
          {!list.length && <p className="pc-hint">No matching criteria.</p>}
        </div>
        <Button
          variant="secondary"
          onClick={() =>
            pick({
              title: "",
              proof: "",
              maximum: 5,
              mode: "chooseOne",
              policy: defaults("document"),
              bands: [{ label: "", points: 5 }],
            })
          }
        >
          Start a custom criterion
        </Button>
        {choice && (
          <p role="status" className="pc-hint">
            {choice.title || "Custom criterion"} · {choice.bands.length} scoring
            options · {choice.maximum} pts
          </p>
        )}
      </div>
    </Dialog>
  );
}
const amount = (x?: number) => (x != null && Number.isFinite(x) ? x : "");
export function CriterionFields({
  row,
  update,
  remove,
}: {
  row: Criterion;
  update: (p: Partial<Criterion>) => void;
  remove: () => void;
}) {
  const p = row.policy ?? defaults("document");
  const range = row.mode === "range",
    single = p.kind === "zip" || p.kind === "language",
    mapped = p.kind === "courses" || p.kind === "degree";
  function band(i: number, patch: Partial<Criterion["bands"][number]>) {
    update({
      bands: row.bands.map((b, j) => (i === j ? { ...b, ...patch } : b)),
    });
  }
  const type = (kind: Policy["kind"]) => {
    const numeric = kind === "gpa" || kind === "exam";
    const one = kind === "zip" || kind === "language";
    update({
      policy: defaults(kind),
      mode: numeric ? "range" : kind === "courses" ? "add" : "chooseOne",
      bands: one ? [{ label: types[kind], points: row.maximum }] : row.bands,
    });
  };
  return (
    <>
      <div className="ap-pair">
        <Input
          label="Criterion"
          value={row.title}
          maxLength={110}
          onChange={(e) => update({ title: e.target.value })}
        />
        <Input
          label="Point cap"
          type="number"
          min="0"
          max="1000"
          value={amount(row.maximum)}
          onChange={(e) => update({ maximum: e.target.valueAsNumber })}
        />
      </div>
      <Choice
        label="Evidence type"
        choices={types}
        value={p.kind}
        onChange={type}
      />
      <Lines
        label="Evidence required"
        max={600}
        value={row.proof}
        onChange={(proof) => update({ proof })}
      />
      <PolicyFields p={p} set={(policy) => update({ policy })} />
      {!single && p.kind !== "exam" && p.kind !== "gpa" && (
        <Choice
          label="Scoring method"
          value={row.mode}
          choices={
            {
              add: "Add up to the cap",
              chooseOne: "Highest qualifying option",
              ...(mapped ? {} : { range: "One matching range" }),
            } as Record<Criterion["mode"], string>
          }
          onChange={(mode) => update({ mode })}
        />
      )}
      <div className="pc-title">
        <h3>
          {mapped
            ? p.kind === "courses"
              ? "Qualifying courses"
              : "Qualifying credentials"
            : range
              ? "Point ranges"
              : "Scoring options"}
        </h3>
        <small className="ml-auto pc-hint">Points per option</small>
      </div>
      {range && (
        <p className="pc-hint">
          Include both endpoints unless marked. An empty upper limit means no
          upper bound. Gaps and overlaps go to staff review.
        </p>
      )}
      {range && reviewNote(row) && (
        <p className="pc-warning">
          {reviewNote(row)}. Staff must resolve any score that matches multiple
          options.
        </p>
      )}
      {row.bands.map((b, i) => {
        const n = i + 1;
        return (
          <div className="pc-option" key={i}>
            <div className="ap-band">
              <Input
                aria-label={"Option " + n}
                value={b.label}
                maxLength={180}
                placeholder="Option name"
                onChange={(e) => band(i, { label: e.target.value })}
              />
              <Input
                type="number"
                min={0}
                aria-label={"Points for option " + n}
                value={amount(b.points)}
                onChange={(e) => band(i, { points: e.target.valueAsNumber })}
              />
              <Button
                size="sm"
                variant="ghost"
                aria-label={"Remove option " + n}
                disabled={row.bands.length === 1}
                onClick={() =>
                  update({ bands: row.bands.filter((_, j) => i !== j) })
                }
              >
                <Icon name="Trash" size={16} />
              </Button>
            </div>
            {range && (
              <div className="pc-range">
                <Input
                  type="number"
                  fieldSize="md"
                  aria-label={"Minimum for option " + n}
                  value={amount(b.low)}
                  placeholder="Min"
                  onChange={(e) => band(i, { low: e.target.valueAsNumber })}
                />
                <span>to</span>
                <Input
                  type="number"
                  aria-label={"Maximum for option " + n}
                  value={amount(b.high)}
                  placeholder="No limit"
                  onChange={(e) =>
                    band(i, {
                      high:
                        e.target.value === ""
                          ? undefined
                          : e.target.valueAsNumber,
                    })
                  }
                />
                <Checkbox
                  label="Exclude minimum"
                  checked={!!b.excludeLow}
                  onCheckedChange={(excludeLow) => band(i, { excludeLow })}
                />
              </div>
            )}
            {mapped && (
              <Input
                aria-label={"Equivalents for option " + n}
                placeholder={
                  p.kind === "degree"
                    ? "Equivalent degree or certificate names"
                    : "Equivalent course codes, separated by commas"
                }
                value={b.aliases ?? ""}
                maxLength={800}
                onChange={(e) => band(i, { aliases: e.target.value })}
              />
            )}
            {!range && !single && (
              <Input
                aria-label={"Evidence for option " + n}
                value={b.evidence ?? ""}
                maxLength={500}
                placeholder="Additional evidence for this option (optional)"
                onChange={(e) => band(i, { evidence: e.target.value })}
              />
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap justify-between gap-2">
        {!single && (
          <Button
            size="sm"
            variant="secondary"
            disabled={row.bands.length >= 40}
            onClick={() =>
              update({ bands: [...row.bands, { label: "", points: 0 }] })
            }
          >
            Add option
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={remove}>
          Remove criterion
        </Button>
      </div>
    </>
  );
}
