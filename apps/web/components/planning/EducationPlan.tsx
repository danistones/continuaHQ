"use client";

import { useId, useState } from "react";
import { Icon } from "@ingot/icons";
import { FieldInput } from "@ingot/axon/FieldInput";
import { CardHeader } from "@ingot/axon/CardHeader";
import { KPICard } from "@ingot/axon/KPICard";
import { Copilot } from "@ingot/axon/Copilot";
import { StatusPanel } from "@/components/auth/status-panel";
import type { PlanActions, PlanScreenState, PlanView } from "./contract";
import { displayDate, displayGpa, displayPoints, scopeLabel, statusLabel } from "./model";
import "./plan.css";

function PlanButton({
  children,
  onClick,
  disabled,
  type = "button",
}: {
  children: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-11 items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink disabled:opacity-60"
    >
      {children}
    </button>
  );
}

export function EducationPlan({
  state,
  view,
  message,
  actions,
}: {
  state: PlanScreenState;
  view?: PlanView;
  message?: string;
  actions?: PlanActions;
}) {
  const cycleGroup = useId();
  const [pendingCycle, setPendingCycle] = useState<string | null>(null);

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading the education plan">
        Reading the target cycle, courses, and pinned policy version.
      </StatusPanel>
    );
  }

  if (state === "error") {
    return (
      <StatusPanel
        state="error"
        title="The education plan could not be loaded"
        action={
          actions?.onRetry ? (
            <PlanButton onClick={() => void actions.onRetry?.()}>Try again</PlanButton>
          ) : null
        }
      >
        {message ?? "Try again. Planned courses stay unmarked as met."}
      </StatusPanel>
    );
  }

  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="This education plan is closed to this account">
        Only the student who owns the plan can open it.
      </StatusPanel>
    );
  }

  if (state === "empty") {
    return (
      <div className="flex flex-col gap-4">
        <StatusPanel state="empty" title="No education plan yet">
          There is no target cycle and no term plan. Load the synthetic academic record to start.
        </StatusPanel>
        {actions?.onLoadRecord ? (
          <PlanButton onClick={() => void actions.onLoadRecord?.()}>Load synthetic record</PlanButton>
        ) : null}
      </div>
    );
  }

  const selected = pendingCycle ?? view?.selectedCycleId ?? "";
  const incomplete = state === "incomplete";

  return (
    <div className="plan-enter flex flex-col gap-6">
      {incomplete ? (
        <StatusPanel state="incomplete" title="Choose a target cycle">
          A plan needs a target cycle. Unknown cycle dates stay unknown.
        </StatusPanel>
      ) : (
        <StatusPanel state="success" title="Education plan ready">
          Advisory readiness for {view?.displayName || "this student"}. Planned courses are not met.
        </StatusPanel>
      )}

      <section aria-labelledby="cycle-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
        <div className="mb-3 flex items-center gap-2 text-fu-ink">
          <Icon name="calendar" size={18} />
          <h2 id="cycle-heading" className="text-base font-medium">
            Target cycle
          </h2>
        </div>
        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm text-fu-body">Select the cycle this plan uses.</legend>
          {(view?.cycles ?? []).length === 0 ? (
            <p className="text-sm text-fu-body">No published cycles are available.</p>
          ) : (
            (view?.cycles ?? []).map((cycle) => (
              <label key={cycle.id} className="flex cursor-pointer items-start gap-3 rounded-fu-md border border-fu-line p-3">
                <input
                  type="radio"
                  name={cycleGroup}
                  value={cycle.id}
                  checked={selected === cycle.id}
                  onChange={() => {
                    setPendingCycle(cycle.id);
                    void actions?.onSelectCycle?.(cycle.id);
                  }}
                  className="mt-1"
                />
                <span className="min-w-0 text-sm text-fu-body">
                  <span className="block font-medium text-fu-ink">
                    {cycle.label}, {cycle.programName}
                  </span>
                  <span className="mt-1 block">Opens {displayDate(cycle.opensOn)}</span>
                  <span className="block">Closes {displayDate(cycle.closesOn)}</span>
                  <span className="block">Starts {displayDate(cycle.startsOn)}</span>
                  <span className="block">Anchor {displayDate(cycle.anchorOn)}</span>
                  <span className="block">Time zone {cycle.timeZone ?? "Unknown"}</span>
                </span>
              </label>
            ))
          )}
        </fieldset>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <FieldInput label="Pinned policy" value={view?.pinnedVersionKey ?? "Not pinned yet"} />
          <FieldInput label="Policy title" value={view?.pinnedVersionTitle ?? "Unknown"} />
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <PlanButton
          disabled={!view?.selectedCycleId && !pendingCycle}
          onClick={() => void actions?.onGenerate?.()}
        >
          Generate term plan
        </PlanButton>
        <PlanButton disabled={!view?.terms.length} onClick={() => void actions?.onAccept?.()}>
          Accept plan
        </PlanButton>
      </div>

      {view?.plannerNote ? (
        <div className="overflow-x-auto">
          <Copilot
            title="Planner"
            badge="Simulated"
            body={view.plannerNote}
            chips={["Planned is not met", "No live model", "Student accepts"]}
            prompt="Propose terms for the selected cycle"
            discardLabel="Keep draft"
            applyLabel="Use this plan"
            onApply={() => void actions?.onAccept?.()}
          />
        </div>
      ) : null}

      <section aria-labelledby="terms-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
        <h2 id="terms-heading" className="text-base font-medium text-fu-ink">
          Term plan
        </h2>
        {(view?.terms ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-fu-body">No terms are planned yet.</p>
        ) : (
          <ol className="mt-3 grid gap-3 lg:grid-cols-2">
            {(view?.terms ?? []).map((term) => (
              <li key={term.term} className="rounded-fu-md border border-fu-line p-3">
                <h3 className="text-sm font-medium text-fu-ink">{term.term}</h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {term.courses.map((course) => (
                    <li key={`${term.term}-${course.code}`} className="text-sm text-fu-body">
                      <span className="font-medium text-fu-ink">
                        {course.code} {course.title}
                      </span>
                      <span className="mt-1 block">Planned, not met. {course.assumption}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
        {(view?.assumptions ?? []).length > 0 ? (
          <ul className="mt-3 flex flex-col gap-1 text-sm text-fu-body">
            {(view?.assumptions ?? []).map((assumption) => (
              <li key={assumption}>{assumption}</li>
            ))}
          </ul>
        ) : null}
      </section>

      {view?.evaluation ? (
        <>
          <section aria-labelledby="readiness-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
            <h2 id="readiness-heading" className="text-base font-medium text-fu-ink">
              Readiness by cycle
            </h2>
            <p className="mt-2 text-sm text-fu-body">
              Advising readiness: {statusLabel(view.evaluation.readiness)}. Admission eligibility on this evidence:{" "}
              {statusLabel(view.evaluation.admissionEligibility)}. These figures are advisory, not an institutional decision.
            </p>
            <p className="mt-2 text-sm text-fu-body">{view.evaluation.projectedNote}</p>
            <p className="mt-2 text-sm text-fu-body">
              Evaluated against policy version {view.evaluation.policyVersionKey}.
            </p>
            <div className="mt-4 overflow-x-auto">
              <div className="hidden md:block">
                <CardHeader />
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {view.evaluation.gpas.map((gpa) => (
                <article key={gpa.scope} className="rounded-fu-md border border-fu-line p-3">
                  <h3 className="text-sm font-medium text-fu-ink">{scopeLabel(gpa.scope)}</h3>
                  <p className="mt-1 text-lg text-fu-ink">{displayGpa(gpa.value)}</p>
                  <p className="mt-1 text-sm text-fu-body">{gpa.reason}</p>
                  <p className="mt-1 text-sm text-fu-body">
                    Minimum {gpa.minimum === null ? "Unknown" : gpa.minimum.toFixed(2)}
                  </p>
                </article>
              ))}
            </div>
            <div className="mt-4 overflow-x-auto" aria-hidden="true">
              <KPICard />
            </div>
            <p className="mt-2 text-sm text-fu-body">The card above is an Axon example. Plan figures are the values listed here.</p>
          </section>

          <section aria-labelledby="points-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
            <h2 id="points-heading" className="text-base font-medium text-fu-ink">
              Selection points
            </h2>
            <p className="mt-2 text-sm text-fu-body">{view.evaluation.points.label}</p>
            <p className="mt-2 text-sm text-fu-ink">Total {displayPoints(view.evaluation.points.total)}</p>
            <ul className="mt-3 grid gap-2 md:grid-cols-3">
              {view.evaluation.points.criteria.map((criterion) => (
                <li key={criterion.key} className="rounded-fu-md border border-fu-line p-3 text-sm text-fu-body">
                  <span className="block font-medium text-fu-ink">{criterion.label}</span>
                  <span className="block">{displayPoints(criterion.points)}</span>
                  <span className="block">{criterion.reason}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="options-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
            <h2 id="options-heading" className="text-base font-medium text-fu-ink">
              Course options, general education, and degree progress
            </h2>
            <p className="mt-2 text-sm text-fu-body">
              Program eligibility and graduation progress are listed separately.
            </p>
            <div className="mt-4 grid gap-4 xl:grid-cols-2">
              {(["eligibility", "graduation"] as const).map((group) => (
                <div key={group}>
                  <h3 className="text-sm font-medium text-fu-ink">
                    {group === "eligibility" ? "Program eligibility" : "General education and degree progress"}
                  </h3>
                  <ul className="mt-2 flex flex-col gap-3">
                    {view.evaluation!.requirements
                      .filter((row) => row.group === group)
                      .map((row) => (
                        <li key={row.key} className="rounded-fu-md border border-fu-line p-3">
                          <p className="text-sm font-medium text-fu-ink">
                            {row.label}: {statusLabel(row.status)}
                          </p>
                          <p className="mt-1 text-sm text-fu-body">{row.reason}</p>
                          {row.countedOption ? (
                            <p className="mt-1 text-sm text-fu-body">Currently counts: {row.countedOption}</p>
                          ) : null}
                          {row.hint ? <p className="mt-1 text-sm text-fu-body">{row.hint}</p> : null}
                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            {row.alternatives.map((option) => (
                              <p key={option.code} className="rounded-fu-sm bg-fu-sunken p-2 text-sm text-fu-body">
                                {option.code} {option.title}
                                {option.counts ? ", counts now" : ", alternative"}
                              </p>
                            ))}
                          </div>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      <section aria-labelledby="reminders-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
        <div className="flex items-center gap-2">
          <Icon name="bell" size={18} />
          <h2 id="reminders-heading" className="text-base font-medium text-fu-ink">
            Reminders
          </h2>
        </div>
        {(view?.reminders ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-fu-body">No reminders are waiting.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {(view?.reminders ?? []).map((reminder) => (
              <li key={reminder.id} className="flex flex-col gap-2 rounded-fu-md border border-fu-line p-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-fu-ink">{reminder.title}</p>
                  <p className="mt-1 text-sm text-fu-body">{reminder.body}</p>
                  <p className="mt-1 text-sm text-fu-body">Due {displayDate(reminder.dueOn)}</p>
                </div>
                {actions?.onDismissReminder ? (
                  <PlanButton onClick={() => void actions.onDismissReminder?.(reminder.id)}>Dismiss reminder</PlanButton>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="courses-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
        <h2 id="courses-heading" className="text-base font-medium text-fu-ink">
          Academic record
        </h2>
        {(view?.courses ?? []).length === 0 ? (
          <p className="mt-2 text-sm text-fu-body">No courses are on this record.</p>
        ) : (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {(view?.courses ?? []).map((course) => (
              <li key={course.id} className="rounded-fu-md border border-fu-line p-3 text-sm text-fu-body">
                <span className="block font-medium text-fu-ink">
                  {course.code} {course.title}
                </span>
                <span className="block">
                  {statusLabel(course.status)}, grade {course.grade ?? "Unknown"}, {course.provenance}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
