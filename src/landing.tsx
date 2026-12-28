import { useEffect, useState } from "react";
import { BrandMark } from "./BrandMark";
import { authOrigin, liveStudent, localStudent } from "./authTarget";
import { Button, Icon, IconButton } from "./ui";
import { ApplicantSnapshot } from "./ApplicantSnapshot";
import "./landing.css";

const links = [
  ["queue", "Applicant pool"],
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
          <dt>Who has submitted an application?</dt>
          <dd>
            Filter by program, cohort and stage to separate drafts from
            submitted files. See which students are still gathering documents.
          </dd>
        </div>
        <div>
          <dt>Which points have supporting evidence?</dt>
          <dd>
            Compare the estimate from shared files with the projection. In the
            student view, open a criterion to see the grade or exam result
            behind it.
          </dd>
        </div>
        <div>
          <dt>Which rules apply to this group?</dt>
          <dd>
            Open the cohort’s saved requirements and scoring rules. Staff can
            check the criteria in effect for that intake even after the program
            changes them.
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
              Track nursing applications <br />
              <em>from draft to review.</em>
            </h1>
            <p>
              See who still needs to submit. Compare points backed by
              transcripts and TEAS reports with estimates that include
              unverified claims.
            </p>
            <DemoButton />
          </div>
          <ApplicantSnapshot />
        </div>
        <Benefits />
        <ProofPlan />
        <CampusReview />
        <section className="mk-last">
          <h2>
            See both sides of <em>one application.</em>
          </h2>
          <p>
            Attach a volunteer letter and see how it changes the score. Submit
            the sample application, then switch to staff view to review the
            evidence and choose an outcome.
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
