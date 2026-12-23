import { useState, useRef } from "react";
import { Panel, Select, Icon, Badge } from "../src/ui";
import { useCatalog } from "./catalogData.ts";
import { type Approval, lbcc, guidanceFor, statusText } from "./transfer.ts";
import { type Path, type Entry, ofKind } from "./model.ts";
import { CourseCheck } from "./CourseCheck";
import "./plan.css";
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
            {a.codes.map((code, j) => (
              <div className="catalogTitle" key={code + j}>
                <b>{code}</b>
                {a.titles?.[j] && <> — {a.titles[j]}</>}
              </div>
            ))}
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
  const data = useCatalog(),
    guide = guidanceFor(data);
  const colleges = Object.keys(data.index),
    receiving = data.school ?? lbcc,
    rows = guide.subjects;
  const menu = useRef<HTMLDivElement>(null);
  const [school, choose] = useState(guide.defaultSender);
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
    target = data.index[receiving];
  const count = rows.filter(
    ({ descriptor: id }) => id && source[id]?.length && target[id]?.length,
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
              .filter((c) => c !== receiving)
              .map((c) => ({ value: c, label: c }))}
          />
        </div>
        <Icon name="chevron-right" size={18} />
        <div>
          <small>Receiving program</small>
          <b>
            {receiving} · {data.pathName ?? "Program"}
          </b>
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
        <span>{guide.shortName} courses</span>
        <span>Evidence</span>
      </div>
      <div key={school}>
        {rows.map(
          (
            {
              title,
              descriptor: id,
              note,
              requirement,
              excludes,
              supplemental,
              listings,
              description,
            },
            i,
          ) => {
            const a = source[id] ?? [],
              b = target[id] ?? [],
              shared = !!(a.length && b.length);
            const coverage = id
              ? colleges.filter((c) => data.index[c][id]?.length).length
              : 0;
            const direct = guide.notes.find(
              (n) =>
                n.match?.campus === school &&
                n.match.requirement === requirement,
            );
            const sender = listings?.find((c) => c.campus === school);
            const option =
              listings?.find((c) => c.campus === receiving) ??
              courses?.find((c) => c.key === requirement)?.value.options[0];
            const combo = !!excludes?.length;
            return (
              <div key={title}>
                {supplemental && !rows[i - 1]?.supplemental && (
                  <h3 className="cidSubheading">Supplemental courses</h3>
                )}
                <details className="cidRow">
                  <summary>
                    <span className="cidLine">
                      <span>
                        <b>{title}</b>
                        <small>
                          {id ||
                            (supplemental
                              ? "Supplemental"
                              : direct
                                ? "Local match"
                                : "Coverage gap")}
                        </small>
                      </span>
                      <span>
                        <small>Sending</small>
                        {sender?.code ?? direct?.match?.code ?? summary(a)}
                      </span>
                      <span>
                        <small>{guide.shortName}</small>
                        {!id
                          ? (direct?.match?.target ?? option?.code ?? "—")
                          : summary(b)}
                      </span>
                      <span>
                        <Badge
                          tone={
                            combo ? "negative" : shared ? "accent" : "warning"
                          }
                        >
                          {combo
                            ? "Not accepted"
                            : direct
                              ? "Program note"
                              : shared
                                ? "Shared C-ID"
                                : id
                                  ? "Check locally"
                                  : supplemental
                                    ? "Staff review"
                                    : "No coverage"}
                        </Badge>
                      </span>
                    </span>
                  </summary>
                  <div className="cidDetail">
                    {supplemental && <p>{description}</p>}
                    <p>{direct?.text ?? note}</p>
                    {direct && <small>{statusText(direct.status)}</small>}
                    {id ? (
                      <>
                        <div className="pair">
                          <List college={school} items={a} />
                          <List college={receiving} items={b} />
                        </div>
                        <small>
                          {id} appears at {coverage} colleges in this extract.
                          Dates describe catalog records. Verify coverage for
                          the student’s term.
                        </small>
                      </>
                    ) : (
                      <div className="pair">
                        <div>
                          <h3>{school}</h3>
                          <div className="approval">
                            {sender ? (
                              <>
                                <b>{sender.code}</b> — {sender.title}
                              </>
                            ) : direct?.match ? (
                              <>
                                <b>{direct.match.code}</b> —{" "}
                                {direct.match.title}
                              </>
                            ) : (
                              "No confirmed listing."
                            )}
                          </div>
                        </div>
                        <div>
                          <h3>{receiving}</h3>
                          <div className="approval">
                            {option ? (
                              <>
                                <b>{option.code}</b> — {option.title}
                              </>
                            ) : (
                              "Check with the program."
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </details>
              </div>
            );
          },
        )}
      </div>
      <p className="cidHelp">
        Expand a subject for course options and dates. A shared C-ID identifies
        a course match. {guide.shortName} checks grades, recency and lab
        attendance separately.
      </p>
    </Panel>
  );
}

export function Articulation({ path }: { path: Path }) {
  return (
    <div className="cid integratedCatalog">
      <Lookup
        courses={ofKind(path, "course")}
        deadline={ofKind(path, "window")[0]?.value.closesOn}
      />
    </div>
  );
}
