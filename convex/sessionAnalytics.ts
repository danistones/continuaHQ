// One row per verified student and session. The same reducer powers the
// staff reports and the isolated gallery. No personal fields leave it.
import type { StoredStatus } from "./poolModel.ts";

export type Visit = {
  student: string;
  session: string;
  program: string;
  date: string;
  at: number;
  title: string;
  start: string;
};
export type Progress = {
  began?: number;
  priorProgress?: boolean;
  completed?: number;
  applications: {
    program: string;
    start: number;
    submitted?: number;
    offered?: number;
    status: StoredStatus;
    enrolled?: number;
  }[];
};
export type Period = 0 | 30 | 90;
const counts = () => ({
  students: 0,
  began: 0,
  completed: 0,
  started: 0,
  submitted: 0,
  accepted: 0,
  enrolled: 0,
});
const split = () => ({ all: counts(), first: counts(), returning: counts() });
export type Counts = ReturnType<typeof counts>;

export function wasAdmitted(status: StoredStatus) {
  return [
    "Accepted",
    "Offer declined",
    "Seat confirmed",
    "Session attended",
  ].includes(status);
}

function milestones(profile: Progress, visits: Visit[], after: boolean) {
  const since = after ? visits[0].at : -Infinity;
  const reached = (time?: number, cutoff = since) =>
    time !== undefined && time >= cutoff;
  const began =
    reached(profile.began) ||
    (!after && !!(profile.priorProgress || profile.completed !== undefined));
  const completed = reached(profile.completed);
  let started = false,
    submitted = false,
    accepted = false,
    enrolled = false;
  for (const app of profile.applications) {
    const first = visits.find((v) => v.program === app.program);
    if (!first) continue;
    const cutoff = after ? first.at : -Infinity;
    started ||= reached(app.start, cutoff);
    if (app.submitted === undefined) continue;
    submitted ||= reached(app.submitted, cutoff);
    // Legacy offers have no decision time. Submission after attendance
    // proves a subsequent offer, even when its exact date isn't known.
    const admitted = app.offered !== undefined || wasAdmitted(app.status);
    if (!admitted) continue;
    accepted ||= reached(app.offered ?? app.submitted, cutoff);
    enrolled ||=
      app.status !== "Offer declined" &&
      reached(app.enrolled, Math.max(cutoff, app.offered ?? app.submitted));
  }
  return { began, completed, started, submitted, accepted, enrolled };
}

export function attendanceReport(
  visits: Visit[],
  profiles: Map<string, Progress>,
  today: string,
  days: Period,
  pendingDates: string[] = [],
) {
  // Date filtering uses inclusive Pacific calendar dates, including DST weeks.
  const from = days
    ? new Date(Date.parse(today + "T00:00:00Z") - (days - 1) * 86400000)
        .toISOString()
        .slice(0, 10)
    : "";
  const people = new Map<string, Map<string, Visit>>();
  for (const visit of visits) {
    if (!profiles.has(visit.student) || visit.date > today) continue;
    const history = people.get(visit.student) ?? new Map<string, Visit>();
    const existing = history.get(visit.session);
    if (!existing || existing.at > visit.at) history.set(visit.session, visit);
    people.set(visit.student, history);
  }
  const all = split(),
    since = split();
  const meetings = new Map<
    string,
    {
      title: string;
      date: string;
      start: string;
      first: number;
      returning: number;
    }
  >();
  let attendances = 0;
  for (const [student, history] of people) {
    const ordered = Array.from(history.values()).sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.at - b.at ||
        a.session.localeCompare(b.session),
    );
    const latest = ordered[ordered.length - 1];
    if (latest.date < from) continue;
    const segment = ordered.length > 1 ? "returning" : "first";
    for (const visit of ordered) {
      if (visit.date < from) continue;
      attendances++;
      const { title, date, start } = visit;
      const meeting = meetings.get(visit.session) ?? {
        title,
        date,
        start,
        first: 0,
        returning: 0,
      };
      meeting[visit === ordered[0] ? "first" : "returning"]++;
      meetings.set(visit.session, meeting);
    }
    const profile = profiles.get(student)!;
    for (const group of [all, since]) {
      const events = milestones(profile, ordered, group === since);
      for (const target of [group.all, group[segment]]) {
        target.students++;
        for (const key of Object.keys(events) as (keyof typeof events)[])
          if (events[key]) target[key]++;
      }
    }
  }
  return {
    all,
    since,
    attendances,
    pending: pendingDates.filter((date) => date >= from && date <= today)
      .length,
    meetings: Array.from(meetings.values()).sort(
      (a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start),
    ),
  };
}
export type AttendanceReport = ReturnType<typeof attendanceReport>;
