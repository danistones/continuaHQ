import { BrandMark } from "./BrandMark";
import { authOrigin, liveStudent, localStudent } from "./authTarget";
import { useEffect, useState, type ReactNode } from "react";
import {
  AvatarGroup,
  Badge,
  Button,
  Checkbox,
  Dialog,
  Icon,
  IconButton,
  PillMeter,
  Select,
  State,
  Switch,
  Tabs,
  go,
  options,
} from "./ui";
import {
  courses,
  docNames,
  seed,
  required,
  countCourses,
  mutate,
  type Applicant,
  type DB,
  type Action,
} from "./data/model";
import { Sample } from "./student";
import "./landing.css";

const links = [
  ["platform", "Platform"],
  ["colleges", "For colleges"],
  ["students", "For students"],
  ["faq", "FAQ"],
];
const roleLabels = [
  ["staff", "Users", "Admissions"],
  ["student", "BookBulk", "Student"],
  ["school", "BuildingBankBulk", "Program"],
] as const;
type View = (typeof roleLabels)[number][0];

function DemoButton({ compact = false }: { compact?: boolean }) {
  return (
    <Button
      className={"mk-action " + (compact ? "compact" : "")}
      size={compact ? "md" : "lg"}
      onClick={() => go("staff/queue")}
      leading={
        compact ? undefined : <Icon name="CursorPointerBulk" size={20} />
      }
    >
      {compact ? "Open demo" : "Try the interactive demo"}
    </Button>
  );
}

function Brand() {
  return (
    <a className="mk-brand" href="#top" aria-label="Continua home">
      <BrandMark size={36} />
      Continua
    </a>
  );
}

function StudentLinks() {
  if (!localStudent && !liveStudent) return null;
  return (
    <>
      <a href={authOrigin + "/sign-in"}>Sign in</a>
      <a href={authOrigin + "/sign-up"}>Sign up</a>
    </>
  );
}

function Navigation() {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    document
      .querySelector<HTMLAnchorElement>("#mk-links a")
      ?.focus({ preventScroll: true });
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        document.getElementById("mk-menu")?.focus();
      }
    };
    const outside = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(".mk-nav")) setExpanded(false);
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", outside);
    };
  }, [expanded]);
  return (
    <header
      className="mk-nav"
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) setExpanded(false);
      }}
    >
      <div className="mk-nav-inner">
        <Brand />
        <nav
          id="mk-links"
          aria-label="Site"
          className={expanded ? "visible-links" : ""}
        >
          {links.map(([id, label]) => (
            <a href={"#" + id} key={id}>
              {label}
            </a>
          ))}
          <div className="mk-mobile-access">
            <StudentLinks />
          </div>
        </nav>
        <div className="mk-actions">
          <StudentLinks />
          <DemoButton compact />
        </div>
        <IconButton
          icon={expanded ? "x" : "ListBulk"}
          label={expanded ? "Close menu" : "Open menu"}
          aria-expanded={expanded}
          aria-controls="mk-links"
          id="mk-menu"
          onClick={() => setExpanded(!expanded)}
        />
      </div>
    </header>
  );
}

