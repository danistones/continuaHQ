import { BrandMark } from "./BrandMark";
import "./principles.css";
const principles = [
  [
    "The college makes the decision.",
    "A reviewer should be able to disagree with a recommendation. A score can point to a rule. Only authorized staff can resolve an exception or release a decision, and their reasons belong in the record.",
  ],
  [
    "Show the work behind every point.",
    "If a lab earns two points, the reviewer should be able to find the course, the evidence and the rule that awarded them. If the evidence is missing or contradictory, the file should say so.",
  ],
  [
    "Give students a way to be heard.",
    "A student who spots a misread grade should be able to flag the exact field. Keep the original alongside the correction and show who reviewed the change.",
  ],
  [
    "Share only what the work requires.",
    "Sharing a record with one program should never make it visible across a college. A college can see interest in a program without seeing private documents. Students should know what they share and how to stop sharing.",
  ],
  [
    "Make the whole task accessible.",
    "A reviewer should be able to find an applicant, inspect evidence and understand a warning using a keyboard or screen reader. We test the path from start to finish and track barriers until they are addressed.",
  ],
  [
    "Keep the history a college will need.",
    "Next year’s rubric should never change last year’s result. Preserve the submitted file, applicable rules and human judgments so another reviewer can reconstruct the outcome.",
  ],
];
export function Principles({ preview = false }: { preview?: boolean }) {
  return (
    <div className="principles">
      <header>
        <a href={preview ? "#staff" : "/"}>
          <BrandMark size={27} />
          Continua
        </a>
        <a href={preview ? "#staff" : "/demo"}>
          {preview ? "Back to staff" : "Explore the demo"}{" "}
          <span aria-hidden="true">↗</span>
        </a>
      </header>
      <main>
        <div className="pr-intro">
          <p className="pr-label">Our principles</p>
          <h1>Every applicant deserves a decision the college can explain.</h1>
          <p>
            When a student asks, “Why didn’t this course count?” the answer
            should be within reach. We’re building Continua so nursing teams can
            spend less time assembling files and more time answering questions
            that deserve their judgment.
          </p>
        </div>
        <ol>
          {principles.map(([title, body], i) => (
            <li key={title}>
              <span aria-hidden="true">0{i + 1}</span>
              <div>
                <h2>{title}</h2>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
        <section>
          <p className="pr-label">Our first milestone</p>
          <h2>Run one whole cohort. Reproduce every result.</h2>
          <p>
            We will ask a college team to take an entire synthetic admissions
            cohort through Continua. A second reviewer must be able to reproduce
            every score, trace each decision to the person and evidence behind
            it, and rebuild every report.
          </p>
          <p>
            Then we’ll measure staff time on the same repetitive tasks with and
            without Continua, including exceptions and rework. Our target is a{" "}
            <strong>60–80% reduction</strong>. We’ll publish the method and the
            results together.
          </p>
        </section>
        <div className="pr-end">
          <span>Continua · Nursing admissions</span>
          <a href={preview ? "#staff" : "/demo"}>
            {preview
              ? "Return to the workspace"
              : "Explore the interactive demo"}{" "}
            →
          </a>
        </div>
      </main>
    </div>
  );
}
