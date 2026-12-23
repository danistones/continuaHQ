import { useRef, useState } from "react";
import { useAction, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { maxBytes, cleanText } from "../../convex/setup";
import type { Draft } from "../../convex/setup";
import { evidence, selectedPlans, type Request } from "../../convex/intake";
import { unreadable } from "./interpret";
import { ReadingCheck, hasCertificate } from "./RecordDetails";
import { Button, Input, Tile, Checkbox, Badge } from "../ui";

type Rows = FunctionReturnType<typeof api.onboarding.get>["documents"];
type Run = (action: () => Promise<void>) => void;

type Target = Rows[number]["target"];
function FileRow({
  row,
  run,
  added,
}: {
  row: { target: Target; file: Rows[number]["file"] };
  run: Run;
  added?: () => void;
}) {
  const upload = useAction(api.transcripts.upload);
  const [progress, setProgress] = useState("");
  const verify = useMutation(api.transcripts.confirm);
  const remove = useMutation(api.transcripts.remove);
  const input = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState(false);
  const { target, file } = row;
  const title =
    target.kind === "school"
      ? target.school
      : target.kind === "teas"
        ? "TEAS transcript"
        : target.label;
  const slot = { target, uploadedAt: file?.uploadedAt ?? null };
  return (
    <div className="setup-file">
      <Tile icon={file ? "FileTypePdfBulk" : "FileUpload"} />
      <div className="grow">
        <strong>{title}</strong>
        <small>
          {file
            ? file.name + " · " + Math.ceil(file.size / 1024) + " KB"
            : "No file added"}
        </small>
      </div>
      <input
        ref={input}
        hidden
        type="file"
        aria-label={"PDF for " + title}
        accept=".pdf,application/pdf"
        onChange={(e) => {
          const pdf = e.target.files?.[0];
          e.target.value = "";
          if (!pdf) return;
          run(async () => {
            if (pdf.size > maxBytes || !pdf.name.toLowerCase().endsWith(".pdf"))
              throw new RangeError("Choose a PDF up to 5 MB.");
            setProgress("Reading PDF…");
            try {
              const reading = await import("./readUpload")
                .then((m) => m.readUpload(pdf, target.kind, setProgress))
                .catch(() => unreadable);
              setProgress("Saving PDF…");
              await upload({
                reading,
                ...slot,
                name: pdf.name,
                bytes: await pdf.arrayBuffer(),
              });
              added?.();
            } finally {
              setProgress("");
            }
          });
        }}
      />
      <div className="flex flex-wrap gap-2">
        {confirm ? (
          <>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              onClick={() =>
                run(async () => {
                  await remove(slot);
                  setConfirm(false);
                })
              }
            >
              {file ? "Delete file" : "Remove school"}
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label={
                (file ? "Replace PDF for " : "Upload PDF for ") + title
              }
              onClick={() => input.current?.click()}
            >
              {file ? "Replace" : "Upload PDF"}
            </Button>
            {(file || target.kind === "school") && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={
                  "Remove " + (file ? "file for " : "school ") + title
                }
                onClick={() => setConfirm(true)}
              >
                Remove
              </Button>
            )}
          </>
        )}
      </div>
      {progress ? (
        <small className="basis-full" role="status">
          {progress}
        </small>
      ) : (
        file && (
          <ReadingCheck
            file={file}
            confirm={() =>
              run(async () => {
                await verify({ ...slot, accepted: !file.confirmedAt });
              })
            }
          />
        )
      )}
    </div>
  );
}

