"use client";

import { useState } from "react";
import { FieldInput } from "@ingot/axon/FieldInput";
import { ProgramStatus } from "./program-status";
import type { ProgramViewState } from "./types";

export type StaffProgramListItem = {
  slug: string;
  name: string;
  institutionName: string;
  hasDraft: boolean;
  hasPublished: boolean;
};

export type StaffEditorModel = {
  slug: string;
  name: string;
  institutionName: string;
  publishedSummary: string | null;
  publishedVersionNumber: number | null;
  draftSummary: string | null;
  draftVersionNumber: number | null;
  selectionMethod: string | null;
  selectionNotes: string | null;
  reviewStatus: string | null;
  certificationStatus: string | null;
  cycles: Array<{
    id: string;
    name: string;
    timezone: string;
    opensAt: number | null;
    closesAt: number | null;
    capacity: number | null;
    publication: string;
  }>;
  sources: Array<{
    id: string;
    title: string;
    locator: string;
    originalWording: string;
    reviewStatus: string;
    importStatus: string;
  }>;
  restrictions: Array<{
    id: string;
    key: string;
    summary: string;
    severity: string;
    namingTemplate: string | null;
  }>;
  criteria: Array<{
    id: string;
    label: string;
    maxPoints: number | null;
    evidenceKind: string;
    effectiveCycleName: string | null;
  }>;
  requirements: Array<{ label: string; originalWording: string }>;
};

