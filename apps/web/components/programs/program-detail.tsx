"use client";

import { useRef, useState } from "react";
import { FieldInput } from "@ingot/axon/FieldInput";
import { CertificationBadge } from "./certification-badge";
import { ProgramStatus } from "./program-status";
import { SourceDrawer } from "./source-drawer";
import { formatDate, knownOrUnknown, type ProgramDetail as Detail, type ProgramViewState } from "./types";

const INFO_KINDS = ["cost", "contact", "form", "faq"] as const;

export function ProgramDetailView({
  state,
  program,
  message,
}: {
  state: ProgramViewState;
  program?: Detail;
  message?: string;
}) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const sourceButton = useRef<HTMLButtonElement>(null);

  if (state === "loading") {
    return <ProgramStatus state="loading">Loading this published program.</ProgramStatus>;
  }
  if (state === "error") {
    return <ProgramStatus state="error">{message ?? "This program could not be loaded."}</ProgramStatus>;
  }
  if (state === "permission-denied") {
    return (
      <ProgramStatus state="permission-denied">
        {message ?? "This program record is not available for this account."}
      </ProgramStatus>
    );
  }
  if (state === "not-found" || state === "empty" || !program) {
    return (
      <ProgramStatus state="not-found" title="Program not found">
        This address does not match a published program. Unpublished programs stay hidden.
      </ProgramStatus>
    );
  }

  return (
    <article className="program-enter flex flex-col gap-6">
      <header className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <p className="text-sm text-fu-muted">
          <a href={`/programs`} className="hover:underline">
            Programs
          </a>
          {", "}
          {program.institutionName}
        </p>
        <h2 className="mt-2 text-xl font-medium text-fu-ink">{program.name}</h2>
        <p className="mt-2 text-sm leading-6 text-fu-body">{program.summary}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm text-fu-body">
          <span>{program.field}</span>
          <span>{program.credential}</span>
          <span>{program.region}</span>
          {program.institutionSynthetic ? <span>Synthetic demonstration</span> : null}
        </div>
        <div className="mt-4">
          <CertificationBadge
            label={program.badgeLabel}
            tone={program.badgeTone}
            reviewStatus={program.reviewStatus}
            certificationStatus={program.certificationStatus}
          />
        </div>
        <p className="mt-3 text-sm text-fu-muted">
          Policy version {program.versionNumber}. Last verified {formatDate(program.lastVerifiedAt)}.
          Published {formatDate(program.publishedAt)}.
        </p>
        <button
          ref={sourceButton}
          type="button"
          className="mt-4 rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm text-fu-ink"
          onClick={() => setSourcesOpen(true)}
        >
          Review sources
        </button>
      </header>

      <section aria-labelledby="tracks-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 id="tracks-heading" className="text-base font-medium text-fu-ink">
          Tracks
        </h3>
        {program.tracks.length === 0 ? (
          <p className="mt-2 text-sm text-fu-muted">No tracks are published for this program.</p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {program.tracks.map((track) => (
              <li key={track.slug} className="rounded-fu-md border border-fu-line p-3">
                <p className="text-sm font-medium text-fu-ink">{track.name}</p>
                <p className="mt-1 text-sm text-fu-body">{track.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="requirements-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 id="requirements-heading" className="text-base font-medium text-fu-ink">
          Requirements
        </h3>
        <p className="mt-1 text-sm text-fu-body">{program.policySummary}</p>
        <ul className="mt-4 flex flex-col gap-3">
          {program.requirements.map((requirement) => (
            <li key={`${requirement.label}-${requirement.originalWording}`} className="rounded-fu-md border border-fu-line p-3">
              <p className="text-sm font-medium text-fu-ink">{requirement.label}</p>
              {requirement.trackName ? (
                <p className="text-xs text-fu-muted">Track: {requirement.trackName}</p>
              ) : null}
              <p className="mt-1 text-sm leading-6 text-fu-body">{requirement.originalWording}</p>
              <div className="mt-2 grid gap-1 text-sm text-fu-body sm:grid-cols-2">
                <div>Grade: {knownOrUnknown(requirement.minGrade)}</div>
                <div>Units: {knownOrUnknown(requirement.minUnits)}</div>
                <div>Recency: {requirement.recencyYears === null ? "Unknown" : `${requirement.recencyYears} years`}</div>
                <div>Lab: {knownOrUnknown(requirement.labModality)}</div>
                <div>Complete by: {knownOrUnknown(requirement.completeBy)}</div>
                <div>
                  Combined course:{" "}
                  {requirement.combinedCourseRejected === null
                    ? "Unknown"
                    : requirement.combinedCourseRejected
                      ? "Not accepted as both courses"
                      : "Accepted"}
                </div>
                <div>Minimum GPA: {knownOrUnknown(requirement.minGpa)}</div>
                <div>
                  Exam:{" "}
                  {requirement.examName || requirement.examMinimum !== null
                    ? `${knownOrUnknown(requirement.examName)} ${requirement.examMinimum === null ? "minimum unknown" : requirement.examMinimum}`
                    : "Unknown"}
                </div>
              </div>
              <p className="mt-2 text-xs text-fu-muted">
                Source: {requirement.sourceTitle ?? "Not provided"}
                {requirement.sourceLocator ? `, ${requirement.sourceLocator}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cycles-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 id="cycles-heading" className="text-base font-medium text-fu-ink">
          Cycles
        </h3>
        {program.cycles.length === 0 ? (
          <p className="mt-2 text-sm text-fu-muted">No published cycle is on file. Dates stay unknown.</p>
        ) : (
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {program.cycles.map((cycle) => (
              <li key={cycle.name}>
                <FieldInput
                  label={cycle.name}
                  value={`${cycle.status}, ${cycle.timezone}`}
                />
                <p className="mt-2 text-sm text-fu-body">
                  Opens {formatDate(cycle.opensAt)}. Closes {formatDate(cycle.closesAt)}. Starts{" "}
                  {formatDate(cycle.startsAt)}. Capacity {knownOrUnknown(cycle.capacity)}.
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="selection-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 id="selection-heading" className="text-base font-medium text-fu-ink">
          Selection
        </h3>
        <p className="mt-2 text-sm text-fu-body">
          Method: {program.selectionMethod.replaceAll("_", " ")}. {program.selectionNotes}
        </p>
        {program.criteria.length === 0 ? (
          <p className="mt-2 text-sm text-fu-muted">No selection criteria are published.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {program.criteria.map((criterion) => (
              <li key={criterion.label} className="text-sm text-fu-body">
                {criterion.label}: {criterion.maxPoints === null ? "Points unknown" : `${criterion.maxPoints} points`},{" "}
                {criterion.evidenceKind}
                {criterion.effectiveCycleName ? `, ${criterion.effectiveCycleName}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="info-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 id="info-heading" className="text-base font-medium text-fu-ink">
          Program information
        </h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {INFO_KINDS.map((kind) => {
            const items = program.info.filter((item) => item.kind === kind);
            return (
              <div key={kind}>
                <h4 className="text-sm font-medium capitalize text-fu-ink">{kind === "faq" ? "FAQs" : `${kind}s`}</h4>
                {items.length === 0 ? (
                  <p className="mt-2 text-sm text-fu-muted">Not provided.</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-2">
                    {items.map((item) => (
                      <li key={item.title} className="rounded-fu-md border border-fu-line p-3">
                        <p className="text-sm font-medium text-fu-ink">{item.title}</p>
                        {kind === "cost" ? (
                          <p className="mt-1 text-sm text-fu-body">
                            {item.amountProvided && item.amountLabel ? item.amountLabel : "Not provided"}
                          </p>
                        ) : null}
                        <p className="mt-1 text-sm leading-6 text-fu-body">{item.body}</p>
                        <p className="mt-1 text-xs text-fu-muted">
                          Source: {item.sourceTitle ?? "Not provided"}
                          {item.sourceLocator ? `, ${item.sourceLocator}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="rules-heading" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 id="rules-heading" className="text-base font-medium text-fu-ink">
          Published rules
        </h3>
        {program.restrictions.length === 0 ? (
          <p className="mt-2 text-sm text-fu-muted">No published restrictions are on file.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {program.restrictions.map((restriction) => (
              <li key={restriction.key} className="text-sm leading-6 text-fu-body">
                {restriction.summary}
                {restriction.namingTemplate ? ` Naming: ${restriction.namingTemplate}.` : ""} Source:{" "}
                {restriction.sourceExcerpt}
              </li>
            ))}
          </ul>
        )}
      </section>

      <SourceDrawer
        open={sourcesOpen}
        sources={program.sources}
        onClose={() => {
          setSourcesOpen(false);
          sourceButton.current?.focus();
        }}
      />
    </article>
  );
}
