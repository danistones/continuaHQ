/** Display helpers. They format engine results and do not compute eligibility or GPA. */

export function displayDate(value: string | null | undefined): string {
  return value ? value : "Unknown";
}

export function displayGpa(value: number | null): string {
  if (value === null) return "Unknown";
  return value.toFixed(2);
}

export function displayPoints(value: number | null): string {
  if (value === null) return "Not awarded";
  return String(value);
}

export function statusLabel(status: string): string {
  if (status === "in_progress") return "In progress";
  if (status === "needs_review") return "Needs review";
  if (status === "not_yet") return "Not yet";
  if (status === "on_track") return "On track";
  if (status === "planned") return "Planned";
  if (status === "met") return "Met";
  if (status === "missing") return "Missing";
  if (status === "eligible") return "Eligible on current evidence";
  return status;
}

export function scopeLabel(scope: string): string {
  if (scope === "prerequisites") return "Prerequisite GPA";
  if (scope === "science") return "Science GPA";
  if (scope === "cumulative") return "Cumulative GPA";
  return scope;
}
