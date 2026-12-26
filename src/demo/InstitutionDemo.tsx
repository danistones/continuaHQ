import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  Icon,
  SidebarNav,
  Switch,
  type IconName,
} from "../ui";
import { BrandMark } from "../BrandMark";
import { Principles } from "../Principles";
import { Workspace } from "../staff/Workspace";
import { StatusDialog, statusLabel, type PreviewStatus } from "../staff/Status";
import { demoCommands, programs } from "../staff/fixture";
import { PointsWorkspace } from "../points/PointsWorkspace";
import { samplePaper } from "./papers";
import type { Applicant } from "../../convex/poolModel";
import type { Status } from "../../convex/cohorts";
import {
  caseId,
  changeStatus,
  choices,
  comparisonFor,
  courses,
  estimateFor,
  filesFor,
  fresh,
  guide,
  replaceBoard,
  requestText,
  sendLetter,
  visibleRows,
  type Scenario,
} from "./scenario";
import "./institution.css";

const storage = "continua.institution.example.1";
const fileRoute = "#/applicants/" + caseId;
const school = guide.program.school;
const path = guide.program.paths[0];
const term = path.name + " · " + path.cohort;
const studentNav: { label: string; icon: IconName }[] = [
  { label: "My application", icon: "FileBulk" },
  { label: "Student record", icon: "BookBulk" },
  { label: "Point tracker", icon: "chart-capsule" },
  { label: "Documents", icon: "folder" },
];
const name = "Amelia Brooks";
function initial() {
  try {
    const raw = sessionStorage.getItem(storage);
    if (raw) {
      const s: Scenario = JSON.parse(raw);
      if (
        s.rows[0].id === caseId &&
        s.boards.length === 2 &&
        Array.isArray(s.log)
      )
        return s;
    }
  } catch {}
  return fresh();
}
type Context = {
  s: Scenario;
  save: (s: Scenario) => void;
  student: (section?: string) => void;
  staff: () => void;
  preview: PreviewStatus;
};

function Score({ s }: { s: Scenario }) {
  const score = estimateFor(s.letter);
  return (
    <div className="id-numbers">
      <div>
        <span>From files</span>
        <strong>
          {score.documented} <small>/ {score.maximum}</small>
        </strong>
      </div>
      <div>
        <span>Projected</span>
        <strong>
          {score.projected} <small>/ {score.maximum}</small>
        </strong>
      </div>
    </div>
  );
}
function Timeline({ s }: { s: Scenario }) {
  return (
    <section className="id-card">
      <h2>Application history</h2>
      <ol className="id-log">
        {s.log.map((event, i) => (
          <li key={i}>
            <Icon name="CircleCheck" size={16} />
            {event}
          </li>
        ))}
      </ol>
      <small>Simulated events in this tab. No notices are sent.</small>
    </section>
  );
}
function Intro({ ctx }: { ctx: Context }) {
  const { s, student, staff } = ctx;
  const r = s.rows[0];
  const draft = r.stage < 5;
  const needs = r.status === "Needs information" || r.status === "Accepted";
  return (
    <section className="id-intro">
      <div>
        <div className="id-cap">
          <Icon name="FileSearch" size={16} />
          Simulated case · {term}
        </div>
        <h2>
          {draft
            ? "Which points can Amelia document?"
            : name + " · " + statusLabel(r.status)}
        </h2>
        <p>
          {draft
            ? "Trace her score to a transcript and a TEAS report. Then request a missing service letter and see what changes."
            : needs
              ? "Switch to Amelia’s view to see what she needs to do next."
              : "Open the sample application to check the score and choose the next staff action."}
        </p>
      </div>
      <Button
        onClick={() => (draft || needs ? student() : staff())}
        trailing={<Icon name="chevron-right" size={17} />}
      >
        {draft
          ? "Start as student"
          : needs
            ? "View as Amelia"
            : "Open application"}
      </Button>
    </section>
  );
}

