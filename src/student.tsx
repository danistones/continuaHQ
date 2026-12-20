import { useState } from "react";
import {
  countCourses,
  countFiles,
  courses,
  codes,
  docNames,
  fileName,
  required,
  ready,
  passed,
  isDraft,
  isReturned,
  schools,
  type Applicant,
  type Program,
} from "./data/model";
import { useAdmissions } from "./data/client";
import {
  Panel,
  Button,
  Icon,
  Select,
  Checkbox,
  options,
  State,
  Tile,
  Input,
  Dates,
  Activity,
  Timeline,
  Checklist,
  Dialog,
  Continue,
  go,
  useUI,
  formatDay,
  EmptyState,
} from "./ui";

export function nextSection(r: Applicant, p: Program) {
  if (!isDraft(r) && !isReturned(r)) return "status";
  if (countCourses(r, p) < required(r, p)) return "prerequisites";
  if (countFiles(r) < 2) return "documents";
  return "review";
}
export function ApplicationChecklist({
  r,
  p,
  jump = go,
}: {
  r: Applicant;
  p: Program;
  jump?: (s: string) => void;
}) {
  const n = countCourses(r, p),
    total = required(r, p),
    files = countFiles(r),
    locked = !isDraft(r) && !isReturned(r);
  return (
    <Checklist
      rows={[
        {
          label: "Personal information",
          icon: "user",
          status: "Complete",
          action: () => jump("student/personal"),
        },
        {
          label: "Academic history",
          icon: "BookBulk",
          status: "Complete",
          action: () => jump("student/academic"),
        },
        {
          label: "Prerequisites",
          detail: n + " of " + total + " courses complete",
          icon: "Checklist",
          status: n === total ? "Complete" : n ? "In progress" : "Not started",
          action: () => jump("student/prerequisites"),
        },
        {
          label: "Documents",
          detail: files + " of 2 documents attached",
          icon: "folder",
          status:
            files === 2
              ? "Complete"
              : isReturned(r)
                ? "Replace"
                : files
                  ? "In progress"
                  : "Not started",
          action: () => jump("student/documents"),
        },
        {
          label: "Review & submit",
          icon: "Send",
          status: locked ? "Complete" : ready(r, p) ? "Ready" : "Not started",
          action: () => jump("student/review"),
        },
      ]}
    />
  );
}
function Hero({ r, p }: { r: Applicant; p: Program }) {
  const next = nextSection(r, p);
  return (
    <section className="hero">
      <div className="campus" />
      <div className="hero-copy">
        <div className="hero-tag">
          <span />
          {r.status}
        </div>
        <h2>Associate Degree in Nursing</h2>
        <p>
          Long Beach City College <span>•</span> Fall 2027
        </p>
        <Button onClick={() => go("student/" + next)}>
          {next === "status"
            ? "View application status"
            : next === "review"
              ? "Review application"
              : isReturned(r)
                ? "Resolve changes"
                : "Continue application"}
        </Button>
      </div>
    </section>
  );
}
function Details({ r, p }: { r: Applicant; p: Program }) {
  return (
    <Panel title="Program details">
      <dl>
        {Object.entries({
          Institution: "Long Beach City College",
          Program: "Associate Degree in Nursing (ADN)",
          Term: "Fall 2027",
          "Application ID": r.id,
          Deadline: formatDay(p.deadline) + " · 11:59 PM PT",
          Intake: p.open ? "Open" : "Paused",
        }).map(([k, v]) => (
          <div className="between" key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="hint">
        The program, deadlines and requirements are simulated for this demo. All
        records are fictional.
      </p>
    </Panel>
  );
}
function Personal({ r, academic }: { r: Applicant; academic: boolean }) {
  const [contact, setContact] = useState(r.contact),
    [college, setCollege] = useState(r.college),
    [gpa, setGpa] = useState(r.gpa),
    [error, setError] = useState("");
  const { save } = useUI();
  const locked = !isDraft(r);
  return (
    <Panel title={academic ? "Academic history" : "Personal information"}>
      <form
        className="fields"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (academic && !/^([0-3](\.\d{1,2})?|4(\.0{1,2})?)$/.test(gpa))
            return setError(
              "Enter a GPA from 0 to 4 with up to two decimal places.",
            );
          save(
            academic
              ? { type: "academic", college, gpa }
              : { type: "profile", contact },
            "Changes saved",
            "student/application",
          );
        }}
      >
        {academic ? (
          <>
            <div className="field">
              College
              <Select
                ariaLabel="College"
                disabled={locked}
                value={college}
                options={options(schools)}
                onValueChange={setCollege}
              />
            </div>
            <Input
              label="Cumulative GPA"
              inputMode="decimal"
              value={gpa}
              error={error}
              disabled={locked}
              onChange={(e) => {
                setGpa(e.target.value);
                setError("");
              }}
              hint="Use a sample GPA on a 4.0 scale."
            />
          </>
        ) : (
          <>
            <Input label="Student name" value={r.name} readOnly />
            <Input
              label="Demo email"
              readOnly
              value="maya.chen@example.invalid"
            />
            <div className="field">
              Preferred contact method
              <Select
                ariaLabel="Preferred contact method"
                disabled={locked}
                value={contact}
                onValueChange={setContact}
                options={options(["Email", "Student portal"])}
              />
            </div>
          </>
        )}
        <div className="actions">
          <Button
            type="button"
            variant="secondary"
            onClick={() => go("student/application")}
          >
            {locked ? "Back to application" : "Cancel"}
          </Button>
          {!locked && <Button type="submit">Save changes</Button>}
        </div>
      </form>
    </Panel>
  );
}
export function CourseList({
  r,
  p,
  viewOnly = false,
}: {
  r: Applicant;
  p: Program;
  viewOnly?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null),
    [grade, setGrade] = useState("A");
  const { save } = useUI();
  const n = countCourses(r, p),
    total = required(r, p),
    locked = viewOnly || !isDraft(r);
  return (
    <Panel
      title="Prerequisite courses"
      action={<State label={n === total ? "Complete" : "In progress"} />}
    >
      <p className="hint">
        {n} of {total} complete · Each course requires a C or higher in this
        simulation.
      </p>
      <div className="rows">
        {courses.slice(0, total).map((c, i) => (
          <div className="item" key={c}>
            <Tile
              icon={passed(r.grades[i]) ? "CircleCheck" : "BookBulk"}
              tone={passed(r.grades[i]) ? "green" : "slate"}
            />
            <div className="grow">
              <strong>{c}</strong>
              <small>
                {codes[i]} ·{" "}
                {r.grades[i]
                  ? "Grade " +
                    r.grades[i] +
                    (!passed(r.grades[i]) ? " · Below minimum" : "")
                  : "No grade yet"}
              </small>
            </div>
            {locked ? (
              <State label={passed(r.grades[i]) ? "Complete" : "Incomplete"} />
            ) : (
              <Button
                size="sm"
                variant={r.grades[i] ? "secondary" : "primary"}
                aria-label={(r.grades[i] ? "Edit " : "Add grade for ") + c}
                onClick={() => {
                  setGrade(r.grades[i] || "A");
                  setActive(i);
                }}
              >
                {r.grades[i] ? "Edit" : "Add grade"}
              </Button>
            )}
          </div>
        ))}
      </div>
      {!locked && (
        <Continue
          disabled={n !== total}
          onClick={() => go("student/documents")}
        >
          Continue to documents
        </Continue>
      )}
      {active !== null && (
        <Dialog
          open
          onOpenChange={(o) => !o && setActive(null)}
          title={courses[active]}
          description={codes[active] + " · " + r.college}
        >
          <div className="fields">
            <div className="field">
              Final grade
              <Select
                ariaLabel="Final grade"
                value={grade}
                options={options(["A", "B", "C", "D", "F"])}
                onValueChange={setGrade}
              />
            </div>
            {!passed(grade) && (
              <div className="warn">
                This grade does not meet the simulated requirement.
              </div>
            )}
            <div className="actions">
              {r.grades[active] && (
                <Button
                  variant="ghost"
                  onClick={async () => {
                    if (
                      await save(
                        { type: "grade", index: active, grade: "" },
                        "Grade removed",
                      )
                    )
                      setActive(null);
                  }}
                >
                  Remove grade
                </Button>
              )}
              <Button
                onClick={async () => {
                  if (
                    await save(
                      { type: "grade", index: active, grade },
                      "Grade saved",
                    )
                  )
                    setActive(null);
                }}
              >
                Save grade
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </Panel>
  );
}
export function Sample({
  r,
  index: i,
  version,
}: {
  r: Applicant;
  index: number;
  version?: number;
}) {
  return (
    <div className="sample">
      <div className="between">
        <Icon name="FileTypePdfBulk" size={30} />
        <small>SIMULATED RECORD</small>
      </div>
      <h3>{docNames[i]}</h3>
      <small>
        {r.name} · {r.id}
      </small>
      {i === 0 ? (
        <>
          <p>
            {r.college} · GPA {r.gpa}
          </p>
          {courses.map((c, j) =>
            r.grades[j] ? (
              <div className="between" key={c}>
                <span>{c}</span>
                <b>{r.grades[j]}</b>
              </div>
            ) : null,
          )}
        </>
      ) : (
        <p>
          TEAS 7 · Overall score <b>{r.score}%</b>
        </p>
      )}
      <small>{fileName(r, i, version)}</small>
    </div>
  );
}
export function Documents({
  r,
  viewOnly = false,
}: {
  r: Applicant;
  viewOnly?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null),
    [attach, setAttach] = useState(false);
  const { save } = useUI();
  const open = (i: number, isNew: boolean) => {
    setAttach(isNew);
    setActive(i);
  };
  const canEdit = (i: number) =>
    !viewOnly &&
    (isDraft(r) ||
      (isReturned(r) && ["Replace", "Attached"].includes(r.docs[i].status)));
  return (
    <Panel
      title="Required documents"
      action={<span className="small">{countFiles(r)} of 2 attached</span>}
    >
      {!viewOnly && (
        <p className="hint">
          Use the built-in samples. No personal files are uploaded.
        </p>
      )}
      <div className="rows">
        {r.docs.map((d, i) => (
          <div key={i} className="doc">
            <div className="item">
              <Tile
                icon={d.status === "Missing" ? "FileUpload" : "FileTypePdfBulk"}
                tone={d.status === "Missing" ? "slate" : "red"}
              />
              <div className="grow">
                <strong>{docNames[i]}</strong>
                <small>
                  {d.status !== "Missing"
                    ? fileName(r, i)
                    : "Sample PDF available"}
                </small>
              </div>
              <State label={d.status} />
            </div>
            {d.status === "Replace" && (
              <div className="warn">Reviewer feedback · {d.reason}</div>
            )}
            <div className="doc-actions">
              {d.version > 0 && d.status !== "Missing" && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => open(i, false)}
                >
                  Preview
                </Button>
              )}
              {canEdit(i) && d.status !== "Attached" && (
                <Button
                  size="sm"
                  leading={<Icon name="FileUpload" size={16} />}
                  onClick={() => open(i, true)}
                >
                  {d.status === "Replace"
                    ? "Replace with sample"
                    : "Attach sample"}
                </Button>
              )}
              {canEdit(i) && d.status === "Attached" && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    save({ type: "remove", index: i }, "Attachment removed")
                  }
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
      {!viewOnly && (
        <Continue
          onClick={() => go("student/review")}
          disabled={countFiles(r) < 2}
        >
          Review application
        </Continue>
      )}
      {active !== null && (
        <Dialog
          open
          onOpenChange={(o) => !o && setActive(null)}
          title={attach ? "Attach sample document" : "Document preview"}
          description="Fictional data for this application only."
        >
          <Sample
            r={r}
            index={active}
            version={r.docs[active].version + Number(attach)}
          />
          <Continue
            onClick={async () => {
              if (
                !attach ||
                (await save(
                  { type: "attach", index: active },
                  "Sample attached",
                ))
              )
                setActive(null);
            }}
          >
            {attach ? "Confirm attachment" : "Close preview"}
          </Continue>
        </Dialog>
      )}
    </Panel>
  );
}
function Review({ r, p }: { r: Applicant; p: Program }) {
  const [confirmed, setConfirmed] = useState(false);
  const { save } = useUI();
  const editable = isDraft(r) || isReturned(r),
    eligible = ready(r, p) && (p.open || isReturned(r));
  return (
    <div className="two">
      <div className="stack">
        <Panel title="Application summary" action={<State label={r.status} />}>
          <dl>
            {[
              ["Name", r.name],
              ["Application", r.id],
              ["College", r.college],
              ["Cumulative GPA", r.gpa],
              ["Contact", r.contact],
            ].map(([k, v]) => (
              <div key={k} className="between">
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <CourseList r={r} p={p} viewOnly />
        <Documents r={r} viewOnly />
      </div>
      <div className="stack">
        <Panel title={editable ? "Final confirmation" : "Application received"}>
          <p className="hint">Long Beach City College · Fall 2027</p>
          {editable ? (
            eligible ? (
              <div className="fields">
                <Checkbox
                  label="I reviewed the sample information and documents."
                  checked={confirmed}
                  onCheckedChange={setConfirmed}
                />
                <Button
                  disabled={!confirmed}
                  onClick={() =>
                    save(
                      { type: "submit", confirmed },
                      "Application submitted",
                      "student/status",
                    )
                  }
                >
                  {isReturned(r)
                    ? "Resubmit application"
                    : "Submit application"}
                </Button>
                <small>
                  This sends the demo record to the staff queue in this browser.
                </small>
              </div>
            ) : !p.open && !isReturned(r) ? (
              <div className="warn">
                The school has paused new applications.
              </div>
            ) : (
              <>
                <div className="warn">
                  Complete the missing requirements before submitting.
                </div>
                <Continue onClick={() => go("student/" + nextSection(r, p))}>
                  Finish requirements
                </Continue>
              </>
            )
          ) : (
            <Continue onClick={() => go("student/status")}>
              View status
            </Continue>
          )}
        </Panel>
        <Details r={r} p={p} />
      </div>
    </div>
  );
}
export function Student({ page }: { page: string }) {
  const {
    records: [r],
    program: p,
  } = useAdmissions();
  const { save } = useUI();
  const next = nextSection(r, p);
  if (page === "overview")
    return (
      <div className="stack">
        <Hero r={r} p={p} />
        {isReturned(r) && (
          <div className="warn">
            {ready(r, p)
              ? "Replacement attached. Review and resubmit your application."
              : "Changes requested · " + r.docs.find((d) => d.reason)?.reason}
          </div>
        )}
        <div className="two dashboard">
          <div className="stack">
            <ApplicationChecklist r={r} p={p} />
          </div>
          <div className="stack">
            <Dates p={p} />
            <Panel cls="support">
              <Tile icon="chat" tone="violet" />
              <div>
                <h3>Need help?</h3>
                <small>Walk through the admissions demo.</small>
                <Button
                  variant="ghost"
                  className="link"
                  onClick={() => go("student/guide")}
                >
                  Open demo guide
                </Button>
              </div>
            </Panel>
          </div>
        </div>
      </div>
    );
  if (page === "review") return <Review r={r} p={p} />;
  if (page === "status")
    return (
      <div className="stack">
        <Panel
          title={"Application " + r.id}
          action={<State label={r.status} />}
        >
          <Timeline record={r} />
          {isReturned(r) && (
            <div className="warn">
              {ready(r, p)
                ? "Replacement attached. Review and resubmit your application."
                : r.docs.find((d) => d.reason)?.reason +
                  " Attach a replacement and resubmit your application."}
            </div>
          )}
          <div className="between wrap">
            <p className="hint">
              {next !== "status"
                ? "Your application is waiting for you."
                : r.status === "Submitted"
                  ? "Your application is in the staff review queue."
                  : r.status === "Under review"
                    ? "The admissions team is checking your documents."
                    : "Your simulated decision has been released."}
            </p>
            <Button
              onClick={() =>
                go(next === "status" ? "student/review" : "student/" + next)
              }
            >
              {next === "status"
                ? "View application"
                : isReturned(r)
                  ? "Resolve changes"
                  : "Continue application"}
            </Button>
          </div>
        </Panel>
        <Panel title="Status history">
          <Activity events={r.history} />
        </Panel>
      </div>
    );
  if (page === "updates")
    return (
      <Panel
        title="All notifications"
        action={
          <Button
            variant="secondary"
            size="sm"
            disabled={r.read >= r.history[0].at}
            onClick={() => save({ type: "read" }, "All caught up")}
          >
            Mark all read
          </Button>
        }
      >
        {r.history.length ? (
          <Activity events={r.history} />
        ) : (
          <EmptyState
            title="No updates yet"
            description="You’ll see new activity here."
          />
        )}
      </Panel>
    );
  if (page === "dates")
    return (
      <div className="two">
        <Dates p={p} full />
        <Details r={r} p={p} />
      </div>
    );
  return (
    <div className="two">
      <div className="stack">
        {page === "application" ? (
          <ApplicationChecklist r={r} p={p} />
        ) : page === "personal" || page === "academic" ? (
          <Personal r={r} academic={page === "academic"} />
        ) : page === "prerequisites" ? (
          <CourseList r={r} p={p} />
        ) : (
          <Documents r={r} />
        )}
        {page !== "application" && (
          <div>
            <Button
              variant="ghost"
              className="link"
              onClick={() => go("student/application")}
            >
              Back to my application
            </Button>
          </div>
        )}
      </div>
      <div className="stack">
        <Details r={r} p={p} />
        {page === "application" && (
          <Button onClick={() => go("student/" + next)}>
            {next === "status" ? "View status" : "Continue application"}
          </Button>
        )}
      </div>
    </div>
  );
}
