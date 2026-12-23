import { useState, useRef } from "react";
import { Panel, Select, Icon, Badge } from "../src/ui";
import { catalog as data } from "./catalogData.ts";
import { type Approval, lbcc, genericNotes } from "./transfer.ts";
import { type Path, type Entry, ofKind } from "./model.ts";
import { CourseCheck } from "./CourseCheck";
import "./plan.css";
const colleges = Object.keys(data.index);
const baseline = "East Los Angeles College";
const rows = [
  [
    "Anatomy",
    "BIOL 110 B",
    "ANAT 1 is the catalog listing for Human Anatomy. LBCC reviews outside science courses and lab attendance.",
  ],
  [
    "Physiology",
    "BIOL 120 B",
    "Review PHYSI 1, credit and the completion date. A scheduled class earns no grade points.",
  ],
  [
    "Microbiology",
    "",
    "This file has no microbiology designations. Check for a direct agreement with LBCC before requesting a course review.",
  ],
  [
    "Lifespan psychology",
    "PSY 180",
    "CDECE 47 is the LBCC catalog match. The program must separately map Human Development to the developmental psychology bonus. Count one passing attempt only.",
  ],
  [
    "English composition",
    "ENGL 100",
    "Check the English area required for this application cycle. Separate approved course alternatives from required sequences.",
  ],
  [
    "Statistics",
    "MATH 110",
    "Test each alternative against the math requirement. LBCC’s MATH 21A and 21B require both courses. STAT C1000 is a separate option.",
  ],
  ["Combined A&P", "BIOL 115 S", genericNotes.combined.detail],
] as const;
export const num = (n: number) => n.toLocaleString("en-US");
function summary(items: Approval[]) {
  if (!items.length) return "—";
  const first =
    items.find((g) => !g.sequence && !g.hold && / C1000$/.test(g.codes[0])) ??
    items.find((g) => !g.sequence && !g.hold) ??
    items[0];
  return (
    first.codes.join(" + ") +
    (items.length > 1 ? " · " + (items.length - 1) + " more" : "")
  );
}
function List({ college, items }: { college: string; items: Approval[] }) {
  return (
    <div>
      <h3>{college}</h3>
      {items.length ? (
        items.map((a, i) => (
          <div className="approval" key={i}>
            <b>{a.codes.join(" + ")}</b>
            {a.sequence && <span>All required</span>}
            <small>Course outline · {a.term}</small>
            <small>Approval · {a.date}</small>
            {a.hold && (
              <small className="hold">
                Check original terms and sequence members.
              </small>
            )}
          </div>
        ))
      ) : (
        <p>No listing in this extract.</p>
      )}
    </div>
  );
}
export function Lookup({
  courses,
  deadline,
}: {
  courses?: Entry<"course">[];
  deadline?: string;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const [school, choose] = useState(baseline);
  if (!colleges.length)
    return (
      <Panel title="Course matches">
        <p>
          C-ID files are unavailable for this preview. The program notes remain
          available.
        </p>
      </Panel>
    );
  const source = data.index[school],
    target = data.index[lbcc];
  const count = rows.filter(
    ([, id]) => id && source[id]?.length && target[id]?.length,
  ).length;
  return (
    <Panel cls="lookup">
      <div ref={menu} />
      <div className="cidInputs">
        <div>
          <small>Sending college</small>
          <Select
            portalContainer={menu}
            ariaLabel="Sending college"
            value={school}
            onValueChange={choose}
            options={colleges
              .filter((c) => c !== lbcc)
              .map((c) => ({ value: c, label: c }))}
          />
        </div>
        <Icon name="chevron-right" size={18} />
        <div>
          <small>Receiving program</small>
          <b>Long Beach City College · Generic ADN</b>
        </div>
      </div>
      <div className="cidHead between">
        <h2>Course matches</h2>
        <div className="buttons">
          <span role="status">{count} shared descriptors</span>
          {courses && (
            <CourseCheck
              courses={courses}
              initialSchool={school}
              deadline={deadline}
            />
          )}
        </div>
      </div>
      <div className="cidLine cidColumns" aria-hidden="true">
        <span>Subject</span>
        <span>Sending courses</span>
        <span>LBCC courses</span>
        <span>Evidence</span>
      </div>
      <div key={school}>
        {rows.map(([title, id, note]) => {
          const a = source[id] ?? [],
            b = target[id] ?? [],
            shared = !!(a.length && b.length);
          const coverage = id
            ? colleges.filter((c) => data.index[c][id]?.length).length
            : 0;
          const direct = !id && school === genericNotes.microbiology.campus;
          const combo = id === genericNotes.combined.descriptor;
          return (
            <details key={title} className="cidRow">
              <summary>
                <span className="cidLine">
                  <span>
                    <b>{title}</b>
                    <small>
                      {id || (direct ? "Local match" : "Coverage gap")}
                    </small>
                  </span>
                  <span>
                    <small>Sending</small>
                    {direct ? genericNotes.microbiology.code : summary(a)}
                  </span>
                  <span>
                    <small>LBCC</small>
                    {!id ? genericNotes.microbiology.target : summary(b)}
                  </span>
                  <span>
                    <Badge
                      tone={combo ? "negative" : shared ? "accent" : "warning"}
                    >
                      {combo
                        ? "Not accepted"
                        : direct
                          ? "Program note"
                          : shared
                            ? "Shared C-ID"
                            : id
                              ? "Check locally"
                              : "No coverage"}
                    </Badge>
                  </span>
                </span>
              </summary>
              <div className="cidDetail">
                <p>{direct ? genericNotes.microbiology.detail : note}</p>
                {(direct || combo) && <small>{genericNotes.origin}</small>}
                {id ? (
                  <>
                    <div className="pair">
                      <List college={school} items={a} />
                      <List college={lbcc} items={b} />
                    </div>
                    <small>
                      {id} appears at {coverage} colleges in this extract. Dates
                      describe catalog records. Verify coverage for the
                      student’s term.
                    </small>
                  </>
                ) : (
                  <small>
                    {data.microbiology
                      ? "This extract needs a separate microbiology review."
                      : "Microbiology is outside this C-ID extract. A separate program decision is needed for each sending college."}
                  </small>
                )}
              </div>
            </details>
          );
        })}
      </div>
      <p className="cidHelp">
        Expand a subject for course options and dates. A shared C-ID identifies
        a course match. LBCC checks grades, recency and lab attendance
        separately.
      </p>
    </Panel>
  );
}

export function Articulation({ path }: { path: Path }) {
  return (
    <div className="cid integratedCatalog">
      <div className="between cidIntro">
        <div>
          <h2>Course articulation</h2>
          <p>Compare sending courses with LBCC’s Generic ADN requirements.</p>
        </div>
      </div>
      <div className="cidGrid">
        <Lookup
          courses={ofKind(path, "course")}
          deadline={ofKind(path, "window")[0]?.value.closesOn}
        />
        <aside className="stack">
          <Panel cls="policyNotes">
            <h2>LBCC program notes</h2>
            <div>
              <Badge tone="warning">Separate sciences required</Badge>
              <p>{genericNotes.combined.detail}</p>
            </div>
            <div>
              <Badge tone="accent">Microbiology</Badge>
              <p>{genericNotes.microbiology.detail}</p>
            </div>
            <small>
              Draft guidance for Generic ADN. School confirmation is pending.
            </small>
          </Panel>
          <Panel cls="audit">
            <h2>Catalog coverage</h2>
            <div className="stats">
              {[
                [data.rows, "Rows"],
                [colleges.length, "Colleges"],
                [data.descriptors, "C-ID codes"],
              ].map(([n, key]) => (
                <div key={key}>
                  <b>{num(+n)}</b>
                  <small>{key}</small>
                </div>
              ))}
            </div>
            <p>
              The table focuses on nursing. Use Check a course to compare any
              two colleges across the full extract.
            </p>
            <p>
              Staff review is needed for incomplete sequences, unclear catalog
              dates and courses with no agreement.
            </p>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
