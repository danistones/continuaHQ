"use client";

import { useState, type FormEvent } from "react";
import { PILOT_ROLES, PREVIEW_MESSAGE, validatePilot, type FieldErrors } from "@/lib/pilot";

type Result =
  | { kind: "idle" }
  | { kind: "checked" }
  | { kind: "invalid"; errors: FieldErrors }
  | { kind: "blocked"; message: string }
  | { kind: "failed" };

export function PilotForm() {
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = {
      name: String(new FormData(form).get("name") ?? ""),
      email: String(new FormData(form).get("email") ?? ""),
      institution: String(new FormData(form).get("institution") ?? ""),
      role: String(new FormData(form).get("role") ?? ""),
      needs: String(new FormData(form).get("needs") ?? ""),
    };
    const local = validatePilot(payload);
    if (!local.ok) {
      setResult({ kind: "invalid", errors: local.errors });
      return;
    }

    setPending(true);
    setResult({ kind: "idle" });
    try {
      const response = await fetch("/api/pilot", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        accepted?: boolean;
        preview?: boolean;
        message?: string;
        error?: string;
        errors?: FieldErrors;
      };
      if (response.status === 400 && data.errors) {
        setResult({ kind: "invalid", errors: data.errors });
      } else if (data.preview && data.accepted === false) {
        setResult({ kind: "checked" });
      } else if (data.error) {
        setResult({ kind: "blocked", message: data.error });
      } else {
        setResult({ kind: "failed" });
      }
    } catch {
      setResult({ kind: "failed" });
    } finally {
      setPending(false);
    }
  }

  const errors = result.kind === "invalid" ? result.errors : {};

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-busy={pending}
      className="flex flex-col gap-4"
      onInput={() => {
        setResult((current) => (current.kind === "invalid" ? { kind: "idle" } : current));
      }}
    >
      <div className="rounded-fu-md bg-fu-accent-soft px-3 py-3 text-sm leading-6 text-fu-accent-text">
        Preview mode. This form checks your answers on the server and does not store or send them.
      </div>

      <Field label="Name" name="name" error={errors.name} autoComplete="name" />
      <Field label="Work email" name="email" type="email" error={errors.email} autoComplete="email" />
      <Field label="Institution" name="institution" error={errors.institution} autoComplete="organization" />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="pilot-role" className="text-sm font-medium text-fu-ink">
          Role
        </label>
        <select
          id="pilot-role"
          name="role"
          defaultValue=""
          aria-invalid={errors.role ? true : undefined}
          aria-describedby={errors.role ? "pilot-role-error" : undefined}
          className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm text-fu-ink"
        >
          <option value="" disabled>
            Choose a role
          </option>
          {PILOT_ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
        {errors.role ? (
          <p id="pilot-role-error" className="text-sm text-fu-negative-text">
            {errors.role}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="pilot-needs" className="text-sm font-medium text-fu-ink">
          What should a pilot cover? <span className="font-normal text-fu-muted">Optional</span>
        </label>
        <textarea
          id="pilot-needs"
          name="needs"
          rows={4}
          maxLength={500}
          aria-invalid={errors.needs ? true : undefined}
          aria-describedby={errors.needs ? "pilot-needs-error" : undefined}
          className="rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm text-fu-ink"
        />
        {errors.needs ? (
          <p id="pilot-needs-error" className="text-sm text-fu-negative-text">
            {errors.needs}
          </p>
        ) : null}
      </div>

      {errors.form ? <p className="text-sm text-fu-negative-text">{errors.form}</p> : null}

      <p className="text-xs leading-5 text-fu-muted">
        Purpose: to contact you about a pilot. If intake is turned on later, only your name, work email,
        institution, role, and optional note would be kept, and only long enough to respond. This preview
        retains nothing. Do not include student records.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink shadow-fu-button disabled:opacity-60"
      >
        {pending ? "Checking…" : "Request a walkthrough"}
      </button>

      {result.kind === "checked" ? (
        <div role="status" className="rounded-fu-md border border-fu-line bg-fu-sunken px-3 py-3 text-sm leading-6 text-fu-ink">
          <p className="font-medium">Not sent</p>
          <p className="mt-1 text-fu-body">{PREVIEW_MESSAGE}</p>
        </div>
      ) : null}
      {result.kind === "blocked" ? (
        <p role="alert" className="text-sm text-fu-negative-text">
          {result.message}
        </p>
      ) : null}
      {result.kind === "failed" ? (
        <p role="alert" className="text-sm text-fu-negative-text">
          The check did not finish. Nothing was sent. Try again.
        </p>
      ) : null}
    </form>
  );
}

function Field({
  label,
  name,
  error,
  type = "text",
  autoComplete,
}: {
  label: string;
  name: string;
  error?: string;
  type?: string;
  autoComplete: string;
}) {
  const errorId = `${name}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`pilot-${name}`} className="text-sm font-medium text-fu-ink">
        {label}
      </label>
      <input
        id={`pilot-${name}`}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm text-fu-ink"
      />
      {error ? (
        <p id={errorId} className="text-sm text-fu-negative-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}
