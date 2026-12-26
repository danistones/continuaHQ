import { clueTerms } from "../../program-review/evidenceRegions.ts";
import { checkedReports } from "./reports.ts";
import type { CaseNotes } from "../../program-review/caseNotes.ts";
import { evaluate, type ProofFact } from "../../program-review/record.ts";
import { scoreBand, tally, type Path } from "../../program-review/model.ts";
import type { Catalog } from "../../program-review/transfer.ts";
import type { Reading } from "../../convex/readings.ts";
import {
  intakeOptions as options,
  answerBands,
  generic,
  courseProof,
} from "../../convex/intake.ts";

type Source = {
  requirement?: { key: string; program: string };
  label?: string;
  reading: Reading;
  confirmedAt?: number;
  uploadedAt?: number;
  externalCourses?: string[];
};

const pending: Record<string, string> = {
  first:
    "A financial aid form alone does not establish first-generation status",
  income: "The program must check income eligibility",
  language:
    "Check healthcare fluency, accepted language, letterhead and contact details",
  repeat: "Check the prior application date and program",
  dependent: "Check the relationship and benefit eligibility",
};
export function choiceIds(key: string) {
  if (key === "points-degree") return ["degree", "certificate"];
  if (key === "points-life") return ["first", "income", "foster", "disability"];
  if (key === "points-veteran") return ["veteran", "dependent", "calvet"];
  if (key === "points-courses")
    return options.map((o) => o.id).filter((id) => id.startsWith("course-"));
  return [key.replace(/^points-/, "")];
}
export function selectedLabels(key: string, choices: string[]) {
  return options
    .filter((o) => choiceIds(key).includes(o.id) && choices.includes(o.id))
    .map((o) => o.label);
}
export function compareSaved(
  path: Path,
  files: Source[],
  choices: string[],
  catalog?: Catalog,
  notes?: CaseNotes,
  program: string = generic,
) {
  const confirmed = files.filter((f) => f.uploadedAt || f.confirmedAt);
  const docs = checkedReports(confirmed);
  if (!docs) return null;
  const result = evaluate(
    path,
    {
      docs,
      expected: path.entries.some(
        (e) =>
          e.key === "teas" &&
          e.value.kind === "condition" &&
          e.value.applicability === "required",
      )
        ? ["teas"]
        : [],
      notes,
      externalCourses: confirmed.flatMap((f) => f.externalCourses ?? []),
    },
    [],
    [],
    catalog,
  );
  for (const factor of result.results) {
    const { row, points } = factor;
    const f = row.value;
    const trace: ProofFact[] = factor.trace ?? [];
    const ids = choiceIds(row.key);
    const claims = options.filter((o) => ids.includes(o.id));
    const credited = new Set<number>();
    const hours: ProofFact[] = [];
    const hourValues: number[] = [];
    for (const [fileIndex, doc] of confirmed.entries()) {
      const a = doc.reading.record;
      if (a) {
        if (
          (([
            "points-overall",
            "points-science",
            "points-degree",
            "points-courses",
          ].includes(row.key) &&
            !["teas", "schedule"].includes(a.kind)) ||
            (row.key === "points-teas" && a.kind === "teas")) &&
          !trace.some((t) => t.fileIndex === fileIndex)
        )
          trace.push({
            fileIndex,
            label:
              doc.reading.issuer ||
              doc.label ||
              (a.kind === "teas" ? "TEAS report" : "College transcript"),
            detail: (
              {
                "points-science":
                  "No grades from this transcript counted toward the science GPA.",
                "points-overall":
                  "No grades from this transcript counted toward this GPA.",
                "points-degree":
                  "No eligible award was identified on this transcript.",
                "points-courses":
                  "No supplemental course matched this program.",
                "points-teas": "No eligible test attempt was identified.",
              } as Record<string, string>
            )[row.key],
            usage: "review",
          });
        continue;
      }
      if (doc.requirement && doc.requirement.program !== program) continue;
      const linked = claims.filter(
        (o) =>
          (o.proof && doc.label === o.proof) ||
          (o.id.startsWith("course-") && doc.label === courseProof(o.id)) ||
          (doc.requirement?.program === program &&
            doc.requirement.key === o.id),
      );
      const requirement =
        doc.requirement?.program === program ? doc.requirement.key : undefined;
      const remediation =
        row.key === "points-teas" && requirement === "teas-remediation";
      const courseLink =
        !!requirement &&
        result.matches.some(
          (m) =>
            m.row.key === requirement &&
            (row.key === "points-overall" ||
              (row.key === "points-science" &&
                (catalog?.guidance?.scoring?.scienceKeys.includes(
                  requirement,
                ) ??
                  requirement.startsWith("science-")))),
        );
      const attached = requirement === row.key || remediation || courseLink;
      if (!linked.length && !attached) continue;
      if (!linked.length)
        trace.push({
          fileIndex,
          label: remediation
            ? "Remediation document"
            : courseLink
              ? "Course evidence"
              : "Linked file",
          detail: remediation
            ? "The program must verify approval"
            : "Eligibility needs program review",
          usage: "review",
        });
      for (const o of linked) {
        const kind =
          (
            {
              first: "financial",
              income: "financial",
              calvet: "dependent",
            } as Record<string, string>
          )[o.id] ?? o.id;
        const evidence = doc.reading.clues.filter((c) => c.kind === kind);
        const external = doc.externalCourses?.includes(o.label);
        const selected = choices.includes(o.id);
        if (o.id.startsWith("course-")) {
          const certificate = doc.reading.certificates?.find(
            (entry) => entry.course === o.label,
          );
          const completion = doc.reading.completion;
          trace.push({
            fileIndex,
            page: certificate?.page ?? completion?.page,
            label: o.label,
            detail: external
              ? "Accepted course certificate"
              : certificate
                ? "Course found. Confirm the provider and program acceptance."
                : "No eligible course certificate identified",
            usage: external ? "basis" : "review",
            search: certificate?.course ?? completion?.title,
          });
          continue;
        }
        if (!evidence.length) {
          trace.push({
            fileIndex,
            label: o.label,
            detail:
              o.id === "hours"
                ? "No verified volunteer total. Check the site letter for completed hours."
                : o.id === "language"
                  ? "The letter needs review for fluency in a healthcare setting."
                  : "Required evidence not identified",
            usage: "review",
          });
          continue;
        }
        for (const c of evidence) {
          const label = ["certificate", "veteran", "foster"].includes(o.id)
            ? answerBands[o.id]
            : undefined;
          const index = f.bands.findIndex((b) => b.label === label);
          const counts = selected && index >= 0;
          if (counts) credited.add(index);
          const fact: ProofFact = {
            fileIndex,
            page: c.page,
            label:
              c.hours !== undefined ? c.hours + " volunteer hours" : o.label,
            search: c.hours !== undefined ? String(c.hours) : clueTerms[kind],
            detail: !selected
              ? "Not selected in Documents"
              : counts
                ? "Document match · eligibility pending"
                : (pending[o.id] ?? "Eligibility needs review"),
            usage: counts ? "basis" : "review",
          };
          trace.push(fact);
          if (selected && c.kind === "hours" && c.hours !== undefined) {
            hours.push(fact);
            hourValues.push(c.hours);
          }
        }
      }
    }
    if (trace.length) factor.trace = trace;
    if (points !== null && !(row.key === "points-degree" && points === 0))
      continue;
    let credit: number | null = null;
    if (credited.size) {
      factor.countedBands = [...credited];
      credit = tally(f, [...credited]);
      factor.summary = "Document matched · eligibility pending";
      factor.why =
        "The uploaded evidence matches " +
        [...credited].map((i) => f.bands[i].label).join(", ") +
        ". The program must confirm eligibility.";
    } else if (hours.length) {
      if (
        hours.length > 1 &&
        catalog?.guidance?.scoring?.volunteerAggregate !== "largest"
      ) {
        factor.summary = "Check service dates";
        factor.why =
          "Multiple totals were found. The program needs to rule out overlapping service periods before adding hours.";
        for (const h of hours) h.detail = "Check for overlapping dates";
      } else {
        const total = Math.max(...hourValues);
        const match = scoreBand(f, String(total));
        credit = match.points;
        factor.band = match.band;
        factor.summary = total + " hours documented";
        factor.why =
          match.note ||
          "The letter reports " +
            total +
            " hours. The program must confirm site eligibility, dates and letterhead.";
        hours.forEach((h, i) => {
          if (i === hourValues.indexOf(total)) {
            h.usage = credit === null ? "review" : "basis";
            h.detail =
              credit === null
                ? "Check the scoring band"
                : "Reported service total";
          } else {
            h.usage = "excluded";
            h.detail = "Only the largest total is used";
          }
        });
      }
    } else if (trace.length && factor.summary === "No evidence") {
      factor.summary = "Check supporting files";
      factor.why =
        Array.from(new Set(trace.map((t) => t.detail))).join(". ") + ".";
    }
    if (credit !== null) {
      factor.points = credit;
      factor.provisional = true;
      delete factor.question;
      if (points === null) result.scored++;
      result.subtotal = (result.subtotal ?? 0) + credit;
    }
  }
  return result;
}
export function estimate(...args: Parameters<typeof compareSaved>) {
  const result = compareSaved(...args);
  return result
    ? result.results.flatMap(({ row, points, summary }) =>
        points === null ? [] : [{ title: row.title, points, summary }],
      )
    : null;
}
