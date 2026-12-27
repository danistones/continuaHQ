import { applicationDates } from "./window";
import { createContext, useContext, useRef, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { maxBytes, cleanText } from "../../convex/setup";
import type { Draft } from "../../convex/setup";
import {
  selectedPlans,
  courseProof,
  schoolProof,
  type Response,
  type RequirementLink,
} from "../../convex/intake";
import { CollegeSearch } from "./SchoolPicker";
import { ConvexError } from "convex/values";
import {
  programChecks,
  hasCertificate,
  degreeShown,
  proofFor,
  proofStatus,
} from "../../convex/evidence";
import { StudentNotes } from "./RecordDetails";
import {
  Awards,
  ReadingCheck,
  SourceInfo,
  fileSource,
  holderStatus,
} from "./DocumentReading";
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
const FileGroup = createContext<Rows>([]);
function FileRow(props: Parameters<typeof SingleFile>[0]) {
  const rows = useContext(FileGroup);
  const [next, add] = useState("");
  const { target, file } = props.row;
  const extras = rows.filter(
    ({ target: t }) =>
      t.fileKey &&
      (target.kind === "school"
        ? t.kind === "school" && t.school === target.school
        : target.kind === "teas"
          ? t.kind === "teas"
          : t.kind === "supplemental" && t.label === target.label),
  );
  return (
    <div className="setup-files">
      <SingleFile {...props} />
      {extras.map((r) => (
        <SingleFile
          key={r.target.fileKey}
          run={props.run}
          row={r}
          requirement={"requirement" in r ? r.requirement : undefined}
        />
      ))}
      {file &&
        (next && !extras.some((r) => r.target.fileKey === next) ? (
          <>
            <SingleFile
              key={next}
              run={props.run}
              row={{ target: { ...target, fileKey: next }, file: null }}
              requirement={props.requirement}
              added={() => add("")}
            />
            <Button type="button" variant="secondary" onClick={() => add("")}>
              Cancel additional PDF
            </Button>
          </>
        ) : (
          extras.length < 7 && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => add(crypto.randomUUID())}
            >
              Add another PDF
            </Button>
          )
        ))}
    </div>
  );
}
export function SingleFile({
  uploadOnly = false,
  replaceAt,
  row,
  run,
  added,
  status,
  requirement,
}: {
  row: { target: Target; file: Rows[number]["file"] };
  uploadOnly?: boolean;
  replaceAt?: number;
  run: Run;
  requirement?: RequirementLink;
  added?: () => void;
  status?: "matched" | "wrong" | "review";
}) {
  const [error, setError] = useState("");
  const upload = useAction(api.transcripts.upload);
  const [progress, setProgress] = useState("");
  const cancelName = useMutation(api.transcripts.cancelName);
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
        ? "needed"
        : status === "review"
          ? "review"
          : "saved";
  const slot = { target, uploadedAt: file?.uploadedAt ?? replaceAt ?? null };
  const [pending, setPending] = useState<{
    pdf: File;
    holder: string;
    key: string;
  } | null>(null);
  function cancel() {
    if (!pending) return;
    const { key } = pending;
    setPending(null);
    run(async () => {
      await cancelName({ key });
    });
  }
  function submit(pdf: File, alternateKey?: string) {
    setPending(null);
    run(async () => {
      setError("");
      try {
        setProgress(
          alternateKey ? "Saving your file…" : "Reading and checking your PDF…",
        );
        const mismatch = await upload({
          alternateKey,
          requirement,
          ...slot,
          name: pdf.name,
          bytes: await pdf.arrayBuffer(),
        });
        if (mismatch) setPending({ pdf, ...mismatch });
        else added?.();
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
          <strong>
            {title}
            {target.fileKey ? " · Additional PDF" : ""}
          </strong>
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
          {file && (
            <SourceInfo
              label={"File details for " + title}
              text={fileSource(file)}
            />
          )}
        </div>
        {file && target.fileKey && <small>{file.name}</small>}
        {!file && <small>PDF · Up to 5 MB</small>}
      </div>
      <Dialog
        open={!!pending}
        onOpenChange={(open) => {
          if (!open) cancel();
        }}
        title="Is this your name?"
        description="This name doesn’t match any name on your profile. Only continue if this is your own document."
        footer={
          <>
            <Button type="button" variant="secondary" onClick={cancel}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="accent"
              onClick={() => pending && submit(pending.pdf, pending.key)}
            >
              Yes, this is my name
            </Button>
          </>
        }
      >
        <strong>{pending?.holder}</strong>
        <p className="mt-2 text-sm">
          This file will be flagged for review. To use this name across
          documents, add it under Other names used in Personal information.
        </p>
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
          submit(pdf);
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
              variant={file ? "secondary" : "accent"}
              aria-label={
                (file ? "Replace PDF for " : "Upload PDF for ") + title
              }
              onClick={() => input.current?.click()}
            >
              {file ? "Replace" : "Upload PDF"}
            </Button>
            {!uploadOnly && (file || target.kind === "school") && (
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
          <span className="reading-progress">
            <Icon name="Loader" size={18} />
            {progress}
          </span>
        </small>
      ) : (
        file && <ReadingCheck file={file} title={title} />
      )}
      {file?.reading?.holder && file.nameMatch !== "legal" && (
        <small
          className="finding"
          data-state={file.nameMatch === "different" ? "review" : "found"}
        >
          <Icon
            name={
              file.nameMatch === "different"
                ? "AlertTriangleBulk"
                : "CircleCheckBulk"
            }
            size={16}
          />
          {holderStatus(file)}
        </small>
      )}
      {file?.reading?.completion && (
        <small>
          Certificate of completion
          {file.reading.completion.provider
            ? " · " + file.reading.completion.provider
            : ""}{" "}
        </small>
      )}
      {file?.reading?.clues.map(
        (c) =>
          c.hours !== undefined && (
            <small key={c.page}>{c.hours} volunteer hours identified</small>
          ),
      )}
    </div>
  );
}

function focusTranscripts(event?: React.MouseEvent<HTMLAnchorElement>) {
  event?.preventDefault();
  document.querySelector<HTMLInputElement>("#transcripts input")?.focus();
}
type Source = NonNullable<Response["sources"]>[number];
function Directory({
  rows,
  run,
  legacy,
  onAdded,
}: {
  onAdded?: () => void;
  rows: (Rows[number] & { collegeId?: string })[];
  run: Run;
  legacy?: string;
}) {
  const [query, setQuery] = useState("");
  const add = useMutation(api.transcripts.addSchool);
  const items = useQuery(api.collegeDirectory.search, { text: query });
  const chosen = rows.flatMap((r) =>
    !r.target.fileKey &&
    r.target.kind === "school" &&
    r.target.school !== legacy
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
            onAdded?.();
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
  const saveCoverage = useMutation(api.transcripts.setCoverage);
  const award = useMutation(api.transcripts.setAwardExpected);
  const [adding, setAdding] = useState(false);
  const rows: (Rows[number] & {
    collegeId?: string;
    awardExpected?: boolean;
    requirement?: RequirementLink;
  })[] = profile.documents;
  const [label, setLabel] = useState("");
  const [related, setRelated] = useState<RequirementLink>();
  const link = useMutation(api.transcripts.link);
  const plans = selectedPlans(data, profile.programRules);
  const answers = data.responses ?? [];
  const checks = programChecks(
    data,
    rows,
    profile.programRules,
    profile.evidenceByProgram,
  );
  const schools = rows.filter(
    (r) => !r.target.fileKey && r.target.kind === "school",
  );
  const outstanding = schools.filter((r) => r.file?.checkedKind !== "school");
  const hasTranscript = schools.length > outstanding.length;
  const covered = !!(
    profile.coverage &&
    hasTranscript &&
    (profile.coverage === "partial") === !!outstanding.length
  );
  function answer(answer: "complete" | "partial") {
    run(async () => {
      await saveCoverage({ answer });
      setAdding(false);
    });
  }
  const colleges = schools.flatMap((r) =>
    r.target.kind === "school" && r.collegeId
      ? [{ value: r.collegeId, label: r.target.school }]
      : [],
  );
  const teas = rows.find((r) => !r.target.fileKey && r.target.kind === "teas");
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
    const status = row?.file
      ? row.file.reading?.completion
        ? checks.some(
            (c) =>
              c.key.startsWith("course-") &&
              c.status === "found" &&
              c.document === row.file?.name &&
              c.uploadedAt === row.file?.uploadedAt,
          )
          ? "matched"
          : "review"
        : proofStatus(plans, row, label)
      : undefined;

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
  const baseProofs = [...required].filter((l) => l !== schoolProof).map(proof);
  const teasReady =
    covered &&
    (!plans.some((p) => p.teas) || teas?.file?.checkedKind === "teas");
  const schoolRow = proofFor(plans, rows, schoolProof);
  const schoolRequired = required.has(schoolProof);
  const schoolReady =
    teasReady &&
    (!schoolRequired ||
      (!!schoolRow?.file &&
        proofStatus(plans, schoolRow, schoolProof) === "matched"));
  const schoolFile = schoolRequired || schoolRow ? proof(schoolProof) : null;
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
        const result = checks.find((c) => c.key === id && c.program === p.id);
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
                    {proof(courseProof(id, option.label))}
                    {result?.status !== "found" && (
                      <small>External coursework needs program approval.</small>
                    )}
                  </>
                )}
              </>
            ) : onRecord ? (
              <small>Healthcare certification found on your transcript.</small>
            ) : option.proof ? (
              proof(option.proof)
            ) : id === "degree" ? null : (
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
                    ? result.detail
                      ? "Found · " + result.detail
                      : "Evidence found"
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
                            : "Saved for school review"}
                  {result.document && (
                    <SourceInfo
                      label="Evidence source"
                      text={
                        result.document +
                        (result.page ? " · Page " + result.page : "")
                      }
                    />
                  )}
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
                  {g.options.some((o) => o.id === "degree") &&
                    schools.some(
                      (r) => r.file?.reading?.record?.awards?.length,
                    ) && (
                      <div className="all-awards">
                        <strong>Posted awards</strong>
                        {schools.map((r) =>
                          r.target.kind === "school" &&
                          r.file?.reading?.record?.awards?.length ? (
                            <Awards
                              key={r.target.school}
                              school={r.target.school}
                              reading={r.file.reading}
                            />
                          ) : null,
                        )}
                      </div>
                    )}
                  <div className="intake-options">
                    {g.options.map((o) => (
                      <div key={o.id}>
                        <Checkbox
                          label={
                            o.label +
                            (o.points === undefined
                              ? ""
                              : " · " +
                                o.points +
                                (o.points === 1 ? " pt" : " pts"))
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
  const duplicate =
    displayed.has(title) ||
    rows.some(
      (r) =>
        r.target.kind === "supplemental" &&
        r.target.label.toLowerCase() === title.toLowerCase(),
    );
  const others = rows.filter(
    (r) =>
      !r.target.fileKey &&
      r.target.kind === "supplemental" &&
      (!displayed.has(r.target.label) ||
        proofFor(plans, rows, r.target.label) !== r),
  );
  const locked = (title: string) => (
    <section className="setup-part locked-step" aria-disabled="true">
      <h2>
        <Icon name="LockBulk" size={17} />
        {title}
      </h2>
    </section>
  );
  return (
    <FileGroup.Provider value={rows}>
      <StudentNotes profile={{ ...profile, checks }} />
      {profile.programRules
        ?.filter((r) => data.pathways.includes(r.id))
        .map((r) => (
          <details className="setup-part" key={r.id}>
            <summary>
              {plans.find((p) => p.id === r.id)?.name} · Application
              requirements ·{" "}
              {r.revision ? "Revision " + r.revision : "Program reference"}
            </summary>
            {r.window && (
              <p className="setup-hint">{applicationDates(r.window)}</p>
            )}
            {r.requirements
              .filter((a) => a.due === "application")
              .map((a) => (
                <p className="setup-hint" key={a.title}>
                  <strong>
                    {a.title}
                    {a.minimum != null ? " ≥ " + a.minimum : ""}
                    {a.conditional ? " · If applicable" : ""}
                  </strong>{" "}
                  {[
                    a.courses,
                    a.grade ? "Minimum grade " + a.grade : "",
                    a.years ? a.years + " years" : "",
                    a.inPersonLab ? "In-person lab" : "",
                    a.evidence,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ))}
          </details>
        ))}
      <p className="setup-hint">
        Use fictional PDFs for this pilot. Reducto checks each upload
        automatically. Up to 5 MB and 40 pages per PDF.
      </p>
      <section className="setup-part" id="transcripts">
        <h2>
          College transcripts{" "}
          {covered && (
            <Badge tone={outstanding.length ? "warning" : "positive"}>
              {outstanding.length ? "More expected" : "Complete"}
            </Badge>
          )}
        </h2>
        <small>
          Include every college you attended, even if you’re applying elsewhere.
        </small>
        <Directory rows={rows} run={run} onAdded={() => setAdding(false)} />
        {schools.map(
          (r) =>
            r.target.kind === "school" && (
              <div key={r.target.school} className="college-upload">
                {r.collegeId && (
                  <div className="award-claim">
                    <Checkbox
                      label={
                        "I expect a degree or certificate on my " +
                        r.target.school +
                        " transcript"
                      }
                      checked={!!r.awardExpected}
                      onCheckedChange={(expected) =>
                        run(async () => {
                          await award({
                            target: r.target,
                            uploadedAt: r.file?.uploadedAt ?? null,
                            expected,
                          });
                        })
                      }
                    />
                  </div>
                )}
                <FileRow row={r} run={run} />
                {r.file?.reading &&
                  !!r.awardExpected &&
                  !r.file.reading.record?.awards?.length && (
                    <small
                      role="status"
                      className="finding"
                      data-state="review"
                    >
                      <Icon name="AlertTriangleBulk" size={16} />
                      Transcript saved. We couldn’t identify the award you
                      expected. Check More information.
                    </small>
                  )}
                {!r.collegeId && (
                  <Directory rows={rows} run={run} legacy={r.target.school} />
                )}
              </div>
            ),
        )}
        {hasTranscript && (
          <div className="coverage-prompt" data-evidence="coverage">
            {covered ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {outstanding.length
                    ? "Still needed · " +
                      outstanding
                        .map((r) =>
                          r.target.kind === "school" ? r.target.school : "",
                        )
                        .join(", ")
                    : "All colleges included"}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => focusTranscripts()}
                >
                  Add another college
                </Button>
              </div>
            ) : (
              <>
                <strong>
                  Have you uploaded transcripts from every college you attended?
                </strong>
                {!outstanding.length && !adding ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      onClick={() => answer("complete")}
                    >
                      Yes, all included
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setAdding(true);
                        focusTranscripts();
                      }}
                    >
                      No, add missing colleges
                    </Button>
                  </div>
                ) : (
                  <>
                    <small>
                      Use the search above to list each missing college. You can
                      upload its transcript later.
                    </small>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {!!outstanding.length && (
                        <Button
                          type="button"
                          size="sm"
                          variant="accent"
                          disabled={!!schools.find((r) => !r.collegeId)}
                          onClick={() => answer("partial")}
                        >
                          Continue with {outstanding.length} outstanding
                        </Button>
                      )}
                      {adding && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setAdding(false)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </section>
      {covered ? (
        <section className="setup-part reveal-doc">
          <h2>
            TEAS exam{" "}
            {teas?.file?.checkedKind === "teas" && (
              <Badge tone="positive">Received</Badge>
            )}
          </h2>
          {!plans.some((p) => p.teas) && (
            <small>Optional for your pathways</small>
          )}
          <FileRow
            row={teas ?? { target: { kind: "teas" }, file: null }}
            run={run}
          />
        </section>
      ) : (
        locked("TEAS exam")
      )}
      {(schoolRequired || plans.some((p) => p.degreeWaiver) || schoolRow) &&
        (teasReady ? (
          <section className="setup-part reveal-doc">
            <h2>
              High school completion{" "}
              {!schoolRequired && <Badge tone="positive">Optional</Badge>}
            </h2>
            <small>
              {!schoolRequired
                ? "Your posted college degree covers this requirement."
                : alwaysRequiresSchoolProof.length
                  ? "Required for " +
                    alwaysRequiresSchoolProof.map((p) => p.name).join(", ") +
                    "."
                  : "Upload a high school transcript, diploma or GED unless a transcript shows an associate degree or higher."}
            </small>
            {schoolFile ?? (
              <details className="mt-2">
                <summary>Add optional proof</summary>
                {proof(schoolProof)}
              </details>
            )}
          </section>
        ) : (
          locked("High school completion")
        ))}
      {!schoolReady ? (
        <>
          {locked("Supplemental documents")}
          {locked("Other documents")}
        </>
      ) : (
        <div className="reveal-doc">
          {!!baseProofs.length && (
            <section className="setup-part">
              <h2>Program documents</h2>
              {baseProofs}
            </section>
          )}
          {plans.some((p) => p.method === "unconfirmed") && (
            <small>Some program requirements are still under review.</small>
          )}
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
              Attach additional evidence to a requirement or save it as a
              general document.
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
                <small>
                  Use the existing upload or choose a distinct title.
                </small>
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
        </div>
      )}
    </FileGroup.Provider>
  );
}
