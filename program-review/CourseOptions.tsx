import { catalog } from "./catalogData";
import { focus, genericNotes, normalize, lbcc, groupsFor } from "./transfer";
import type { Entry } from "./model";

const explanation: Record<string, string> = {
  "science-anatomy":
    "Anatomy covers where organs and tissues are and how they fit together. Look for a separate anatomy course with a hands-on lab.",
  "science-physiology":
    "Physiology explains how body systems work, from breathing to blood pressure. Look for a separate physiology course with a lab.",
  "science-biology":
    "Microbiology covers microbes, infection and immunity. The lab teaches you to identify and handle microorganisms.",
  english:
    "Composition focuses on making an argument and supporting it with sources. Look for a college writing course that meets the English GE area.",
  math: "Statistics teaches you to interpret data and weigh evidence. A psychology course can count if it covers those skills.",
  "points-development":
    "Lifespan psychology follows physical, social and cognitive development from infancy through aging. This course can earn bonus points.",
};

type Option = { codes: string[]; title: string; note?: string };
function listings(
  college: string,
  ids: string[],
  requirement?: string,
  row?: Entry<"course">,
): Option[] {
  const courses: Option[] = [];
  const add = (o: Option) => {
    if (!courses.some((x) => x.codes.join("|") === o.codes.join("|")))
      courses.push(o);
  };
  if (requirement && college === lbcc) {
    for (const o of row?.value.options ?? [])
      add({
        codes: [o.code],
        title: o.title,
        note: o.relation === "example" ? "Example" : undefined,
      });
  }
  if (
    requirement === genericNotes.microbiology.requirement &&
    college === genericNotes.microbiology.campus
  ) {
    add({
      codes: [genericNotes.microbiology.code],
      title: "General Microbiology",
      note: "Program note",
    });
  }
  for (const id of ids)
    for (const a of catalog.index[college]?.[id] ?? []) {
      const titles = [...new Set(a.titles?.filter(Boolean))];
      add({
        codes: a.codes,
        title: titles.join(" / "),
        note:
          requirement && id === genericNotes.combined.descriptor
            ? "Combined · not accepted"
            : a.hold
              ? "Verify term"
              : a.sequence
                ? "Take together"
                : undefined,
      });
    }
  return courses;
}
function Options({
  college,
  options,
  pick,
  code,
  targets,
}: {
  college: string;
  options: Option[];
  pick?: (code: string) => void;
  code: string;
  targets: string[];
}) {
  const matches = (c: string) =>
    pick ? !!code && normalize(c) === normalize(code) : targets.includes(c);
  const ordered = [...options].sort(
    (a, b) => Number(b.codes.some(matches)) - Number(a.codes.some(matches)),
  );
  function line(o: Option) {
    return (
      <div className="choiceLine" key={o.codes.join("|")}>
        {o.codes.map((c, i) => (
          <span key={c}>
            {i > 0 && " + "}
            {pick ? (
              <button
                type="button"
                onClick={() => pick(c)}
                aria-pressed={matches(c)}
              >
                {c}
              </button>
            ) : (
              <b>{c}</b>
            )}
          </span>
        ))}
        {o.title && <small>{o.title}</small>}
        {o.note && <small className="courseNote">{o.note}</small>}
      </div>
    );
  }
  return (
    <div>
      <h3>{college}</h3>
      {!ordered.length ? (
        <small>No listing found. Ask for a course review.</small>
      ) : (
        line(ordered[0])
      )}
      {ordered.length > 1 && (
        <details key={college + code}>
          <summary>
            {ordered.length - 1} more{" "}
            {ordered.length === 2 ? "option" : "options"}
          </summary>
          {ordered.slice(1).map(line)}
        </details>
      )}
    </div>
  );
}
export function CourseOptions({
  from,
  to,
  requirement,
  row,
  code,
  pick,
  targets,
}: {
  from: string;
  to: string;
  requirement?: string;
  row?: Entry<"course">;
  code: string;
  pick: (c: string) => void;
  targets: string[];
}) {
  const ids = requirement
    ? [focus[requirement]].filter(Boolean)
    : [...new Set(groupsFor(catalog, from, code).map((x) => x.id))];
  if (!requirement && !ids.length) return null;
  const sourceIds =
    requirement &&
    ["science-anatomy", "science-physiology"].includes(requirement) &&
    from !== lbcc
      ? [...ids, genericNotes.combined.descriptor]
      : ids;
  const key =
    requirement ?? Object.keys(focus).find((k) => ids.includes(focus[k]));
  const lesson =
    key === "math" && (normalize(code) === "MATH45" || !ids.length)
      ? "College math builds quantitative reasoning. Check that your class satisfies LBCC’s math GE area."
      : key && explanation[key];
  return (
    <div className="courseContext">
      {lesson && <p>{lesson}</p>}
      <div className="catalogPair">
        <Options
          college={from}
          options={listings(from, sourceIds, requirement, row)}
          code={code}
          targets={targets}
          pick={pick}
        />
        {to !== from && (
          <Options
            college={to}
            options={listings(to, ids, requirement, row)}
            code={code}
            targets={targets}
          />
        )}
      </div>
    </div>
  );
}
