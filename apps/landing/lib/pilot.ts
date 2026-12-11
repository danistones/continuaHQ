export const PILOT_ROLES = [
  "Nursing program director",
  "Admissions staff",
  "Counselor",
  "College administrator",
  "Other",
] as const;

export type PilotRole = (typeof PILOT_ROLES)[number];

export type PilotField = "name" | "email" | "institution" | "role" | "needs" | "form";

export type FieldErrors = Partial<Record<PilotField, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validatePilot(input: unknown): { ok: true } | { ok: false; errors: FieldErrors } {
  if (!isRecord(input)) {
    return { ok: false, errors: { form: "Submit the inquiry as a form." } };
  }

  const errors: FieldErrors = {};
  const name = text(input.name);
  const email = text(input.email);
  const institution = text(input.institution);
  const role = text(input.role);
  const needs = text(input.needs);

  if (name.length < 2 || name.length > 80) {
    errors.name = "Enter your name (2–80 characters).";
  }
  if (!EMAIL.test(email) || email.length > 120) {
    errors.email = "Enter a valid work email.";
  }
  if (institution.length < 2 || institution.length > 120) {
    errors.institution = "Enter your college or district.";
  }
  if (!PILOT_ROLES.includes(role as PilotRole)) {
    errors.role = "Choose a role.";
  }
  if (needs.length > 500) {
    errors.needs = "Keep the note to 500 characters.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true };
}

export const PREVIEW_MESSAGE =
  "Nothing was sent. This page is in preview, so the inquiry was not stored and was not delivered. A pilot request can go out only after an approved contact channel is connected.";
