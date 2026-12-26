import { useEffect, useState } from "react";
import { BrandMark } from "./BrandMark";
import { authOrigin, liveStudent, localStudent } from "./authTarget";
import { AvatarGroup, Badge, Button, Icon, IconButton } from "./ui";
import {
  mutate,
  seed,
  countCourses,
  required,
  docNames,
  type Action,
  type Applicant,
} from "./data/model";
import "./landing.css";

const links = [
  ["queue", "Review queue"],
  ["proof", "Proof plan"],
  ["campus", "Campus review"],
];

function DemoButton() {
  return (
    <Button
      className="mk-action"
      size="lg"
      onClick={() => window.location.assign("/demo")}
      leading={<Icon name="CursorPointerBulk" size={20} />}
    >
      Explore the interactive demo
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

function Navigation() {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(false);
        document.getElementById("mk-menu")?.focus();
      }
    };
    const outside = (e: Event) => {
      if (!(e.target as Element).closest(".mk-nav")) setExpanded(false);
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", outside);
    window.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("focusin", outside);
    };
  }, [expanded]);
  return (
    <header
      className="mk-nav"
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setExpanded(false);
      }}
    >
      <div className="mk-nav-inner">
        <Brand />
        {(localStudent || liveStudent) && (
          <a className="mk-signin" href={authOrigin + "/sign-in"}>
            Sign in
          </a>
        )}
        <IconButton
          icon={expanded ? "x" : "ListBulk"}
          label={expanded ? "Close menu" : "Open menu"}
          aria-expanded={expanded}
          aria-controls="mk-links"
          id="mk-menu"
          onClick={() => setExpanded(!expanded)}
        />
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
        </nav>
      </div>
    </header>
  );
}

// This copy of the demo is isolated from the full demo and signed-in records.
function sampleQueue() {
  let db = seed();
  const id = db.records[0].id;
  const setup: Action[] = [
    { type: "grade", index: 3, grade: "B" },
    { type: "attach", index: 1 },
    { type: "submit", confirmed: true },
    { type: "start", id },
    { type: "review", id, index: 0, approve: true, reason: "" },
  ];
  for (const action of setup) db = mutate(db, action);
  db.records = [db.records[0], db.records[1], db.records[4], db.records[2]];
  return db;
}

function stage(r: Applicant) {
  if (r.status === "Changes requested") return "Waiting on student";
  if (r.docs.every((d) => d.status === "Approved")) return "Decision ready";
  if (r.status === "Submitted") return "Submitted";
  return "In review";
}

