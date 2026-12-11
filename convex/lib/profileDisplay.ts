/** Display helpers for stored profile figures. Missing stays unknown. */

export function formatFigure(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "Unknown";
  return String(value);
}

export function formatOptionalText(value: string | null | undefined): string {
  if (value === null || value === undefined || value.trim() === "") return "Unknown";
  return value;
}

export function formatDue(dueAt: number | null | undefined): string {
  if (dueAt === null || dueAt === undefined) return "Due date unknown";
  return new Date(dueAt).toLocaleDateString("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function requirementStatusLabel(
  status: "met" | "unmet" | "unknown" | "needs_review" | string,
): string {
  if (status === "met") return "Met";
  if (status === "unmet") return "Not met";
  if (status === "needs_review") return "Needs review";
  return "Unknown";
}

export function eligibilityLabel(
  status: "meets_published_requirements" | "does_not_meet" | "unknown" | "needs_review" | string,
): string {
  if (status === "meets_published_requirements") return "Meets published requirements";
  if (status === "does_not_meet") return "Does not meet published requirements";
  if (status === "needs_review") return "Needs review";
  return "Unknown";
}

export function taskDedupeKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

export const RETENTION_EXCEPTIONS = [
  "Audit records of account actions stay until the retention period ends.",
  "Consent receipts stay so a later review can show what was shared.",
  "A submitted application snapshot, if one exists, stays with that submission.",
] as const;

export const CORRECTABLE_FIELDS = ["institutionName", "code", "title", "units", "grade", "term"] as const;

export type CorrectableField = (typeof CORRECTABLE_FIELDS)[number];