type Example = [string, string];
function Conversation({ examples }: { examples: Example[] }) {
  const [i, setI] = useState(0);
  const [prompt, reply] = examples[i];
  return (
    <div className="mk-ask">
      <div className="mk-ask-title">
        <Icon name="sparkle" strokeWidth={1.85} size={22} />
        <h3>Ask Continua</h3>
        <span>Scripted example</span>
      </div>
      <div className="mk-exchange" aria-live="polite">
        <p className="mk-prompt">{prompt}</p>
        <p className="mk-answer">
          <img src="/access-mark.svg" width={22} height={22} alt="Continua" />
          {reply}
        </p>
      </div>
      <div className="mk-questions">
        {examples.map(
          ([q], idx) =>
            idx !== i && (
              <Button
                key={idx}
                variant="secondary"
                size="sm"
                onClick={() => setI(idx)}
              >
                {q}
              </Button>
            ),
        )}
      </div>
    </div>
  );
}
function PreviewSplit({
  children,
  examples,
}: {
  children: ReactNode;
  examples: Example[];
}) {
  return (
    <div className="mk-split">
      <div className="mk-live">{children}</div>
      <Conversation examples={examples} />
    </div>
  );
}
const staffExamples: Example[] = [
  [
    "Who’s ready for a decision?",
    "Samira Cole has two approved documents and all four prerequisites complete. Your team can now review her file for a decision.",
  ],
  [
    "Which files need review?",
    "Aria Patel’s TEAS report needs review. Jordan Brooks and Elliot Reyes each have a transcript and a TEAS report waiting.",
  ],
  [
    "What’s missing for Aria?",
    "Her transcript is approved. A reviewer still needs to check the TEAS report before the team can release a decision.",
  ],
];
function previewStatus(record: Applicant) {
  if (record.docs.every((d) => d.status === "Approved"))
    return "Decision ready";
  if (record.status === "Submitted") return "Submitted";
  return "In review";
}
function AdmissionsSample({ db }: { db: DB }) {
  const [filter, setFilter] = useState("All statuses");
  const [current, setCurrent] = useState<Applicant | null>(null);
  const [file, setFile] = useState(0);
  const shown = [2, 4, 1, 3]
    .map((i) => db.records[i])
    .filter((r) => filter === "All statuses" || previewStatus(r) === filter);
  return (
    <PreviewSplit examples={staffExamples}>
      <div className="mk-lead">
        <h2>Review queue</h2>
        <Select
          value={filter}
          onValueChange={setFilter}
          ariaLabel="Filter preview"
          options={options([
            "All statuses",
            "In review",
            "Decision ready",
            "Submitted",
          ])}
        />
      </div>
      <div className="mk-list">
        {shown.map((r) => (
          <button
            className="mk-record"
            key={r.id}
            onClick={() => {
              setCurrent(r);
              setFile(r.docs[0].status === "Approved" ? 1 : 0);
            }}
          >
            <AvatarGroup
              names={[r.name]}
              size={36}
              className={"mk-person p" + r.id.slice(-1)}
            />
            <span className="grow">
              <strong>{r.name}</strong>
              <small>
                {r.docs.filter((d) => d.status === "Approved").length} of 2
                documents approved
              </small>
            </span>
            <Badge
              tone={
                previewStatus(r) === "Decision ready"
                  ? "positive"
                  : r.status === "Submitted"
                    ? "neutral"
                    : "accent"
              }
            >
              {previewStatus(r)}
            </Badge>
            <Icon name="chevron-right" size={18} className="chev" />
          </button>
        ))}
      </div>
      {current && (
        <Dialog
          open
          onOpenChange={(o) => !o && setCurrent(null)}
          title={current.name}
          description={
            "Sample application · " +
            current.id +
            " · " +
            previewStatus(current)
          }
        >
          <Tabs
            ariaLabel="Review sample files"
            value={String(file)}
            onValueChange={(v) => setFile(Number(v))}
            items={docNames.map((name, i) => ({
              value: String(i),
              label: i === 0 ? "Transcript" : name,
              content: (
                <>
                  <State label={current.docs[i].status} />
                  <Sample r={current} index={i} />
                </>
              ),
            }))}
          />
          <Button variant="secondary" onClick={() => setCurrent(null)}>
            Back to queue
          </Button>
        </Dialog>
      )}
    </PreviewSplit>
  );
}