export function StaffProgramList({
  state,
  programs = [],
  message,
}: {
  state: ProgramViewState;
  programs?: StaffProgramListItem[];
  message?: string;
}) {
  if (state === "loading") return <ProgramStatus state="loading">Loading program drafts.</ProgramStatus>;
  if (state === "error") return <ProgramStatus state="error">{message ?? "Program drafts could not be loaded."}</ProgramStatus>;
  if (state === "permission-denied") {
    return (
      <ProgramStatus state="permission-denied">
        {message ?? "Staff program editing requires a program staff account."}
      </ProgramStatus>
    );
  }
  if (state === "not-found") {
    return <ProgramStatus state="not-found">That program is not available to edit.</ProgramStatus>;
  }
  if (state === "empty" || programs.length === 0) {
    return <ProgramStatus state="empty">No programs are assigned to this institution yet.</ProgramStatus>;
  }
  return (
    <ul className="program-enter grid gap-3">
      {programs.map((program) => (
        <li key={program.slug} className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
          <a href={`/staff/programs/${program.slug}`} className="text-sm font-medium text-fu-ink hover:underline">
            {program.name}
          </a>
          <p className="mt-1 text-sm text-fu-muted">
            {program.institutionName}, {program.hasPublished ? "Published" : "Unpublished"}
            {program.hasDraft ? ", Draft in progress" : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function StaffProgramEditor({
  state,
  program,
  message,
  onSave,
  onPublish,
  onSaveCycle,
  onRegisterSource,
  onReviewSource,
  onSaveRestriction,
  onSaveCriterion,
}: {
  state: ProgramViewState;
  program?: StaffEditorModel;
  message?: string;
  onSave?: (input: { summary: string; selectionMethod: string; selectionNotes: string }) => void;
  onPublish?: () => void;
  onSaveCycle?: (input: { name: string; timezone: string; capacity?: number }) => void;
  onRegisterSource?: (input: { title: string; url: string; locator: string; originalWording: string }) => void;
  onReviewSource?: (sourceId: string, decision: "accepted" | "rejected") => void;
  onSaveRestriction?: (input: { key: string; summary: string; namingTemplate: string }) => void;
  onSaveCriterion?: (input: { key: string; label: string; evidenceKind: string; maxPoints?: number }) => void;
}) {
  const [summary, setSummary] = useState(program?.draftSummary ?? program?.publishedSummary ?? "");
  const [method, setMethod] = useState(program?.selectionMethod ?? "multi_criteria");
  const [notes, setNotes] = useState(program?.selectionNotes ?? "");
  const [cycleName, setCycleName] = useState("");
  const [timezone, setTimezone] = useState("America/Los_Angeles");
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("https://example.test/source");
  const [locator, setLocator] = useState("");
  const [wording, setWording] = useState("");
  const [restrictionKey, setRestrictionKey] = useState("naming");
  const [restrictionSummary, setRestrictionSummary] = useState("");
  const [namingTemplate, setNamingTemplate] = useState("");
  const [criterionLabel, setCriterionLabel] = useState("");

  if (state === "loading") return <ProgramStatus state="loading">Loading this program editor.</ProgramStatus>;
  if (state === "error") return <ProgramStatus state="error">{message ?? "This editor could not be loaded."}</ProgramStatus>;
  if (state === "permission-denied") {
    return (
      <ProgramStatus state="permission-denied">
        {message ?? "You do not have permission to edit this program."}
      </ProgramStatus>
    );
  }
  if (state === "not-found" || !program) {
    return <ProgramStatus state="not-found">That program is not available to edit.</ProgramStatus>;
  }
  if (state === "empty") {
    return <ProgramStatus state="empty">This program has no draft or published policy yet.</ProgramStatus>;
  }

  return (
    <div className="program-enter flex flex-col gap-5">
      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h2 className="text-base font-medium text-fu-ink">{program.name}</h2>
        <p className="mt-1 text-sm text-fu-muted">
          {program.institutionName}. Published version {program.publishedVersionNumber ?? "none"}. Draft version{" "}
          {program.draftVersionNumber ?? "none"}. Review: {program.reviewStatus ?? "unknown"}. Certification:{" "}
          {program.certificationStatus ?? "unknown"}.
        </p>
        <div className="mt-3">
          <FieldInput label="Working summary" value={summary || "No summary yet"} />
        </div>
        <form
          className="mt-4 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSave?.({ summary, selectionMethod: method, selectionNotes: notes });
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="draft-summary">
            Draft summary
            <textarea
              id="draft-summary"
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              className="min-h-24 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm font-normal text-fu-ink"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="selection-method">
            Selection method
            <select
              id="selection-method"
              value={method}
              onChange={(event) => setMethod(event.target.value)}
              className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
            >
              <option value="points">Points</option>
              <option value="lottery">Lottery</option>
              <option value="first_come">First come</option>
              <option value="multi_criteria">Multi criteria</option>
              <option value="blend">Blend</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="selection-notes">
            Selection notes
            <input
              id="selection-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="rounded-fu-md bg-fu-accent px-3 py-2 text-sm text-fu-accent-ink">
              Save draft
            </button>
            <button
              type="button"
              className="rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm text-fu-ink"
              onClick={() => onPublish?.()}
            >
              Publish draft
            </button>
          </div>
          <p className="text-xs text-fu-muted">Saving a draft does not change the public page until it is published.</p>
        </form>
      </section>

      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 className="text-base font-medium text-fu-ink">Cycles</h3>
        <ul className="mt-2 flex flex-col gap-1 text-sm text-fu-body">
          {program.cycles.map((cycle) => (
            <li key={cycle.id}>
              {cycle.name}, {cycle.timezone}, {cycle.publication}, capacity{" "}
              {cycle.capacity === null ? "unknown" : cycle.capacity}
            </li>
          ))}
        </ul>
        <form
          className="mt-3 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            onSaveCycle?.({ name: cycleName, timezone });
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="cycle-name">
            Cycle name
            <input
              id="cycle-name"
              value={cycleName}
              onChange={(event) => setCycleName(event.target.value)}
              className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="cycle-zone">
            Time zone
            <input
              id="cycle-zone"
              value={timezone}
              onChange={(event) => setTimezone(event.target.value)}
              className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal"
            />
          </label>
          <button type="submit" className="rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm text-fu-ink">
            Save cycle on draft
          </button>
        </form>
      </section>

      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 className="text-base font-medium text-fu-ink">Sources</h3>
        <ul className="mt-2 flex flex-col gap-2">
          {program.sources.map((source) => (
            <li key={source.id} className="rounded-fu-md border border-fu-line p-3 text-sm">
              <p className="font-medium text-fu-ink">{source.title}</p>
              <p className="text-fu-muted">
                {source.locator}, {source.importStatus}, {source.reviewStatus}
              </p>
              <p className="mt-1 text-fu-body">{source.originalWording}</p>
              {source.importStatus === "pending_review" ? (
                <div className="mt-2 flex gap-2">
                  <button type="button" className="rounded-fu-md border border-fu-line-strong px-2 py-1" onClick={() => onReviewSource?.(source.id, "accepted")}>
                    Accept source
                  </button>
                  <button type="button" className="rounded-fu-md border border-fu-line-strong px-2 py-1" onClick={() => onReviewSource?.(source.id, "rejected")}>
                    Reject source
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <form
          className="mt-3 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onRegisterSource?.({
              title: sourceTitle,
              url: sourceUrl,
              locator,
              originalWording: wording,
            });
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="source-title">
            Source title
            <input id="source-title" value={sourceTitle} onChange={(event) => setSourceTitle(event.target.value)} className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="source-locator">
            Locator
            <input id="source-locator" value={locator} onChange={(event) => setLocator(event.target.value)} className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="source-wording">
            Original wording
            <textarea id="source-wording" value={wording} onChange={(event) => setWording(event.target.value)} className="min-h-20 rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm font-normal" />
          </label>
          <button type="submit" className="rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm text-fu-ink">
            Register source for review
          </button>
          <p className="text-xs text-fu-muted">Registering a source does not publish it.</p>
        </form>
      </section>

      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 className="text-base font-medium text-fu-ink">Restrictions and naming</h3>
        <ul className="mt-2 text-sm text-fu-body">
          {program.restrictions.map((restriction) => (
            <li key={restriction.id}>
              {restriction.key}: {restriction.summary}
              {restriction.namingTemplate ? `, ${restriction.namingTemplate}` : ""}
            </li>
          ))}
        </ul>
        <form
          className="mt-3 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSaveRestriction?.({ key: restrictionKey, summary: restrictionSummary, namingTemplate });
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="restriction-key">
            Restriction key
            <input id="restriction-key" value={restrictionKey} onChange={(event) => setRestrictionKey(event.target.value)} className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="restriction-summary">
            Restriction summary
            <input id="restriction-summary" value={restrictionSummary} onChange={(event) => setRestrictionSummary(event.target.value)} className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="naming-template">
            Naming template
            <input id="naming-template" value={namingTemplate} onChange={(event) => setNamingTemplate(event.target.value)} className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal" />
          </label>
          <button type="submit" className="rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm text-fu-ink">
            Save restriction on draft
          </button>
        </form>
      </section>

      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 className="text-base font-medium text-fu-ink">Selection criteria</h3>
        <ul className="mt-2 text-sm text-fu-body">
          {program.criteria.map((criterion) => (
            <li key={criterion.id}>
              {criterion.label}, {criterion.maxPoints === null ? "points unknown" : `${criterion.maxPoints} points`},{" "}
              {criterion.evidenceKind}
            </li>
          ))}
        </ul>
        <form
          className="mt-3 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSaveCriterion?.({
              key: criterionLabel.toLowerCase().replaceAll(" ", "-") || "criterion",
              label: criterionLabel,
              evidenceKind: "staff entry",
            });
          }}
        >
          <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="criterion-label">
            Criterion label
            <input id="criterion-label" value={criterionLabel} onChange={(event) => setCriterionLabel(event.target.value)} className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal" />
          </label>
          <button type="submit" className="rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm text-fu-ink">
            Save criterion on draft
          </button>
        </form>
      </section>

      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
        <h3 className="text-base font-medium text-fu-ink">Draft requirements</h3>
        <ul className="mt-2 text-sm text-fu-body">
          {program.requirements.map((requirement) => (
            <li key={requirement.label}>
              {requirement.label}: {requirement.originalWording}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