function StaffFile({ row, ctx }: { row: Applicant; ctx: Context }) {
  const { s, save, student, preview } = ctx;
  const [dialog, show] = useState(false);
  const main = row.id === caseId;
  const ready = row.stage === 5;
  const change = (status: Status, reason = "") =>
    save(changeStatus(s, row.id, status, reason));
  const pickUp = main && row.status === "Needs information";
  const original = main && s.shared ? estimateFor(false).documented : null;
  return (
    <>
      <div className={main && s.shared ? "id-review" : undefined}>
        <section className="id-card">
          <div className="id-line">
            <div>
              <p className="id-cap">
                Simulated application · {row.cohort ?? "No cohort selected"}
              </p>
              <h2>
                {programs.find((p) => p.value === row.programId)?.label ??
                  "Undecided"}{" "}
                · {statusLabel(row.status)}
              </h2>
            </div>
            {ready && (
              <Button variant="secondary" onClick={() => show(true)}>
                Review status
              </Button>
            )}
          </div>
          <p>
            {row.request ??
              (ready
                ? "The program makes the decision. Estimates do not determine admission."
                : row.detail + " · No application has been submitted.")}
          </p>
          {main && s.shared ? (
            <Score s={s} />
          ) : row.score ? (
            <p>
              From files{" "}
              <b>
                {row.score.documented} / {row.score.maximum}
              </b>{" "}
              · Projected{" "}
              <b>
                {row.score.projected} / {row.score.maximum}
              </b>
            </p>
          ) : (
            <p>{row.reason} · File-based estimates are unavailable.</p>
          )}
          {main && (
            <div className="id-actions">
              {!ready && (
                <Button onClick={() => student()}>Finish as Amelia</Button>
              )}
              {row.status === "Submitted" && (
                <Button onClick={() => change("In review")}>
                  Start review
                </Button>
              )}
              {row.status === "In review" && !s.letter && (
                <Button
                  onClick={() => change("Needs information", requestText)}
                >
                  Request service letter
                </Button>
              )}
              {row.status === "In review" && s.letter && (
                <Button onClick={() => change("Reviewed")}>
                  Mark reviewed
                </Button>
              )}
              {row.status === "Reviewed" && (
                <Button onClick={() => show(true)}>Choose outcome</Button>
              )}
              {(pickUp || row.status === "Accepted") && (
                <Button onClick={() => student()}>View as Amelia</Button>
              )}
            </div>
          )}
          {!main && (
            <small>
              Summary only. The guided evidence walkthrough uses Amelia Brooks.
            </small>
          )}
        </section>
        {main && s.shared && (
          <section className="id-card">
            <h2>
              {s.letter
                ? "What changed after resubmission?"
                : "What supports this estimate?"}
            </h2>
            {s.letter && row.score && original !== null && (
              <div className="id-change">
                <span>From files</span>
                <strong>
                  {original} → {row.score.documented}
                </strong>
                <Badge tone="positive">
                  +{row.score.documented - original} pts · 240 hours
                </Badge>
              </div>
            )}
            <p>
              {s.letter
                ? "The service letter adds " +
                  (estimateFor(true).documented -
                    estimateFor(false).documented) +
                  " provisional points. Confirm the site, dates and eligibility before relying on them."
                : "Amelia reported volunteer service. Her file has no site letter, so those hours earn no documented points."}{" "}
              Her language claim affects the projection only.
            </p>
            <details>
              <summary>See the calculation by criterion</summary>
              <div className="id-breakdown">
                {estimateFor(s.letter).rows.map((x) => (
                  <div key={x.key}>
                    <div>
                      {x.title}
                      <small>{x.summary}</small>
                    </div>
                    <b>{x.scored ? x.documented : "—"} pts</b>
                  </div>
                ))}
              </div>
            </details>
            <p>
              Check the lab format for anatomy, physiology and microbiology.
              Course grades alone cannot establish that the labs took place in
              person.
            </p>
            <Button
              variant="secondary"
              onClick={() => student("Point tracker")}
            >
              Inspect evidence as Amelia
            </Button>
            <small>
              Planned staff summary. Only Amelia’s view shows the sample PDFs.
            </small>
          </section>
        )}
      </div>
      {main && s.shared && <Timeline s={s} />}
      {dialog && (
        <StatusDialog row={row} close={() => show(false)} preview={preview} />
      )}
    </>
  );
}

