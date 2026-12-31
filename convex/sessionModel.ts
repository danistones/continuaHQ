import { v, type Infer } from "convex/values";
import { validDay } from "./programPolicy.ts";

export const manualInput = {
  programId: v.id("programs"),
  sessionId: v.id("infoSessions"),
  revision: v.number(),
  interestProgramId: v.id("programs"),
  email: v.string(),
  firstName: v.string(),
  lastName: v.string(),
  phone: v.string(),
};
export const maxSessionName = 100;
export function mainProgramName(department: string) {
  return department.trim() === "Nursing"
    ? "Associate’s of Nursing"
    : department.trim();
}
export function sessionName(name: string | undefined, department: string) {
  return name?.trim().replace(/\s+/g, " ") || mainProgramName(department);
}
export const details = v.object({
  name: v.optional(v.string()),
  date: v.string(),
  start: v.string(),
  end: v.string(),
  mode: v.union(v.literal("In person"), v.literal("Online")),
  place: v.string(),
  link: v.string(),
});
export type Details = Infer<typeof details>;
export const sessionZone = "America/Los_Angeles";
const pacific = new Intl.DateTimeFormat("sv-SE", {
  timeZone: sessionZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function pacificParts(time: number) {
  return Object.fromEntries(
    pacific.formatToParts(time).map((p) => [p.type, p.value]),
  );
}

// A California wall time has one matching instant except near a DST change.
// Reject both nonexistent and ambiguous times instead of silently rescheduling.
function instant(date: string, time: string) {
  if (!validDay(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const wall = Date.parse(date + "T" + time + ":00Z");
  const matches = [7, 8]
    .map((h) => wall + h * 3600000)
    .filter((t) => {
      const parts = pacificParts(t);
      return (
        [parts.year, parts.month, parts.day].join("-") === date &&
        parts.hour + ":" + parts.minute === time
      );
    });
  return matches.length === 1 ? matches[0] : null;
}

export function sessionWindow(d: Details) {
  if (d.name && d.name.trim().length > maxSessionName)
    return "Use a session name of 100 characters or fewer.";
  const startsAt = instant(d.date, d.start),
    endsAt = instant(d.date, d.end);
  if (startsAt === null || endsAt === null)
    return "Choose a valid date and Pacific times outside a clock change.";
  if (endsAt <= startsAt) return "Choose an end time later on the same day.";
  if (d.place.length > 180 || !d.place.trim())
    return d.mode === "Online"
      ? "Enter the meeting platform."
      : "Enter the building and room.";
  if (d.mode === "Online") {
    let url;
    try {
      url = new URL(d.link);
    } catch {}
    if (
      !url ||
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      d.link.length > 2048
    )
      return "Enter an HTTPS meeting link without embedded credentials.";
  } else if (d.link) return "Remove the meeting link for an in-person session.";
  return { startsAt, endsAt };
}

export type Window = {
  startsAt: number;
  endsAt: number;
  closed: boolean;
  openedAt?: number;
};

export function submissionOpens(d: Pick<Window, "startsAt" | "openedAt">) {
  const automatic = d.startsAt + 90 * 60_000;
  return Math.min(d.openedAt ?? automatic, automatic);
}

export function canOpenNow(d: Window, now: number) {
  return (
    sessionState(d, now) === "Scheduled" &&
    formDeadline(now) === formDeadline(d.endsAt)
  );
}

export function cleanCode(code: string) {
  return code.toUpperCase().replace(/[\s\p{Pd}\u2212\u200B\uFEFF]/gu, "");
}
export function displayCode(code: string) {
  return (
    cleanCode(code)
      .match(/.{1,4}/g)
      ?.join("-") ?? ""
  );
}
// The exclusive cutoff is the next Pacific midnight. Advance the calendar
// date before resolving the time zone, since a local day can be 23 or 25 hours.
export function formDeadline(endsAt: number) {
  const { year, month, day } = pacificParts(endsAt);
  const next = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day) + 1),
  );
  return instant(next.toISOString().slice(0, 10), "00:00") ?? endsAt;
}
export function sessionState(d: Window, now: number) {
  return d.closed || now >= formDeadline(d.endsAt)
    ? "Closed"
    : now < submissionOpens(d)
      ? "Scheduled"
      : "Open";
}

// Only roles responsible for program administration may receive contact lists.
export function canReadAttendance(role: string) {
  return [
    "program_administrator",
    "program_director",
    "program_co_director",
    "program_coordinator",
  ].includes(role);
}
