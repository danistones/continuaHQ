import { portals } from "./portalRoutes.ts";

// Carry only a known program identifier across Clerk and portal origins.
export const pilotSlug = "lbcc/adn";
export function comparisonIntent(search: string) {
  return new URLSearchParams(search).get("compare") === pilotSlug
    ? "?compare=" + pilotSlug
    : "";
}
export function comparisonURL(live: boolean) {
  return (
    (live ? portals.student + "/home" : "/student/home") +
    "?compare=" +
    pilotSlug
  );
}
export function recordDestination(
  step: string,
  confirmed: boolean,
  studentHost: boolean,
) {
  const prefix = studentHost ? "" : "/student";
  if (confirmed) return null;
  if (step === "colleges" || step === "pathways")
    return prefix + "/onboarding/" + step;
  if (step === "home") return prefix + "/documents";
  if (step === "personal-information" || step === "personal")
    return prefix + "/onboarding/personal-information";
  return prefix + "/onboarding/documents";
}

// An allowlisted view survives the email challenge. No caller-supplied URLs.
export function studentReturnPath(search: string) {
  if (new URLSearchParams(search).get("view") === "points")
    return "/student/points";
  return new URLSearchParams(search).get("view") === "record"
    ? "/student/record"
    : "/student" + comparisonIntent(search);
}
