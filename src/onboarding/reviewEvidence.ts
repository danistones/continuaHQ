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
        "repeat",
      ].includes(c.key)
        ? "college"
        : "matched";
    default:
      return "student";
  }
}
