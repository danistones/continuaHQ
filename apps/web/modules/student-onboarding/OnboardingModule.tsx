"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "@ingot/icons";
import { FieldInput } from "@ingot/axon/FieldInput";
import { CardHeader } from "@ingot/axon/CardHeader";
import { KPICard } from "@ingot/axon/KPICard";
import { StepsPalette } from "@ingot/axon/StepsPalette";
import { Sidebar } from "@ingot/axon/Sidebar";
import { TopBar } from "@ingot/axon/TopBar";
import { ExceptionsTable } from "@ingot/axon/ExceptionsTable";
import { previewDocumentName } from "../../../../convex/lib/onboardingRules";
import type { OnboardingActions, OnboardingSnapshot, OnboardingViewState } from "./contract";

const STEP_LABELS: Record<string, string> = {
  privacy: "Privacy notice",
  programs: "Schools, tracks, and cycles",
  transcripts: "Transcripts",
  courses: "Courses",
  exams: "Exam scores",
  documents: "Document vault",
  discrepancies: "Discrepancies",
  consent: "Counselor sharing",
  review: "Review",
};

const OPTIONAL = new Set(["transcripts", "courses", "exams", "documents", "discrepancies", "consent"]);

function Button({
  children,
  onClick,
  type = "button",
  disabled,
  tone = "primary",
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  tone?: "primary" | "quiet";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={
        tone === "primary"
          ? "inline-flex h-11 items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink disabled:opacity-60"
          : "inline-flex h-11 items-center justify-center rounded-fu-md border border-fu-line-strong bg-fu-surface px-4 text-sm font-medium text-fu-ink disabled:opacity-60"
      }
    >
      {children}
    </button>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
      {label}
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
      />
    </label>
  );
}

function StatePanel({
  role,
  title,
  children,
  icon,
}: {
  role?: "status" | "alert";
  title: string;
  children: ReactNode;
  icon: "search" | "folder" | "check" | "lock" | "x" | "user" | "file";
}) {
  return (
    <section
      role={role ?? "status"}
      aria-live="polite"
      className="onboarding-motion rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-fu-accent">
          <Icon name={icon === "file" ? "folder" : icon} size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-medium text-fu-ink">{title}</h2>
          <div className="mt-2 text-sm leading-6 text-fu-body">{children}</div>
        </div>
      </div>
    </section>
  );
}

function contentTypeFor(file: File) {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  return "text/plain";
}

function cycleDates(opensOn: string | null, closesOn: string | null, timeZone: string) {
  if (!opensOn || !closesOn) return "Cycle dates are unknown.";
  return `Opens ${opensOn}, closes ${closesOn} (${timeZone}).`;
}

