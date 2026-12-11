"use client";

import { useMemo, useState } from "react";
import { Icon } from "@ingot/icons";
import { FieldInput } from "@ingot/axon/FieldInput";
import { Copilot } from "@ingot/axon/Copilot";
import { ExceptionsTable } from "@ingot/axon/ExceptionsTable";
import { StatusPanel } from "@/components/auth/status-panel";
import { AuthButton, AuthField } from "@/components/auth/fields";
import type { ApplicationDetail, WorkspaceActions, WorkspaceState, WorkspaceView } from "./contract";

function formatWhen(value: number | null): string {
  if (value === null) return "Unknown";
  return new Date(value).toLocaleString("en-US", { timeZone: "America/Los_Angeles" });
}

function gapRows(detail: ApplicationDetail): readonly (readonly [string, string])[] {
  const source = detail.completeness.gaps.map((gap) => [gap.label, gap.severity.toUpperCase()] as const);
  const rows = [...source];
  while (rows.length < 6) rows.push(["No further gap", "NONE"]);
  return rows.slice(0, 6);
}

function ActionButton({
  children,
  onClick,
  disabled,
}: {
  children: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-11 items-center justify-center rounded-fu-md border border-fu-line-strong bg-fu-surface px-4 text-sm font-medium text-fu-ink disabled:opacity-60"
    >
      {children}
    </button>
  );
}

