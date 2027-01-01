import { GridPending } from "../auth/SessionPending";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Badge,
  Button,
  Icon,
  IconButton,
  Select,
  SegmentedControl,
} from "../ui";
import { pathwayLabel, type Plan } from "../../convex/intake";
import type { Guide } from "../../program-review/useGuide";
import type { FactorResult, ProofFact } from "../../program-review/record";
import { compareSaved } from "../onboarding/estimate";
import { reviewEstimate } from "../onboarding/reviewEstimate";
import { SourceInfo } from "../onboarding/DocumentReading";
import "./points.css";

const PdfReader = lazy(() => import("./PdfReader"));
type Row = NonNullable<ReturnType<typeof reviewEstimate>>["rows"][number];
type FileRecord = Parameters<typeof compareSaved>[1][number] & {
  name: string;
  nameMatch?: string;
};
type ReaderProps = {
  files: FileRecord[];
  loadFile?: (index: number) => Promise<ArrayBuffer>;
  documents?: () => void;
};
function Notice({
  children,
  documents,
}: {
  children: ReactNode;
  documents?: () => void;
}) {
  return (
    <div role="status" className="pt-empty">
      <p>{children}</p>
      {documents && (
        <Button type="button" variant="secondary" onClick={documents}>
          Go to documents
        </Button>
      )}
    </div>
  );
}
export function PointPage({
  plans,
  initialPlan,
  home,
  children,
}: {
  initialPlan?: string;
  plans: Pick<
    Plan,
    "id" | "name" | "college" | "method" | "guideSlug" | "digest" | "cohort"
  >[];
  home: () => void;
  children: (
    plan: Pick<
      Plan,
      "id" | "name" | "college" | "method" | "guideSlug" | "digest" | "cohort"
    >,
  ) => ReactNode;
}) {
  const [id, select] = useState(initialPlan ?? "");
  const plan = plans.find((p) => p.id === id);
  return (
    <div className="points-page">
      <button type="button" className="pt-back" onClick={home}>
        <Icon name="ChevronLeft" size={15} />
        Student profile
      </button>
      <header className="pt-heading">
        <h1>Point tracker</h1>
        {plans.length > 0 && (
          <Select
            className="pt-select"
            ariaLabel="College and program"
            value={plan?.id ?? ""}
            options={[
              ...(!plan
                ? [{ value: "", label: "Choose a college and program" }]
                : []),
              ...plans.map((p) => ({
                value: p.id,
                label: p.college + " · " + pathwayLabel(p),
              })),
            ]}
            onValueChange={select}
          />
        )}
      </header>
      {plan ? (
        <div key={JSON.stringify([plan.id, plan.cohort])}>{children(plan)}</div>
      ) : (
        <Notice>
          {plans.length
            ? "Select a college and program to see how points are calculated."
            : "Choose a college and pathway in your profile first."}
        </Notice>
      )}
    </div>
  );
}

