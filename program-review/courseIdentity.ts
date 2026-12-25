import type { SourceDoc, Course } from "./record.ts";
import { college, termIndex } from "./transfer.ts";

type Identity = { campus?: string; term?: string; code?: string };

export function teachingCollege(value = "") {
  const clean = value.trim().replace(/\s+/g, " ");
  const expanded = college(clean.toUpperCase());
  return expanded === clean.toUpperCase() ? clean : expanded;
}

export function academicTerm(term = "") {
  const clean = term.trim().replace(/\s+/g, " ");
  const match = /^(winter|spring|summer|fall) (\d{4})$/i.exec(clean);
  if (!match) return clean;
  return (
    match[1][0].toUpperCase() + match[1].slice(1).toLowerCase() + " " + match[2]
  );
}

// Only normalize padding on a department's numeric course number. Retain
// honors, lab and sequence suffixes, embedded digits and distinct campuses.
export function subjectKey(c: Identity) {
  const school = teachingCollege(c.campus).toLowerCase();
  const code = (c.code ?? "")
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/^([A-Z]+)-?0*(\d+)([A-Z]*)$/, "$1$2$3");
  if (
    !school ||
    /^(unknown( college)?|schedule|n\/?a|unspecified|not reported)$/.test(
      school,
    ) ||
    !code ||
    /^(UNKNOWN|N\/?A|NONE|UNSPECIFIED|[-—]+)$/.test(code)
  )
    return;
  return JSON.stringify([school, code]);
}

export function attemptKey(c: Identity) {
  const subject = subjectKey(c);
  const term = termIndex(academicTerm(c.term));
  return subject && term !== null ? subject + ":" + term : undefined;
}

export function postedGrade(grade?: string) {
  const value = grade?.trim().toUpperCase();
  return value && !["IP", "IN PROGRESS", "I", "RD"].includes(value)
    ? value
    : undefined;
}

// Never add the same issuer's cumulative totals twice. Use only original
// readings for estimates. Do not use student edits to resolve conflicting facts.
export function reconcileReports(reports: SourceDoc[]) {
  const docs = new Map<string, SourceDoc>();
  const seen = new Set<string>();
  for (const report of reports) {
    if (report.kind === "schedule") continue;
    if (report.kind === "teas") {
      const existing = docs.get(report.kind);
      if (!existing) {
        const attempts = report.exams ?? [];
        if (
          attempts.some((exam, i) =>
            attempts
              .slice(0, i)
              .some((e) => e.date === exam.date && e.score !== exam.score),
          )
        )
          return null;
        docs.set(report.kind, report);
      } else {
        const attempts = [...(existing.exams ?? [])];
        const original = attempts.length;
        for (const exam of report.exams ?? []) {
          const known = attempts.find((e) => e.date === exam.date);
          if (known && known.score !== exam.score) return null;
          if (!known) attempts.push(exam);
        }
        if (
          original === attempts.length &&
          original === (report.exams ?? []).length
        )
          return null;
        docs.set(report.kind, { ...existing, exams: attempts });
      }
      continue;
    }
    const previous = docs.get(report.kind);
    if (previous) {
      // A second PDF is never a second cumulative GPA. Only combine compatible
      // reports. Each attempt retains its own file and page after reconciliation.
      if (
        !report.courses.length ||
        !previous.courses.length ||
        previous.unitSystem !== report.unitSystem ||
        previous.total?.points !== report.total?.points ||
        previous.total?.units !== report.total?.units ||
        (!!previous.noAwardPage && report.awards?.length) ||
        (!!report.noAwardPage && previous.awards?.length)
      )
        return null;
      const courses = [...previous.courses, ...report.courses];
      if (courses.some((c) => !attemptKey(c))) return null;
      docs.set(report.kind, {
        ...previous,
        courses,
        awards: [...(previous.awards ?? []), ...(report.awards ?? [])],
        transfers: [...(previous.transfers ?? []), ...(report.transfers ?? [])],
        campuses: [
          ...new Set([
            ...(previous.campuses ?? []),
            ...(report.campuses ?? []),
            ...courses.map((c) => c.campus),
          ]),
        ],
        repeatPage: previous.repeatPage ?? report.repeatPage,
      });
      continue;
    }
    docs.set(report.kind, report);
  }
  const result: SourceDoc[] = [];
  for (const report of docs.values()) {
    if (report.kind === "teas") {
      result.push(report);
      continue;
    }
    const courses: Course[] = [];
    const positions = new Map<string, number>();
    for (const course of report.courses) {
      const key = attemptKey(course);
      if (!key) {
        courses.push(course);
        continue;
      }
      const index = positions.get(key);
      if (index === undefined) {
        // Different issuers may both include transfer credit in their totals.
        if (seen.has(key)) return null;
        seen.add(key);
        positions.set(key, courses.length);
        courses.push(course);
        continue;
      }
      const old = courses[index];
      const a = postedGrade(old.grade),
        b = postedGrade(course.grade);
      if (
        old.units !== course.units ||
        (a && b && a !== b) ||
        (old.inPersonLab != null &&
          course.inPersonLab != null &&
          old.inPersonLab !== course.inPersonLab) ||
        (old.rankingCategory &&
          course.rankingCategory &&
          old.rankingCategory !== course.rankingCategory)
      )
        return null;
      if (!a && b) courses[index] = course;
    }
    result.push({ ...report, courses });
  }
  // Legacy schedules may supply a plan, never a second attempt or a grade.
  const scheduled = reports.filter((r) => r.kind === "schedule");
  if (scheduled.length) {
    const courses = scheduled
      .flatMap((d) => d.courses)
      .filter((course) => {
        const key = attemptKey(course);
        if (!key) return true;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    result.push({ ...scheduled[0], courses });
  }
  return result;
}
