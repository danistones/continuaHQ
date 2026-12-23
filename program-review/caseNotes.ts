// Private, record-specific guidance. No note may create a program decision.
import type { Course, SourceDoc, ComparisonResult } from "./record.ts";
import type { Path } from "./model.ts";

const categories = {
  language: "language",
  literature: "literature",
  accounting: "accounting",
  advancedStatistics: "advanced statistics",
};
export type RankingCategory = keyof typeof categories;
type Attempt = Pick<Course, "campus" | "code" | "term" | "units">;
type Answer = Attempt & { requirement: string; supplement?: string };
export type CaseNotes = {
  revision: string;
  matches: Answer[];
  rankingExclusions: RankingCategory[];
};
const same = (a: Attempt, b: Attempt) =>
  a.code === b.code &&
  a.campus === b.campus &&
  a.term === b.term &&
  a.units === b.units;
export function answerFor(
  notes: CaseNotes | undefined,
  key: string,
  c: Course,
) {
  return notes?.matches.find((a) => a.requirement === key && same(a, c));
}
export function rankingNote(notes?: CaseNotes) {
  return notes?.rankingExclusions.length
    ? "Your ranking notes exclude " +
        new Intl.ListFormat("en").format(
          notes.rankingExclusions.map((k) => categories[k]),
        ) +
        ". These exclusions do not change the cumulative minimum. "
    : "";
}
// Only emit a bounded projection of known fields. Free-form inputs, document
// hashes and reviewer identities must never appear in the generated preview.
export function readCaseNotes(
  notes: CaseNotes,
  path: Path,
  docs: SourceDoc[],
): CaseNotes {
  const invalid = () => {
    throw Error(
      "Check the private answers against this revision and these transcripts.",
    );
  };
  if (
    !path.digest ||
    notes.revision !== path.digest ||
    !Array.isArray(notes.matches) ||
    !Array.isArray(notes.rankingExclusions) ||
    !notes.rankingExclusions.every(
      (k) => typeof k === "string" && Object.hasOwn(categories, k),
    )
  )
    invalid();
  const attempts = docs
    .filter((d) => ["district", "lbcc", "ucla"].includes(d.kind))
    .flatMap((d) => d.courses);
  const matches = notes.matches.map(
    ({ requirement, campus, code, term, units, supplement }) => {
      const row = path.entries.find((e) => e.key === requirement);
      const match = { requirement, campus, code, term, units };
      if (attempts.filter((c) => same(match, c)).length !== 1) invalid();
      if (
        row?.value.kind === "factor" &&
        requirement === "points-courses" &&
        row.value.bands.some((b) => b.label === supplement)
      )
        return { ...match, supplement };
      if (row?.value.kind !== "course" || supplement !== undefined) invalid();
      return match;
    },
  );
  if (
    matches.some((a, i) =>
      matches
        .slice(0, i)
        .some((b) => a.requirement === b.requirement && same(a, b)),
    )
  )
    invalid();
  return {
    revision: path.digest,
    matches,
    rankingExclusions: [...new Set(notes.rankingExclusions)],
  };
}

export function draftEmail(result: ComparisonResult, signature = "") {
  const questions: string[] = [];
  const labs: string[] = [];
  for (const m of result.matches) {
    if (!m.question) continue;
    if (m.labOnly && m.attempt) {
      const a = m.attempt;
      const names: Record<string, string> = {
        LACC: "Los Angeles City College",
        ELAC: "East Los Angeles College",
      };
      labs.push(
        a.code + " at " + (names[a.campus] ?? a.campus) + " (" + a.term + ")",
      );
    } else questions.push(m.question);
  }
  if (labs.length)
    questions.push(
      "What documentation, if any, should I provide to verify in-person lab attendance for " +
        new Intl.ListFormat("en").format(labs) +
        "?",
    );
  for (const factor of result.results)
    if (factor.question) questions.push(factor.question);
  const items = [...new Set(questions)];
  const cohort = result.cohort ? result.cohort + " " : "";
  const subject =
    "Subject: " +
    cohort +
    result.pathName +
    " — " +
    (labs.length &&
    items.length === 2 &&
    result.results.some((f) => f.question && f.row.key === "points-overall")
      ? "lab documentation and GPA calculation"
      : "application requirements");
  const body = [
    "Dear " + result.shortName + " Nursing Admissions Team,",
    "I’m preparing my application for the " +
      cohort +
      result.pathName +
      " program at " +
      result.college +
      ". Could you please clarify the following?",
    ...items.map((q, i) => i + 1 + ". " + q),
    "Thank you for your time and guidance.",
    "Best regards,",
  ].join("\n\n");
  return {
    count: items.length,
    subject,
    body,
    text: items.length
      ? subject +
        "\n\n" +
        body +
        "\n" +
        (signature.trim().replace(/\s+/g, " ") || "[Your name]")
      : "",
  };
}
