import { useState } from "react";
import {
  Badge,
  Button,
  EmptyState,
  Icon,
  Panel,
  SearchField,
  Select,
  Tabs,
} from "../src/ui";
import { BrandMark } from "../src/BrandMark";
import { dossier, type Field, type TableInfo } from "./content";
const { dictionary: tables, counts, program } = dossier;
const formats = tables.find((t) => t.name === "programEntries")!.variants;
const system: Field[] = [
  {
    name: "_id",
    type: "ID of this row",
    usage:
      "Convex assigns a unique document ID. Related records use this ID to reference the row.",
    optional: false,
  },
  {
    name: "_creationTime",
    type: "number",
    usage:
      "Convex insertion time in milliseconds since the Unix epoch. An event date or a last edit time needs its own field.",
    optional: false,
  },
];
const groups = [...new Set(tables.map((t) => t.group))];
const labels: Record<string, string> = {
  course: "Course requirement",
  selection: "Selection method",
  factor: "Points criterion",
  condition: "Admission check",
  window: "Application window",
  session: "Information session",
  detail: "Program detail",
  cost: "Cost estimate",
  outcome: "Outcome",
};
const usage: Record<string, string> = {
  course:
    "The Prerequisites tab lists course options. Comparison checks grades, recency and lab requirements against sample attempts.",
  selection:
    "Selection shows the method and ordered stages. A lottery may have no point ceiling.",
  factor:
    "Each criterion has its own evidence and point limits. Ranking GPA can use a different course list from the admission check.",
  condition:
    "Eligibility uses the scope and minimum for this admission check. Its GPA can differ from the ranking GPA.",
  window:
    "The header and Application use the local opening and closing dates for this intake.",
  session:
    "Application groups events by date. The attendance requirement lives in a separate condition.",
  detail:
    "Details groups short descriptions, contacts, partners and relevant resources.",
  cost: "The header and Details use a range so students can distinguish total cost from enrollment fees.",
  outcome:
    "Details identifies the reporting period and cohort size alongside an outcome.",
};
const matches = (obj: object, q: string) =>
  Object.values(obj).some(
    (v) => typeof v === "string" && v.toLowerCase().includes(q),
  );
const findTable = (t: TableInfo, q: string) =>
  matches(t, q) ||
  [...t.rows, ...system, ...t.indexes].some((f) => matches(f, q)) ||
  t.variants.some((v) => matches(v, q) || v.rows.some((f) => matches(f, q)));
