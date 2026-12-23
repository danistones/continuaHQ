import { waitingForGrade } from "../../convex/evidence.ts";
import type { Reading } from "../../convex/readings";
type Course = NonNullable<Reading["record"]>["courses"][number];

function termOrder(term: string) {
  const seasons = ["winter", "spring", "summer", "fall"];
  return (
    Number(term.match(/\d{4}/)?.[0] ?? 0) * 10 +
    seasons.findIndex((season) => term.toLowerCase().includes(season))
  );
}

export function groupCourses(courses: Course[]) {
  const terms = new Map<string, Course[]>(),
    pending: Course[] = [];
  for (const c of [...courses].sort(
    (a, b) => termOrder(b.term) - termOrder(a.term),
  )) {
    if (waitingForGrade(c)) {
      pending.push(c);
      continue;
    }
    const group = terms.get(c.term) ?? [];
    group.push(c);
    terms.set(c.term, group);
  }
  return { pending, terms: [...terms] };
}
