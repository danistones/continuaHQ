import {
  eligibilityLabel,
  formatDue,
  formatFigure,
  formatOptionalText,
  requirementStatusLabel,
} from "../../../../../convex/lib/profileDisplay";

export {
  eligibilityLabel,
  formatDue,
  formatFigure,
  formatOptionalText,
  requirementStatusLabel,
};

export function provenanceLabel(
  provenance: "self_reported" | "transcript_parsed" | "student_confirmed" | "staff_verified",
): string {
  if (provenance === "self_reported") return "Self-reported";
  if (provenance === "transcript_parsed") return "Parsed from a transcript, not yet confirmed";
  if (provenance === "student_confirmed") return "Confirmed by the student";
  return "Staff verified";
}

export function publicationLabel(publication: "published" | "unpublished" | "unknown"): string {
  if (publication === "published") return "Published";
  if (publication === "unpublished") return "No longer published";
  return "Publication status unknown";
}
