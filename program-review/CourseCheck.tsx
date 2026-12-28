import { gradeWeights } from "./grading";
import { useRef, useState } from "react";
import { Badge, Button, Dialog, Icon, Input, Select } from "../src/ui";
import { CourseOptions } from "./CourseOptions";
import { useCatalog } from "./catalogData.ts";
import {
  lbcc,
  lookup,
  candidateCodes,
  normalize,
  guidanceFor,
  statusText,
} from "./transfer.ts";
import { checkCourse, type Entry, type Check } from "./model.ts";

const choices = (list: string[]) =>
  list.map((value) => ({ value, label: value }));

const seasons = ["Winter", "Spring", "Summer", "Fall"];
const baseYear = new Date().getFullYear();

const pilot = "current-program";
const resultLabel = {
  shared: "Shared C-ID",
  note: "Program match",
  excluded: "Not accepted",
  unknown: "Staff review",
  different: "Different descriptor",
  term: "Check catalog term",
  sequence: "Check full sequence",
};
type Props = {
  courses: Entry<"course">[];
  initialSchool?: string;
  deadline?: string;
};
export function CourseCheck({ courses, initialSchool, deadline }: Props) {
  const [open, show] = useState(false);
  if (!courses.length) return null;
  return (
    <Dialog
      open={open}
      onOpenChange={show}
      title="Check a course"
      description="Select a listed course or enter your transcript code."
      className="advisor courseChecker"
      trigger={
        <Button
          variant="secondary"
          size="sm"
          leading={<Icon name="FileSearch" size={16} />}
        >
          Check a course
        </Button>
      }
    >
      {open && (
        <Advisor
          courses={courses}
          initialSchool={initialSchool}
          deadline={deadline}
        />
      )}
    </Dialog>
  );
}
function Advisor({ courses, initialSchool, deadline }: Props) {
  const catalog = useCatalog(),
    rules = guidanceFor(catalog);
  const names = Object.keys(catalog.index);
  const receiving = catalog.school ?? lbcc;
  const [from, send] = useState(initialSchool ?? rules.defaultSender);
  const [destination, receive] = useState(pilot);
  const [req, pick] = useState(courses[0].key);
  const [code, type] = useState("");
  const [year, setYear] = useState(
    String(Number(deadline?.slice(0, 4)) - 1 || baseYear),
  );
  const [season, setSeason] = useState("Fall");
  const [grade, setGrade] = useState("");
  const [lab, setLab] = useState("");

  const container = useRef<HTMLDivElement>(null);
  const row = courses.find((r) => r.key === req);
  const extra = rules.subjects.filter((s) => s.supplemental && s.requirement);
  const supplemental = extra.some((s) => s.requirement === req);
  const program = destination === pilot;
  const to = program ? receiving : destination;
  const home = program && from === receiving;
  const term = season + " " + year;
  const years = Array.from({ length: 50 }, (_, i) =>
    String((Number(deadline?.slice(0, 4)) || baseYear + 1) - i),
  );
  const typed = !!code.trim();
  const options =
    program && home
      ? (row?.value.options.map((c) => c.code) ??
        candidateCodes(catalog, from, req))
      : candidateCodes(catalog, from, program ? req : undefined);
  const examples = options
    .filter(
      (c) =>
        normalize(c).includes(normalize(code)) &&
        normalize(c) !== normalize(code),
    )
    .slice(0, 4);
  const match = lookup(
    catalog,
    from,
    to,
    code,
    term,
    program ? req : undefined,
  );
  const v = program ? row?.value : undefined;
  // Unknown exact dates in a boundary year require evidence, never a guess.
  const cutoff = Number(deadline?.slice(0, 4));
  const age =
    !v?.years ||
    !cutoff ||
    Number(year) >= cutoff ||
    Number(year) === cutoff - v.years
      ? ""
      : Number(year) < cutoff - v.years
        ? "older"
        : "within";
  const weights = gradeWeights(rules.scoring?.gradeScale);
  const verdict =
    match.kind === "excluded" ||
    (v &&
      ((grade && v.grade && weights[grade] < weights[v.grade]) ||
        (v.lab === "inPerson" && lab === "no") ||
        (v.years && age === "older")));
  const check: Check = {
    code,
    origin: home ? "home" : "external",
    grade,
    lab,
    age,
  };
  const guidance = v
    ? checkCourse(v, check, !!row?.issue, weights).filter(
        (t) =>
          !t.startsWith("Check your final grade") &&
          (home ||
            (t !== v.transfer &&
              !(
                match.kind === "shared" &&
                !lab &&
                t.includes("lab was in person")
              ))),
      )
    : [];
  const local =
    home &&
    (v?.options.some((o) => normalize(o.code) === normalize(code)) ||
      (supplemental && options.some((c) => normalize(c) === normalize(code))));
  const needsReview =
    program &&
    ((!home && (v?.lab === "inPerson" || match.kind !== "shared")) ||
      (home && !local) ||
      supplemental ||
      !!row?.issue);
  const title = verdict
    ? "Not accepted"
    : home
      ? local
        ? "Listed course"
        : "Staff review"
      : resultLabel[match.kind];
  function reset() {
    type("");
    setLab("");

    setGrade("");
  }
  const select = (
    label: string,
    value: string,
    set: (v: string) => void,
    opts: { label: string; value: string }[],
  ) => (
    <div className="field">
      <span>{label}</span>
      <Select
        portalContainer={container}
        ariaLabel={label}
        value={value}
        onValueChange={set}
        options={opts}
      />
    </div>
  );
  return (
    <div className="courseForm">
      <div ref={container} />
      <div className="pairFields">
        {select(
          "Sending college",
          from,
          (x) => {
            send(x);
            reset();
          },
          choices(names.filter((c) => program || c !== to)),
        )}
        {select(
          "Receiving college",
          destination,
          (x) => {
            receive(x);
            reset();
          },
          [
            {
              value: pilot,
              label: rules.shortName + " · " + (catalog.pathName ?? "Program"),
            },
            ...choices(names.filter((c) => c !== from)),
          ],
        )}
      </div>
      {program &&
        select(
          "Requirement",
          req,
          (x) => {
            pick(x);
            reset();
          },
          [
            ...courses.map((r) => ({ label: r.title, value: r.key })),
            ...extra.map((s) => ({
              label: s.title + " · supplemental",
              value: s.requirement!,
            })),
          ],
        )}
      <div className="codeTerm">
        <Input
          label="Course code"
          autoComplete="off"
          placeholder={options[0] ?? "Enter course code"}
          maxLength={45}
          value={code}
          onChange={(e) => type(e.target.value)}
        />
        {select("Term", season, setSeason, choices(seasons))}
        {select("Year", year, setYear, choices(years))}
      </div>
      <CourseOptions
        key={from + to + req}
        from={from}
        to={to}
        requirement={program ? req : undefined}
        row={row}
        code={code}
        pick={type}
        targets={match.targets}
      />
      {!program && !match.id && !!examples.length && (
        <div className="courseSuggestions">
          <small>Try</small>
          {examples.map((c) => (
            <Button
              key={c}
              variant="secondary"
              size="sm"
              onClick={() => type(c)}
            >
              {c}
            </Button>
          ))}
        </div>
      )}
      {typed && (
        <div
          className={
            "advice checkResult " +
            (verdict
              ? "denied"
              : needsReview || (!home && match.kind !== "shared")
                ? "attention"
                : "clear")
          }
          aria-live="polite"
        >
          <div className="between">
            <b>{title}</b>
            {!home && match.id && <Badge tone="neutral">{match.id}</Badge>}
          </div>
          {!home && match.kind === "shared" && (
            <p>
              <strong>{code.toUpperCase()}</strong> →{" "}
              <strong>{match.targets.join(" or ")}</strong>
            </p>
          )}
          {!home && match.kind !== "shared" && <p>{match.message}</p>}
          {program && supplemental && (match.kind === "shared" || local) && (
            <p>Ask {rules.shortName} whether this course earns bonus points.</p>
          )}
          {program &&
            !home &&
            match.kind === "shared" &&
            v?.lab === "inPerson" && (
              <p>
                {rules.shortName} verifies transfer credit and in-person labs.
              </p>
            )}
          {program &&
            !home &&
            (match.kind === "note" || match.kind === "excluded") && (
              <small>{match.origin ?? statusText()}</small>
            )}
          {!program && match.kind === "shared" && (
            <p>
              Catalog match only. Check the receiving program’s admission rules
              separately.
            </p>
          )}
          {program && !home && match.kind === "shared" && v?.area && (
            <p>Check the receiving GE area for your catalog year.</p>
          )}
          {home && !local && !v && <p>Ask the program to verify the course.</p>}
          {guidance.length > 0 &&
            !(
              !home && ["excluded", "unknown", "different"].includes(match.kind)
            ) && (
              <ul>
                {guidance.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
        </div>
      )}
      {v && (
        <div className="checks">
          {select("Final grade", grade, setGrade, [
            {
              value: "",
              label: v.grade ? "Unknown · " + v.grade + " min" : "Unknown",
            },
            ...choices(Object.keys(weights)),
            { value: "other", label: "In progress" },
          ])}
          {v.lab === "inPerson" &&
            select("In-person lab", lab, setLab, [
              { value: "", label: "Unsure" },
              { value: "yes", label: "Yes" },
              { value: "no", label: "No" },
            ])}
          {v.years && (
            <div className="field">
              <span>Recency</span>
              <span className="ageReadout">
                {age === "within"
                  ? "Within " + v.years + " years"
                  : age === "older"
                    ? "Over " + v.years + " years"
                    : "Check exact date"}
              </span>
            </div>
          )}
        </div>
      )}
      <small>
        Catalog options only.{" "}
        {program && deadline
          ? "Apply by " + deadline + "."
          : "Confirm availability with the college."}
      </small>
    </div>
  );
}