function ReviewQueue() {
  const [db, setDb] = useState(sampleQueue);
  const [selected, setSelected] = useState(0);
  const r = db.records[selected];
  const { id, docs } = r;
  const status = stage(r);
  const missingPage = selected === 0 && docs[1].version === 1;
  const index = docs[0].status === "Approved" ? 1 : 0;
  const approved = r.docs.filter((d) => d.status === "Approved").length;
  const review = (approve: boolean): Action => ({
    type: "review",
    id,
    index,
    approve,
    reason: approve ? "" : "A required page is missing.",
  });

  function next(): [string, string, Action[]] {
    if (status === "Waiting on student")
      return [
        "Maya sees the request in her portal. Only her TEAS report is open for replacement.",
        "Resubmit as Maya",
        [
          { type: "attach", index: 1 },
          { type: "submit", confirmed: true },
        ],
      ];
    if (status === "Decision ready")
      return [
        "Both documents are approved. Staff can now decide whether to offer a seat, waitlist or decline.",
        "Reset sample queue",
        [],
      ];
    if (status === "Submitted")
      return [
        docs[1].version > 1
          ? "The replacement is back in the queue. The transcript is still approved."
          : "The student submitted both files. Start the review to check each document.",
        "Start review",
        [{ type: "start", id }],
      ];
    if (missingPage)
      return [
        "Maya’s TEAS report is missing a page. Ask her to replace just that file.",
        "Request a correction",
        [review(false)],
      ];
    return [
      index === 0
        ? "The four prerequisite grades match the sample transcript."
        : "The complete report shows a TEAS score of " +
          r.score +
          "%. Approve it to finish the document check.",
      index === 0 ? "Approve transcript" : "Approve TEAS report",
      [review(true)],
    ];
  }
  const [hint, label, actions] = next();
  const waiting = db.records.filter(
    (x) => stage(x) === "Waiting on student",
  ).length;
  const ready = db.records.filter((x) => stage(x) === "Decision ready").length;
  function advance() {
    if (!actions.length) {
      setDb(sampleQueue());
      setSelected(0);
      return;
    }
    setDb(actions.reduce(mutate, db));
  }

  return (
    <section
      className="mk-frame"
      id="queue"
      tabIndex={-1}
      aria-labelledby="queue-title"
    >
      <div className="mk-window">
        <div className="mk-case-title">
          <h2 id="queue-title">
            Review queue <span>· ADN · Fall 2027</span>
          </h2>
          <Badge tone="accent">Interactive sample · Fictional data</Badge>
        </div>
        <div className="mk-case-body">
          <div className="mk-pool">
            <div className="mk-counts" aria-live="polite">
              <span>
                <b>{db.records.length - ready - waiting}</b> Staff review
              </span>
              <span>
                <b>{waiting}</b> Waiting on student
              </span>
              <span>
                <b>{ready}</b> Decision ready
              </span>
            </div>
            <div
              className="mk-applicants"
              role="group"
              aria-label="Select an applicant"
            >
              {db.records.map((person, i) => (
                <Button
                  key={person.id}
                  className="mk-row"
                  variant="ghost"
                  aria-pressed={i === selected}
                  onClick={() => setSelected(i)}
                  aria-controls="mk-file"
                >
                  <AvatarGroup names={[person.name]} size={35} />
                  <span className="mk-name">
                    {person.name}
                    <small>{person.id}</small>
                  </span>
                  <Badge
                    tone={
                      stage(person) === "Decision ready"
                        ? "positive"
                        : stage(person) === "Waiting on student"
                          ? "warning"
                          : stage(person) === "In review"
                            ? "accent"
                            : "neutral"
                    }
                  >
                    {stage(person)}
                  </Badge>
                  <Icon name="chevron-right" size={16} />
                </Button>
              ))}
            </div>
          </div>
          <div className="mk-detail" id="mk-file">
            <div aria-live="polite" aria-atomic="true">
              <h3>
                {r.name} <span>{approved} of 2 approved</span>
              </h3>
              <p className="mk-course">
                {countCourses(r, db.program)} of {required(r, db.program)}{" "}
                prerequisites complete
              </p>
              {docs.map((doc, i) => (
                <div key={docNames[i]} className="mk-doc">
                  <Icon name="FileTypePdfBulk" size={19} />
                  <span>
                    {docNames[i]}
                    {doc.version > 1 && " · v" + doc.version}
                  </span>
                  <span className={doc.status === "Approved" ? "mk-ok" : ""}>
                    {doc.status === "Replace"
                      ? "Replace"
                      : doc.status === "Approved"
                        ? "Approved"
                        : missingPage && i === 1
                          ? "Missing page"
                          : "To review"}
                  </span>
                </div>
              ))}
              <p className="mk-hint">{hint}</p>
            </div>
            <Button variant="secondary" onClick={advance}>
              {label}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Benefits() {
  return (
    <section className="mk-section" aria-labelledby="benefits-title">
      <div>
        <p className="mk-label">For the admissions team</p>
        <h2 id="benefits-title">
          What comes off <em>your spreadsheet?</em>
        </h2>
      </div>
      <dl className="mk-checks">
        <div>
          <dt>Tracking who needs a follow-up</dt>
          <dd>
            Filter the demo queue by status. Separate applications waiting for
            staff review from those waiting for a student to respond.
          </dd>
        </div>
        <div>
          <dt>Matching replacements to the right file</dt>
          <dd>
            Students see the reason for a correction beside the document. The
            replacement comes back to the same application with a new version
            number.
          </dd>
        </div>
        <div>
          <dt>Checking whether a decision can go out</dt>
          <dd>
            In the demo, staff must approve the transcript and TEAS report
            before they can release a decision. The student can then see the
            result in their portal.
          </dd>
        </div>
      </dl>
    </section>
  );
}

function ProofPlan() {
  return (
    <section
      id="proof"
      tabIndex={-1}
      className="mk-section"
      aria-labelledby="proof-title"
    >
      <div>
        <p className="mk-label">Proof plan</p>
        <h2 id="proof-title">
          Could another reviewer <em>get the same result?</em>
        </h2>
      </div>
      <div>
        <ol className="mk-steps">
          <li>
            <h3>Run a full synthetic cohort.</h3>
            <p>
              A college team would process every application using one fixed set
              of files and rules, including ties, corrections and disputed labs.
            </p>
          </li>
          <li>
            <h3>Reproduce every result.</h3>
            <p>
              A second reviewer would recalculate every score, trace each
              decision to evidence and a signed staff action, and rebuild every
              report. Any unexplained difference stops the test.
            </p>
          </li>
          <li>
            <h3>Only then, measure staff time.</h3>
            <p>
              Our target is a 60–80% reduction in time spent on repetitive
              tasks. We haven’t measured it yet. The same staff would do matched
              work with and without Continua, counting handoffs, corrections and
              rework.
            </p>
          </li>
        </ol>
        <details className="mk-example">
          <summary>
            Why did this application land just below the cutoff?
          </summary>
          <p>
            <b>Fictional example · Planned scoring workflow</b>
          </p>
          <p>
            Lena’s transcript shows a B for microbiology and no lab grade. Under
            this sample rubric, a passing lab grade documented by May 1 adds two
            points. Her counselor could request a corrected transcript.
          </p>
          <p>
            Only the program director could accept it. The director’s signed
            reason would explain why the April 28 transcript earned no lab
            points under Rule 4, leaving Lena at 79 against a cutoff of 80.
            Timely verification would bring her to 81 and prompt a fresh review
            of her rank.
          </p>
        </details>
        <p className="mk-method">
          The college could inspect the files, rubric, steps to reproduce the
          results, time logs and error counts, then repeat the comparison
          itself.
        </p>
      </div>
    </section>
  );
}

const checks = [
  [
    "Scoped access",
    "The student system checks program membership and the student’s permission to share. Campus reviewers would test whether access ends when a student withdraws permission.",
  ],
  [
    "Data flow",
    "The demo saves changes in this browser. For the separate student system, campus IT would review where documents go, which vendors process them and when copies are deleted.",
  ],
  [
    "Accessibility",
    "Full staff workflows still need keyboard, screen reader, zoom and reflow testing, followed by fixes and retesting.",
  ],
  [
    "Vendor security",
    "Before a college review, we still need to document vendor access, retention periods and how we handle failed deletions and incidents.",
  ],
];

function CampusReview() {
  return (
    <section
      id="campus"
      tabIndex={-1}
      className="mk-section"
      aria-labelledby="campus-title"
    >
      <div>
        <p className="mk-label">Campus review</p>
        <h2 id="campus-title">
          What can a college <em>verify today?</em>
        </h2>
      </div>
      <dl className="mk-checks">
        {checks.map(([title, body]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{body}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Landing({ route }: { route: string }) {
  useEffect(() => {
    document.title = "Continua | Nursing admissions for community colleges";
    const anchor = document.getElementById(route.slice(1));
    if (anchor) {
      anchor.focus({ preventScroll: true });
      anchor.scrollIntoView({ block: "start" });
    } else window.scrollTo(0, 0);
  }, [route]);
  return (
    <div id="top" tabIndex={-1} className="marketing">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Navigation />
      <main id="content" tabIndex={-1} className="mk-main">
        <div className="mk-hero">
          <div className="mk-pitch">
            <span className="mk-label">For community colleges</span>
            <h1>
              Run nursing admissions <br />
              <em>from one review queue.</em>
            </h1>
            <p>
              Continua brings prerequisites, transcripts and TEAS reports
              together for each applicant. Request a missing page without
              rechecking documents your team already approved.
            </p>
            <DemoButton />
          </div>
          <ReviewQueue />
        </div>
        <Benefits />
        <ProofPlan />
        <CampusReview />
        <section className="mk-last">
          <h2>
            See both sides of <em>one application.</em>
          </h2>
          <p>
            Submit a sample application as a student. Switch to staff view to
            check the documents, request a correction and release a decision.
          </p>
          <DemoButton />
          <small>Fictional records only. No notices go out.</small>
        </section>
      </main>
      <footer className="mk-footer">
        <Brand />
        <nav aria-label="Footer">
          <a href="/principles">Our principles</a>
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