type Visit = (name: string) => void;
function Fields({
  rows,
  visit,
  q,
  prefix = "",
}: {
  rows: Field[];
  visit: Visit;
  q: string;
  prefix?: string;
}) {
  return (
    <div className="fields">
      {rows.map((f) => (
        <div key={f.name} className={q && matches(f, q) ? "found" : ""}>
          <div>
            <code>{prefix + f.name}</code>
            {f.optional && <small>Optional</small>}
          </div>
          <div>
            <p>{f.usage}</p>
            {f.target && tables.some((t) => t.name === f.target) ? (
              <button className="followId" onClick={() => visit(f.target!)}>
                {f.type}
              </button>
            ) : (
              <small>{f.type}</small>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
function EntryKind({ visit, q }: { visit: Visit; q: string }) {
  const [choice, set] = useState(
    formats.find((v) => matches(v, q) || v.rows.some((f) => matches(f, q)))
      ?.kind ?? "course",
  );
  const selected = formats.find((v) => v.kind === choice)!;
  const sample = (
    program.paths.find((p) => p.digest === dossier.log?.digest) ??
    program.paths[0]
  ).entries.find((e) =>
    selected.kind === "course"
      ? e.key === "math"
      : e.value.kind === selected.kind,
  );
  return (
    <Panel
      title="Inside value"
      action={
        <div className="switchView">
          <Select
            ariaLabel="Entry format"
            options={formats.map((v) => ({
              label: labels[v.kind],
              value: v.kind,
            }))}
            value={choice}
            onValueChange={set}
          />
        </div>
      }
    >
      <p>{usage[choice]}</p>
      {sample && (
        <details key={choice}>
          <summary>LBCC example · {sample.title}</summary>
          {choice === "course" && (
            <p>
              The area defines the requirement. MATH 45 illustrates one option.
              A statistics recommendation does not make every student take
              statistics. An outside course still needs an equivalency decision.
            </p>
          )}
          <small>
            Draft value only. The importer saves IDs, title, key and citations
            beside this object.
          </small>
          <pre>{JSON.stringify(sample.value, null, 2)}</pre>
        </details>
      )}
      <Fields rows={selected.rows} visit={visit} prefix="value." q={q} />
    </Panel>
  );
}
function Directory() {
  const [search, setSearch] = useState(""),
    [pick, setPick] = useState("programEntries");
  const q = search
    .toLowerCase()
    .trim()
    .replace(/^value\./, "");
  const found = tables.filter((t) => findTable(t, q));
  const current = found.find((t) => t.name === pick) ?? found[0];
  function visit(name: string) {
    setSearch("");
    setPick(name);
    requestAnimationFrame(() => {
      const el = document.getElementById("selectedTable");
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "start" });
    });
  }
  const data = current && (
    <div className="stack" key={current.name}>
      <Panel>
        <div className="between" id="selectedTable" tabIndex={-1}>
          <h2>{current.name}</h2>
          <Badge tone={current.local ? "accent" : "neutral"}>
            {current.local ? "Catalog draft" : "Existing schema"}
          </Badge>
        </div>
        <p className="guideNote">{current.description}</p>
        <small>
          {current.rows.length} fields including nested fields ·{" "}
          {current.indexes.length}{" "}
          {current.indexes.length === 1 ? "index" : "indexes"}
          {counts[current.name] !== undefined
            ? " · " + counts[current.name] + " rows in local test"
            : ""}
        </small>
        <Fields rows={current.rows} visit={visit} q={q} />
      </Panel>
      {current.variants.length > 0 && <EntryKind key={q} visit={visit} q={q} />}
      <Panel title="Lookup indexes">
        {current.indexes.map((i) => (
          <div className="docRow" key={i.name}>
            <code>{i.name}</code>
            <p>{i.usage}</p>
            <small>{i.columns.join(" → ")}</small>
          </div>
        ))}
        <small>
          These are the app’s index definitions in field order. An index
          supports a lookup. The write logic must enforce uniqueness.
        </small>
      </Panel>
      <Panel title="On every row">
        <Fields rows={system} visit={visit} q={q} />
        <p>
          Fields are required unless marked optional. Child fields apply when
          the parent object exists. Brackets indicate a list. A stored null
          differs from an omitted field.
        </p>
      </Panel>
    </div>
  );
  return (
    <div className="directory">
      <Panel cls="toc">
        <SearchField
          aria-label="Search database"
          shortcut=""
          placeholder="Find a table or field"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {groups.map((g) => {
          const list = found.filter((t) => t.group === g);
          return (
            list.length > 0 && (
              <div key={g} className="tocGroup">
                <h2>{g}</h2>
                {list.map((t) => (
                  <button
                    key={t.name}
                    onClick={() => visit(t.name)}
                    aria-current={current?.name === t.name ? "true" : undefined}
                  >
                    {t.name}
                    <Icon name="chevron-right" size={14} />
                  </button>
                ))}
              </div>
            )
          );
        })}
        {q && (
          <Button variant="ghost" size="sm" onClick={() => setSearch("")}>
            Clear search
          </Button>
        )}
      </Panel>
      {data || (
        <Panel>
          <EmptyState
            title="No matching tables"
            description="Try a field such as grade, school or email."
            action={
              <Button variant="secondary" onClick={() => setSearch("")}>
                Show all tables
              </Button>
            }
          />
        </Panel>
      )}
    </div>
  );
}
function Flow() {
  const steps = [
    [
      "Identify the intake",
      "institutions · programs · programPathways · admissionCycles",
      "Long Beach City College offers Registered Nursing. Generic ADN is an entry pathway. Fall 2027 names the cohort. The February application window is a fact about that cohort, so it can change without changing its identity.",
    ],
    [
      "Capture each source",
      "programSources · sourceVersions",
      "A URL can stay the same while its contents change. Preserve the original and its retrieval time. A changed source triggers review of the affected entries.",
    ],
    [
      "Build a version of the page",
      "programRevisions · programEntries",
      "A revision groups all the facts for one pathway and cycle. Each entry has a stable key within the revision, one typed value and one or more citations to specific captures. A correction creates a new revision.",
    ],
    [
      "Check an outside course",
      "courseArticulations",
      "A published equivalency would join one requirement to a sending institution, course codes and catalog year. The pilot has no approved mappings. Keep student-specific exceptions private.",
    ],
    [
      "Confirm and publish",
      "entryReviews · programReleases",
      "You review individual entries first. A school reviewer will later check the same version. Resolve gaps and conflicts before issuing a release. The preview only records local founder decisions. No release is published.",
    ],
    [
      "Keep personal records separate",
      "users · students · programMemberships",
      "A student profile and a staff assignment each reference a user. Staff access belongs to a specific program. Saving a college grants no access to student files.",
    ],
    [
      "Store the evidence a student provides",
      "transcripts · teasTranscripts · supplementalDocuments · studentEmails",
      "Private files belong to the student. They have their own file references. A separate job tracks each onboarding email. Confirmed course attempts and exam scores still need their own storage.",
    ],
  ];
  return (
    <div className="columns">
      <Panel title="How a program reaches the student">
        {steps.map(([title, names, copy], i) => (
          <div className="docRow" key={title}>
            <h3>
              {i + 1}. {title}
            </h3>
            <code>{names}</code>
            <p>{copy}</p>
          </div>
        ))}
      </Panel>
      <div className="stack">
        <Panel cls="summaryBox" title="What’s saved today">
          <p>
            The local importer checks a draft against Convex in memory. Source
            files and review exports stay on disk. Browser checkmarks and saved
            programs are local preview state. The cloud database is unchanged.
          </p>
        </Panel>
        <Panel title="Decisions before sign-off">
          <div className="docRow">
            <b>Program identity</b>
            <p>
              Campus location currently comes from the adapter. Decide whether
              it belongs to a campus or the institution before adding another
              site.
            </p>
          </div>
          <div className="docRow">
            <b>Course policies</b>
            <p>
              Confirm the recency date, boundary rules, repeats, and
              combinations. Keep unresolved ranges out of calculations.
            </p>
          </div>
          <div className="docRow">
            <b>GPA and credentials</b>
            <p>
              LBCC uses all colleges for the eligibility minimum and relevant
              coursework for ranking. Confirm which classes qualify before
              filling in gpaCourseKeys. The health care field restriction
              belongs to the degree criterion.
            </p>
          </div>
          <div className="docRow">
            <b>Student evidence</b>
            <p>
              Plan course attempts and exam results tied to source documents,
              corrections and student confirmation. A PDF alone cannot establish
              eligibility.
            </p>
          </div>
          <div className="docRow">
            <b>Applications</b>
            <p>
              Save a student’s selected cycle and checklist separately from
              school interests. Pin the reviewed release and the evidence used
              for each future comparison.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
function Interview() {
  const path =
    program.paths.find((p) => p.digest === dossier.log?.digest) ??
    program.paths[0];
  const questions = path.entries.filter((e) => e.issue);

  const topics = [
    [
      "0–3 min",
      "Identify the intake",
      "Which pathway and entry term are we reviewing? Who owns the rules and who signs off?",
      "programPathways · admissionCycles · programMemberships",
    ],
    [
      "3–12 min",
      "Clarify course decisions",
      "Which equivalencies can we reuse by college and catalog year? How do you verify labs, combined courses, repeats and the recency cutoff?",
      "course · condition · courseArticulations",
    ],
    [
      "12–19 min",
      "Resolve scoring boundaries",
      "Which courses enter eligibility GPA versus ranking GPA? How do you treat quarter units, repeats, point boundaries, TEAS attempts and posted credentials?",
      "selection · factor",
    ],
    [
      "19–26 min",
      "Walk through an application",
      "When does the portal close? How long is attendance valid? Where and when are official records due? Which documents depend on a student’s circumstances?",
      "window · session · condition",
    ],
    [
      "26–30 min",
      "Close open questions",
      "Which links and contacts are current? What changed this cycle? Which answers still need written evidence, and who will provide it?",
      "detail · programSources · sourceVersions · entryReviews",
    ],
  ];
  return (
    <Panel
      title="A 30-minute review with program staff"
      action={<Badge>Future form</Badge>}
    >
      <p>
        Prefill the next form with the source-backed draft. Ask about conflicts
        and missing details first. Capture the answer, applicable cycle,
        evidence and follow-up owner before requesting confirmation.
      </p>
      {questions.length > 0 && (
        <details open>
          <summary>
            {path.name} · {questions.length} questions from this draft
          </summary>
          {questions.map((e) => (
            <p key={e.key}>
              <b>{e.title}</b> · {e.issue}
            </p>
          ))}
        </details>
      )}
      {topics.map(([duration, title, note, fields]) => (
        <div key={duration} className="docRow">
          <h3>
            {duration} · {title}
          </h3>
          <p>{note}</p>
          <small>{fields}</small>
        </div>
      ))}
      <p>
        Meeting notes will need your review and separate school sign-off. This
        outline collects no responses.
      </p>
    </Panel>
  );
}
export function DatabaseMap() {
  return (
    <div className="map">
      <Tabs
        ariaLabel="Database reference"
        items={[
          {
            label: "Tables and fields",
            value: "tables",
            content: <Directory />,
          },
          { label: "How data moves", value: "flow", content: <Flow /> },
          { label: "Staff interview", value: "staff", content: <Interview /> },
        ]}
      />
    </div>
  );
}
export function MapPage() {
  return (
    <div className="shell">
      <header>
        <div className="wrap between">
          <div className="brand">
            <BrandMark size={29} />
            Continua <span>Data reference</span>
          </div>
          <Badge>Development</Badge>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <h1>Database map</h1>
          <p className="guideNote">
            {tables.length} tables · {tables.flatMap((t) => t.indexes).length}{" "}
            indexes · {formats.length} entry formats. Generated from the local
            Convex schema.
          </p>
        </div>
        <DatabaseMap />
        <footer>
          Local test counts only. No live student records or school approvals.
        </footer>
      </main>
    </div>
  );
}
