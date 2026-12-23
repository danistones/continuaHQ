import { Button, Icon, Panel } from "../src/ui";
import { ofKind, type Entry, type Path } from "./model.ts";
import { first, Out, resource, Attention } from "./content";
import { CourseCheck } from "./CourseCheck";
import { genericNotes } from "./transfer.ts";
// Loopo data table with the secondary columns folded into the mobile row.
function Row({ row, generic }: { row: Entry<"course">; generic: boolean }) {
  const v = row.value;
  const period = v.years ? v.years + " yr" : row.issue ? "Review" : "—";
  const lab =
    v.lab === "inPerson"
      ? "Yes"
      : v.lab === "none"
        ? "—"
        : v.lab === "any"
          ? "No"
          : "Check";
  return (
    <tr data-slot="data-table-row">
      <th scope="row">
        <div className="courseTitle">{row.title}</div>
        <div className="catalogCodes">
          {v.options.map((o, i) => (
            <div key={o.code}>
              <span>{i > 0 ? (v.rule === "all" ? "and" : "or") : ""}</span>
              <div>
                {o.code} — {o.title}
                {o.minUnits !== undefined ? " · " + o.minUnits + " units" : ""}
                {o.relation === "recommended"
                  ? " (recommended)"
                  : o.relation === "example"
                    ? " (example)"
                    : ""}
              </div>
            </div>
          ))}
        </div>
        <div className="onlyPhone">
          Grade {v.grade ?? "—"} · Recency {period} · In-person lab {lab}
        </div>
        <p>
          {generic && row.key === "science-anatomy"
            ? genericNotes.combined.detail
            : generic && row.key === "science-biology"
              ? genericNotes.microbiology.detail
              : v.advice}{" "}
          {v.restrictions.join(" ")}
          {generic &&
            ["science-anatomy", "science-biology"].includes(row.key) && (
              <small>{genericNotes.origin}</small>
            )}
        </p>
        {row.issue && <Attention>{row.issue}</Attention>}
      </th>
      <td>{v.grade ?? "—"}</td>
      <td>{period}</td>
      <td>{lab}</td>
    </tr>
  );
}
export function CourseTable({ path }: { path: Path }) {
  const courses = ofKind(path, "course");
  const gpa = ofKind(path, "condition").find(
    (r) => r.value.scope === "life science",
  );
  return (
    <Panel cls="courseCard">
      <div className="tableTitle">
        <div className="between">
          <h2>Prerequisites</h2>
          <CourseCheck
            courses={courses}
            deadline={first(path, "window")?.value.closesOn}
          />
        </div>
        <p>
          {gpa
            ? "Minimum combined science GPA is " +
              gpa.value.minimum?.toFixed(2) +
              ". "
            : ""}
          {courses.length > 0 &&
          courses.every((c) => c.value.due === "application")
            ? "Finish required courses before applying."
            : "Review the timing for each requirement."}
        </p>
      </div>
      {!courses.length ? (
        <Attention>Requirements need source review.</Attention>
      ) : (
        <table
          className="courseTable"
          aria-label="Course and proficiency requirements"
        >
          <thead data-slot="data-table-header">
            <tr>
              <th>Course</th>
              <th>Min. grade</th>
              <th>Recency</th>
              <th>In-person lab</th>
            </tr>
          </thead>
          <tbody data-slot="data-table-body">
            {courses.map((row) => (
              <Row key={row.key} row={row} generic={path.code === "adn"} />
            ))}
          </tbody>
        </table>
      )}
      <p className="tableFoot">
        A dash means no separate rule is listed. For transfer credit, check the
        course description and catalog year with a counselor.
      </p>
    </Panel>
  );
}
export function Highlights({
  path,
  go,
}: {
  path: Path;
  go: (tab: string) => void;
}) {
  const selection = first(path, "selection"),
    factors = ofKind(path, "factor").sort((a, b) => b.value.max - a.value.max);
  const lead = factors.slice(0, 3),
    rest = factors.slice(3);
  const bars = lead.map(
    (e) =>
      [
        e.value.gpaScope === "programRelevant"
          ? "Relevant coursework GPA"
          : e.title,
        e.value.max,
      ] as const,
  );
  if (rest.length)
    bars.push(["Other criteria", rest.reduce((n, x) => n + x.value.max, 0)]);
  const conditions = ofKind(path, "condition").filter((e) =>
    ["gpa", "license", "exam"].includes(e.value.category),
  );
  return (
    <div className="stack">
      <Panel cls="summaryBox">
        <div className="between">
          <h2>Selection</h2>
          <Icon name="chart-capsule" size={21} />
        </div>
        {selection ? (
          <>
            <div className="heroValue">
              {selection.value.maxPoints ? (
                <>
                  {selection.value.maxPoints} <span>possible points</span>
                </>
              ) : (
                selection.title
              )}
            </div>
            <p>{selection.value.summary}</p>
            {!!bars.length && (
              <div className="bars">
                {bars.map(([label, max]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <div>
                      <i
                        style={{
                          width:
                            (100 * max) / Math.max(...bars.map((b) => b[1])) +
                            "%",
                        }}
                      />
                    </div>
                    <b>{max}</b>
                  </div>
                ))}
              </div>
            )}
            <Button
              className="wide"
              onClick={() => go("selection")}
              trailing={<Icon name="chevron-right" size={16} />}
            >
              {factors.length
                ? "Explore points rubric"
                : "View selection criteria"}
            </Button>
          </>
        ) : (
          <Attention>Method unavailable</Attention>
        )}
      </Panel>
      <Panel title="Admission checks">
        {conditions.map((c) => (
          <div className="minRow" key={c.key}>
            <div className="between">
              <b>{c.title}</b>
              <strong>
                {c.value.category === "gpa"
                  ? c.value.minimum?.toFixed(2)
                  : c.value.minimum !== undefined
                    ? c.value.minimum + "%"
                    : ""}
              </strong>
            </div>
            <p>{c.value.guidance}</p>
          </div>
        ))}
        <Button
          variant="secondary"
          className="wide"
          onClick={() => go("application")}
        >
          Application checklist
        </Button>
      </Panel>
      <Panel title="Took a different course?">
        <p>
          For a science review, gather your unofficial transcript and the course
          description from the term you took it.
        </p>
        <div className="refs">
          <Out href={resource(path, "equivalence-form")}>
            Science equivalency form
          </Out>
        </div>
      </Panel>
    </div>
  );
}
