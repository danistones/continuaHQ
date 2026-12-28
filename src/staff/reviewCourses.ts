import { termIndex } from "../../program-review/transfer.ts";
import type { ReviewData } from "../../convex/reviewModel.ts";
type Course = ReviewData["courses"][number];
type Row = { c: Course; i: number };
const statuses = [
  "All statuses",
  "In progress",
  "Completed",
  "Self-reported",
  "Multiple attempts",
  "Grade pending",
  "Planned",
  "No credit",
  "Withdrawn",
  "Check sources",
  "Audit",
];
function matches(c: Course, filter: string) {
  if (filter === "All statuses") return true;
  if (filter === "Self-reported") return c.manual;
  if (filter === "Multiple attempts") return c.attempt !== null;
  return c.status === filter;
}
// Counts include all pages after the other filters. A course may satisfy several statuses.
export function courseList(candidates: Row[], status: string, order: string) {
  const statusOptions = statuses.map((value) => ({
    value,
    label:
      value +
      " (" +
      candidates.filter(({ c }) => matches(c, value)).length +
      ")",
  }));
  const rows = candidates
    .filter(({ c }) => matches(c, status))
    .sort((a, b) => {
      const x = termIndex(a.c.term),
        y = termIndex(b.c.term);
      if (x === null || y === null)
        return x === y ? a.i - b.i : x === null ? 1 : -1;
      // Future plans should not obscure courses currently being taken.
      if (
        order === "newest" &&
        (a.c.status === "Planned") !== (b.c.status === "Planned")
      )
        return a.c.status === "Planned" ? 1 : -1;
      return (order === "newest" ? y - x : x - y) || a.i - b.i;
    });
  return { rows, statusOptions };
}