export function Documents({
  rows,
  run,
  data,
  change,
  requests,
}: {
  rows: Rows;
  run: Run;
  data: Draft;
  change: (d: Partial<Draft>) => void;
  requests: Request[];
}) {
  const [school, setSchool] = useState("");
  const [label, setLabel] = useState("");
  const add = useMutation(api.transcripts.addSchool);
  const plans = selectedPlans(data);
  const answers = data.responses ?? [];
  const needed = evidence(plans, answers, requests, hasCertificate(rows));
  const teas = rows.find((r) => r.target.kind === "teas");
  const others = rows.filter(
    (r) =>
      r.target.kind === "supplemental" &&
      ![...needed.assigned, ...needed.labels].includes(r.target.label),
  );
  function addSchool() {
    if (!school.trim()) return;
    run(async () => {
      await add({ school: cleanText(school) });
      setSchool("");
    });
  }
  function proof(label: string) {
    const row = rows.find(
      (r) => r.target.kind === "supplemental" && r.target.label === label,
    );
    return (
      <FileRow
        key={label}
        run={run}
        row={row ?? { target: { kind: "supplemental", label }, file: null }}
      />
    );
  }
  return (
    <>
      <p className="setup-hint">
        Add each college you attended. We’ll read your PDFs and ask you to check
        the results.
      </p>
      <section className="setup-part">
        <h2>College transcripts</h2>
        {rows.map(
          (r) =>
            r.target.kind === "school" && (
              <FileRow key={r.target.school} row={r} run={run} />
            ),
        )}
        <div className="mt-3 flex items-end gap-2 flex-wrap">
          <Input
            label="School attended"
            className="grow basis-44"
            value={school}
            maxLength={160}
            placeholder="Enter college name"
            onChange={(e) => setSchool(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSchool();
              }
            }}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={!school.trim()}
            onClick={addSchool}
          >
            Add school
          </Button>
        </div>
        {school.trim() && (
          <small>Choose Add school to save this college.</small>
        )}
        {needed.teas && (
          <FileRow
            row={teas ?? { target: { kind: "teas" }, file: null }}
            run={run}
          />
        )}
      </section>
      {!!needed.assigned.length && (
        <section className="setup-part">
          <h2>Requested by your counselor</h2>
          {needed.assigned.map(proof)}
        </section>
      )}
      {plans
        .filter((p) => p.method !== "unconfirmed")
        .map((p) => {
          const choices =
            answers.find((a) => a.program === p.id)?.choices ?? [];
          const toggle = (id: string, checked: boolean) =>
            change({
              responses: [
                ...answers.filter((a) => a.program !== p.id),
                {
                  program: p.id,
                  choices: checked
                    ? [...choices, id]
                    : choices.filter((c) => c !== id),
                },
              ],
            });
          return (
            <section className="setup-part" key={p.id}>
              <h2>
                {p.college} · {p.name}
              </h2>
              {p.questions.length > 0 ? (
                <>
                  <small>
                    Choose what applies. Only evidence counts toward an
                    estimate.
                  </small>
                  <div className="intake-groups">
                    {p.questions.map((g) => {
                      const count = g.options.filter((o) =>
                        choices.includes(o.id),
                      ).length;
                      return (
                        <details key={g.title}>
                          <summary>
                            {g.title}
                            {count > 0 && (
                              <Badge tone="accent">{count} selected</Badge>
                            )}
                          </summary>
                          <small>{g.note}</small>
                          <div className="intake-options">
                            {g.options.map((o) => (
                              <Checkbox
                                key={o.id}
                                label={
                                  o.label +
                                  (o.id.startsWith("course-") ? " · 2 pts" : "")
                                }
                                checked={choices.includes(o.id)}
                                onCheckedChange={(checked) =>
                                  toggle(o.id, checked)
                                }
                              />
                            ))}
                          </div>
                        </details>
                      );
                    })}
                  </div>
                </>
              ) : (
                <small>
                  {p.method === "gpa"
                    ? "Include all college transcripts and proof of high school completion."
                    : "Add the requested documents for this program."}
                </small>
              )}
            </section>
          );
        })}
      {plans.some((p) => p.method === "unconfirmed") && (
        <p className="setup-info">
          Some college requirements are still being reviewed. You can add their
          documents below.
        </p>
      )}
      {!!needed.labels.length && (
        <section className="setup-part">
          <h2>Supporting documents</h2>
          <small>
            Upload each document once, even if it supports several answers.
          </small>
          {needed.labels.map(proof)}
        </section>
      )}
      <details
        className="setup-part intake-more"
        open={others.length > 0 || (!!teas && !needed.teas) || undefined}
      >
        <summary>Other documents</summary>
        <small>
          Add a certificate, evidence already requested by a counselor or
          another record.
        </small>
        {!needed.teas && teas && <FileRow run={run} row={teas} />}
        {others.map(
          (r) =>
            r.target.kind === "supplemental" && (
              <FileRow key={r.target.label} row={r} run={run} />
            ),
        )}
        <Input
          className="mt-3"
          label="Document title"
          placeholder="e.g. Counselor verification letter"
          maxLength={160}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
        />
        {cleanText(label) && (
          <FileRow
            run={run}
            added={() => setLabel("")}
            row={{
              target: { kind: "supplemental", label: cleanText(label) },
              file: null,
            }}
          />
        )}
      </details>
      <small className="mt-4">
        Pilot · Use fictional PDFs up to 5 MB. Files save immediately. You can
        finish later from your profile.
      </small>
    </>
  );
}