type SampleProps = { db: DB; act: (action: Action) => void };
function StudentSample({ db, act }: SampleProps) {
  const maya = db.records[0],
    n = countCourses(maya, db.program),
    total = required(maya, db.program);
  const missing = courses.slice(0, total).filter((_, i) => !maya.grades[i]);
  return (
    <PreviewSplit
      examples={[
        [
          "What do I still need?",
          missing.length
            ? "Add your final grade for " +
              missing.join(" and ") +
              ". You’ll also need to attach a TEAS report before you submit."
            : "Your courses are complete. Attach a TEAS report and review your application before you submit.",
        ],
        [
          "Which grades count?",
          "This sample program requires a C or higher in each course. Select a course to add or remove a sample passing grade.",
        ],
        [
          "When can I apply?",
          db.program.open
            ? "The sample program is accepting applications through February 15, 2027. You can keep working on your draft until then."
            : "The program has paused applications. You can still prepare your draft.",
        ],
      ]}
    >
      <div className="mk-lead">
        <h2>My prerequisites</h2>
        <span>
          {n} of {total} complete
        </span>
      </div>
      <PillMeter
        label="Course progress"
        max={total}
        value={n}
        pills={total}
        color="#1477cb"
      />
      <div className="mk-list">
        {courses.slice(0, total).map((c, i) => (
          <div key={c} className="mk-setting">
            <Checkbox
              checked={!!maya.grades[i]}
              label={c}
              onCheckedChange={(on) =>
                act({ type: "grade", index: i, grade: on ? "B" : "" })
              }
            />
            <span>
              {maya.grades[i] ? "Grade " + maya.grades[i] : "Grade needed"}
            </span>
          </div>
        ))}
      </div>
    </PreviewSplit>
  );
}

function SchoolSample({ db, act }: SampleProps) {
  const p = db.program;
  return (
    <PreviewSplit
      examples={[
        [
          "Who sees a new prerequisite?",
          "Applicants with drafts see the updated checklist. Submitted applications keep the requirements in effect when they applied.",
        ],
        [
          "How many seats are available?",
          "This sample cohort has 40 seats and one admission offer. That leaves 39 seats available for additional offers.",
        ],
        [
          "Can students still apply?",
          p.open
            ? "Yes. Turn off new applications to pause intake while allowing students to correct submitted files."
            : "New applications are paused. Students who received a correction request can still replace a document.",
        ],
      ]}
    >
      <div className="mk-lead">
        <h2>Program settings</h2>
        <Badge>Fall 2027</Badge>
      </div>
      <div className="mk-list">
        <div className="mk-setting">
          <strong>Associate Degree in Nursing</strong>
          <span>{p.seats} seats</span>
        </div>
        <div className="mk-setting">
          <Switch
            label="Accept new applications"
            checked={p.open}
            onCheckedChange={(open) =>
              act({ type: "program", config: { ...p, open } })
            }
          />
          <State label={p.open ? "Open" : "Paused"} />
        </div>
        <div className="mk-setting">
          <Switch
            label="Require General Psychology"
            checked={p.psychology}
            onCheckedChange={(psychology) =>
              act({ type: "program", config: { ...p, psychology } })
            }
          />
          <span>{p.psychology ? 5 : 4} courses</span>
        </div>
      </div>
      <p className="mk-small">
        Switch to Student to see how these settings affect Maya’s checklist.
      </p>
    </PreviewSplit>
  );
}
function Preview() {
  const [view, setView] = useState<View>("staff");
  const [db, setDb] = useState(seed);
  const act = (a: Action) => setDb((before) => mutate(before, a));
  const panels = {
    staff: <AdmissionsSample db={db} />,
    student: <StudentSample db={db} act={act} />,
    school: <SchoolSample db={db} act={act} />,
  };
  return (
    <section
      id="platform"
      className="mk-frame"
      aria-label="Interactive product preview"
    >
      <div className="mk-window">
        <div className="mk-data">
          <Badge tone="neutral">
            <Icon name="layers" size={15} /> Sample data
          </Badge>
        </div>
        <Tabs
          ariaLabel="Preview a workspace"
          value={view}
          onValueChange={(s) => setView(s as View)}
          items={roleLabels.map(([key, icon, label]) => ({
            value: key,
            label: (
              <>
                <Icon name={icon} size={19} />
                {label}
              </>
            ),
            content: panels[key],
          }))}
        />
      </div>
    </section>
  );
}

