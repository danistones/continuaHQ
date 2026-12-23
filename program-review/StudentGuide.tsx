import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Badge, Button, Checkbox, Icon, Panel } from "../src/ui";
import { dossier } from "./content";
import { catalog } from "./catalogData";
import { ProgramPage } from "./ProgramPage";
import { RecordComparison } from "./RecordComparison";
import {
  evaluate,
  fileLabel,
  type SourceDoc,
  type ComparisonResult,
} from "./record";
import type { CaseNotes } from "./caseNotes";
import "./studentGuide.css";

const path = dossier.program.paths[0];
type Report = { docs: SourceDoc[]; confirmed: string[]; ready: boolean };
const empty: Report = { docs: [], confirmed: [], ready: false };
function compare(report: Report) {
  const record = { docs: report.docs, expected: ["teas" as const] };
  const baseline = evaluate(path, record, [], [], catalog);
  if (!report.confirmed.length) return baseline;
  // A student's prior confirmation is scoped to this tab, term and attempt.
  // Only unresolved candidates, never failed or denied matches, are eligible.
  const notes: CaseNotes = {
    revision: path.digest,
    rankingExclusions: [],
    matches: confirmable(baseline)
      .filter((m) => report.confirmed.includes(m.row.key))
      .map((m) => ({ ...m.attempt!, requirement: m.row.key })),
  };
  return evaluate(path, { ...record, notes }, [], [], catalog);
}
function confirmable(result: ComparisonResult) {
  return result.matches.filter(
    (m) =>
      m.attempt?.grade &&
      ["Transfer credit", "Transfer & lab"].includes(m.reason),
  );
}
function StudentComparison({
  report,
  set,
}: {
  report: Report;
  set: (r: Report) => void;
}) {
  const files = useRef<HTMLInputElement>(null);
  const [busy, loading] = useState(false);
  const [error, warn] = useState("");
  const work = useRef<AbortController | null>(null);
  useEffect(() => () => work.current?.abort(), []);
  async function select(batch: File[]) {
    if (!batch.length || busy) return;
    warn("");
    if (batch.length > 5) return warn("Choose up to five PDFs at a time.");
    const controller = new AbortController();
    work.current = controller;
    loading(true);
    try {
      const { readPDF } = await import("./pdfReader");
      const docs = [...report.docs];
      for (const file of batch) {
        const d = await readPDF(file, controller.signal);
        if (docs.some((other) => other.kind === d.kind)) {
          warn(
            "Already added " +
              fileLabel[d.kind] +
              ". Remove the earlier copy first.",
          );
          return;
        }
        docs.push(d);
      }
      if (!controller.signal.aborted) set({ ...empty, docs });
    } catch {
      if (!controller.signal.aborted)
        warn(
          "No new files added. Try one supported PDF with selectable text, up to 5 MB and 12 pages.",
        );
    } finally {
      if (!controller.signal.aborted) loading(false);
    }
  }
  const { docs, ready, confirmed } = report;
  const result = docs.length ? compare(report) : null;
  const candidates =
    result && !ready ? confirmable(compare({ ...report, confirmed: [] })) : [];
  return (
    <div className="stack">
      <Panel cls="studentSources">
        <div className="between">
          <div>
            <h2>
              {ready
                ? "Your comparison"
                : docs.length
                  ? "Check your records"
                  : "Compare your records"}
            </h2>
            <p>
              {ready
                ? "Planning estimate · " +
                  docs.length +
                  (docs.length === 1 ? " file" : " files") +
                  " · This tab only"
                : docs.length
                  ? "Check the courses and awards we found before comparing."
                  : "Choose PDFs for a private estimate. Files stay in this tab and won’t be uploaded."}
            </p>
          </div>
          <div className="buttons">
            <input
              hidden
              type="file"
              accept=".pdf,application/pdf"
              multiple
              ref={files}
              aria-label="Choose academic PDFs"
              onChange={(e) => {
                const selected = Array.from(e.target.files ?? []);
                e.target.value = "";
                void select(selected);
              }}
            />
            {docs.length > 0 && (
              <Button
                disabled={busy}
                variant="secondary"
                size="sm"
                onClick={() => {
                  warn("");
                  set(empty);
                }}
              >
                Clear
              </Button>
            )}
            {ready ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => set({ ...report, ready: false })}
              >
                Review files
              </Button>
            ) : (
              <Button
                disabled={busy}
                leading={<Icon name="FileBulk" size={16} />}
                onClick={() => files.current?.click()}
              >
                {busy ? "Reading…" : docs.length ? "Add files" : "Choose PDFs"}
              </Button>
            )}
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {!ready && (
          <>
            {!docs.length && (
              <small>
                Supported files include LBCC, LACCD and UCLA transcripts, an
                LACCD schedule and an ATI TEAS 7 report.
              </small>
            )}
            {docs.map((d) => (
              <div key={d.kind} className="fileRow">
                <div className="between">
                  <b>{fileLabel[d.kind]}</b>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    size="sm"
                    aria-label={"Remove " + fileLabel[d.kind]}
                    onClick={() => {
                      warn("");
                      set({ ...empty, docs: docs.filter((x) => x !== d) });
                    }}
                  >
                    Remove
                  </Button>
                </div>
                {d.courses.map((a, i) => (
                  <small key={i}>
                    {a.campus} · {a.code} · {a.term} · {a.grade || "No grade"} ·{" "}
                    {a.units} units
                  </small>
                ))}
                {d.total && (
                  <small>
                    Transcript GPA ·{" "}
                    {(d.total.points / d.total.units).toFixed(2)}
                  </small>
                )}
                {d.awards?.map((a, i) => (
                  <small key={i}>
                    {a.title} · {a.date} · p. {a.page}
                  </small>
                ))}
                {d.checkAwardPage && (
                  <small>
                    Check the award on page {d.checkAwardPage}. We couldn’t
                    verify its details.
                  </small>
                )}
                {d.exams?.map((a, i) => (
                  <small key={i}>
                    {a.score}% · {a.date}
                  </small>
                ))}
              </div>
            ))}
            {candidates.map((m) => (
              <Checkbox
                key={m.row.key}
                checked={confirmed.includes(m.row.key)}
                onCheckedChange={(yes) =>
                  set({
                    ...report,
                    confirmed: yes
                      ? [...confirmed, m.row.key]
                      : confirmed.filter((k) => k !== m.row.key),
                  })
                }
                label={
                  "LBCC confirmed " +
                  m.attempt!.campus +
                  " " +
                  m.attempt!.code +
                  " for " +
                  m.row.title +
                  " for me"
                }
              />
            ))}
            {!!docs.length && (
              <div className="between">
                <small>
                  Only listed results count. Remove incorrect files.
                </small>
                <Button
                  disabled={busy}
                  onClick={() => {
                    warn("");
                    set({ ...report, ready: true });
                  }}
                >
                  Compare records
                </Button>
              </div>
            )}
          </>
        )}
      </Panel>
      {result && ready && <RecordComparison result={result} />}
    </div>
  );
}
function StudentGuide() {
  const [report, set] = useState(empty);
  useEffect(() => {
    // Don't restore a prior student's record from the browser's back/forward cache.
    const clear = () => set(empty);
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, []);
  return (
    <ProgramPage
      path={path}
      actions={<Badge tone="neutral">Independent guide</Badge>}
      comparison={<StudentComparison report={report} set={set} />}
    />
  );
}
createRoot(document.getElementById("root")!).render(<StudentGuide />);
