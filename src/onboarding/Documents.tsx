import { useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { maxBytes, cleanText } from "../../convex/setup";
import type { Draft } from "../../convex/setup";
import {
  selectedPlans,
  courseProof,
  schoolProof,
  scheduleLabel,
  type Response,
  type RequirementLink,
} from "../../convex/intake";
import { CollegeSearch } from "./SchoolPicker";
import { ConvexError } from "convex/values";
import {
  hasCertificate,
  degreeShown,
  proofFor,
  proofStatus,
} from "../../convex/evidence";
import { ReadingCheck } from "./RecordDetails";
import {
  Dialog,
  Icon,
  Button,
  Input,
  Tile,
  Checkbox,
  Badge,
  Select,
} from "../ui";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
type Rows = Profile["documents"];
type Run = (action: () => Promise<void>) => void;

export function focusEvidence(target: string) {
  const box =
    target === "transcripts"
      ? document.getElementById("transcripts")
      : Array.from(
          document.querySelectorAll<HTMLElement>("[data-evidence]"),
        ).find((el) => el.dataset.evidence === target);
  if (!box) return;
  for (let el: HTMLElement | null = box; el; el = el.parentElement)
    if (el instanceof HTMLDetailsElement) el.open = true;
  const action = box.querySelector<HTMLElement>(
    'button:not([disabled]),input:not([hidden]),[role="combobox"]',
  );
  action?.focus({ preventScroll: true });
  box.scrollIntoView({ block: "center" });
}

type Target = Rows[number]["target"];
function FileRow({
  row,
  run,
  added,
  status,
  requirement,
}: {
  row: { target: Target; file: Rows[number]["file"] };
  run: Run;
  requirement?: RequirementLink;
  added?: () => void;
  status?: "matched" | "wrong" | "review";
}) {
  const [error, setError] = useState("");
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
        ? "ATI TEAS score report"
        : target.label;
  const anchor =
    target.kind === "school"
      ? "school:" + title
      : target.kind === "teas"
        ? "teas"
        : "proof:" + title;
  const state = progress
    ? "checking"
    : error || status === "wrong" || (file && !file.checkedKind)
      ? "issue"
      : !file
        ? target.kind === "supplemental" && title === scheduleLabel
          ? "optional"
          : "needed"
        : status === "review"
          ? "review"
          : "saved";
  const slot = { target, uploadedAt: file?.uploadedAt ?? null };
  const [pending, setPending] = useState<File | null>(null);
  function submit() {
    const pdf = pending;
    if (!pdf) return;
    setPending(null);
    run(async () => {
      setError("");
      try {
        setProgress("Reading with Reducto…");
        await upload({
          consent: "reducto-v1",
          requirement,
          ...slot,
          name: pdf.name,
          bytes: await pdf.arrayBuffer(),
        });
        added?.();
      } catch (e) {
        setError(
          e instanceof ConvexError && typeof e.data === "string"
            ? e.data
            : "Couldn’t save this PDF. Check your connection and retry.",
        );
      } finally {
        setProgress("");
      }
    });
  }
  return (
    <div className="setup-file" data-state={state} data-evidence={anchor}>
      <Tile icon={file ? "FileTypePdfBulk" : "FileUpload"} />
      <div className="grow">
        <div className="file-title">
          <strong>{title}</strong>
          {state === "saved" && (
            <Badge tone="positive">
              <Icon name="CircleCheckBulk" size={14} />{" "}
              {file?.reading?.record?.kind === "schedule"
                ? file.reading.record.courses.length + " in progress"
                : status === "matched"
                  ? "File matched"
                  : "Uploaded"}
            </Badge>
          )}
          {state === "review" && <Badge tone="warning">For review</Badge>}
          {state === "issue" && <Badge tone="negative">Check file</Badge>}
        </div>
        <small>
          {file
            ? file.name + " · " + Math.ceil(file.size / 1024) + " KB"
            : "PDF · Up to 5 MB"}
        </small>
      </div>
      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title="Send this PDF to Reducto?"
        description="Reducto will read the entire PDF, including personal details. It may keep a copy even if the check fails or you delete the file here. Continua can’t delete that copy through Reducto’s API."
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPending(null)}
            >
              Cancel
            </Button>
            <Button type="button" variant="accent" onClick={submit}>
              Allow and upload
            </Button>
          </>
        }
      >
        <div className="text-sm [overflow-wrap:anywhere]">{pending?.name}</div>
      </Dialog>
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
          if (
            !pdf.size ||
            pdf.size > maxBytes ||
            !pdf.name.toLowerCase().endsWith(".pdf")
          ) {
            setError("Choose a PDF up to 5 MB.");
            return;
          }
          setPending(pdf);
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
              variant={file || state === "optional" ? "secondary" : "accent"}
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
      {file && status === "wrong" && (
        <small className="setup-error" role="status">
          This PDF doesn’t match the requirement. Check the file or its link.
        </small>
      )}
      {file && status === "review" && (
        <small role="status">
          {requirement
            ? "Eligibility needs a manual check."
            : "Saved without an automatic eligibility decision."}
        </small>
      )}
      {error && (
        <small className="setup-error basis-full" role="alert">
          {error}
        </small>
      )}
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

function focusTranscripts(event: React.MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  document.querySelector<HTMLInputElement>("#transcripts input")?.focus();
}
type Source = NonNullable<Response["sources"]>[number];
function Directory({
  rows,
  run,
  legacy,
}: {
  rows: (Rows[number] & { collegeId?: string })[];
  run: Run;
  legacy?: string;
}) {
  const [query, setQuery] = useState("");
  const add = useMutation(api.transcripts.addSchool);
  const items = useQuery(api.collegeDirectory.search, { text: query });
  const chosen = rows.flatMap((r) =>
    r.target.kind === "school" && r.target.school !== legacy
      ? [{ id: r.collegeId ?? "", name: r.target.school }]
      : [],
  );
  return (
    <div className="mt-3">
      <CollegeSearch
        remote
        label={legacy ? "Match " + legacy : "Search colleges attended"}
        items={items}
        chosen={chosen}
        query={query}
        setQuery={setQuery}
        onSelect={(s) =>
          run(async () => {
            await add({ collegeId: s.id, legacySchool: legacy });
          })
        }
      />
    </div>
  );
}
function RequirementField({
  profile,
  link,
  onChange,
  label,
}: {
  profile: Profile;
  link?: RequirementLink;
  onChange: (l?: RequirementLink) => void;
  label: string;
}) {
  const entries = profile.requirements;
  const selected = entries.findIndex(
    (r) => r.program === link?.program && r.key === link.key,
  );
  return (
    <div className="source-select">
      <small>Related requirement</small>
      <Select
        ariaLabel={"Related requirement for " + label}
        className="source-control"
        options={[
          {
            value: "-1",
            label:
              link && selected === -1
                ? "Previous requirement"
                : "General document",
          },
          ...entries.map((r, i) => ({
            value: String(i),
            label: r.plan + " · " + r.title,
          })),
        ]}
        value={String(selected)}
        onValueChange={(v) => {
          const r = entries[Number(v)];
          onChange(r ? { program: r.program, key: r.key } : undefined);
        }}
      />
    </div>
  );
}
export function Documents({
  profile,
  run,
  data,
  change,
}: {
  profile: Profile;
  run: Run;
  data: Draft;
  change: (d: Partial<Draft>) => void;
}) {
  const { requests } = profile;
  const rows: (Rows[number] & {
    collegeId?: string;
    requirement?: RequirementLink;
  })[] = profile.documents;
  const [label, setLabel] = useState("");
  const [related, setRelated] = useState<RequirementLink>();
  const link = useMutation(api.transcripts.link);
  const plans = selectedPlans(data);
  const answers = data.responses ?? [];
  const colleges = rows.flatMap((r) =>
    r.target.kind === "school" && r.collegeId
      ? [{ value: r.collegeId, label: r.target.school }]
      : [],
  );
  const teas = rows.find((r) => r.target.kind === "teas");
  const degree = degreeShown(rows),
    certificate = hasCertificate(rows);
  const displayed = new Set<string>();
  function proof(label: string) {
    const shared = displayed.has(label);
    displayed.add(label);
    const row = proofFor(plans, rows, label);
    const linked =
      row?.target.kind === "supplemental" && row.target.label !== label
        ? row.target.label
        : undefined;
    const status = row?.file ? proofStatus(plans, row, label) : undefined;

    if (shared || linked)
      return (
        <button
          key={label}
          type="button"
          className="shared-proof"
          data-state={status === "matched" ? "saved" : "needed"}
          onClick={() => focusEvidence("proof:" + (linked ?? label))}
        >
          <Icon
            name={status === "matched" ? "CircleCheckBulk" : "FileUpload"}
            size={18}
          />
          <span>
            {row?.file
              ? status === "matched"
                ? "Already attached"
                : "Check shared file"
              : "Upload once for both selections"}{" "}
            · {linked ?? label}
          </span>
          <Icon name="chevron-right" size={18} />
        </button>
      );
    return (
      <FileRow
        key={label}
        run={run}
        status={status}
        requirement={row?.requirement}
        row={row ?? { target: { kind: "supplemental", label }, file: null }}
      />
    );
  }
  const required = new Set(
    plans.flatMap((p) =>
      p.required.filter(
        (l) => !(l === schoolProof && p.degreeWaiver && degree),
      ),
    ),
  );
  const alwaysRequiresSchoolProof = plans.filter(
    (p) => p.required.includes(schoolProof) && !p.degreeWaiver,
  );
  const assigned = [...new Set(requests.map((r) => r.label))].filter(
    (l) => !required.has(l),
  );
  const baseProofs = [...required].map(proof);
  const requestsUI = assigned.map(proof);
  const shown = plans
    .filter((p) => p.questions.length > 0)
    .map((p) => {
      const answer = answers.find((a) => a.program === p.id);
      const choices = answer?.choices ?? [];
      const sources = answer?.sources ?? [];
      function update(next: string[], refs: Source[]) {
        change({
          responses: [
            ...answers.filter((a) => a.program !== p.id),
            { program: p.id, choices: next, sources: refs },
          ],
        });
      }
      function selected(id: string) {
        const option = p.questions
          .flatMap((g) => g.options)
          .find((o) => o.id === id)!;
        const result = profile.checks.find(
          (c) => c.key === id && c.program === p.id,
        );
        const src = sources.find((s) => s.choice === id);
        const setSource = (s?: Source) =>
          update(choices, [
            ...sources.filter((s) => s.choice !== id),
            ...(s ? [s] : []),
          ]);
        const course = id.startsWith("course-");
        const onRecord = id === "certificate" && certificate;
        const transcript =
          src?.via === "college"
            ? colleges.find((c) => c.value === src.collegeId)
            : undefined;
        return (
          <div className="choice-evidence" data-evidence={p.id + ":" + id}>
            {course ? (
              <>
                <div className="source-select">
                  <small>Where did you take this course?</small>
                  <Select
                    ariaLabel={"Source for " + option.label}
                    className="source-control"
                    value={src?.via ?? ""}
                    options={[
                      { value: "", label: "Choose a source" },
                      { value: "college", label: "College transcript" },
                      { value: "external", label: "External provider" },
                    ]}
                    onValueChange={(v) =>
                      setSource(
                        v === "college"
                          ? { choice: id, via: "college" }
                          : v === "external"
                            ? { choice: id, via: "external" }
                            : undefined,
                      )
                    }
                  />
                </div>
                {src?.via === "college" && (
                  <div className="source-select">
                    <small>Which transcript should we check?</small>
                    {colleges.length ? (
                      <Select
                        ariaLabel={"Transcript for " + option.label}
                        className="source-control"
                        value={transcript?.value ?? ""}
                        options={[
                          { value: "", label: "Choose a transcript" },
                          ...colleges,
                        ]}
                        onValueChange={(v) =>
                          setSource({
                            choice: id,
                            via: "college",
                            collegeId: v || undefined,
                          })
                        }
                      />
                    ) : (
                      <a href="#transcripts" onClick={focusTranscripts}>
                        Add your college first
                      </a>
                    )}
                    {transcript &&
                      !rows.some(
                        (r) =>
                          r.collegeId === transcript.value &&
                          r.file?.checkedKind === "school",
                      ) && (
                        <button
                          type="button"
                          className="shared-proof"
                          onClick={() =>
                            focusEvidence("school:" + transcript.label)
                          }
                        >
                          <Icon name="FileUpload" size={16} />
                          Go to transcript upload
                        </button>
                      )}
                  </div>
                )}
                {src?.via === "external" && (
                  <>
                    {proof(courseProof(id))}
                    <small>
                      The program must confirm whether this certificate earns
                      credit.
                    </small>
                  </>
                )}
              </>
            ) : onRecord ? (
              <small>Credential found on your confirmed transcript.</small>
            ) : option.proof ? (
              proof(option.proof)
            ) : id === "degree" ? (
              <small>
                We’ll check the awards on your{" "}
                <a href="#transcripts" onClick={focusTranscripts}>
                  college transcripts
                </a>
                .
              </small>
            ) : (
              <small>The program checks your home ZIP code.</small>
            )}
            {result &&
              result.status !== "missing" &&
              !onRecord &&
              id !== "location" && (
                <small
                  className="finding"
                  data-state={result.status}
                  role="status"
                >
                  <Icon
                    name={
                      result.status === "found"
                        ? "CircleCheckBulk"
                        : "AlertTriangleBulk"
                    }
                    size={16}
                  />
                  {result.status === "found"
                    ? "Found · " +
                      (result.detail ?? result.document) +
                      " · p. " +
                      result.page
                    : result.status === "award_other"
                      ? "Award found · " +
                        result.detail +
                        ". This program requires a healthcare credential."
                      : result.status === "award_review"
                        ? "Award found · " +
                          result.detail +
                          ". Eligibility needs review."
                        : result.status === "pending_grade"
                          ? "Course matched · Waiting for a final grade"
                          : result.status === "not_found"
                            ? id === "degree" || id === "certificate"
                              ? "No posted " +
                                (id === "degree" ? "degree" : "certificate") +
                                " identified. Check the awards section on your transcripts."
                              : "Not found in the linked document"
                            : "Needs review"}
                </small>
              )}
          </div>
        );
      }
      return (
        <section className="setup-part" key={p.id}>
          <h2>
            {p.college} · {p.name}
          </h2>
          <small>
            Select what applies. Add the evidence below each selection.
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
                    {count > 0 && <Badge tone="accent">{count} selected</Badge>}
                  </summary>
                  <small>{g.note}</small>
                  <div className="intake-options">
                    {g.options.map((o) => (
                      <div key={o.id}>
                        <Checkbox
                          label={
                            o.label +
                            (o.id.startsWith("course-") ? " · 2 pts" : "")
                          }
                          checked={choices.includes(o.id)}
                          onCheckedChange={(checked) =>
                            update(
                              checked
                                ? [...choices, o.id]
                                : choices.filter((id) => id !== o.id),
                              sources.filter((s) => s.choice !== o.id),
                            )
                          }
                        />
                        {choices.includes(o.id) && selected(o.id)}
                      </div>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      );
    });
  const title = cleanText(label);
  const schedule = rows.find(
    (r) => r.target.kind === "supplemental" && r.target.label === scheduleLabel,
  );
  const duplicate =
    title.toLowerCase() === scheduleLabel.toLowerCase() ||
    displayed.has(title) ||
    rows.some(
      (r) =>
        r.target.kind === "supplemental" &&
        r.target.label.toLowerCase() === title.toLowerCase(),
    );
  const others = rows.filter(
    (r) =>
      r !== schedule &&
      r.target.kind === "supplemental" &&
      (!displayed.has(r.target.label) ||
        proofFor(plans, rows, r.target.label) !== r),
  );
  return (
    <>
      <p className="setup-hint">
        Use fictional PDFs for this pilot. Reducto reads each file with your
        permission. Up to 5 MB and 40 pages per PDF.
      </p>
      <section className="setup-part" id="transcripts">
        <h2>College transcripts</h2>
        <small>
          Select every college you attended, including those outside your
          application list.
        </small>
        <Directory rows={rows} run={run} />
        {rows.map(
          (r) =>
            r.target.kind === "school" && (
              <div key={r.target.school}>
                <FileRow row={r} run={run} />
                {!r.collegeId && (
                  <>
                    <small>
                      Select the matching college from the directory.
                    </small>
                    <Directory rows={rows} run={run} legacy={r.target.school} />
                  </>
                )}
              </div>
            ),
        )}
      </section>
      <section className="setup-part">
        <h2>
          Class schedule <Badge tone="neutral">Optional</Badge>
        </h2>
        <small>
          Upload a schedule for classes still in progress. They appear as
          planned until a transcript shows a final grade.
        </small>
        <FileRow
          row={
            schedule ?? {
              target: { kind: "supplemental", label: scheduleLabel },
              file: null,
            }
          }
          run={run}
        />
      </section>
      <section className="setup-part">
        <h2>Program documents</h2>
        {!plans.some((p) => p.teas) && (
          <small>TEAS is optional for this setup.</small>
        )}
        {
          <FileRow
            row={teas ?? { target: { kind: "teas" }, file: null }}
            run={run}
          />
        }
        {alwaysRequiresSchoolProof.length ? (
          <small className="completion-rule">
            Proof of high school completion is required for{" "}
            {alwaysRequiresSchoolProof.map((p) => p.name).join(", ")}.
          </small>
        ) : (
          plans.some((p) => p.degreeWaiver) && (
            <small className="completion-rule">
              {degree && !required.has(schoolProof)
                ? "Your confirmed college degree covers high school completion."
                : "Provide proof of high school completion unless a confirmed transcript shows an associate degree or higher."}
            </small>
          )
        )}
        {baseProofs}
        {plans.some((p) => p.method === "unconfirmed") && (
          <small>Some program requirements are still under review.</small>
        )}
      </section>
      {!!assigned.length && (
        <section className="setup-part">
          <h2>Requested by your counselor</h2>
          {requestsUI}
        </section>
      )}
      {shown}
      <details className="setup-part intake-more">
        <summary>
          Other documents{others.length ? " (" + others.length + ")" : ""}
        </summary>
        <small>
          Attach additional evidence to a requirement or save it as a general
          document.
        </small>
        {others.map(
          (r) =>
            r.target.kind === "supplemental" && (
              <div key={r.target.label} className="extra-proof">
                <FileRow
                  run={run}
                  row={r}
                  status={proofStatus(plans, r)}
                  requirement={r.requirement}
                />
                <RequirementField
                  profile={profile}
                  label={r.target.label}
                  link={r.requirement}
                  onChange={(requirement) =>
                    run(async () => {
                      await link({
                        target: r.target,
                        uploadedAt: r.file!.uploadedAt,
                        requirement,
                      });
                    })
                  }
                />
              </div>
            ),
        )}
        <Input
          className="mt-3"
          label="Document title"
          placeholder="e.g. Course equivalency approval"
          maxLength={160}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
        />
        <RequirementField
          profile={profile}
          link={related}
          label="new document"
          onChange={setRelated}
        />
        {title &&
          (duplicate ? (
            <small>Use the existing upload or choose a distinct title.</small>
          ) : (
            <FileRow
              run={run}
              key={title}
              added={() => {
                setLabel("");
                setRelated(undefined);
              }}
              requirement={related}
              row={{
                target: { kind: "supplemental", label: title },
                file: null,
              }}
            />
          ))}
      </details>
    </>
  );
}
