import {
  completeGradeScale,
  gradeScaleError,
  type GradeScale,
} from "../../program-review/grading";
import { SavedRules } from "./SavedRules";
import { reviewNote } from "./ruleSummary";
import { useState } from "react";
import { ConvexError } from "convex/values";
import {
  Badge,
  Button,
  Dialog,
  Input,
  Checkbox,
  SegmentedControl,
} from "../ui";
import { ruleError, type Criterion } from "../../convex/poolModel";
import {
  currentYearSession,
  requiresInPersonSession,
  requirementsError,
  type Requirement,
} from "../../convex/programPolicy";
import { library } from "../../convex/cohorts";
import { CriterionFields, CriterionLibrary } from "./Criteria";
import { Choice, Lines } from "./PolicyFields";
import type { Board, Commands } from "./model";

function GradingScale({
  scale,
  update,
  disabled,
}: {
  scale: GradeScale;
  update: (rows: GradeScale) => void;
  disabled: boolean;
}) {
  const error = gradeScaleError(scale);
  return (
    <fieldset disabled={disabled} className="pc-grades">
      <legend>Grade points per unit</legend>
      <p className="pc-hint">
        Use 0 to 4 points per grade. The starting scale follows UCLA’s
        plus/minus convention. Pass/no pass, withdrawals and in-progress work
        are excluded.
      </p>
      <div className="pc-grade-grid">
        {scale.map(({ grade, points }, index) => (
          <Input
            key={grade}
            id={"grade-points-" + index}
            type="number"
            inputMode="decimal"
            label={grade}
            aria-label={grade + " grade points"}
            min={0}
            max={4}
            step="0.001"
            readOnly={grade === "F"}
            value={Number.isFinite(points) ? points : ""}
            onChange={(e) => {
              const points = e.currentTarget.valueAsNumber;
              update(
                scale.map((entry, i) =>
                  i === index ? { ...entry, points } : entry,
                ),
              );
            }}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="sw-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
const requirementTypes = {
  course: "Course",
  gpa: "GPA minimum",
  exam: "Exam minimum",
  document: "Document or condition",
  attendance: "Session attendance",
};
const blank: Requirement = {
  title: "",
  kind: "document",
  due: "application",
  conditional: false,
  evidence: "",
};
const amount = (x?: number) => (x != null && Number.isFinite(x) ? x : "");
function RequirementFields({
  row: r,
  set,
  remove,
}: {
  row: Requirement;
  set: (r: Requirement) => void;
  remove: () => void;
}) {
  const patch = (p: Partial<Requirement>) => set({ ...r, ...p });
  return (
    <>
      <Input
        label="Requirement"
        maxLength={110}
        value={r.title}
        onChange={(e) => patch({ title: e.target.value })}
      />
      <div className="pc-grid">
        <Choice
          label="Requirement type"
          value={r.kind}
          choices={requirementTypes}
          onChange={(kind) =>
            set({
              sourceKey: r.sourceKey,
              title: r.title,
              kind,
              due: r.due,
              conditional: r.conditional,
              evidence: r.evidence,
              ...(kind === "course"
                ? { years: 0, grade: "C", courses: "" }
                : kind === "gpa" || kind === "exam"
                  ? { minimum: 0 }
                  : {}),
            })
          }
        />
        <Choice
          label="Due"
          value={r.due}
          choices={{
            application: "Before submission",
            afterOffer: "After acceptance",
          }}
          onChange={(due) => patch({ due })}
        />
      </div>
      <Checkbox
        label="Only required in specific circumstances"
        checked={r.conditional}
        onCheckedChange={(conditional) => patch({ conditional })}
      />
      {r.kind === "attendance" && r.due === "application" && (
        <>
          <Checkbox
            label="Attendance must be in person"
            checked={requiresInPersonSession(r)}
            onCheckedChange={(inPersonSession) => patch({ inPersonSession })}
          />
          <Checkbox
            label="Attendance must be in the year of application"
            checked={currentYearSession(r)}
            onCheckedChange={(sameCalendarYear) => patch({ sameCalendarYear })}
          />
        </>
      )}
      {(r.kind === "course" || r.kind === "gpa") && (
        <Lines
          label={
            r.kind === "course"
              ? "Course codes or approved alternatives"
              : "Courses included in eligibility GPA"
          }
          max={2000}
          value={r.courses ?? ""}
          placeholder={
            r.kind === "gpa"
              ? "Leave empty for all college grades"
              : "Separate codes with commas"
          }
          onChange={(courses) => patch({ courses })}
        />
      )}
      {r.kind === "course" && (
        <div className="pc-box">
          <div className="pc-grid">
            <Input
              label="Minimum grade"
              maxLength={30}
              value={r.grade ?? ""}
              onChange={(e) => patch({ grade: e.target.value })}
            />
            <Input
              label="Recency in years"
              hint="0 means no limit"
              type="number"
              min={0}
              value={amount(r.years)}
              onChange={(e) => patch({ years: e.target.valueAsNumber })}
            />
          </div>
          <Checkbox
            label="In-person lab required"
            checked={!!r.inPersonLab}
            onCheckedChange={(inPersonLab) => patch({ inPersonLab })}
          />
        </div>
      )}
      {(r.kind === "exam" || r.kind === "gpa") && (
        <Input
          label={r.kind === "gpa" ? "Minimum GPA" : "Minimum score (%)"}
          type="number"
          min={0}
          max={r.kind === "gpa" ? 4 : 100}
          step={0.01}
          value={amount(r.minimum)}
          onChange={(e) => patch({ minimum: e.target.valueAsNumber })}
        />
      )}
      <Lines
        label="Evidence and conditions"
        value={r.evidence}
        max={900}
        rows={4}
        onChange={(evidence) => patch({ evidence })}
      />
      <Button
        variant="ghost"
        className="justify-self-start"
        size="sm"
        onClick={remove}
      >
        Remove requirement
      </Button>
    </>
  );
}

export function Rules({
  data,
  commands,
  dirtyChanged,
  templates = [],
}: {
  data: Board;
  commands: Commands;
  templates?: Criterion[];
  dirtyChanged: (dirty: boolean) => void;
}) {
  const rules = {
    ...data.rules,
    gradeScale: data.rules.gradeScale ?? completeGradeScale(),
  };
  const readOnly =
    data.me !== "owner" &&
    !data.members.some(
      (m) => m.id === data.me && m.role === "program_director",
    );
  const [draft, set] = useState(rules),
    [dirty, mark] = useState(false),
    [saving, busy] = useState(false),
    [error, fail] = useState(""),
    [saved, success] = useState(false);
  const [section, show] = useState(
      rules.criteria.length ? "Scoring rules" : "Requirements",
    ),
    [index, pick] = useState(0),
    [adding, open] = useState(false);
  const [beforeAdd, remember] = useState<{
    draft: typeof rules;
    index: number;
    dirty: boolean;
  }>();
  const grading = section === "Grading scale";
  const scoring = section === "Scoring rules";
  const { criteria, requirements } = draft;
  const list = scoring ? criteria : requirements;
  function change(patch: Partial<typeof rules>) {
    // TEAS uses a single passing threshold in both editor sections.
    const requirement = patch.requirements?.find((r) => r.sourceKey === "teas");
    const policy = patch.criteria?.find(
      (c) => c.sourceKey === "points-teas",
    )?.policy;
    if (requirement?.minimum !== undefined && !patch.criteria) {
      patch.criteria = criteria.map((c) =>
        c.sourceKey === "points-teas" && c.policy?.kind === "exam"
          ? { ...c, policy: { ...c.policy, minimum: requirement.minimum! } }
          : c,
      );
    } else if (policy?.kind === "exam" && !patch.requirements) {
      patch.requirements = requirements.map((r) =>
        r.sourceKey === "teas" ? { ...r, minimum: policy.minimum } : r,
      );
    }
    set({ ...draft, ...patch });
    mark(true);
    dirtyChanged(true);
    success(false);
    fail("");
  }
  function focus(i: number) {
    pick(i);
  }
  function cancel() {
    if (!beforeAdd) return;
    set(beforeAdd.draft);
    pick(beforeAdd.index);
    mark(beforeAdd.dirty);
    dirtyChanged(beforeAdd.dirty);
    remember(undefined);
    fail("");
  }
  function add(row?: Criterion) {
    remember({ draft, index, dirty });
    focus(list.length);
    if (row) {
      const copy = { ...row };
      delete copy.sourceKey;
      change({ criteria: [...criteria, copy] });
    } else change({ requirements: [...requirements, blank] });
    open(false);
  }
  function remove() {
    if (scoring)
      change({
        criteria: criteria.filter((_, i) => i !== index),
        library: library(draft.library, [criteria[index]]),
      });
    else change({ requirements: requirements.filter((_, i) => i !== index) });
    focus(0);
  }
  function reset() {
    set(rules);
    focus(0);
    mark(false);
    dirtyChanged(false);
    fail("");
    success(false);
    remember(undefined);
  }
  async function save() {
    const problem =
      gradeScaleError(draft.gradeScale) ||
      (criteria.length ? ruleError(criteria) : "") ||
      requirementsError(requirements);
    if (problem) return fail(problem);
    busy(true);
    fail("");
    try {
      await commands.saveRules({
        revision: draft.revision,
        gradeScale: draft.gradeScale,
        criteria,
        requirements,
      });
      set({
        ...draft,
        library: library(draft.library, criteria),
        revision: draft.revision + 1,
      });
      success(true);
      mark(false);
      dirtyChanged(false);
      remember(undefined);
    } catch (e) {
      fail(
        e instanceof ConvexError
          ? String(e.data)
          : "Unable to save. Reopen the draft and try again.",
      );
    } finally {
      busy(false);
    }
  }
  const addLabel = scoring ? "Add criterion" : "Add requirement";
  const pending = beforeAdd !== undefined;
  const [confirming, confirm] = useState(false);
  async function activate() {
    if (!commands.confirmRules || saving || dirty) return;
    busy(true);
    fail("");
    try {
      await commands.confirmRules(draft.revision);
      success(false);
    } catch (e) {
      fail(
        e instanceof ConvexError
          ? String(e.data)
          : "Unable to confirm these rules. Reload and retry.",
      );
    } finally {
      busy(false);
      confirm(false);
    }
  }
  return (
    <section className="sw-panel ap-rules">
      <header className="sw-head">
        <fieldset disabled={pending || saving}>
          <SegmentedControl
            key={section}
            options={["Scoring rules", "Requirements", "Grading scale"]}
            defaultValue={section}
            onChange={(v) => {
              if (v !== section) {
                show(v);
                pick(0);
              }
            }}
          />
        </fieldset>
        <Badge tone="accent">
          {readOnly
            ? data.activeRevision == null
              ? "Reference"
              : "Active"
            : dirty
              ? "Unsaved draft"
              : draft.revision
                ? "Draft " + draft.revision
                : rules.published.length
                  ? "Reference"
                  : "New draft"}
        </Badge>
        <span className="ml-auto">
          {grading
            ? draft.gradeScale.length + " grades"
            : scoring
              ? criteria.reduce(
                  (v, r) => v + (Number.isFinite(r.maximum) ? r.maximum : 0),
                  0,
                ) + " possible points"
              : requirements.length + " requirements"}
        </span>
      </header>
      {data.activeRules && (
        <section className="pc-intake">
          <SavedRules snapshot={data.activeRules} title="View active rules" />
        </section>
      )}
      {confirming && (
        <Dialog
          className="sw-modal pc-dialog"
          open
          onOpenChange={(v) => {
            if (!saving) confirm(v);
          }}
          title="Publish program rules?"
          description={
            data.name +
            " · " +
            requirements.length +
            " requirements · " +
            criteria.length +
            " scoring criteria"
          }
          footer={
            <>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() => confirm(false)}
              >
                Cancel
              </Button>
              <Button disabled={saving} onClick={activate}>
                Publish rules
              </Button>
            </>
          }
        >
          {criteria.some((r) => reviewNote(r)) && (
            <p className="pc-warning mb-3">
              Manual review required ·{" "}
              {criteria
                .filter((r) => reviewNote(r))
                .map((r) => r.title)
                .join(", ")}
            </p>
          )}
          <p className="pc-hint">
            This updates the program page, onboarding requirements, point
            estimates and future cohorts. Existing cohorts retain their saved
            rules. Unresolved evidence still requires review.
          </p>
        </Dialog>
      )}
      {readOnly && data.activeRevision == null && (
        <p className="pc-banner">
          No rules have been confirmed for new cohorts.
        </p>
      )}
      {!readOnly && (
        <div className="pc-actions">
          <div>
            {!grading && (
              <Button
                variant="secondary"
                size="sm"
                disabled={
                  saving || pending || list.length >= (scoring ? 40 : 60)
                }
                onClick={() => (scoring ? open(true) : add())}
              >
                {addLabel}
              </Button>
            )}
            {pending ? (
              <>
                <Button size="sm" variant="secondary" onClick={cancel}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    const issue = scoring
                      ? ruleError(criteria)
                      : requirementsError(requirements);
                    if (issue) fail(issue);
                    else remember(undefined);
                  }}
                >
                  Keep in draft
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={saving}
                  onClick={reset}
                >
                  {dirty ? "Discard changes" : "Reload draft"}
                </Button>
                {commands?.confirmRules &&
                  data.activeRevision !== draft.revision && (
                    <Button
                      size="sm"
                      disabled={saving || dirty || !requirements.length}
                      onClick={() => confirm(true)}
                    >
                      Publish rules
                    </Button>
                  )}
                <Button size="sm" disabled={saving || !dirty} onClick={save}>
                  {saving ? "Saving…" : "Save draft"}
                </Button>
              </>
            )}
          </div>
          {error ? (
            <p className="sw-error" role="alert">
              {error}
            </p>
          ) : (
            <p role="status" className="pc-hint">
              {pending
                ? "Finish or cancel the new item before switching sections."
                : saved
                  ? "Draft saved. Existing cohorts and applicant scores are unchanged."
                  : grading
                    ? "Publish the scale to use it for new cohorts."
                    : scoring
                      ? "New drafts leave existing cohorts unchanged."
                      : "Eligibility is separate from selection points."}
            </p>
          )}
        </div>
      )}
      {grading ? (
        <GradingScale
          scale={draft.gradeScale}
          disabled={readOnly || saving}
          update={(gradeScale) => change({ gradeScale })}
        />
      ) : (
        <fieldset disabled={saving} className="ap-edit">
          <div className="ap-criteria">
            {list.map((row, i) => (
              <button
                key={i}
                aria-pressed={i === index}
                disabled={pending && i !== index}
                onClick={() => focus(i)}
              >
                <span>{row.title || "Untitled"}</span>
                <b>
                  {"maximum" in row
                    ? amount(row.maximum)
                    : row.conditional
                      ? "If applicable"
                      : row.due === "afterOffer"
                        ? "Offer"
                        : "Apply"}
                </b>
              </button>
            ))}
          </div>
          <fieldset
            disabled={readOnly}
            className={"ap-fields" + (readOnly ? " oa-readonly" : "")}
            key={section + index}
          >
            {!list.length ? (
              <p className="pc-hint">
                {readOnly
                  ? "No items to display."
                  : "Use “" + addLabel + "” to begin."}
              </p>
            ) : scoring ? (
              <CriterionFields
                row={criteria[index]}
                update={(patch) =>
                  change({
                    criteria: criteria.map((r, i) =>
                      i === index ? { ...r, ...patch } : r,
                    ),
                  })
                }
                remove={pending ? cancel : remove}
              />
            ) : (
              <RequirementFields
                row={requirements[index]}
                set={(r) =>
                  change({
                    requirements: requirements.map((a, i) =>
                      i === index ? r : a,
                    ),
                  })
                }
                remove={pending ? cancel : remove}
              />
            )}
          </fieldset>
        </fieldset>
      )}
      {adding && (
        <CriterionLibrary
          active={criteria}
          stored={draft.library}
          reference={[...rules.published, ...templates]}
          close={() => open(false)}
          add={add}
        />
      )}
    </section>
  );
}
