import { Input, Select, Checkbox } from "../ui";
import {
  sciences,
  tokens,
  zips,
  policyError,
  type Policy,
} from "../../convex/programPolicy";
export function Choice<T extends string>({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: T;
  choices: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="pc-stack pc-choice">
      <span>{label}</span>
      <Select
        ariaLabel={label}
        value={value}
        options={Object.entries(choices).map(([value, label]) => ({
          value,
          label: String(label),
        }))}
        onValueChange={(v) => onChange(v as T)}
      />
    </div>
  );
}
export function Lines({
  label,
  value,
  onChange,
  placeholder,
  max = 3000,
  rows = 2,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  max?: number;
  rows?: number;
}) {
  return (
    <label className="sw-note">
      {label}
      <textarea
        placeholder={placeholder}
        rows={rows}
        value={value}
        maxLength={max}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
export function PolicyFields({
  p,
  set,
}: {
  p: Policy;
  set: (p: Policy) => void;
}) {
  switch (p.kind) {
    case "gpa":
      return (
        <div className="pc-box">
          <Choice
            label="Coursework counted"
            value={p.scope}
            choices={{
              all: "All graded college courses",
              relevant: "Program-relevant courses",
              science: "Required science courses",
            }}
            onChange={(scope) =>
              set({
                ...p,
                scope,
                included: p.included || (scope === "science" ? sciences : ""),
              })
            }
          />
          {p.scope !== "all" && (
            <Lines
              label={
                p.scope === "science"
                  ? "Required courses · include all"
                  : "Included courses"
              }
              value={p.included}
              onChange={(included) => set({ ...p, included })}
              placeholder="Enter approved course codes, separated by commas"
            />
          )}
          {p.scope === "relevant" && !tokens(p.included).length && (
            <p className="pc-warning">
              Staff review required. LBCC’s worksheet leaves the relevant course
              list unspecified. Enter approved codes before calculating this
              GPA.
            </p>
          )}
          <Lines
            label="Excluded course codes"
            value={p.excluded}
            onChange={(excluded) => set({ ...p, excluded })}
            placeholder="Optional · comma-separated course codes"
          />
          <p className="pc-hint">
            Match approved equivalents to these codes first. Exclude non-GPA
            grades. A missing required science sends the file to review.
          </p>
          <div className="pc-grid">
            <Choice
              label="Repeated courses"
              value={p.repeats}
              choices={{
                review: "Send to review",
                all: "Every attempt",
                latest: "Most recent",
                highest: "Highest grade",
              }}
              onChange={(repeats) => set({ ...p, repeats })}
            />
            <Choice
              label="Weighting"
              value={p.weighting}
              choices={{ units: "By graded units", equal: "Equal per course" }}
              onChange={(weighting) => set({ ...p, weighting })}
            />
          </div>
          <Choice
            label="Before matching point ranges"
            value={p.precision}
            choices={{
              exact: "Use full precision",
              truncate: "Truncate to 2 decimals",
              round: "Round to 2 decimals",
            }}
            onChange={(precision) => set({ ...p, precision })}
          />
          <p className="pc-hint">
            {p.weighting === "units"
              ? "Sum grade points × units for each attempt, then divide by total graded units."
              : "Sum grade points and divide by the number of counted attempts."}{" "}
            Use a 4.0 scale.
          </p>
        </div>
      );
    case "degree":
      return (
        <div className="pc-box">
          <Lines
            label="Eligible fields"
            value={p.fields}
            onChange={(fields) => set({ ...p, fields })}
          />
          <Input
            label="Accreditation or issuing authority"
            value={p.accreditation}
            onChange={(e) => set({ ...p, accreditation: e.target.value })}
          />
          <Checkbox
            label="Require a conferred degree or issued credential"
            checked={p.posted}
            onCheckedChange={(posted) => set({ ...p, posted })}
          />
          <p className="pc-hint">
            Use Healthcare or Any field for posted awards. List each qualifying
            degree or certificate below. Add equivalent credential names and
            evidence for each.
          </p>
        </div>
      );
    case "courses":
      return (
        <div className="pc-box">
          <Input
            label="Completion or minimum grade"
            value={p.minimumGrade}
            onChange={(e) => set({ ...p, minimumGrade: e.target.value })}
          />
          <p className="pc-hint">
            Use a letter grade for the minimum. Completed uses C or better.
            Enter equivalent codes separated by commas. Count each verified
            course once, up to the point cap.
          </p>
        </div>
      );
    case "language":
      return (
        <div className="pc-box">
          <Lines
            label="Eligible languages or groups"
            value={p.languages}
            onChange={(languages) => set({ ...p, languages })}
          />
          <Lines
            label="Accepted letter writers"
            placeholder="Teacher, employer, clinical supervisor…"
            value={p.issuers}
            onChange={(issuers) => set({ ...p, issuers })}
          />
          <p className="pc-hint">
            Separate roles with commas. The LBCC reference lists a teacher or
            employer. Additional roles require program approval.
          </p>
          <Checkbox
            label="Official letterhead"
            checked={p.letterhead}
            onCheckedChange={(letterhead) => set({ ...p, letterhead })}
          />
          <Checkbox
            label="Writer’s contact information"
            checked={p.contact}
            onCheckedChange={(contact) => set({ ...p, contact })}
          />
        </div>
      );
    case "zip":
      return (
        <div className="pc-box">
          <h3>Current residential ZIP</h3>
          <p className="pc-hint">
            <a
              target="_blank"
              rel="noreferrer"
              href="https://data.lacounty.gov/maps/lacounty%3A%3Amedically-underserved-areas-populations/about"
            >
              LA County underserved areas ↗
            </a>{" "}
            uses census tracts. Confirm the qualifying ZIP list directly with
            the program.
          </p>
          <Lines
            label="Eligible ZIP codes"
            max={30000}
            rows={4}
            value={p.codes}
            placeholder="Paste five-digit ZIP codes separated by commas or new lines"
            onChange={(codes) => set({ ...p, codes, approved: false })}
          />
          <p className="pc-hint">
            {zips(p.codes).length} distinct entries · Match the first five
            digits of a valid ZIP or ZIP+4.
          </p>
          <Input
            label="List source or college reference"
            value={p.source}
            onChange={(e) =>
              set({ ...p, source: e.target.value, approved: false })
            }
          />
          <Input
            label="List version date"
            type="date"
            value={p.asOf}
            onChange={(e) =>
              set({ ...p, asOf: e.target.value, approved: false })
            }
          />
          <Checkbox
            label="The program has approved this version"
            checked={p.approved}
            onCheckedChange={(approved) => set({ ...p, approved })}
          />
          {policyError(p) ? (
            <p className="pc-warning">{policyError(p)}</p>
          ) : (
            !p.approved && (
              <p className="pc-warning">
                Manual review until a sourced list is approved. LBCC asks for a
                ZIP but its worksheet does not list qualifying codes.
              </p>
            )
          )}
        </div>
      );
    case "exam":
      return (
        <div className="pc-box pc-grid">
          <Choice
            label="Attempt used"
            value={p.attempt}
            choices={{
              firstPassing: "First passing",
              highest: "Highest",
              latest: "Most recent",
            }}
            onChange={(attempt) => set({ ...p, attempt })}
          />
          <Input
            label="Minimum passing score (%)"
            type="number"
            min={0}
            max={100}
            value={Number.isFinite(p.minimum) ? p.minimum : ""}
            onChange={(e) => set({ ...p, minimum: e.target.valueAsNumber })}
          />
        </div>
      );
    default:
      return null;
  }
}