export function ApplicationsWorkspace({
  state,
  view,
  message,
  actions,
}: {
  state: WorkspaceState;
  view?: WorkspaceView;
  message?: string;
  actions?: WorkspaceActions;
}) {
  const [programKey, setProgramKey] = useState(view?.programs[0]?.key ?? "");
  const [trackKey, setTrackKey] = useState(view?.programs[0]?.tracks[0]?.key ?? "");
  const [studentId, setStudentId] = useState(view?.selected?.collegeStudentId ?? "");
  const [note, setNote] = useState("");
  const selectedProgram = useMemo(
    () => view?.programs.find((program) => program.key === programKey) ?? view?.programs[0],
    [programKey, view],
  );

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading applications">
        Reading the applications that belong to this account.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel state="error" title="Applications could not be loaded">
        {message ?? "Try again. Your saved application was not changed."}
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="This application cannot be opened">
        {message ?? "A student can open only their own applications."}
      </StatusPanel>
    );
  }
  if (state === "empty") {
    return (
      <StatusPanel state="empty" title="The checklist is empty">
        {message ?? "This track has no checklist items yet. Nothing is missing, and nothing is complete."}
      </StatusPanel>
    );
  }

  const selected = view?.selected ?? null;
  const frozen = state === "frozen" || Boolean(selected?.frozen);

  return (
    <div className="applications-enter flex min-w-0 max-w-full flex-col gap-5 overflow-x-hidden">
      {state === "success" ? (
        <StatusPanel state="success" title="Application saved">
          {message ?? "The latest change is saved."}
        </StatusPanel>
      ) : null}
      {state === "incomplete" ? (
        <StatusPanel state="incomplete" title="This application is incomplete">
          {message ?? "Required items are still missing. Submission stays blocked when the program requires them."}
        </StatusPanel>
      ) : null}
      {frozen ? (
        <StatusPanel state="success" title="Submitted snapshot is frozen">
          {selected?.receiptId
            ? `Receipt ${selected.receiptId}. Later profile changes do not alter this snapshot.`
            : "The submitted copy stays as it was when the application was sent."}
        </StatusPanel>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <FieldInput label="Applicant" value={view?.displayName || "Unknown"} />
        <FieldInput label="Program version" value={selected?.programVersion ?? "Not started"} />
        <FieldInput label="Cycle" value={selected ? `${selected.cycleLabel}, ${selected.timezone}` : "Not started"} />
      </div>

      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
        <h2 className="text-base font-medium text-fu-ink">Start an application</h2>
        <p className="mt-1 text-sm text-fu-body">Synthetic programs only. Checklist items follow the selected track.</p>
        <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="application-program">
            Program
            <select
              id="application-program"
              className="h-10 w-full min-w-0 max-w-full rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
              value={selectedProgram?.key ?? ""}
              onChange={(event) => {
                const next = view?.programs.find((program) => program.key === event.target.value);
                setProgramKey(event.target.value);
                setTrackKey(next?.tracks[0]?.key ?? "");
              }}
            >
              {(view?.programs ?? []).map((program) => (
                <option key={program.key} value={program.key}>
                  {program.institutionName}, {program.programName}, {program.cycleLabel}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="application-track">
            Track
            <select
              id="application-track"
              className="h-10 w-full min-w-0 max-w-full rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
              value={trackKey}
              onChange={(event) => setTrackKey(event.target.value)}
            >
              {(selectedProgram?.tracks ?? []).map((track) => (
                <option key={track.key} value={track.key}>
                  {track.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              if (selectedProgram && trackKey) actions?.onStart?.(selectedProgram.key, trackKey);
            }}
          >
            Start application
          </ActionButton>
          {actions?.onPrepare ? <ActionButton onClick={actions.onPrepare}>Load synthetic programs</ActionButton> : null}
        </div>
      </section>

      {(view?.applications.length ?? 0) > 0 ? (
        <nav aria-label="Your applications" className="flex flex-wrap gap-2">
          {view?.applications.map((application) => (
            <button
              key={application.id}
              type="button"
              onClick={() => actions?.onSelect?.(application.id)}
              className="rounded-fu-md border border-fu-line px-3 py-2 text-sm text-fu-ink"
            >
              {application.programKey}, {application.status}
            </button>
          ))}
        </nav>
      ) : (
        <StatusPanel state="empty" title="No applications yet">
          Start a synthetic application to see its checklist.
        </StatusPanel>
      )}

      {selected ? (
        <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section className="flex min-w-0 flex-col gap-4">
            <div>
              <h2 className="text-lg font-medium text-fu-ink">
                {selected.institutionName}, {selected.programName}
              </h2>
              <p className="mt-1 text-sm text-fu-body">
                {selected.trackLabel}, {selected.status}. Opens {formatWhen(selected.opensAt)}. Closes{" "}
                {formatWhen(selected.closesAt)}
              </p>
              {selected.completeness.cycleReason ? (
                <p className="mt-2 text-sm text-fu-ink">{selected.completeness.cycleReason}</p>
              ) : null}
            </div>

            <fieldset disabled={frozen} className="flex flex-col gap-3">
              <legend className="text-sm font-medium text-fu-ink">Track for this draft</legend>
              <div className="flex flex-wrap gap-2">
                {selected.tracks.map((track) => (
                  <button
                    key={track.key}
                    type="button"
                    aria-pressed={selected.trackKey === track.key}
                    onClick={() => actions?.onTrack?.(track.key)}
                    className="rounded-fu-md border border-fu-line px-3 py-2 text-sm text-fu-ink"
                  >
                    {track.label}
                  </button>
                ))}
              </div>
              <AuthField
                id="college-student-id"
                label="College student ID"
                value={studentId}
                onChange={(event) => setStudentId(event.target.value)}
              />
              <ActionButton onClick={() => actions?.onSaveField?.(studentId)}>Save student ID</ActionButton>
              <label className="flex items-center gap-2 text-sm text-fu-ink" htmlFor="truth-attest">
                <input
                  id="truth-attest"
                  type="checkbox"
                  checked={selected.attested}
                  onChange={(event) => actions?.onAttest?.(event.target.checked)}
                />
                I attest that this application is truthful.
              </label>
            </fieldset>

            <section aria-labelledby="checklist-heading">
              <h3 id="checklist-heading" className="text-sm font-medium text-fu-ink">
                Checklist
              </h3>
              {selected.completeness.totalCount === 0 ? (
                <p className="mt-2 text-sm text-fu-body">The checklist is empty for this track.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-3">
                  {selected.completeness.items.map((item) => (
                    <li key={item.key} className="rounded-fu-md border border-fu-line p-3">
                      <p className="text-sm font-medium text-fu-ink">
                        {item.done ? "Done" : "Needed"}: {item.label}
                        {item.required ? ", required" : ", optional"}
                      </p>
                      <p className="mt-1 text-sm text-fu-body">{item.reason}</p>
                      {item.kind === "document" && item.documentKind && !frozen ? (
                        <label className="mt-2 flex flex-col gap-1 text-sm text-fu-ink" htmlFor={`upload-${item.key}`}>
                          Upload {item.label}
                          <input
                            id={`upload-${item.key}`}
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.txt,application/pdf,image/png,image/jpeg,text/plain"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file && item.documentKind) actions?.onUpload?.(item.documentKind, file);
                            }}
                          />
                        </label>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-sm text-fu-body">
                {selected.completeness.doneCount} of {selected.completeness.totalCount} checklist items are done.
              </p>
            </section>

            {selected.completeness.gaps.length > 0 ? (
              <div className="w-full max-w-full overflow-x-auto" style={{ maxWidth: "100%" }} tabIndex={0} aria-label="Completeness gaps">
                <ExceptionsTable rows={gapRows(selected)} />
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <AuthButton type="button" onClick={() => actions?.onSubmit?.()} disabled={frozen}>
                Submit application
              </AuthButton>
              <ActionButton onClick={() => actions?.onAssistant?.()}>Review with assistant</ActionButton>
              <ActionButton onClick={() => actions?.onWatcher?.()}>Refresh in-app notices</ActionButton>
              <ActionButton onClick={() => actions?.onDownload?.()}>Download pack</ActionButton>
              {frozen ? <ActionButton onClick={() => actions?.onExampleCorrection?.()}>Add synthetic correction</ActionButton> : null}
            </div>

            {selected.status === "correction_requested" ? (
              <div className="flex flex-col gap-2">
                <AuthField
                  id="correction-note"
                  label="Correction note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                <ActionButton onClick={() => actions?.onRespondCorrection?.(note)}>Send correction</ActionButton>
                {selected.corrections
                  .filter((request) => request.status === "open")
                  .map((request) => (
                    <label key={request.id} className="flex flex-col gap-1 text-sm text-fu-ink" htmlFor={`correct-${request.id}`}>
                      Upload requested {request.requestedKind}
                      <input
                        id={`correct-${request.id}`}
                        type="file"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) actions?.onUpload?.(request.requestedKind, file);
                        }}
                      />
                    </label>
                  ))}
              </div>
            ) : null}
          </section>

          <aside className="flex min-w-0 flex-col gap-4">
            <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
              <h3 className="flex items-center gap-2 text-sm font-medium text-fu-ink">
                <Icon name="download" size={16} />
                Pack preview
              </h3>
              <p className="mt-1 text-sm text-fu-body">
                Names follow {selected.filenameTemplate}. Original uploads stay unchanged.
              </p>
              {selected.pack.ok ? (
                selected.pack.entries.length === 0 ? (
                  <p className="mt-2 text-sm text-fu-body">No documents are ready for the pack.</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-2 text-sm text-fu-body">
                    {selected.pack.entries.map((entry) => (
                      <li key={entry.exportName}>
                        {entry.originalName} → {entry.exportName}
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <p className="mt-2 text-sm text-fu-ink">{selected.pack.reason}</p>
              )}
              {selected.pack.ok && selected.pack.blocked.length > 0 ? (
                <p className="mt-2 text-sm text-fu-ink">{selected.pack.blocked.join(" ")}</p>
              ) : null}
              {selected.documents.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-1 text-sm text-fu-body">
                  {selected.documents.map((document) => (
                    <li key={`${document.kind}-${document.contentHash}`}>
                      Original {document.originalName}, {document.kind}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section aria-labelledby="timeline-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
              <h3 id="timeline-heading" className="text-sm font-medium text-fu-ink">
                Status timeline
              </h3>
              {selected.events.length === 0 ? (
                <p className="mt-2 text-sm text-fu-body">No status events yet.</p>
              ) : (
                <ol className="mt-2 flex flex-col gap-2">
                  {selected.events.map((event) => (
                    <li key={event.id} className="text-sm text-fu-body">
                      <span className="font-medium text-fu-ink">{event.kind}</span>: {event.message}
                    </li>
                  ))}
                </ol>
              )}
              {selected.corrections.map((request) => (
                <p key={request.id} className="mt-2 text-sm text-fu-body">
                  Correction {request.status}: {request.message}
                </p>
              ))}
            </section>

            <Copilot
              title="Application assistant"
              badge="Simulated"
              body={selected.assistant?.summary ?? "Ask for a simulated review of this checklist. No model is called."}
              chips={[
                selected.assistant?.simulated === false ? "Model" : "Simulated",
                `${selected.completeness.gaps.length} gaps`,
                "Student submits",
              ]}
              prompt="What is still missing on this application?"
              discardLabel="Clear"
              applyLabel="Review"
              onApply={() => actions?.onAssistant?.()}
              onDiscard={() => undefined}
            />

            <section aria-labelledby="notices-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
              <h3 id="notices-heading" className="flex items-center gap-2 text-sm font-medium text-fu-ink">
                <Icon name="bell" size={16} />
                In-app notices
              </h3>
              {(view?.notices.length ?? 0) === 0 ? (
                <p className="mt-2 text-sm text-fu-body">No notices yet. Refresh to check deadlines and missing items.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {view?.notices.map((notice) => (
                    <li key={notice.id} className="text-sm text-fu-body">
                      <p className="font-medium text-fu-ink">
                        {notice.title}
                        {notice.read ? ", read" : ""}
                      </p>
                      <p>{notice.body}</p>
                      <p>In-app only. External delivery is off.</p>
                      {!notice.read ? (
                        <button
                          type="button"
                          className="mt-1 text-sm font-medium text-fu-accent"
                          onClick={() => actions?.onMarkNotice?.(notice.id)}
                        >
                          Mark read
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