export function OnboardingModule({
  state = "ready",
  snapshot,
  message,
  actions,
}: {
  state?: OnboardingViewState;
  snapshot?: OnboardingSnapshot | null;
  message?: string;
  actions?: OnboardingActions;
}) {
  const [step, setStep] = useState(snapshot?.progress.currentStep ?? "privacy");
  const [privacy, setPrivacy] = useState(snapshot?.progress.privacyAcknowledged ?? false);
  const [selected, setSelected] = useState<string[]>([]);
  const [cycleByOffering, setCycleByOffering] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(state === "confirm");
  const [institutionName, setInstitutionName] = useState("Harbor College");
  const [courseCode, setCourseCode] = useState("");
  const [title, setTitle] = useState("");
  const [units, setUnits] = useState("4");
  const [grade, setGrade] = useState("");
  const [term, setTerm] = useState("");
  const [courseStatus, setCourseStatus] = useState("completed");
  const [attemptKind, setAttemptKind] = useState<"first" | "repeat" | "forgiven" | "withdrawal">("first");
  const [examName, setExamName] = useState("TEAS");
  const [examScore, setExamScore] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examStatus, setExamStatus] = useState<"taken" | "scheduled" | "unknown">("taken");
  const [officialKind, setOfficialKind] = useState<"unofficial" | "official">("unofficial");
  const [docInstitution, setDocInstitution] = useState("Harbor College");
  const [recipient, setRecipient] = useState("");
  const [consentInstitution, setConsentInstitution] = useState("Harbor College");
  const [purpose, setPurpose] = useState("");
  const [records, setRecords] = useState<string[]>(["courses"]);
  const [expires, setExpires] = useState("");
  const [consentIncomplete, setConsentIncomplete] = useState(state === "incomplete-consent");
  const [correctionGrade, setCorrectionGrade] = useState("");

  useEffect(() => {
    if (snapshot?.progress.currentStep) setStep(snapshot.progress.currentStep);
  }, [snapshot?.progress.currentStep]);

  const current = snapshot?.progress.currentStep ?? step;
  const activeStep = state === "ready" || state === "empty" || state === "skipped" ? step || current : current;

  const namePreview = useMemo(
    () =>
      previewDocumentName({
        displayName: snapshot?.displayName ?? "Avery Chen",
        institutionName: docInstitution,
        institutionSlug: docInstitution.toLowerCase().includes("cedar") ? "cedar-ridge" : "harbor-college",
        kind: "transcript",
        officialKind,
        version: 1,
      }),
    [docInstitution, officialKind, snapshot?.displayName],
  );

  if (state === "loading") {
    return (
      <Shell>
        <StatePanel title="Loading onboarding" icon="search">
          Reading your schools, courses, documents, and consent.
        </StatePanel>
      </Shell>
    );
  }
  if (state === "permission-denied") {
    return (
      <Shell>
        <StatePanel title="You cannot open this record" icon="lock" role="alert">
          A student can only open their own onboarding records.
        </StatePanel>
      </Shell>
    );
  }
  if (state === "error") {
    return (
      <Shell>
        <StatePanel title="Onboarding could not be loaded" icon="x" role="alert">
          {message ?? "Try again. Your saved records were not changed."}
        </StatePanel>
      </Shell>
    );
  }

  const data = snapshot;
  const emptyStart = state === "empty" || !data || (!data.progress.started && data.courses.length === 0 && data.documents.length === 0);

  async function go(next: string) {
    setStep(next);
    await actions?.setStep?.(next);
  }

  return (
    <Shell>
      <div className="flex flex-col gap-4">
        {emptyStart ? (
          <StatePanel title="Start onboarding" icon="folder">
            No schools, courses, transcripts, or consent are saved yet. You can skip optional steps and resume later.
            <div className="mt-4">
              <Button
                onClick={() => {
                  void actions?.start?.();
                  setStep("privacy");
                }}
              >
                Start onboarding
              </Button>
            </div>
          </StatePanel>
        ) : null}

        {state === "skipped" ? (
          <StatePanel title="Optional step skipped" icon="check">
            Transcript upload was skipped. You can return to it later. Progress stays saved.
          </StatePanel>
        ) : null}

        {state === "success" || data?.progress.finishedAt ? (
          <StatePanel title="Onboarding saved" icon="check">
            Your selections, confirmed courses, and consent receipts are stored on your account.
          </StatePanel>
        ) : null}

        {state === "parse-pending" || data?.documents.some((doc) => doc.parseStatus === "pending") ? (
          <StatePanel title="Transcript read is pending" icon="search">
            The simulated transcript reader is still reading this file. Documents stay in Continua.
          </StatePanel>
        ) : null}

        {state === "parse-failed" || data?.documents.some((doc) => doc.parseStatus === "failed") ? (
          <StatePanel title="Transcript could not be read" icon="x" role="alert">
            Enter the courses manually. The original file stays in your vault.
          </StatePanel>
        ) : null}

        {(state === "incomplete-consent" || consentIncomplete) && (
          <StatePanel title="Counselor consent is incomplete" icon="user" role="alert">
            Sharing needs a recipient, institution, purpose, records, and a future end date. Nothing was shared.
          </StatePanel>
        )}

        {notice ? (
          <StatePanel title="Check this step" icon="user">
            {notice}
          </StatePanel>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <nav aria-label="Onboarding progress" className="rounded-fu-lg border border-fu-line bg-fu-surface p-3 shadow-fu-card">
            <p className="px-2 text-sm font-medium text-fu-ink">Progress {data?.progress.percent ?? 0}%</p>
            <div
              className="mt-2 h-2 overflow-hidden rounded-fu-xs bg-fu-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={data?.progress.percent ?? 0}
              aria-label="Onboarding progress"
            >
              <div
                className="onboarding-motion h-full bg-fu-accent"
                style={{ width: `${data?.progress.percent ?? 0}%` }}
              />
            </div>
            <ol className="mt-3 flex flex-col gap-1">
              {(data?.progress.steps ?? []).map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    className={`flex w-full items-center justify-between rounded-fu-sm px-2 py-2 text-left text-sm ${
                      activeStep === item.key ? "bg-fu-accent-soft text-fu-ink" : "text-fu-body"
                    }`}
                    aria-current={activeStep === item.key ? "step" : undefined}
                    onClick={() => void go(item.key)}
                  >
                    <span>{STEP_LABELS[item.key] ?? item.key}</span>
                    <span className="text-xs text-fu-muted">{item.status}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="hidden overflow-x-auto md:block" aria-hidden="true">
              <CardHeader />
            </div>
            <div className="flex flex-wrap gap-3">
              <KPICard />
              <div className="min-w-0">
                <FieldInput label="Onboarding record" value={data?.displayName ?? "Student"} />
                <p className="mt-2 text-sm text-fu-body">
                  Documents stay in Continua. Transcript reading uses a simulated extractor and does not call a model.
                </p>
              </div>
            </div>

            {activeStep === "privacy" || state === "empty" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Privacy notice</h2>
                <p className="mt-2 text-sm leading-6 text-fu-body">
                  Continua stores the schools, courses, exams, and documents you add so you can prepare applications.
                  Counselor sharing is a separate consent. Uploaded documents stay in the app and are not sent to an
                  outside reader.
                </p>
                <label className="mt-4 flex items-start gap-2 text-sm text-fu-ink">
                  <input
                    type="checkbox"
                    checked={privacy}
                    onChange={(event) => setPrivacy(event.target.checked)}
                  />
                  I have read this privacy notice.
                </label>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      if (!privacy) {
                        setNotice("Acknowledge the privacy notice to continue.");
                        return;
                      }
                      setNotice(null);
                      void actions?.acknowledgePrivacy?.(true);
                      void go("programs");
                    }}
                  >
                    Save privacy notice
                  </Button>
                </div>
              </section>
            ) : null}

            {activeStep === "programs" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Schools, tracks, and cycles</h2>
                <p className="mt-2 text-sm text-fu-body">
                  Select more than one school. Each program keeps its own target cycle. Unknown dates stay unknown.
                </p>
                <ul className="mt-4 flex flex-col gap-3">
                  {(data?.offerings ?? []).map((offering) => {
                    const checked = selected.includes(offering.id);
                    const sameTrack = (data?.offerings ?? []).filter(
                      (row) =>
                        row.institutionSlug === offering.institutionSlug &&
                        row.programKey === offering.programKey &&
                        row.trackKey === offering.trackKey,
                    );
                    return (
                      <li key={offering.id} className="rounded-fu-md border border-fu-line p-3">
                        <label className="flex items-start gap-2 text-sm text-fu-ink">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => {
                              setSelected((currentIds) =>
                                event.target.checked
                                  ? [...currentIds, offering.id]
                                  : currentIds.filter((id) => id !== offering.id),
                              );
                              setCycleByOffering((currentMap) => ({
                                ...currentMap,
                                [offering.id]: currentMap[offering.id] ?? offering.cycleKey,
                              }));
                            }}
                          />
                          <span>
                            {offering.institutionName}, {offering.programName}, {offering.trackLabel}
                            <span className="mt-1 block text-fu-body">
                              {cycleDates(offering.opensOn, offering.closesOn, offering.timeZone)}
                            </span>
                          </span>
                        </label>
                        {checked ? (
                          <label className="mt-2 flex flex-col gap-1 text-sm text-fu-ink" htmlFor={`cycle-${offering.id}`}>
                            Target cycle
                            <select
                              id={`cycle-${offering.id}`}
                              className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm"
                              value={cycleByOffering[offering.id] ?? offering.cycleKey}
                              onChange={(event) =>
                                setCycleByOffering((currentMap) => ({
                                  ...currentMap,
                                  [offering.id]: event.target.value,
                                }))
                              }
                            >
                              {sameTrack.map((row) => (
                                <option key={row.id} value={row.cycleKey}>
                                  {row.cycleLabel}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                {(data?.targets ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-fu-body">No schools are selected yet.</p>
                ) : (
                  <ul className="mt-3 text-sm text-fu-body">
                    {data?.targets.map((target) => (
                      <li key={target.id}>
                        {target.institutionName}, {target.trackLabel}, {target.cycleLabel}.{" "}
                        {cycleDates(target.opensOn, target.closesOn, target.timeZone)}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      void actions?.saveTargets?.(
                        selected.map((id) => ({
                          offeringId: id,
                          cycleKey:
                            cycleByOffering[id] ??
                            data?.offerings.find((offering) => offering.id === id)?.cycleKey ??
                            "",
                        })),
                      );
                      void actions?.completeStep?.("programs");
                      void go("transcripts");
                    }}
                  >
                    Save schools and cycles
                  </Button>
                </div>
              </section>
            ) : null}

            {activeStep === "transcripts" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Transcripts</h2>
                <p className="mt-2 text-sm text-fu-body">
                  Upload one transcript per institution. Mark official only when the file is official. Confirmation
                  does not make an unofficial transcript official.
                </p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <Field id="doc-institution" label="Institution" value={docInstitution} onChange={setDocInstitution} />
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="official-kind">
                    Transcript kind
                    <select
                      id="official-kind"
                      className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm"
                      value={officialKind}
                      onChange={(event) => setOfficialKind(event.target.value as "unofficial" | "official")}
                    >
                      <option value="unofficial">Unofficial</option>
                      <option value="official">Official</option>
                    </select>
                  </label>
                </div>
                <p className="mt-3 text-sm text-fu-body">Naming preview: {namePreview}</p>
                <label className="mt-3 flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="transcript-file">
                  Transcript file
                  <input
                    id="transcript-file"
                    type="file"
                    accept=".pdf,.txt,.png,.jpg,.jpeg,application/pdf,text/plain,image/png,image/jpeg"
                    className="text-sm"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      void file.text().then((text) => {
                        void actions?.saveDocument?.({
                          kind: "transcript",
                          officialKind,
                          institutionName: docInstitution,
                          fileName: file.name,
                          contentType: contentTypeFor(file),
                          byteSize: file.size,
                          storedText: text,
                          institutionSlug: docInstitution.toLowerCase().includes("cedar")
                            ? "cedar-ridge"
                            : "harbor-college",
                          file,
                        });
                      });
                    }}
                  />
                </label>
                {(data?.documents ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-fu-body">No transcripts are uploaded yet.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2 text-sm text-fu-body">
                    {data?.documents.map((doc) => (
                      <li key={doc.id} className="rounded-fu-md border border-fu-line p-3">
                        <p className="font-medium text-fu-ink">{doc.fileName}</p>
                        <p>
                          {doc.institutionName}, {doc.officialKind}, version {doc.version}, {doc.parseStatus}
                        </p>
                        <p>{doc.officialLabel}</p>
                        <p>Preview name: {doc.namingPreview}</p>
                        {doc.parseStatus === "pending" ? (
                          <Button onClick={() => void actions?.finishPendingParse?.(doc.id)}>Continue reading</Button>
                        ) : null}
                        {doc.parseStatus === "failed" ? <p>{doc.parseError}</p> : null}
                      </li>
                    ))}
                  </ul>
                )}
                <StepActions
                  optional
                  onSkip={() => {
                    void actions?.skipStep?.("transcripts");
                    void go("courses");
                  }}
                  onContinue={() => {
                    void actions?.completeStep?.("transcripts");
                    void go("courses");
                  }}
                />
              </section>
            ) : null}

            {(activeStep === "transcripts" || activeStep === "courses" || state === "confirm" || confirmOpen) &&
            ((data?.staged.length ?? 0) > 0 || state === "confirm") ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Confirm extracted courses</h2>
                <p className="mt-2 text-sm text-fu-body">
                  Extracted rows stay staged until you confirm. Nothing is written to your course record before that.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead>
                      <tr className="text-fu-muted">
                        <th className="py-2 pr-3 font-medium">Course</th>
                        <th className="py-2 pr-3 font-medium">Title</th>
                        <th className="py-2 pr-3 font-medium">Grade</th>
                        <th className="py-2 pr-3 font-medium">Term</th>
                        <th className="py-2 font-medium">Attempt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data?.staged ?? []).map((row) => (
                        <tr key={row.id} className="border-t border-fu-line">
                          <td className="py-2 pr-3">{row.courseCode}</td>
                          <td className="py-2 pr-3">{row.verbatimTitle}</td>
                          <td className="py-2 pr-3">{row.grade || "Unknown"}</td>
                          <td className="py-2 pr-3">{row.term || "Unknown"}</td>
                          <td className="py-2">{row.attemptKind}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {confirmOpen || state === "confirm" ? (
                  <StatePanel title="Confirm before saving" icon="user">
                    Save these extracted rows to your course record? Confirmation does not make the transcript official.
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        onClick={() => {
                          const documentId = data?.staged[0]?.documentId ?? data?.documents[0]?.id;
                          if (documentId) void actions?.confirmParsedRows?.(documentId, true);
                          setConfirmOpen(false);
                        }}
                      >
                        Confirm and save courses
                      </Button>
                      <Button
                        tone="quiet"
                        onClick={() => {
                          const documentId = data?.staged[0]?.documentId ?? data?.documents[0]?.id;
                          if (documentId) void actions?.confirmParsedRows?.(documentId, false);
                          setConfirmOpen(false);
                        }}
                      >
                        Keep staged
                      </Button>
                    </div>
                  </StatePanel>
                ) : (
                  <div className="mt-3">
                    <Button onClick={() => setConfirmOpen(true)}>Review and confirm</Button>
                  </div>
                )}
              </section>
            ) : null}

            {activeStep === "courses" || state === "parse-failed" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Courses</h2>
                <p className="mt-2 text-sm text-fu-body">
                  Manual entries are self-reported. Repeats, forgiveness, and withdrawals stay labeled.
                </p>
                <form
                  className="mt-4 grid gap-3 md:grid-cols-2"
                  onSubmit={(event: FormEvent) => {
                    event.preventDefault();
                    void actions?.addCourse?.({
                      institutionName,
                      courseCode,
                      title,
                      units: units.trim() === "" ? null : Number(units),
                      grade,
                      term,
                      status: courseStatus,
                      attemptKind,
                    });
                  }}
                >
                  <Field id="course-institution" label="Institution" value={institutionName} onChange={setInstitutionName} />
                  <Field id="course-code" label="Course code" value={courseCode} onChange={setCourseCode} />
                  <Field id="course-title" label="Title" value={title} onChange={setTitle} />
                  <Field id="course-units" label="Units" value={units} onChange={setUnits} />
                  <Field id="course-grade" label="Grade" value={grade} onChange={setGrade} />
                  <Field id="course-term" label="Term" value={term} onChange={setTerm} />
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="course-status">
                    Status
                    <select
                      id="course-status"
                      className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm"
                      value={courseStatus}
                      onChange={(event) => setCourseStatus(event.target.value)}
                    >
                      <option value="completed">Completed</option>
                      <option value="in_progress">In progress</option>
                      <option value="withdrawn">Withdrawn</option>
                      <option value="repeated">Repeated</option>
                      <option value="forgiven">Forgiven</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="attempt-kind">
                    Attempt
                    <select
                      id="attempt-kind"
                      className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm"
                      value={attemptKind}
                      onChange={(event) =>
                        setAttemptKind(event.target.value as "first" | "repeat" | "forgiven" | "withdrawal")
                      }
                    >
                      <option value="first">First attempt</option>
                      <option value="repeat">Repeat</option>
                      <option value="forgiven">Forgiven</option>
                      <option value="withdrawal">Withdrawal</option>
                    </select>
                  </label>
                  <div className="md:col-span-2">
                    <Button type="submit">Add course</Button>
                  </div>
                </form>
                {(data?.courses ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-fu-body">No courses are saved yet.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2 text-sm">
                    {data?.courses.map((course) => (
                      <li key={course.id} className="rounded-fu-md border border-fu-line p-3 text-fu-body">
                        <p className="font-medium text-fu-ink">
                          {course.courseCode} {course.title}
                        </p>
                        <p>
                          {course.institutionName}, {course.term}, grade {course.grade || "unknown"}, {course.attemptKind}
                        </p>
                        <p>
                          Provenance: {course.provenance.replaceAll("_", " ")}. {course.officialKind}.
                        </p>
                        <p>{course.attemptReason}</p>
                        <p>
                          GPA count:{" "}
                          {course.countsTowardGpa === null ? "unknown" : course.countsTowardGpa ? "counts" : "does not count"}
                        </p>
                        <div className="mt-2 flex flex-wrap items-end gap-2">
                          <Field
                            id={`correct-${course.id}`}
                            label="Corrected grade"
                            value={correctionGrade}
                            onChange={setCorrectionGrade}
                          />
                          <Button
                            tone="quiet"
                            onClick={() =>
                              void actions?.correctCourse?.({
                                courseId: course.id,
                                grade: correctionGrade,
                                reason: "Student correction",
                              })
                            }
                          >
                            Save correction
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {(data?.corrections ?? []).length > 0 ? (
                  <div className="mt-4">
                    <h3 className="text-sm font-medium text-fu-ink">Correction history</h3>
                    <ul className="mt-2 text-sm text-fu-body">
                      {data?.corrections.map((row) => (
                        <li key={row.id}>
                          {row.field}: {row.previousValue || "empty"} to {row.nextValue}. {row.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <StepActions
                  optional
                  onSkip={() => {
                    void actions?.skipStep?.("courses");
                    void go("exams");
                  }}
                  onContinue={() => {
                    void actions?.completeStep?.("courses");
                    void go("exams");
                  }}
                />
              </section>
            ) : null}

            {activeStep === "exams" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Exam scores</h2>
                <p className="mt-2 text-sm text-fu-body">Record TEAS and other exams. A missing score stays unknown.</p>
                <form
                  className="mt-4 grid gap-3 md:grid-cols-2"
                  onSubmit={(event: FormEvent) => {
                    event.preventDefault();
                    void actions?.addExam?.({
                      examName,
                      score: examScore.trim() === "" ? null : Number(examScore),
                      takenOn: examDate.trim() === "" ? null : examDate,
                      status: examStatus,
                    });
                  }}
                >
                  <Field id="exam-name" label="Exam" value={examName} onChange={setExamName} />
                  <Field id="exam-score" label="Score" value={examScore} onChange={setExamScore} />
                  <Field id="exam-date" label="Date" value={examDate} onChange={setExamDate} type="date" />
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="exam-status">
                    Status
                    <select
                      id="exam-status"
                      className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm"
                      value={examStatus}
                      onChange={(event) => setExamStatus(event.target.value as "taken" | "scheduled" | "unknown")}
                    >
                      <option value="taken">Taken</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="unknown">Unknown</option>
                    </select>
                  </label>
                  <div className="md:col-span-2">
                    <Button type="submit">Save exam</Button>
                  </div>
                </form>
                {(data?.exams ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-fu-body">No exam scores are saved yet.</p>
                ) : (
                  <ul className="mt-3 text-sm text-fu-body">
                    {data?.exams.map((exam) => (
                      <li key={exam.id}>
                        {exam.examName}, attempt {exam.attemptNumber}, {exam.status}, score{" "}
                        {exam.score === null ? "unknown" : exam.score}, {exam.takenOn ?? "date unknown"}
                      </li>
                    ))}
                  </ul>
                )}
                <StepActions
                  optional
                  onSkip={() => {
                    void actions?.skipStep?.("exams");
                    void go("documents");
                  }}
                  onContinue={() => {
                    void actions?.completeStep?.("exams");
                    void go("documents");
                  }}
                />
              </section>
            ) : null}

            {activeStep === "documents" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Document vault</h2>
                <p className="mt-2 text-sm text-fu-body">
                  Originals stay unchanged. A replacement adds a version. Naming preview does not rename the stored file.
                </p>
                {(data?.documents ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-fu-body">The vault is empty.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-3">
                    {data?.documents.map((doc) => (
                      <li key={doc.id} className="rounded-fu-md border border-fu-line p-3 text-sm text-fu-body">
                        <p className="font-medium text-fu-ink">{doc.fileName}</p>
                        <p>
                          {doc.kind}, {doc.officialKind}, version {doc.version}
                        </p>
                        <p>Naming preview: {doc.namingPreview}</p>
                        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-fu-sm bg-fu-sunken p-2 text-xs">
                          {doc.previewText || "No preview text is stored for this file."}
                        </pre>
                        <label className="mt-2 flex flex-col gap-1 text-sm font-medium text-fu-ink" htmlFor={`replace-${doc.id}`}>
                          Replace file
                          <input
                            id={`replace-${doc.id}`}
                            type="file"
                            className="text-sm"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (!file) return;
                              void file.text().then((text) => {
                                void actions?.saveDocument?.({
                                  kind: doc.kind as "transcript" | "exam_report" | "other",
                                  officialKind: doc.officialKind as "unofficial" | "official",
                                  institutionName: doc.institutionName,
                                  fileName: file.name,
                                  contentType: contentTypeFor(file),
                                  byteSize: file.size,
                                  storedText: text,
                                  replaceDocumentId: doc.id,
                                  file,
                                });
                              });
                            }}
                          />
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
                {(data?.versions ?? []).length > 0 ? (
                  <ul className="mt-3 text-sm text-fu-body">
                    {data?.versions.map((version) => (
                      <li key={version.id}>
                        Version {version.version}: {version.fileName}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <StepActions
                  optional
                  onSkip={() => {
                    void actions?.skipStep?.("documents");
                    void go("discrepancies");
                  }}
                  onContinue={() => {
                    void actions?.completeStep?.("documents");
                    void go("discrepancies");
                  }}
                />
              </section>
            ) : null}

            {activeStep === "discrepancies" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Discrepancies</h2>
                {(data?.discrepancies ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-fu-body">No transcript discrepancies are open.</p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <ExceptionsTable
                      rows={Array.from({ length: 6 }, (_, index) => {
                        const row = data?.discrepancies[index];
                        return [row?.detail ?? "", row?.status ?? ""] as const;
                      })}
                    />
                  </div>
                )}
                {(data?.discrepancies ?? []).length === 0 ? null : (
                  <ul className="mt-3 flex flex-col gap-2 text-sm text-fu-body">
                    {data?.discrepancies.map((row) => (
                      <li key={row.id} className="rounded-fu-md border border-fu-line p-3">
                        <p>{row.detail}</p>
                        <p>
                          {row.status}
                          {row.resolution ? `: ${row.resolution}` : ""}
                        </p>
                        {row.status === "open" ? (
                          <Button
                            tone="quiet"
                            onClick={() => void actions?.resolveDiscrepancy?.(row.id, "Student resolved this item.")}
                          >
                            Mark resolved
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
                {(data?.discrepancyHistory ?? []).length > 0 ? (
                  <ul className="mt-3 text-sm text-fu-body">
                    {data?.discrepancyHistory.map((row) => (
                      <li key={row.id}>
                        {row.action}: {row.note}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <StepActions
                  optional
                  onSkip={() => {
                    void actions?.skipStep?.("discrepancies");
                    void go("consent");
                  }}
                  onContinue={() => {
                    void actions?.completeStep?.("discrepancies");
                    void go("consent");
                  }}
                />
              </section>
            ) : null}

            {activeStep === "consent" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Share with a counselor</h2>
                <p className="mt-2 text-sm text-fu-body">
                  Sharing is optional. If you share, consent must name the recipient, institution, purpose, records,
                  and end date.
                </p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="counselor">
                    Counselor
                    <select
                      id="counselor"
                      className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm"
                      value={recipient}
                      onChange={(event) => setRecipient(event.target.value)}
                    >
                      <option value="">Select a counselor</option>
                      {(data?.counselors ?? []).map((counselor) => (
                        <option key={counselor.id} value={counselor.label}>
                          {counselor.label}, {counselor.institutionName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Field
                    id="consent-institution"
                    label="Institution"
                    value={consentInstitution}
                    onChange={setConsentInstitution}
                  />
                  <Field id="consent-purpose" label="Purpose" value={purpose} onChange={setPurpose} />
                  <Field id="consent-expires" label="Ends on" value={expires} onChange={setExpires} type="date" />
                </div>
                <fieldset className="mt-3">
                  <legend className="text-sm font-medium text-fu-ink">Records to share</legend>
                  {["courses", "exams", "documents"].map((record) => (
                    <label key={record} className="mt-1 flex items-center gap-2 text-sm text-fu-ink">
                      <input
                        type="checkbox"
                        checked={records.includes(record)}
                        onChange={(event) =>
                          setRecords((currentRecords) =>
                            event.target.checked
                              ? [...currentRecords, record]
                              : currentRecords.filter((item) => item !== record),
                          )
                        }
                      />
                      {record}
                    </label>
                  ))}
                </fieldset>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      const expiresAt = expires ? Date.parse(`${expires}T23:59:59`) : 0;
                      if (!recipient || !purpose.trim() || records.length === 0 || !expiresAt) {
                        setConsentIncomplete(true);
                        void actions?.grantConsent?.({
                          recipientLabel: recipient,
                          institutionName: consentInstitution,
                          purpose,
                          records,
                          expiresAt,
                        });
                        return;
                      }
                      setConsentIncomplete(false);
                      void actions?.grantConsent?.({
                        recipientLabel: recipient,
                        institutionName: consentInstitution,
                        purpose,
                        records,
                        expiresAt,
                      });
                    }}
                  >
                    Grant counselor access
                  </Button>
                </div>
                {(data?.consents ?? []).length === 0 ? (
                  <p className="mt-3 text-sm text-fu-body">No counselor sharing is active.</p>
                ) : (
                  <ul className="mt-3 text-sm text-fu-body">
                    {data?.consents.map((grant) => (
                      <li key={grant.id}>
                        {grant.recipientLabel}, {grant.purpose}, {grant.status}
                        {grant.status === "active" ? (
                          <Button tone="quiet" onClick={() => void actions?.revokeConsent?.(grant.id)}>
                            Revoke sharing
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
                {(data?.receipts ?? []).length > 0 ? (
                  <ul className="mt-3 text-sm text-fu-body">
                    {data?.receipts.map((receipt) => (
                      <li key={receipt.id}>
                        {receipt.action}: {receipt.detail}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <StepActions
                  optional
                  onSkip={() => {
                    void actions?.skipStep?.("consent");
                    void go("review");
                  }}
                  onContinue={() => {
                    void actions?.completeStep?.("consent");
                    void go("review");
                  }}
                />
              </section>
            ) : null}

            {activeStep === "review" ? (
              <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <h2 className="text-lg font-medium text-fu-ink">Review</h2>
                <p className="mt-2 text-sm text-fu-body">
                  {data?.targets.length ?? 0} school selections, {data?.courses.length ?? 0} courses,{" "}
                  {data?.documents.length ?? 0} documents.
                </p>
                <Button
                  onClick={() => {
                    void actions?.completeStep?.("review");
                  }}
                >
                  Finish onboarding
                </Button>
              </section>
            ) : null}

            <div className="overflow-x-auto" aria-hidden="true">
              <div className="origin-top-left scale-90">
                <StepsPalette />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function StepActions({
  optional,
  onSkip,
  onContinue,
}: {
  optional?: boolean;
  onSkip: () => void;
  onContinue: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Button onClick={onContinue}>Save and continue</Button>
      {optional ? (
        <Button tone="quiet" onClick={onSkip}>
          Skip this step
        </Button>
      ) : null}
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full bg-fu-page">
      <a href="#onboarding-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-fu-surface focus:px-3 focus:py-2">
        Skip to onboarding
      </a>
      <div className="hidden border-b border-fu-line bg-fu-surface md:block">
        <div className="overflow-hidden">
          <TopBar />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 md:flex-row">
        <div className="hidden shrink-0 overflow-hidden rounded-fu-lg lg:block" aria-hidden="true">
          <Sidebar />
        </div>
        <main id="onboarding-main" className="min-w-0 flex-1">
          <header className="mb-4">
            <p className="text-sm text-fu-muted">Student onboarding</p>
            <h1 className="text-2xl font-medium tracking-tight text-fu-ink">Set up your record</h1>
            <p className="mt-1 text-sm text-fu-body">
              Synthetic demonstration. Optional steps can be skipped and resumed.
            </p>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}

void OPTIONAL;
