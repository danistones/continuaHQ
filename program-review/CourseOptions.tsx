import { useCatalog } from "./catalogData";
import {
  guidanceFor,
  descriptorsFor,
  normalize,
  lbcc,
  groupsFor,
  type Catalog,
} from "./transfer";
import type { Entry } from "./model";
type Option = { codes: string[]; title: string; note?: string };
function listings(
  catalog: Catalog,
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
  if (requirement && college === (catalog.school ?? lbcc)) {
    for (const o of row?.value.options ?? [])
      add({
        codes: [o.code],
        title: o.title,
        note: o.relation === "example" ? "Example" : undefined,
      });
  }
  const guidance = guidanceFor(catalog);
  for (const c of guidance.subjects.find(
    (s) => requirement && s.requirement === requirement,
  )?.listings ?? [])
    if (c.campus === college)
      add({ codes: [c.code], title: c.title, note: "Check credit" });
  for (const { match } of guidance.notes)
    if (match && match.requirement === requirement && college === match.campus)
      add({ codes: [match.code], title: match.title, note: "Program note" });
  for (const id of ids)
    for (const a of catalog.index[college]?.[id] ?? []) {
      const titles = [...new Set(a.titles?.filter(Boolean))];
      add({
        codes: a.codes,
        title: titles.join(" / "),
        note:
          requirement &&
          guidance.subjects.some(
            (s) => s.descriptor === id && s.excludes?.includes(requirement),
          )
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
  const catalog = useCatalog(),
    guidance = guidanceFor(catalog),
    focus = descriptorsFor(guidance);
  const ids = requirement
    ? [focus[requirement]].filter(Boolean)
    : [...new Set(groupsFor(catalog, from, code).map((x) => x.id))];
  if (!requirement && !ids.length) return null;
  const sourceIds =
    requirement && from !== (catalog.school ?? lbcc)
      ? [
          ...ids,
          ...guidance.subjects
            .filter((s) => s.excludes?.includes(requirement))
            .map((s) => s.descriptor),
        ]
      : ids;
  const lesson = guidance.subjects.find((s) =>
    requirement ? s.requirement === requirement : ids.includes(s.descriptor),
  )?.description;
  return (
    <div className="courseContext">
      {lesson && <p>{lesson}</p>}
      <div className="catalogPair">
        <Options
          college={from}
          options={listings(catalog, from, sourceIds, requirement, row)}
          code={code}
          targets={targets}
          pick={pick}
        />
        {to !== from && (
          <Options
            college={to}
            options={listings(catalog, to, ids, requirement, row)}
            code={code}
            targets={targets}
          />
        )}
      </div>
    </div>
  );
}
