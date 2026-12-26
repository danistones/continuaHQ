import { v, type Infer } from "convex/values";
import { validDay, type Requirement } from "./programPolicy.ts";
import { applicationStatus, type Criterion } from "./poolModel.ts";

export const settings = v.object({
  name: v.string(),
  opens: v.string(),
  closes: v.string(),
  seats: v.number(),
  confirmBy: v.string(),
  session: v.boolean(),
  sessionDate: v.string(),
  location: v.string(),
});
export type Settings = Infer<typeof settings>;
export type Snapshot = { criteria: Criterion[]; requirements: Requirement[] };
export const termKey = (s: string) =>
  s.trim().replace(/\s+/g, " ").toLowerCase();
export function cohortError(c: Settings) {
  if (!termKey(c.name) || c.name.length > 80)
    return "Enter a cohort name of up to 80 characters.";
  if (!validDay(c.opens) || !validDay(c.closes) || c.closes < c.opens)
    return "Enter valid dates with closing on or after opening.";
  if (!Number.isSafeInteger(c.seats) || c.seats < 1 || c.seats > 100000)
    return "Enter a whole number of seats between 1 and 100,000.";
  if (c.confirmBy && (!validDay(c.confirmBy) || c.confirmBy <= c.closes))
    return "The seat confirmation deadline must follow the application window.";
  if (
    c.session &&
    (!validDay(c.sessionDate) ||
      c.sessionDate <= (c.confirmBy || c.closes) ||
      !c.location.trim() ||
      c.location.length > 250)
  )
    return "Enter a session location and a date after applications and confirmations close.";
  if (!c.session && (c.sessionDate || c.location))
    return "Clear the session details.";
  return "";
}
export function pinned(s: Snapshot) {
  if (!s.criteria.length || !s.requirements.length)
    throw Error(
      "Save program requirements and scoring rules before creating a cohort.",
    );
  if (JSON.stringify(s).length > 120000)
    throw Error(
      "The program configuration is too large. Shorten the evidence lists.",
    );
  return structuredClone(s);
}
export function library(previous: Criterion[], current: Criterion[]) {
  const items = new Map<string, Criterion>();
  for (const item of [...current, ...previous]) {
    const key = termKey(item.title);
    if (!items.has(key)) items.set(key, item);
  }
  return Array.from(items.values()).slice(0, 80);
}
export type Status = Infer<typeof applicationStatus>;
const next: Record<Status, Status[]> = {
  Draft: ["Submitted"],
  Submitted: ["In review", "Needs information"],
  "In review": [
    "Needs information",
    "Reviewed",
    "Waitlisted",
    "Rejected",
    "Accepted",
  ],
  "Needs information": ["In review"],
  Reviewed: ["In review", "Waitlisted", "Rejected", "Accepted"],
  Waitlisted: ["Accepted", "Rejected"],
  Rejected: [],
  Accepted: ["Seat confirmed", "Offer declined"],
  "Seat confirmed": ["Session attended", "Offer declined"],
  "Offer declined": [],
  "Session attended": [],
};
export const holdsSeat = (status: string) =>
  ["Accepted", "Seat confirmed", "Session attended"].includes(status);
export function transitions(status: Status, c?: Settings) {
  return next[status].filter((to) =>
    to === "Session attended" ? c?.session : to !== "Accepted" || !!c,
  );
}
export function statusError(
  from: Status,
  to: Status,
  c: Settings | undefined,
  taken: number,
  request?: string,
) {
  if (!transitions(from, c).includes(to))
    return "Invalid status transition for this cohort.";
  if (to === "Accepted" && c && taken >= c.seats)
    return "All seats are held. Use the waitlist or increase capacity.";
  if (to === "Needs information" && (!request?.trim() || request.length > 300))
    return "Describe the missing item in up to 300 characters.";
  return "";
}