function Application({ ctx }: { ctx: Context }) {
  const { s, save, student, staff } = ctx;
  const [confirmed, check] = useState(false);
  const [attached, attach] = useState(false);
  const row = s.rows[0];
  const draft = row.status === "Draft";
  const requested = row.status === "Needs information";
  const service = requested && row.request === requestText && !s.letter;
  const act = (v: Status) => save(changeStatus(s, caseId, v, "", "Student"));
  const cohort = s.boards[0].cohorts.find(
    (c) => c.settings.name === row.cohort,
  );
  return (
    <>
      <div className="id-student-grid">
        <section className="id-card">
          <div className="id-line">
            <p className="id-cap">{term}</p>
            <Badge tone={requested ? "warning" : "accent"}>
              {statusLabel(row.status)}
            </Badge>
          </div>
          <h2>
            {draft
              ? "Review your application"
              : requested
                ? "Your program needs more information"
                : row.status === "Accepted"
                  ? "You have a seat offer"
                  : statusLabel(row.status)}
          </h2>
          {draft ? (
            <>
              <p>
                Your transcript and TEAS report are attached. You reported
                volunteer service and another language. Those claims still need
                evidence.
              </p>
              <Checkbox
                label="I’ve reviewed this sample application"
                checked={confirmed}
                onCheckedChange={check}
              />
              <Button disabled={!confirmed} onClick={() => act("Submitted")}>
                Submit sample application
              </Button>
            </>
          ) : requested ? (
            <>
              <p>{row.request}</p>
              {service ? (
                <>
                  <Button
                    variant="secondary"
                    aria-pressed={attached}
                    onClick={() => attach(!attached)}
                  >
                    {attached
                      ? "Remove sample letter"
                      : "Attach 240-hour sample letter"}
                  </Button>
                  <Button
                    disabled={!attached}
                    onClick={() => {
                      save(sendLetter(s));
                      attach(false);
                    }}
                  >
                    Resubmit evidence
                  </Button>
                </>
              ) : (
                <>
                  <p>
                    Custom requests can be reviewed by staff. The guided
                    attachment is available for the preset service letter
                    request.
                  </p>
                  <Button onClick={staff}>Return to staff review</Button>
                </>
              )}
            </>
          ) : row.status === "Accepted" ? (
            <>
              <p>
                {cohort?.settings.confirmBy &&
                  "Respond by " + cohort.settings.confirmBy + "."}{" "}
                This offer holds one place in the sample cohort.
              </p>
              <div className="id-actions">
                <Button onClick={() => act("Seat confirmed")}>
                  Confirm seat
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => act("Offer declined")}
                >
                  Decline offer
                </Button>
              </div>
            </>
          ) : (
            <>
              <p>
                {row.status === "Seat confirmed" && cohort?.settings.session
                  ? "Required session · " +
                    cohort.settings.sessionDate +
                    " · " +
                    cohort.settings.location
                  : row.status === "Submitted"
                    ? "Sample submitted. Switch to staff to check the application and request evidence."
                    : s.letter && row.status === "In review"
                      ? "Your letter is attached. Staff can review the updated estimate."
                      : "This is a simulated status. No college received this application."}
              </p>
              <Button onClick={staff}>Open in staff view</Button>
            </>
          )}
        </section>
        <section className="id-card">
          <h2>Point estimate</h2>
          <Score s={s} />
          <p>
            {s.letter
              ? "Open Volunteer hours to see the letter behind the new score. "
              : "Open Science GPA to see the transcript behind your score. "}
            Only the projection includes a possible language credit.
          </p>
          <Button variant="secondary" onClick={() => student("Point tracker")}>
            Compare points by criterion
          </Button>
        </section>
      </div>
      <section className="id-card">
        <h2>Prerequisites to check</h2>
        <p>
          The transcript lists three science courses. Ask the program how to
          document the in-person labs before relying on the GPA estimate.
        </p>
        <Button variant="secondary" onClick={() => student("Student record")}>
          Compare courses to requirements
        </Button>
      </section>
      <section className="id-card">
        <h2>Record sharing</h2>
        <Switch
          label="Share estimates with this program"
          checked={s.shared}
          onCheckedChange={(shared) => save({ ...s, shared })}
        />
        <p>
          {s.shared
            ? "Staff can see provisional scores. Your original PDFs stay in this student view."
            : "Staff can still see the application and progress. Your point totals are hidden."}
        </p>
      </section>
      <Timeline s={s} />
    </>
  );
}
function RecordExample({ ctx }: { ctx: Context }) {
  const { s, save, student } = ctx;
  const toggle = () =>
    save({
      ...s,
      correction: !s.correction,
    });
  return (
    <>
      <section className="id-card">
        <h2>Program comparison · {term}</h2>
        <p>
          Open a requirement to see the course match and any remaining checks.
          Program staff decide whether each lab qualifies.
        </p>
        <div className="id-matches">
          {comparisonFor(s.letter)?.matches.map((m) => (
            <details key={m.row.key}>
              <summary>
                <span>{m.row.title}</span>
                <Badge
                  tone={
                    m.labOnly || m.courseStatus !== "met"
                      ? "warning"
                      : "positive"
                  }
                >
                  {m.labOnly
                    ? "Check lab format"
                    : m.courseStatus === "met"
                      ? "Course matched"
                      : "Review"}
                </Badge>
              </summary>
              <p>
                {m.attempt?.code} · Grade {m.attempt?.grade} · Transcript p.{" "}
                {m.attempt?.page}
              </p>
              <p>{m.detail}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="id-card">
        <h2>Coursework · Fall 2026</h2>
        <p>
          Compare a student correction with the original transcript. Edits alone
          cannot increase documented points.
        </p>
        <div className="id-breakdown">
          {courses.map((c) => (
            <div key={c.code}>
              <div>
                {c.title}
                <small>
                  {c.code} · {c.units} units
                </small>
              </div>
              <b>
                {c.grade}
                {c.code === "PHYSIOLOGY 1" && s.correction
                  ? " → A (reported)"
                  : ""}
              </b>
            </div>
          ))}
        </div>
        <div className="id-actions">
          <Button variant="secondary" onClick={toggle}>
            {s.correction
              ? "Restore original grade"
              : "Report an A in physiology"}
          </Button>
          <Button onClick={() => student("Point tracker")}>
            Check science GPA
          </Button>
        </div>
        <small>
          {s.correction
            ? "Student correction pending · The file still shows B."
            : "Sample correction · No transcript data is changed."}
        </small>
      </section>
    </>
  );
}
function Student({ ctx, tab }: { ctx: Context; tab: string }) {
  const { s, student } = ctx;
  const [document, open] = useState<number>();
  const files = filesFor(s.letter);
  const points = tab === "Point tracker";
  return (
    <div className="sw-shell id-student">
      <aside className="sw-side">
        <div className="sw-brand">
          <BrandMark size={27} />
          Continua<Badge tone="accent">Student</Badge>
        </div>
        <SidebarNav
          ariaLabel="Student"
          groups={[{ group: "My profile", items: studentNav }]}
          current={tab}
          onNavigate={student}
        />
        <div className="sw-foot">
          <div>
            <span className="sw-person">{name}</span>
            <p>Fictional applicant</p>
          </div>
        </div>
      </aside>
      <div className="sw-body">
        <div className="sw-top">
          <span className="sw-crumb">
            {school} / <b>{term}</b>
          </span>
          <Badge tone="accent">Simulated student journey</Badge>
        </div>
        <main className="sw-page">
          <div className="sw-title">
            <h1>{tab === "My application" ? "Welcome back, Amelia" : tab}</h1>
            <p>
              {points
                ? "Choose a criterion to check the math and open the source page."
                : school + " · " + term}
            </p>
          </div>
          {tab === "My application" ? (
            <Application ctx={ctx} />
          ) : tab === "Student record" ? (
            <RecordExample ctx={ctx} />
          ) : points ? (
            <div className="points-page">
              <PointsWorkspace
                guide={guide}
                choices={choices}
                files={files}
                loadFile={samplePaper}
                documents={() => student("Documents")}
              />
            </div>
          ) : (
            <section className="id-card">
              <h2>Supporting documents</h2>
              <p>
                These sample files and readings were prepared in advance. No
                uploads or live document processing.
              </p>
              <div className="id-breakdown">
                {files.map((f, i) => (
                  <div key={f.name}>
                    <div>
                      {f.name}
                      <small>{f.reading.issuer}</small>
                    </div>
                    <Button variant="secondary" onClick={() => open(i)}>
                      View
                    </Button>
                  </div>
                ))}
              </div>
              {!s.letter && <p>Volunteer site letter · Missing</p>}
              <Button onClick={() => student()}>Back to application</Button>
              {document !== undefined && (
                <Dialog
                  title={files[document].name}
                  open
                  onOpenChange={(x) => !x && open(undefined)}
                  description="Fictional record · Amelia Brooks"
                >
                  {document === 0 ? (
                    courses.map((c) => (
                      <p key={c.code}>
                        {c.code} · {c.grade} · {c.units} units
                      </p>
                    ))
                  ) : document === 1 ? (
                    <p>ATI TEAS 7 · 88% · November 1, 2026</p>
                  ) : (
                    <p>Harbor Community Clinic · 240 hours</p>
                  )}
                  <Button
                    className="mt-4"
                    onClick={() => {
                      open(undefined);
                      student("Point tracker");
                    }}
                  >
                    Open point tracker
                  </Button>
                </Dialog>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

const tour = [
  [
    "Student",
    "Open Student record to check lab requirements. In Point tracker, select Science GPA to inspect the transcript. Return to My application to submit the sample.",
  ],
  [
    "Staff",
    "Open Amelia Brooks in the pool. Start review and request the service letter.",
  ],
  [
    "Student",
    "Attach the sample letter and resubmit it. Check Volunteer hours in the point tracker.",
  ],
  [
    "Staff",
    "Compare the score, mark the file reviewed and choose an outcome. An offer reserves a seat.",
  ],
  [
    "Program setup",
    "Review the cohort’s saved rules. Try a rule change for future intakes and check Activity. Amelia’s cohort keeps its original rules.",
  ],
];
export function InstitutionDemo() {
  const [s, save] = useState(initial),
    [program, choose] = useState(0),
    [tab, select] = useState(""),
    [modal, show] = useState(""),
    [version, reset] = useState(0),
    [principles, setPrinciples] = useState(location.hash === "#principles");
  useEffect(() => {
    try {
      sessionStorage.setItem(storage, JSON.stringify(s));
    } catch {}
  }, [s]);
  useEffect(() => {
    function sync() {
      setPrinciples(location.hash === "#principles");
      select("");
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function student(next = "My application") {
    if (location.hash === "#principles")
      history.replaceState(null, "", "#staff");
    select(next);
    window.scrollTo(0, 0);
  }
  function staff() {
    select("");
    choose(0);
    location.hash = fileRoute;
    window.scrollTo(0, 0);
  }
  const board = s.boards[program];
  const preview: PreviewStatus = {
    cohorts: s.boards.flatMap((b) =>
      b.cohorts.map((c) => ({ ...c, programId: b.programId })),
    ),
    update: (r, status, reason) => save(changeStatus(s, r.id, status, reason)),
  };
  const ctx: Context = { s, save, student, staff, preview };
  const rows = visibleRows(s);
  const commands = demoCommands(board, (b) => save(replaceBoard(s, b)));
  const offline = location.protocol === "file:";
  return (
    <div className="id-demo">
      <div className="id-bar">
        <div className="id-caption">
          <span />
          Interactive demo
        </div>
        <div className="id-switch" role="group" aria-label="Demo view">
          {["Staff", "Student"].map((x) => (
            <Button
              key={x}
              variant="ghost"
              aria-pressed={x === "Staff" ? !tab : !!tab}
              onClick={() => {
                setPrinciples(false);
                if (location.hash === "#principles")
                  history.replaceState(null, "", "#staff");
                if (x === "Staff") select("");
                else student();
                window.scrollTo(0, 0);
              }}
            >
              {x}
            </Button>
          ))}
        </div>
        <div className="id-tools">
          <Button
            variant="ghost"
            onClick={() => show("guide")}
            leading={<Icon name="BookBulk" size={17} />}
          >
            Tour guide
          </Button>
          <Button variant="ghost" onClick={() => show("reset")}>
            Reset
          </Button>
          {!offline && (
            <a href="/" aria-label="Exit demo">
              Exit<span> demo</span>
            </a>
          )}
        </div>
      </div>
      <div hidden={!!tab || principles}>
        <Workspace
          key={version}
          data={board}
          school={school}
          commands={commands}
          preview
          previewStatus={preview}
          programs={programs.map((p, i) => ({
            ...p,
            institutionId: "lbcc",
            school,
            department: "Nursing",
            cohorts: s.boards[i].cohorts.map((c) => c.settings.name),
            templates: s.boards[i].rules.criteria,
          }))}
          choose={(v) => choose(v === "lvn" ? 1 : 0)}
          rows={rows}
          tools={null}
          demo={{
            poolIntro: <Intro ctx={ctx} />,
            applicant: (row) => <StaffFile key={row.id} row={row} ctx={ctx} />,
          }}
        />
      </div>
      {tab && !principles && <Student ctx={ctx} tab={tab} />}
      {principles && <Principles preview />}
      {modal && (
        <Dialog
          open
          title={
            modal === "guide" ? "Follow one application" : "Reset this demo?"
          }
          description={
            modal === "guide"
              ? "LBCC serves as a reference only. No college endorsement or pilot is implied. All people, files and decisions are fictional."
              : "Clear only this tab’s sample records, rule drafts and activity."
          }
          onOpenChange={(v) => !v && show("")}
          footer={
            modal === "guide" ? (
              <Button
                onClick={() => {
                  show("");
                  setPrinciples(false);
                  student();
                }}
              >
                Open student view
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => show("")}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    save(fresh());
                    choose(0);
                    select("");
                    show("");
                    reset(version + 1);
                    setPrinciples(false);
                    history.replaceState(null, "", "#staff");
                    window.scrollTo(0, 0);
                  }}
                >
                  Reset demo
                </Button>
              </>
            )
          }
        >
          {modal === "guide" && (
            <>
              <ol className="id-tour">
                {tour.map(([role, text], i) => (
                  <li key={i}>
                    <b>{role}</b> · {text}
                  </li>
                ))}
              </ol>
              <p className="id-disclosure">
                The pool, rules editor and tracker use the current interfaces.
                Submission, staff file details, requests, offers and replies are
                simulated. Only Amelia’s totals use the calculator. Changes stay
                in this tab. Use fictional information only.
              </p>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
