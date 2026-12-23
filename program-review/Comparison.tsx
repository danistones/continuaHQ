import { useState } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  EmptyState,
  Icon,
  Panel,
  Select,
} from "../src/ui";
import { dossier } from "./content";
import type { Path } from "./model.ts";
import {
  evaluate,
  campuses,
  fileLabel,
  type AcademicRecord,
  type FileKind,
} from "./record.ts";
import { example, expected, transferExample } from "./exampleRecord.ts";

import { catalog } from "./catalogData.ts";
import { genericNotes } from "./transfer.ts";
import { RecordComparison } from "./RecordComparison";
const choices = [
  {
    value: "sample",
    label: dossier.recordDocs ? "Supplied record" : "Example record",
  },
  ...(!dossier.recordDocs
    ? [{ value: "approved", label: "Approved transfer" }]
    : []),
  { value: "guest", label: "Signed out" },
  { value: "empty", label: "No documents" },
  { value: "pending", label: "Awaiting confirmation" },
];
const prompts = {
  guest: [
    "Sign in to compare your courses",
    "Sign in to see how your coursework and exam results compare with the program.",
    "Preview signed-in view",
    "empty",
  ],
  empty: [
    "Start with your transcripts",
    "Add a transcript for each college you attended and your TEAS report. Missing documents can change the comparison.",
    "Preview uploaded files",
    "pending",
  ],
  pending: [
    "Confirm your coursework",
    "Review the extracted grades, dates and labs before using them for a comparison. Unconfirmed records stay separate.",
    dossier.recordDocs
      ? "Return to supplied record"
      : "View example comparison",
    "sample",
  ],
} as const;
type SourcesProps = {
  excluded: FileKind[];
  exclude: (xs: FileKind[]) => void;
  omitted: boolean;
  setOmitted: (on: boolean) => void;
};
function Sources({
  excluded,
  exclude,
  omitted,
  setOmitted,
  record,
}: SourcesProps & { record: AcademicRecord }) {
  const [open, toggle] = useState(false);
  const included = record.docs.length - excluded.length;
  return (
    <Dialog
      open={open}
      onOpenChange={toggle}
      className="sourcePicker"
      title="Record sources"
      description="Turn a source off to see what happens when a file is missing. This changes the preview only."
      trigger={
        <Button
          size="sm"
          variant="secondary"
          leading={<Icon name="FileBulk" size={16} />}
        >
          Sources ({included})
        </Button>
      }
    >
      {record.expected.map((kind) => {
        const doc = record.docs.find((d) => d.kind === kind);
        return (
          <div className="docRow" key={kind}>
            <Checkbox
              label={fileLabel[kind]}
              disabled={!doc}
              checked={!!doc && !excluded.includes(kind)}
              onCheckedChange={(on) =>
                exclude(
                  on ? excluded.filter((k) => k !== kind) : [...excluded, kind],
                )
              }
            />
            <small>
              {!doc
                ? "No file provided"
                : kind === "teas"
                  ? "Scored attempts only. Practice exams are excluded."
                  : kind === "schedule"
                    ? "Enrollments without final grades."
                    : kind === "ucla"
                      ? "Graded quarter units only. Transfer credit is checked against original transcripts."
                      : kind === "lbcc"
                        ? "Posted courses and undergraduate credit totals."
                        : "District credit totals across " +
                          (campuses(doc).join(", ") || "campuses") +
                          ". Noncredit work is excluded."}
            </small>
          </div>
        );
      })}
      <div className="docRow extraCollege">
        <Checkbox
          label="Another college is missing"
          checked={omitted}
          onCheckedChange={setOmitted}
        />
        <small>
          Simulate a college listed in onboarding with no matching transcript.
          The cumulative GPA stays provisional.
        </small>
      </div>
      <div className="between">
        <Button
          variant="ghost"
          onClick={() => {
            exclude([]);
            setOmitted(false);
          }}
          disabled={!excluded.length && !omitted}
        >
          Restore all
        </Button>
        <Button onClick={() => toggle(false)}>Done</Button>
      </div>
    </Dialog>
  );
}
export function Comparison({
  path,
  view,
  setView,
  excluded,
  exclude,
  omitted,
  setOmitted,
}: SourcesProps & { path: Path; view: string; setView: (s: string) => void }) {
  const simulation =
    !dossier.recordDocs && view === "approved"
      ? transferExample(path.digest)
      : undefined;
  const record: AcademicRecord = dossier.recordDocs
    ? {
        docs: dossier.recordDocs,
        notes: dossier.caseNotes,
        expected: dossier.recordDocs.some((d) => d.kind === "ucla")
          ? [...expected, "ucla"]
          : expected,
      }
    : (simulation?.record ?? example);
  const prompt = prompts[view as keyof typeof prompts];
  const result = evaluate(
    path,
    omitted
      ? { ...record, attended: [...(record.attended ?? []), "Another college"] }
      : record,
    excluded,
    simulation?.rules ?? dossier.articulations,
    dossier.program.schoolCode === genericNotes.school &&
      dossier.program.programCode === genericNotes.program &&
      path.code === genericNotes.path
      ? catalog
      : undefined,
  );
  return (
    <div className="recordComparison">
      <div className="between recordHead">
        <div>
          <h2>Record comparison</h2>
          <small>
            {dossier.recordDocs
              ? "Private preview · Derived from the supplied PDFs"
              : simulation
                ? "Fictional transfer agreement"
                : "Fictional student · Preview only"}{" "}
            · {path.cohort}
          </small>
        </div>
        <div className="recordActions">
          {!prompt && (
            <Sources
              record={record}
              omitted={omitted}
              setOmitted={setOmitted}
              excluded={excluded}
              exclude={exclude}
            />
          )}
          <Select
            ariaLabel="Preview student state"
            options={choices}
            value={view}
            onValueChange={setView}
          />
        </div>
      </div>
      {prompt ? (
        <Panel>
          <EmptyState
            icon={view === "guest" ? "lock" : "FileTypePdfBulk"}
            title={prompt[0]}
            description={prompt[1]}
            action={
              <Button onClick={() => setView(prompt[3])}>{prompt[2]}</Button>
            }
          />
        </Panel>
      ) : !result.included ? (
        <Panel>
          <EmptyState
            icon="FileTypePdfBulk"
            title="No sources selected"
            description="Include a document to compare courses and calculate points."
            action={
              <Button
                onClick={() => {
                  exclude([]);
                  setOmitted(false);
                }}
              >
                Restore all sources
              </Button>
            }
          />
        </Panel>
      ) : (
        <RecordComparison result={result} />
      )}
    </div>
  );
}
