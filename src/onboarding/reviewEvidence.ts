import {
  attemptKey,
  postedGrade,
} from "../../program-review/courseIdentity.ts";
import type { Course } from "../../program-review/record.ts";

// Separate what a student can fix from a decision reserved for admissions.
// A matched form may still leave a question about eligibility.
export function reviewGroup(c: { status: string; key: string }) {
  switch (c.status) {
    case "pending_grade":
      return "grade";
    case "award_review":
    case "review":
      return "college";
    case "found":
      return [
        "income",
        "first",
        "dependent",
        "calvet",
        "disability",
        "language",
        "hours",
        "repeat",
      ].includes(c.key)
        ? "college"
        : "matched";
    default:
      return "student";
  }
}

// The profile tracks what the original transcripts still need. A later
// posted grade resolves an earlier blank, but a student edit cannot do so.
export function awaitingTranscriptGrades(courses: Course[]) {
  const graded = new Set(
    courses
      .filter((c) => postedGrade(c.grade))
      .map(attemptKey)
      .filter(Boolean),
  );
  const pending = new Map<string, Course>();
  courses.forEach((c, index) => {
    const key = attemptKey(c);
    if (!postedGrade(c.grade) && !(key && graded.has(key)))
      pending.set(key ?? String(index), c);
  });
  return [...pending.values()];
}