const correctionReasons = [
  "A page is missing",
  "The scan is blurry",
  "The report is out of date",
];
function CorrectionStory() {
  const [reason, selectReason] = useState(correctionReasons[0]);
  const [step, change] = useState(0);
  function advance(next: number, section: string) {
    change(next);
    requestAnimationFrame(() => {
      const el = document
        .getElementById(section)
        ?.querySelector<HTMLElement>(".mk-story-box");
      el?.scrollIntoView({ block: "center" });
      el?.querySelector("button")?.focus({ preventScroll: true });
    });
  }
  const staffStatus = [
    "In review",
    "Changes requested",
    "Resubmitted",
    "Approved",
  ][step];
  const studentStatus = [
    "Under review",
    "Action required",
    "Resubmitted",
    "Approved",
  ][step];
  const tone = step === 1 ? "warning" : step === 3 ? "positive" : "accent";
  return (
    <section
      className="mk-story"
      aria-label="A document correction walkthrough"
    >
      <div className="mk-story-row" id="colleges">
        <div className="mk-copy">
          <div className="mk-overline">
            <Icon name="BuildingBankBulk" />
            For colleges
          </div>
          <h2>
            Review the file.
            <br />
            <em>Keep the context.</em>
          </h2>
          <p>
            When a score report needs a correction, your reviewer can flag that
            file and explain what needs to change. The approved transcript stays
            on record.
          </p>
          <p>
            The replacement comes back to the same application. Your staff make
            the final call.
          </p>
        </div>
        <div className="mk-story-box">
          <div className="between">
            <span className="mk-caption">Staff review · Sample</span>
            <Badge tone={tone}>{staffStatus}</Badge>
          </div>
          <div className="mk-applicant">
            <AvatarGroup names={["Maya Chen"]} size={44} />
            <div>
              <h3>Maya Chen</h3>
              <small>ADN-1042 · Fall 2027</small>
            </div>
          </div>
          <div className="mk-file">
            <Icon name="FileTypePdfBulk" size={22} />
            <span>College transcript</span>
            <State label="Approved" />
          </div>
          <div className="mk-file">
            <Icon name="FileTypePdfBulk" size={22} />
            <span>TEAS score report</span>
            <span>Version {step >= 2 ? 2 : 1}</span>
          </div>
          <div className="mk-response" aria-live="polite">
            {step === 0 && (
              <>
                <Select
                  options={options(correctionReasons)}
                  value={reason}
                  onValueChange={selectReason}
                  ariaLabel="Reason for correction"
                />
                <Button onClick={() => advance(1, "students")}>
                  Request correction
                </Button>
              </>
            )}
            {step === 1 && <p>Waiting for Maya to replace her score report.</p>}
            {step === 2 && (
              <>
                <p>
                  Maya replaced the score report. The sample file now includes
                  both pages in a clear, current copy.
                </p>
                <Button onClick={() => advance(3, "colleges")}>
                  Approve replacement
                </Button>
              </>
            )}
            {step === 3 && (
              <>
                <p>
                  Both documents are approved. The application is ready for a
                  staff decision.
                </p>
                <Button
                  variant="secondary"
                  onClick={() => advance(0, "colleges")}
                >
                  Replay example
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="mk-story-row" id="students">
        <div className="mk-copy">
          <div className="mk-overline">
            <Icon name="BookBulk" />
            For students
          </div>
          <h2>
            Know exactly
            <br />
            <em>what comes next.</em>
          </h2>
          <p>
            Students see which courses count, which documents are missing, and
            when to apply. If a document needs a correction, the reviewer’s note
            appears beside the file.
          </p>
          <p>
            They can replace it, resubmit, and follow the decision in their
            portal.
          </p>
        </div>
        <div className="mk-story-box mk-student-box">
          <div className="mk-campus" aria-hidden="true" />
          <div className="between">
            <span className="mk-caption">Student portal · Sample</span>
            <Badge tone={tone}>{studentStatus}</Badge>
          </div>
          <h3>My nursing application</h3>
          <div className="mk-response" aria-live="polite">
            {step === 0 && (
              <>
                <p>
                  Your application is with the admissions team. You’ll see any
                  requests for updates here.
                </p>
                <Button variant="secondary" onClick={() => change(1)}>
                  Simulate a correction request
                </Button>
              </>
            )}
            {step === 1 && (
              <>
                <p>
                  <b>TEAS score report</b> · {reason}. Please replace the file
                  with a complete, readable copy of your latest report.
                </p>
                <Button onClick={() => advance(2, "colleges")}>
                  Replace sample & resubmit
                </Button>
              </>
            )}
            {step === 2 && (
              <p>
                Your new score report is with the reviewer. You don’t need to
                resend the transcript.
              </p>
            )}
            {step === 3 && (
              <p>
                Your replacement was approved. You’ll see the admissions
                decision here when staff release it.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

const faqs = [
  [
    "Who is Continua for?",
    "Continua is designed for community college nursing programs. Program directors set the requirements, staff review applications, and students track their progress from the first prerequisite to the admissions decision.",
  ],
  [
    "Can we configure our program’s requirements?",
    "Yes. In the demo, open School admin and choose Program settings. Adjust the intake dates, seat count, or optional psychology requirement. The new course rule applies to drafts and preserves the conditions for applications already submitted.",
  ],
  [
    "Does Continua make admissions decisions?",
    "No. Staff review each file and release the decision. Ask Continua on this page shows scripted examples of how an assistant could summarize a queue. It cannot rank or admit applicants.",
  ],
  [
    "What can I try in the demo?",
    "Start in the staff review queue, then use the view switcher to open Maya’s student portal. Finish her checklist and submit. Switch back to Staff view to review her documents and release a decision. The in-app demo guide walks through each step.",
  ],
  [
    "Is student data used in this preview?",
    "All records, grades and documents are fictional. The interactive demo stores changes in this browser. The preview here resets when you leave the page. No records are sent to a college, and no real documents are accepted.",
  ],
];
function Questions() {
  return (
    <section id="faq" className="mk-faq">
      <div>
        <h2>
          Common <em>questions.</em>
        </h2>
      </div>
      <div>
        {faqs.map(([q, a]) => (
          <details key={q} name="faq">
            <summary>
              {q}
              <Icon name="plus" size={22} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Landing({ route }: { route: string }) {
  useEffect(() => {
    document.title = "Continua | Nursing admissions for community colleges";
    const anchor = document.getElementById(route.slice(1));
    if (anchor) anchor.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
  }, [route]);
  return (
    <div id="top" className="marketing">
      <a className="skip" href="#platform">
        Skip to product preview
      </a>
      <Navigation />
      <main className="mk-main">
        <div className="mk-hero">
          <div className="mk-pitch">
            <div className="mk-art" aria-hidden="true" />
            <h1>
              Better admissions.
              <br />
              <em>Less administration.</em>
            </h1>
            <p>
              Continua helps community colleges review nursing applications,
              check prerequisites, and keep students informed.
            </p>
            <DemoButton />
          </div>
          <Preview />
        </div>
        <CorrectionStory />
        <Questions />
        <section className="mk-last">
          <h2>
            See Continua <em>in action.</em>
          </h2>
          <p>Follow one nursing application from submission to decision.</p>
          <DemoButton />
        </section>
      </main>
      <footer className="mk-footer">
        <Brand />
        <nav aria-label="Footer">
          {links.map(([id, label]) => (
            <a href={"#" + id} key={id}>
              {label}
            </a>
          ))}
        </nav>
        <span>© 2026 Continua</span>
      </footer>
    </div>
  );
}