// The caller supplies only the documents the viewer may access. A read-only
// staff surface can omit both callbacks until it has its own authorized loader.
export function PointsWorkspace({
  guide,
  initialCriterion,
  files,
  choices,
  documents,
  loadFile,
}: ReaderProps & {
  guide: Guide;
  choices: string[];
  initialCriterion?: string;
}) {
  const [mode, setMode] = useState("Files");
  const [key, select] = useState<string | number>(
    typeof initialCriterion === "string" ? initialCriterion : "",
  );
  const projected = mode === "Projected";
  const fileOpener = useRef<HTMLButtonElement | null>(null);
  const criterionOpener = useRef<HTMLButtonElement | null>(null);
  const path = guide.program.paths[0];
  let result;
  try {
    result = compareSaved(
      path,
      files,
      choices,
      guide.catalog,
      undefined,
      guide.program.schoolCode + ":" + path.code,
    );
  } catch {
    result = null;
  }
  if (!result)
    return (
      <ConflictReview files={files} loadFile={loadFile} documents={documents} />
    );
  const estimate = reviewEstimate(result, choices);
  if (!estimate)
    return <Notice>Scoring rules for this program need confirmation.</Notice>;
  const { rows, documented, maximum } = estimate;
  const row = rows.find((r) => r.key === key);
  const factor = result.results.find((f) => f.row.key === key);
  const selectedFile = typeof key === "number" ? files[key] : undefined;
  const total = projected ? estimate.projected : documented;
  function close() {
    select("");
    (criterionOpener.current ?? fileOpener.current)?.focus();
  }
  return (
    <div className="pt-split" data-open={!!row || !!selectedFile}>
      <section
        className="pt-card pt-list"
        aria-label="Compare points by criterion"
      >
        <div className="pt-summary">
          <div className="pt-horizontal">
            <span className="pt-small">
              {result.shortName} · {path.name} estimate
              {path.cohort && " · " + path.cohort}
            </span>
            <SegmentedControl
              options={["Files", "Projected"]}
              onChange={setMode}
            />
          </div>
          <div className="pt-total" aria-live="polite">
            <strong>{total}</strong> / {maximum} pts{" "}
            <Badge tone={projected ? "warning" : "neutral"}>
              {projected ? "Projected" : "Provisional"}
            </Badge>
          </div>
          <div className="pt-progress">
            <div style={{ width: (100 * total) / maximum + "%" }} />
          </div>
          <p>
            {projected
              ? "Includes " +
                (estimate.projected - documented) +
                " possible points from your selections."
              : "Choose a criterion to see how your points were calculated."}
          </p>
          {files.length > 0 && loadFile && (
            <button
              type="button"
              className="pt-show"
              aria-expanded={!!selectedFile}
              aria-controls={selectedFile ? "pt-evidence" : undefined}
              ref={fileOpener}
              onClick={() => select(selectedFile ? "" : 0)}
            >
              <Icon name="FileSearch" size={15} />
              Review {files.length} {files.length === 1 ? "file" : "files"}
            </button>
          )}
        </div>
        <table>
          <caption className="sr-only">Compare points by criterion</caption>
          <thead>
            <tr>
              <th scope="col">Criterion</th>
              <th scope="col" data-active={!projected}>
                Files
              </th>
              <th scope="col" data-active={projected}>
                Projected
              </th>
              <th scope="col">Max</th>
              <th aria-label="Details" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const f = result.results[i];
              return (
                <tr key={r.key} data-current={r.key === key}>
                  <th scope="row">
                    <button
                      type="button"
                      aria-expanded={r.key === key}
                      aria-controls={r.key === key ? "pt-evidence" : undefined}
                      ref={r.key === key ? criterionOpener : undefined}
                      onClick={() => select(r.key === key ? "" : r.key)}
                    >
                      {r.title}
                    </button>
                    {f.formula && f.provisional && f.points !== null && (
                      <small>{f.summary}</small>
                    )}
                    {projected && r.projected > r.documented ? (
                      <small>+{r.projected - r.documented} if eligible</small>
                    ) : (
                      !r.scored &&
                      !!f.trace?.length && <small>Needs review</small>
                    )}
                  </th>
                  <td data-active={!projected}>
                    {r.scored ? r.documented : "—"}
                  </td>
                  <td data-active={projected}>
                    {r.scored || r.projected ? r.projected : "—"}
                  </td>
                  <td>{f.row.value.max}</td>
                  <td>
                    <Icon name="chevron-right" size={15} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <footer className="pt-footer">
          A dash means no estimate yet. {result.shortName} determines final
          eligibility.
          {documents && (
            <button type="button" onClick={documents}>
              Manage documents
            </button>
          )}
        </footer>
      </section>
      {typeof key === "number" && selectedFile && loadFile && (
        <FileReview
          files={files}
          loadFile={loadFile}
          index={key}
          select={select}
          close={close}
          criteria={rows.flatMap((r, i) => {
            const evidence = result.results[i].trace?.filter(
              (t) => t.fileIndex === key,
            );
            if (!evidence?.length) return [];
            return [
              {
                ...r,
                used:
                  r.documented > 0 && evidence.some((t) => t.usage === "basis"),
              },
            ];
          })}
        />
      )}
      {row && factor && (
        <Evidence
          key={JSON.stringify([
            key,
            path.digest,
            files.map((f) => [f.name, f.uploadedAt]),
          ])}
          row={row}
          factor={factor}
          revision={guide.catalog.guidance?.scoring?.revision}
          projected={projected}
          choices={choices}
          files={files}
          close={close}
          loadFile={loadFile}
          documents={documents}
        />
      )}
    </div>
  );
}

function useEvidenceFocus() {
  const pane = useRef<HTMLElement>(null);
  useEffect(() => {
    pane.current?.focus({ preventScroll: true });
    if (matchMedia("(max-width: 900px)").matches)
      pane.current?.scrollIntoView({ block: "start" });
  }, []);
  return pane;
}

function FileReview({
  files,
  loadFile,
  index,
  select,
  close,
  criteria,
}: Required<Pick<ReaderProps, "files" | "loadFile">> & {
  index: number;
  select: (index: number) => void;
  close: () => void;
  criteria: (Row & { used: boolean })[];
}) {
  const pane = useEvidenceFocus();
  return (
    <aside
      className="pt-card pt-panel"
      id="pt-evidence"
      tabIndex={-1}
      ref={pane}
      aria-label="Uploaded files"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <div className="pt-pad">
        <div className="pt-horizontal">
          <h2>Uploaded files</h2>
          <IconButton
            type="button"
            icon="x"
            label="Close preview"
            size="sm"
            onClick={close}
          />
        </div>
        <div aria-live="polite">
          <p className="pt-result">
            {files[index].label ||
              files[index].reading.issuer ||
              "Uploaded record"}
          </p>
          {criteria.length ? (
            criteria.map((r) => (
              <p key={r.key} className="pt-horizontal">
                <span>{r.title}</span>
                <Badge tone={r.used ? "positive" : "neutral"}>
                  {r.used ? "Counted" : "No points from this file"}
                </Badge>
              </p>
            ))
          ) : (
            <p>
              This file is in your records. It isn’t linked to a scoring
              criterion for this program.
            </p>
          )}
        </div>
      </div>
      <SourceViewer
        files={files}
        loadFile={loadFile}
        indexes={files.map((_, i) => i)}
        select={select}
        fact={{ fileIndex: index, usage: "review", label: "File", detail: "" }}
      />
    </aside>
  );
}

function Evidence({
  factor,
  row,
  revision,
  projected,
  choices,
  files,
  loadFile,
  close,
  documents,
}: ReaderProps & {
  factor: FactorResult;
  row: Row;
  projected: boolean;
  choices: string[];
  revision?: string;
  close: () => void;
}) {
  const pane = useEvidenceFocus();
  const [selected, choose] = useState(0);
  const [all, expand] = useState(false);
  const trace = (factor.trace ?? [])
    .slice()
    .sort((a, b) => Number(b.usage === "basis") - Number(a.usage === "basis"));
  const valid = trace.filter(
    (t) => t.fileIndex !== undefined && files[t.fileIndex],
  );
  const fact = valid[selected] ?? valid[0];
  const file = files[fact?.fileIndex ?? -1];
  const indexes = [...new Set(valid.map((t) => t.fileIndex!))];
  const f = factor.row.value;
  const extra = row.projected - row.documented;
  const labels = row.labels;
  function jump(t: ProofFact) {
    choose(valid.indexOf(t));
  }
  const contributions = trace.filter((t) => t.usage === "basis");
  const totals = f.gpaScope === "allCollege";
  const points = projected && extra ? row.projected : factor.points;
  const info =
    projected && extra
      ? "+" +
        extra +
        " possible points from " +
        labels.join(", ") +
        ". These selections still need evidence."
      : null;
  const visible = all ? trace : trace.length <= 2 ? trace : [fact ?? trace[0]];
  return (
    <aside
      className="pt-card pt-panel"
      id="pt-evidence"
      tabIndex={-1}
      aria-label={row.title + " evidence"}
      ref={pane}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <div className="pt-pad">
        <div className="pt-horizontal">
          <div className="pt-title">
            <h2>{row.title}</h2>
            <SourceInfo
              label="How scoring works"
              text={
                <div className="pt-rules">
                  {factor.formula && (
                    <p>
                      {totals
                        ? "Divide posted grade points by graded semester units across the included transcripts."
                        : "Multiply each grade value by its semester units. Divide the sum by all counted units."}
                    </p>
                  )}
                  {[...new Set([f.proof, f.guidance])]
                    .filter((text) => text && text !== factor.why)
                    .map((text) => (
                      <p key={text}>{text}</p>
                    ))}
                  {f.bands.map((b, i) => (
                    <div
                      key={i}
                      className="pt-horizontal"
                      data-band={b.label === factor.band}
                    >
                      <span>{b.label}</span>
                      <strong>
                        {b.points} {b.points === 1 ? "pt" : "pts"}
                      </strong>
                    </div>
                  ))}
                  <p>
                    Maximum {f.max} points.{" "}
                    {f.calculation === "add"
                      ? "Distinct items are added up to the limit."
                      : "Only one eligible band counts."}
                  </p>
                  {revision && <small>Rule version {revision}</small>}
                </div>
              }
            />
          </div>
          <div className="pt-tools">
            <Badge tone={info ? "warning" : points ? "positive" : "neutral"}>
              {points === null ? "Pending" : points + " / " + f.max + " pts"}
            </Badge>
            <IconButton
              type="button"
              icon="x"
              label="Close evidence"
              size="sm"
              onClick={close}
            />
          </div>
        </div>
        {info && <p className="pt-projection">{info}</p>}
        {factor.formula && (
          <p className="pt-calculation">
            {factor.provisional && "Provisional · "}
            {contributions.length === 1 && !totals
              ? (contributions[0].calculation ?? contributions[0].detail)
              : totals
                ? "Posted totals across " +
                  contributions.length +
                  (contributions.length === 1 ? " transcript" : " transcripts")
                : contributions.length +
                  " graded courses · Weighted by semester units"}
          </p>
        )}
        <p className="pt-result">{factor.formula ?? factor.summary}</p>
        {factor.band && (
          <p className="pt-tier">
            {factor.band}{" "}
            {f.unit === "hours" ? "hours" : factor.formula ? "GPA" : "%"} →{" "}
            {factor.points} pts
          </p>
        )}
        {!factor.formula && <p>{factor.why}</p>}
        {factor.formula && !factor.band && (
          <p>No single scoring range matches this GPA.</p>
        )}

        {trace.length > 0 && (
          <div className="pt-facts">
            {visible.map((t, i) => {
              const available =
                t.fileIndex !== undefined && !!files[t.fileIndex];
              return (
                <button
                  type="button"
                  key={i}
                  disabled={!available}
                  aria-pressed={t === fact}
                  data-usage={t.usage}
                  onClick={() => jump(t)}
                >
                  <span>
                    <strong>{t.label}</strong>
                    <small>{t.detail}</small>
                  </span>
                  {available && (
                    <span className="pt-page-link">
                      {t.page ? "p. " + t.page : "Open PDF"}{" "}
                      <Icon name="chevron-right" size={13} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {trace.length > 2 && (
          <button
            type="button"
            className="pt-show"
            onClick={() => expand(!all)}
          >
            {all ? "Show less" : "Show all " + trace.length + " entries"}
          </button>
        )}
      </div>
      {!file || !fact || !loadFile ? (
        <Notice documents={documents}>
          {!file
            ? row.key === "points-location"
              ? "This criterion uses a residential ZIP code. The program must confirm the eligible area."
              : "No supporting PDF linked to this criterion."
            : "Document previews require file access."}
        </Notice>
      ) : (
        <SourceViewer
          files={files}
          loadFile={loadFile}
          fact={fact}
          indexes={indexes}
          select={(n) => choose(valid.findIndex((t) => t.fileIndex === n))}
        />
      )}
    </aside>
  );
}

function ConflictReview({ files, loadFile, documents }: ReaderProps) {
  const [index, setIndex] = useState<number>();
  const indexes = files.flatMap((f, i) => (f.reading.record ? [i] : []));
  const active = index !== undefined && indexes.includes(index) && loadFile;
  return (
    <div className="pt-split" data-open={!!active}>
      <section className="pt-card pt-pad">
        <h2>Check overlapping reports</h2>
        <p className="pt-small">
          Estimates are paused. Compare the course grades, GPA totals and exam
          dates on these files. Replace or remove an outdated report in
          Documents.
        </p>
        {loadFile && (
          <div className="pt-facts">
            {indexes.map((i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              >
                <strong>{files[i].name}</strong>
                <Icon name="chevron-right" size={15} />
              </button>
            ))}
          </div>
        )}
        {documents && (
          <Button type="button" className="mt-4" onClick={documents}>
            Manage documents
          </Button>
        )}
      </section>
      {active && (
        <aside className="pt-panel pt-card" aria-label="Check original file">
          <div className="pt-horizontal pt-pad">
            <h2>Original file</h2>
            <IconButton
              type="button"
              icon="x"
              label="Close preview"
              onClick={() => setIndex(undefined)}
            />
          </div>
          <SourceViewer
            files={files}
            indexes={indexes}
            loadFile={loadFile}
            select={setIndex}
            fact={{
              fileIndex: index,
              usage: "review",
              label: "Conflict",
              detail: "Check original",
            }}
          />
        </aside>
      )}
    </div>
  );
}

function SourceViewer({
  files,
  loadFile,
  fact,
  indexes,
  select,
}: {
  files: FileRecord[];
  loadFile: NonNullable<ReaderProps["loadFile"]>;
  fact: ProofFact;
  indexes: number[];
  select: (n: number) => void;
}) {
  const index = fact.fileIndex!;
  const file = files[index];
  return (
    <div className="pt-reader">
      {file.nameMatch === "different" && (
        <p className="pt-projection" role="status">
          The name on this file differs from your profile. The program needs to
          check it.
        </p>
      )}
      <div className="pt-source">
        <Icon name="FileTypePdfBulk" size={19} />
        <Select
          ariaLabel="Evidence document"
          className="pt-select"
          value={String(fact.fileIndex)}
          options={indexes.map((n, i) => ({
            label: i + 1 + " / " + indexes.length + " · " + files[n].name,
            value: String(n),
          }))}
          onValueChange={(n) => select(Number(n))}
        />
      </div>
      <Suspense fallback={<GridPending label="Preparing preview" />}>
        <PdfReader
          key={JSON.stringify([index, file.uploadedAt, file.name])}
          load={() => loadFile(index)}
          fact={fact}
          region={file.reading.regions?.find(
            (r) => r.page === fact.page && r.term === fact.search,
          )}
          nameMatch={file.nameMatch}
          issuer={file.reading.issuer}
        />
      </Suspense>
    </div>
  );
}
