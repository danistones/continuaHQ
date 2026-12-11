"use client";

import { useState, type FormEvent } from "react";
import { FieldInput } from "@ingot/axon/FieldInput";
import {
  CONFIRMATION_QUESTIONS,
  EMPTY_ANSWERS,
  answersComplete,
  type ConfirmationAnswers,
} from "./model";

export function ConfirmationForm({
  versionLabel,
  contentHash,
  initialAnswers,
  initialNotes,
  disabled,
  incomplete,
  onSubmit,
}: {
  versionLabel: string;
  contentHash: string;
  initialAnswers?: ConfirmationAnswers | null;
  initialNotes?: string;
  disabled?: boolean;
  incomplete?: boolean;
  onSubmit?: (answers: ConfirmationAnswers, notes: string) => Promise<void> | void;
}) {
  const [answers, setAnswers] = useState<ConfirmationAnswers>(initialAnswers ?? EMPTY_ANSWERS);
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [localIncomplete, setLocalIncomplete] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!answersComplete(answers)) {
      setLocalIncomplete(true);
      return;
    }
    setLocalIncomplete(false);
    await onSubmit?.(answers, notes);
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={submit} aria-labelledby="confirmation-heading">
      <h2 id="confirmation-heading" className="text-lg font-medium text-fu-ink">
        Data confirmation
      </h2>
      <p className="text-sm leading-6 text-fu-body">
        Confirm that this published page or track is accurate before an authorized approver signs the immutable version.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldInput label="Published version" value={versionLabel} />
        <FieldInput label="Content hash" value={contentHash} />
      </div>
      <fieldset className="flex flex-col gap-3" disabled={disabled}>
        <legend className="text-sm font-medium text-fu-ink">Confirmation questionnaire</legend>
        {CONFIRMATION_QUESTIONS.map((question) => (
          <label key={question.key} className="flex items-start gap-3 text-sm leading-6 text-fu-ink">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              checked={answers[question.key]}
              onChange={(event) =>
                setAnswers((current) => ({ ...current, [question.key]: event.target.checked }))
              }
            />
            <span>{question.prompt}</span>
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink" htmlFor="confirmation-notes">
        Confirmation notes
        <textarea
          id="confirmation-notes"
          value={notes}
          disabled={disabled}
          onChange={(event) => setNotes(event.target.value)}
          className="min-h-24 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm font-normal text-fu-ink"
        />
      </label>
      {incomplete || localIncomplete ? (
        <p role="alert" className="text-sm text-fu-ink">
          Confirm every statement before an approver can sign this version.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={disabled}
        className="inline-flex h-11 w-full items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink disabled:opacity-60 sm:w-auto"
      >
        Save confirmation
      </button>
    </form>
  );
}
