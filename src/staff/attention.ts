import type { Report } from "./Overview";

export const names = {
  school: "College transcripts",
  teas: "TEAS reports",
  supplemental: "Supporting documents",
  syllabus: "Course syllabi",
};
export const stages = {
  "personal-information": "Personal information",
  colleges: "Colleges",
  pathways: "Pathways",
  documents: "Documents",
  review: "Review",
};

export const minProfiles = 5;
export const minShare = 40;
type Step = Report["students"]["steps"][number]["step"];
export type ReaderIssue = "failed" | "cleanupIssues";
type Alert = { kind: ReaderIssue | Step; count: number; outOf: number };

// Step counts are a current snapshot. Reader issues count live attempts during
// the selected interval, even when a later attempt succeeded.
export function attention({ students, usage }: Report) {
  const pending = students.total - students.completed;
  const { measured, failed, cleanupIssues } = usage.total;
  const alerts: Alert[] = [];
  if (failed) alerts.push({ kind: "failed", count: failed, outOf: measured });
  for (const { step, count } of students.steps
    .filter(
      (item) =>
        item.count >= minProfiles && item.count * 100 >= pending * minShare,
    )
    .sort((a, b) => b.count - a.count)) {
    alerts.push({ kind: step, count, outOf: pending });
  }
  if (cleanupIssues)
    alerts.push({
      kind: "cleanupIssues",
      count: cleanupIssues,
      outOf: measured,
    });
  return alerts;
}

export function affectedReads(usage: Report["usage"], issue: ReaderIssue) {
  return usage.processes
    .filter((row) => row[issue] > 0)
    .sort((a, b) => b[issue] - a[issue])
    .map((row) => {
      const codes = usage.breakdown
        .filter((item) => item.process === row.process && item[issue] > 0)
        .map((item) => ({
          student: item.student,
          count: item[issue],
          attempts: item.measured,
        }))
        .sort(
          (a, b) => b.count - a.count || a.student.localeCompare(b.student),
        );
      const unlinked =
        row[issue] - codes.reduce((sum, item) => sum + item.count, 0);
      return {
        process: row.process,
        count: row[issue],
        attempts: row.measured,
        codes,
        unlinked,
      };
    });
}
