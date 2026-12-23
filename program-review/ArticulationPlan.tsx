import { createRoot } from "react-dom/client";

import { Panel, Icon, Badge, Button } from "../src/ui";
import { BrandMark } from "../src/BrandMark";
import "./review.css";
import "./plan.css";

import { Lookup, num } from "./Articulation";
import { catalog as data } from "./catalogData.ts";
const colleges = Object.keys(data.index);
const steps = [
  [
    "Identify the attempt",
    "Use the exact campus, course number, term and catalog version. Preserve leading zeros. Resolve renumbering only through dated aliases.",
  ],
  [
    "Establish equivalence",
    "Check both C-ID approvals for that term. If coverage is missing, look for a direct college agreement. Flag conflicting evidence. Never rely on titles alone.",
  ],
  [
    "Check the whole requirement",
    "Validate all sequence members, units, grade, recency and lab delivery. Treat a missing lab record as one open question. Keep the course match visible.",
  ],
  [
    "Score once",
    "Apply the program’s GPA scope and point caps. Separate eligibility, provisional points and confirmed decisions. Never reuse an attempt without a combination rule.",
  ],
  [
    "Resolve exceptions",
    "Send only unresolved items to a reviewer. Store individual exceptions privately. Publish a reusable rule only after school review and replay affected records.",
  ],
];
function Plan() {
  return (
    <div className="shell cid">
      <header>
        <div className="wrap between">
          <div className="brand">
            <BrandMark size={29} />
            Continua<span>Program research</span>
          </div>
          <Badge tone="neutral">Internal preview</Badge>
        </div>
      </header>
      <main className="wrap">
        <div className="intro between">
          <div>
            <h1>Course articulation</h1>
            <p>
              Compare California community college courses with LBCC’s Generic
              ADN requirements.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            leading={<Icon name="FileSearch" size={16} />}
            onClick={() => document.getElementById("rollout")?.focus()}
          >
            Implementation plan
          </Button>
        </div>
        <div className="cidGrid">
          <div className="stack">
            <Lookup />
            <Panel cls="rollout">
              <h2 tabIndex={-1} id="rollout">
                Implementation plan
              </h2>
              <p>
                Start with LBCC. Use one catalog of approvals for every sending
                college. Keep nursing decisions separate from that catalog.
              </p>
              <details open>
                <summary>01 · Import and validate</summary>
                <p>
                  Save each source version with a retrieval date and file hash.
                  Reconcile every college and subject total. Group approvals by
                  college, descriptor, full course set, approval date and course
                  outline term. Preserve the raw rows for audit.
                </p>
                <p>
                  Store one <code>cidApprovals</code> record per verified group.
                  Index by college and descriptor. Link members through catalog
                  IDs. Do not generate a separate rule for every possible pair
                  of colleges.
                </p>
              </details>
              <details>
                <summary>02 · Link program rules</summary>
                <p>
                  Link each requirement to eligible local courses or subject
                  areas. Use <code>courseArticulations</code> for reviewed
                  exceptions and direct agreements, including courses outside
                  C-ID. Pin the program revision, requirement, sending
                  institution, academic year, applicable terms, decision and
                  source.
                </p>
                <p>
                  Record explicit alternatives and all-required groups
                  separately. Check both institutions’ course outlines and any
                  expiration or withdrawal. A missing end date in this extract
                  cannot establish current coverage.
                </p>
              </details>
              <details>
                <summary>03 · Test with staff before automation</summary>
                <p>
                  Start in parallel with a counselor. Test ELAC anatomy, LACC
                  microbiology, a missing grade, a combined science, a repeated
                  course, a changed catalog year and a partial sequence. Compare
                  each result with a recorded school decision.
                </p>
                <p>
                  Track false approvals, missed matches, cases needing review
                  and minutes per file. Require zero false approvals on the
                  reviewed test set before enabling each rule. Block disputed
                  rules and rerun affected comparisons when evidence changes.
                </p>
              </details>
              <details>
                <summary>04 · Connect the student record</summary>
                <p>
                  Onboarding collects original transcripts and school
                  attendance. Students confirm extracted attempts, posted awards
                  and missing information. Store each evaluation privately with
                  evidence IDs, rule versions, counted attempts and unresolved
                  checks.
                </p>
                <p>
                  Use the same result in Comparison and the admissions
                  workspace. Show reviewers the source and reason for
                  exceptions. Require student review before any email leaves
                  Continua.
                </p>
              </details>
            </Panel>
          </div>
          <aside className="stack">
            <Panel cls="audit">
              <h2>Source audit</h2>
              <div className="stats">
                {[
                  [data.rows, "Rows"],
                  [colleges.length, "Colleges"],
                  [data.descriptors, "C-ID codes"],
                ].map(([n, k]) => (
                  <div key={k}>
                    <b>{num(+n)}</b>
                    <small>{k}</small>
                  </div>
                ))}
              </div>
              <p className="checked">
                <Icon name="CircleCheck" size={16} />
                College and subject totals reconcile
              </p>
              <p>
                {num(data.overlap)} overlapping rows share the same data outside
                the subject label. {num(data.sequences)} rows belong to
                sequences. {num(data.multi)} list multiple effective terms.
              </p>
              <small>
                Source · ccc-cid-courses.csv and ccc-cid-counts-by-college.csv
              </small>
            </Panel>
            <Panel cls="steps">
              <h2>How to decide</h2>
              <ol>
                {steps.map(([title, text], i) => (
                  <li key={title}>
                    <span>{i + 1}</span>
                    <div>
                      <b>{title}</b>
                      <p>{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
            <Panel cls="read">
              <h2>References</h2>
              {[
                [
                  "C-ID reciprocity · Handbook p. 48",
                  "https://asccc.org/sites/default/files/2022-11/C-ID%3ATMC%3AADT%20Handbook%20Fall%202022%20V3.pdf",
                ],
                [
                  "LBCC admission requirements",
                  "https://www.lbcc.edu/pod/adn-application-info",
                ],
                [
                  "LBCC selection worksheet",
                  "https://www.lbcc.edu/pod/multicriteria-worksheet",
                ],
              ].map(([title, href]) => (
                <a key={title} href={href} target="_blank" rel="noreferrer">
                  {title}
                  <Icon name="arrow-up-right" size={14} />
                </a>
              ))}
            </Panel>
          </aside>
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Plan />);
