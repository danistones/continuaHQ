// Input boundary shared by the student preview and a future staff review.
// No identity, contact fields, uploaded bytes, or user-entered simulator points.
import {
  awardBand,
  pilotCalculation,
  emptyCalculation,
} from "../convex/calculation.ts";
import {
  meetsCourseMinimum,
  rangeGpa,
  supplementalMinimum,
} from "../convex/programPolicy.ts";
import {
  mappedRules,
  resolveRule,
  questionFor,
  type Articulation,
} from "./articulation.ts";
import {
  answerFor,
  rankingNote,
  type CaseNotes,
  type RankingCategory,
} from "./caseNotes.ts";
import {
  lookup,
  college,
  lbcc,
  statusText,
  guidanceFor,
  supplementalMatch,
  normalize,
  type Catalog,
} from "./transfer.ts";
import { compareCourse } from "./comparison.ts";
import { ofKind, scoreBand, tally, type Entry, type Path } from "./model.ts";
export type FileKind =
  `college:${string}` | "ucla" | "lbcc" | "district" | "teas" | "schedule";
export type Course = {
  fileIndex?: number;
  code: string;
  title?: string;
  campus: string;
  units: number;
  term: string;
  catalogYear?: string;
  rankingCategory?: RankingCategory;
  page: number;
  grade?: string;
  completed?: string;
  inPersonLab?: boolean;
};
type Exam = { fileIndex?: number; date: string; score: number; page: number };
export type SourceDoc = {
  fileIndex?: number;
  kind: FileKind;
  courses: Course[];
  campuses?: string[];
  total?: { points: number; units: number; page: number };
  unitSystem?: "quarter" | "semester";
  transfers?: { campus: string; page: number }[];
  repeatPage?: number;
  noAwardPage?: number;
  checkAwardPage?: number;
  awards?: {
    fileIndex?: number;
    title: string;
    field: "other" | "unknown" | "healthcare";
    level: "MS" | "BS" | "AS" | "certificate" | "other";
    date: string;
    page: number;
  }[];

  exams?: Exam[];
};
// Attendance comes from onboarding, independently of what was uploaded.
export type AcademicRecord = {
  docs: SourceDoc[];
  expected: FileKind[];
  attended?: string[];
  notes?: CaseNotes;
  externalCourses?: string[];
};
export function campuses(doc: SourceDoc) {
  return doc.campuses ?? [...new Set(doc.courses.map((c) => c.campus))];
}
export const fileLabel: Record<FileKind, string> = {
  lbcc: "LBCC transcript",
  ucla: "UCLA transcript",
  district: "LACCD transcript",
  schedule: "In-progress courses",
  teas: "ATI TEAS report",
};

export type Status = "met" | "review" | "planned" | "missing" | "unmet";
type Found = Course & { source: FileKind };
export type Match = {
  row: Entry<"course">;
  attempt?: Found;
  // Evidence review can remain open after the academic match is complete.
  status: Status;
  courseMatched?: boolean;
  reason: string;
  detail: string;
  crosswalk?: string;
  labOnly?: boolean;
  question?: string;
  mapping?: string[];
  basis?: string;
  usableForEstimate?: boolean;
  lowGradeMatch?: boolean;
};
export type ProofFact = {
  reviewKey?: string;
  section?: "awards";
  calculation?: string;
  fileIndex?: number;
  page?: number;
  label: string;
  detail: string;
  search?: string;
  usage: "basis" | "excluded" | "review";
};
export type FactorResult = {
  numericValue?: number;
  trace?: ProofFact[];
  band?: string;
  formula?: string;
  // Keep counted subjects available for deduplication with questionnaire choices.
  countedBands?: number[];
  row: Entry<"factor">;
  points: number | null;
  summary: string;
  why: string;
  references: string[];
  question?: string;
  provisional?: boolean;
};
const sourceLine = (key: FileKind, page: number) =>
  (key.startsWith("college:") ? key.slice(8) + " transcript" : fileLabel[key]) +
  " · p. " +
  page;
export const cite = (a: Found) => sourceLine(a.source, a.page);
const valuePoint: Record<string, number> = { A: 4, B: 3, C: 2, D: 1, F: 0 };
function gradeWeights(catalog?: Catalog): Record<string, number> {
  const scale = catalog?.guidance?.scoring?.gradeScale;
  return scale
    ? Object.fromEntries(scale.map((g) => [g.grade, g.points]))
    : valuePoint;
}

function match(
  row: Entry<"course">,
  courses: Found[],
  revision: string,
  rules: Articulation[],
  deadline?: string,
  notes?: CaseNotes,
  catalog?: Catalog,
): Match {
  const guidance = guidanceFor(catalog);
  const candidates = (guidance.courseMappings ?? []).filter(
    (m) => m.requirement === row.key,
  );
  // A program can name a sending campus for estimates even when the
  // catalog has no descriptor. This is not a transfer or lab approval.
  const planningMatch = (course: Course) =>
    candidates.some(
      (m) =>
        !!m.estimateCampus &&
        college(m.estimateCampus) === college(course.campus) &&
        normalize(m.code) === normalize(course.code),
    );
  const rule = row.value;
  const evidenceByCourse = new Map(
    courses.flatMap((a) =>
      catalog && a.campus !== guidance.shortName
        ? [
            [
              a,
              lookup(
                catalog,
                a.campus,
                catalog.school ?? lbcc,
                a.code,
                a.term,
                row.key,
              ),
            ] as const,
          ]
        : [],
    ),
  );
  const choices = courses.filter(
    (a) =>
      ["shared", "note", "sequence", "term"].includes(
        evidenceByCourse.get(a)?.kind ?? "",
      ) ||
      !!answerFor(notes, row.key, a) ||
      mappedRules(rules, revision, row.key, a).length > 0 ||
      rule.options.some((o) => o.code === a.code) ||
      candidates.some((m) => m.code === a.code) ||
      planningMatch(a),
  );
  const a = choices.find((c) => c.grade) ?? choices[0];
  const finding = evidenceByCourse.get(a);
  const base = { row, attempt: a };
  if (!a) {
    const combined = courses.find(
      (c) => evidenceByCourse.get(c)?.kind === "excluded",
    );
    if (combined)
      return {
        row,
        attempt: combined,
        status: "unmet",
        reason: "Combined A&P",
        detail: evidenceByCourse.get(combined)!.message,
        mapping: [statusText()],
      };
  }
  if (finding?.kind === "excluded" && choices.length === 1)
    return {
      ...base,
      status: "unmet",
      reason: "Combined A&P",
      detail: finding.message,
      mapping: [statusText()],
    };
  if (!a)
    return {
      ...base,
      status: "missing",
      reason: "No course found",
      detail:
        "The available records do not show this requirement. Check for an omitted transcript or a differently numbered course before enrolling.",
    };
  if (choices.length > 1)
    return {
      ...base,
      status: "review",
      reason: "Multiple attempts",
      detail:
        "Check which attempt counts before assigning credit or calculating the science GPA.",
    };
  if (row.issue)
    return {
      ...base,
      status: "review",
      reason: "Policy review",
      detail: row.issue,
    };
  if (!a.grade)
    return {
      ...base,
      status: "planned",
      reason: "Final grade needed",
      detail:
        "Supply the final transcript before applying. A schedule does not establish completion." +
        (a.campus === guidance.shortName
          ? ""
          : rule.lab === "inPerson"
            ? " The college also needs to review the outside course and lab."
            : " The college also needs to review the outside course."),
    };
  const weights = gradeWeights(catalog);
  if (
    !Object.hasOwn(weights, a.grade) ||
    (rule.grade && !Object.hasOwn(weights, rule.grade)) ||
    a.units <= 0
  )
    return {
      ...base,
      status: "review",
      reason: "Check credit",
      detail:
        "Confirm the grade notation, credit and any repeat policy before counting this course.",
    };
  const outside = a.campus !== guidance.shortName;
  const decision = resolveRule(
    mappedRules(rules, revision, row.key, a),
    a,
    deadline,
  );
  if (rule.grade && weights[a.grade] < weights[rule.grade])
    return {
      ...base,
      status: "unmet",
      reason: "Grade below " + rule.grade,
      lowGradeMatch:
        !outside ||
        decision.state === "equivalent" ||
        (decision.state === "unknown" &&
          (finding?.kind === "shared" ||
            finding?.kind === "note" ||
            !!answerFor(notes, row.key, a))),
      detail: "Confirm repeat and replacement options with the program.",
    };
  if (rule.lab === "inPerson" && a.inPersonLab === false)
    return {
      ...base,
      status: "unmet",
      reason: "Lab format",
      detail: "The recorded lab does not meet the in-person lab rule.",
    };
  if (outside && decision.state === "notEquivalent") {
    return {
      ...base,
      status: "unmet",
      reason: "Not equivalent",
      detail:
        "The documented decision excludes this course for this requirement and catalog year.",
      mapping: decision.evidence,
    };
  }
  const year = Number(a.term.slice(-4)),
    end = Number(deadline?.slice(0, 4));
  const cutoff = deadline ? new Date(deadline) : undefined;
  if (cutoff && rule.years !== undefined)
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - rule.years);
  const withinWindow =
    !!deadline &&
    (a.completed
      ? Number.isFinite(Date.parse(a.completed)) &&
        new Date(a.completed).toISOString().startsWith(a.completed) &&
        a.completed <= deadline &&
        (rule.years === undefined ||
          (!!cutoff && new Date(a.completed) > cutoff))
      : year > 0 &&
        year < end &&
        (rule.years === undefined || year > end - rule.years));
  const meetsAcademicRules =
    !!a.grade &&
    Object.hasOwn(weights, rule.grade ?? "") &&
    withinWindow &&
    !row.issue &&
    !rule.restrictions.length &&
    rule.options.every((o) => o.minUnits === undefined) &&
    !!rule.grade &&
    rule.lab !== "unknown" &&
    !(rule.rule === "all" && rule.options.length > 1);
  if (outside && decision.state !== "equivalent") {
    const ambiguous =
      decision.state === "conflict" || decision.state === "outsideCatalog";
    if (
      !ambiguous &&
      finding &&
      (finding.kind === "shared" || finding.kind === "note")
    ) {
      const matched = finding.kind === "shared";
      const lab = rule.lab === "inPerson" && a.inPersonLab === undefined;
      const accepted = matched && meetsAcademicRules && !lab;
      return {
        ...base,
        status: accepted ? "met" : "review",
        reason: !withinWindow
          ? "Check date"
          : lab
            ? "Lab evidence"
            : accepted
              ? "C-ID match"
              : "Program note",
        basis: matched ? finding.id : "Program note",
        detail:
          (matched
            ? "The sending and receiving courses share a C-ID designation."
            : finding.message) +
          (lab ? " Verify in-person attendance for this section." : "") +
          (!withinWindow ? " Confirm the completion date." : "") +
          (rule.lab === "inPerson"
            ? " " + guidance.shortName + " reviews outside science coursework."
            : ""),
        mapping: [matched ? finding.message : (finding.origin ?? statusText())],
        courseMatched: meetsAcademicRules,
        labOnly: lab,
        question: lab ? questionFor(row, a, true) : undefined,
        usableForEstimate: meetsAcademicRules,
      };
    }
    if (
      !ambiguous &&
      (finding?.kind === "sequence" || finding?.kind === "term")
    )
      return {
        ...base,
        status: "review",
        reason: finding.kind === "term" ? "Catalog term" : "Full sequence",
        detail: finding.message,
        question: questionFor(row, a, false),
      };
    if (!ambiguous && answerFor(notes, row.key, a)) {
      const lab = rule.lab === "inPerson" && a.inPersonLab === undefined;
      return {
        ...base,
        status: "review",
        reason: !withinWindow
          ? "Check date"
          : lab
            ? "Lab evidence"
            : "Reported match",
        detail:
          "You confirmed the course match for this application. " +
          guidance.shortName +
          " has the final say." +
          (lab ? " The transcript does not show how the lab was taught." : "") +
          (!withinWindow
            ? " Confirm the completion date against the application window."
            : ""),
        usableForEstimate: meetsAcademicRules,
        basis: "Your course match",
        courseMatched: meetsAcademicRules,
        labOnly: lab,
        question: lab ? questionFor(row, a, true) : undefined,
      };
    }
    const estimate =
      !ambiguous &&
      (!finding || finding.kind === "unknown") &&
      planningMatch(a) &&
      meetsAcademicRules;
    return {
      ...base,
      status: "review",
      reason: ambiguous
        ? "Check catalog"
        : rule.lab === "inPerson" && a.inPersonLab === undefined
          ? "Transfer & lab"
          : "Transfer credit",
      usableForEstimate: estimate,
      ...(estimate ? { basis: "Program estimate" } : {}),
      detail:
        (ambiguous
          ? "The recorded decisions do not establish a single match for this term."
          : estimate
            ? "Included in the GPA estimate. The college still needs to confirm transfer credit."
            : "The transcript suggests a match. No program decision is on file for this college, course and term.") +
        (rule.lab === "inPerson" && a.inPersonLab === undefined
          ? " Verify the in-person lab with the term’s course description."
          : ""),
      question: questionFor(row, a, false),
    };
  }
  if (outside && decision.state === "equivalent") {
    const to = rule.options[0]?.code;
    const report = compareCourse(
      row,
      {
        code: to,
        origin: "home",
        grade: a.grade,
        inPersonLab: a.inPersonLab,
        confirmedArea: rule.area,
        completed: a.completed ?? "",
        completionYear: year,
      },
      deadline,
      weights,
    );
    const met = report.state === "Looks aligned";
    const lab = rule.lab === "inPerson" && a.inPersonLab === undefined;
    return {
      ...base,
      status: met ? "met" : "review",
      reason: met ? "Approved transfer" : lab ? "Lab evidence" : "Check course",
      detail: "Program equivalency on file. " + report.note,
      mapping: decision.evidence,
      question: lab ? questionFor(row, a, true) : undefined,
      courseMatched: meetsAcademicRules && lab,
      labOnly: lab,
      usableForEstimate: met || (lab && meetsAcademicRules),
    };
  }
  const mapped = candidates.find(
    (m) => m.renamed && (m.code === a.code || m.renamed === a.code),
  )?.renamed;
  const area =
    mapped && rule.options.some((o) => o.code === mapped)
      ? rule.area
      : undefined;
  const result = compareCourse(
    row,
    {
      code: a.code,
      origin: "home",
      completed: a.completed ?? "",
      completionYear: Number(a.term.slice(-4)),
      grade: a.grade,
      inPersonLab: a.inPersonLab,
      confirmedArea: area,
    },
    deadline,
    weights,
  );
  if (result.state !== "Looks aligned") {
    const labPending =
      meetsAcademicRules &&
      rule.lab === "inPerson" &&
      a.inPersonLab === undefined &&
      rule.options.some(
        (o) =>
          o.code === a.code &&
          ["listed", "approvedAlternative"].includes(o.relation),
      );
    return {
      ...base,
      status: "review",
      reason: "Check course",
      usableForEstimate: !!catalog && labPending,
      courseMatched: labPending,
      labOnly: labPending,
      detail: result.note,
    };
  }
  return {
    ...base,
    status: "met",
    reason: area ?? "Listed course",
    detail:
      area && mapped !== a.code
        ? guidance.shortName +
          " lists " +
          a.code +
          " under the current number " +
          mapped +
          ". The posted grade meets the minimum."
        : result.note,
    crosswalk: area && mapped !== a.code ? guidance.numberingUrl : undefined,
  };
}
function weighted(items: { units: number; points: number }[]) {
  const units = items.reduce((s, x) => s + x.units, 0),
    points = items.reduce((s, x) => s + x.points, 0);
  return units > 0 &&
    Number.isFinite(points) &&
    points >= 0 &&
    points <= units * 4
    ? { units, points, value: points / units }
    : null;
}
function evidence(docs: SourceDoc[]) {
  const list: Found[] = [];
  // Prefer a posted transcript to a matching schedule row. Do not merge
  // repeat attempts or assume that matching titles establish credit.
  for (const d of docs.filter((d) => d.kind !== "schedule"))
    for (const c of d.courses) list.push({ ...c, source: d.kind });
  for (const d of docs.filter((d) => d.kind === "schedule"))
    for (const c of d.courses) {
      const matches = list.filter(
        (x) =>
          (x.campus === c.campus ||
            (x.source === "district" &&
              ["LACCD", "Schedule"].includes(c.campus))) &&
          x.code === c.code &&
          x.term === c.term &&
          x.units === c.units,
      );
      if (matches.length !== 1)
        list.push({ ...c, grade: undefined, source: d.kind });
    }
  return list;
}
function formatGPA(n: number) {
  return Number(n.toFixed(2)) === n ? n.toFixed(2) : n.toFixed(4);
}
export function evaluate(
  path: Path,
  record: AcademicRecord,
  excluded: FileKind[] = [],
  rules: Articulation[] = [],
  catalog?: Catalog,
) {
  if (!catalog?.guidance && path.code !== "adn") catalog = undefined;
  const guidance = guidanceFor(catalog);
  const policy = catalog?.guidance?.scoring;
  const calculation =
    guidance.calculation ??
    (path.code === "adn" && (!catalog?.school || catalog.school === lbcc)
      ? pilotCalculation
      : emptyCalculation);
  const weights = gradeWeights(catalog);
  const docs = record.docs.filter((d) => !excluded.includes(d.kind));
  if (new Set(docs.map((d) => d.kind)).size !== docs.length)
    throw Error("Duplicate sources need reconciliation.");
  const absent = record.expected.filter((k) => !docs.some((d) => d.kind === k));
  const isTranscript = (k: FileKind) =>
    k === "lbcc" ||
    k === "district" ||
    k === "ucla" ||
    k.startsWith("college:");
  const transcripts = docs.filter((d) => isTranscript(d.kind));
  const transferOrigins = transcripts.flatMap((d) =>
    (d.transfers ?? []).map((x) => ({ ...x, source: d.kind })),
  );
  const covered = new Set(transcripts.flatMap(campuses));
  const uncovered = [
    ...new Set([
      ...(record.attended ?? []),
      ...transferOrigins.map((x) => x.campus),
    ]),
  ].filter((c) => !covered.has(c));
  const incomplete =
    uncovered.length > 0 ||
    absent.some(isTranscript) ||
    transcripts.some((d) => !d.total);
  const window = ofKind(path, "window")[0]?.value;
  const courses = evidence(docs);
  const notes =
    path.digest && record.notes?.revision === path.digest
      ? record.notes
      : undefined;
  const matched = ofKind(path, "course").map((e) =>
    match(e, courses, path.digest, rules, window?.closesOn, notes, catalog),
  );
  // One attempt cannot be spent on two prerequisites without a combination rule.
  for (const m of matched) {
    if (
      m.status !== "unmet" &&
      m.attempt &&
      m.attempt.grade &&
      matched.some((x) => x !== m && x.attempt === m.attempt)
    ) {
      m.status = "review";
      m.courseMatched = false;
      m.reason = "Shared course";
      m.usableForEstimate = false;
      m.detail =
        "This attempt appears under multiple requirements. Check whether the program accepts the combination.";
    }
  }
  const matches = matched
    .filter((m) => m.row.value.due === "application")
    .map((m) => ({
      ...m,
      courseStatus:
        m.courseMatched && m.status === "review" ? ("met" as const) : m.status,
    }));
  const science = matches.filter((m) =>
    policy
      ? policy.scienceKeys.includes(m.row.key)
      : m.row.key.startsWith("science-"),
  );
  const asSemester = (d: SourceDoc, n: number) =>
    d.unitSystem === "quarter" ? n * (policy?.quarterRatio ?? 2 / 3) : n;
  const knownOverall = weighted(
    transcripts.flatMap((d) =>
      d.total
        ? [
            {
              units: asSemester(d, d.total.units),
              points: asSemester(d, d.total.points),
            },
          ]
        : [],
    ),
  );
  const usable = (m: Match) => m.status === "met" || m.usableForEstimate;
  const courseAverage = (rows: Match[], equal = false) => {
    const attempts = rows
      .filter(usable)
      .flatMap((m) => (m.attempt ? [m.attempt] : []));
    if (new Set(attempts).size !== attempts.length) return null;
    return weighted(
      attempts.flatMap((a) => {
        const doc = transcripts.find((d) => d.kind === a.source);
        if (
          !doc ||
          !a.grade ||
          !Object.hasOwn(weights, a.grade) ||
          a.units <= 0
        )
          return [];
        const units = equal ? 1 : asSemester(doc, a.units);
        return [{ units, points: weights[a.grade] * units }];
      }),
    );
  };
  const graded = science.filter(
    (m) =>
      usable(m) &&
      m.attempt?.grade &&
      Object.hasOwn(weights, m.attempt.grade) &&
      m.attempt.units > 0,
  );
  const scienceGPA = courseAverage(science);
  const scienceReady =
    science.length === (policy?.scienceKeys.length ?? 3) &&
    graded.length === science.length &&
    science.every((m) => m.status === "met") &&
    !!scienceGPA;
  const scoped = (policy?: {
    gpaScope?: string;
    gpaCourseKeys?: string[];
    weighting?: string;
  }) => {
    switch (policy?.gpaScope) {
      case "lifeScience":
        return policy.weighting === "equal"
          ? courseAverage(science, true)
          : scienceGPA;
      case "programRelevant":
      case "explicit": {
        const keys = policy.gpaCourseKeys;
        if (!keys?.length || new Set(keys).size !== keys.length || incomplete)
          return null;
        const chosen = matched.filter((m) => keys.includes(m.row.key));
        if (
          policy.gpaScope === "programRelevant" &&
          chosen.some(
            (m) =>
              m.attempt?.rankingCategory &&
              notes?.rankingExclusions.includes(m.attempt.rankingCategory),
          )
        )
          return null; // Conflicting scope. Never quietly drop a required course.
        return chosen.length === keys.length &&
          chosen.every((m) => m.status === "met")
          ? courseAverage(chosen, policy.weighting === "equal")
          : null;
      }
      case "allCollege":
        return incomplete ? null : knownOverall;
      default:
        return null;
    }
  };
  const conditions = ofKind(path, "condition");
  const cumulativeRule = conditions.find(
    (e) => e.key === "gpa-cumulative",
  )?.value;
  const overall = scoped(cumulativeRule);
  const showKnown = cumulativeRule?.gpaScope === "allCollege";
  const min = (key: string) =>
    conditions.find((e) => e.key === key)?.value.minimum;
  const threshold = min("teas");
  const exams = docs
    .filter((d) => d.kind === "teas")
    .flatMap((d) => d.exams ?? [])
    .filter(
      (e) =>
        e.score >= 0 &&
        e.score <= 100 &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        Number.isFinite(Date.parse(e.date)) &&
        new Date(e.date).toISOString().startsWith(e.date) &&
        !!window &&
        e.date <= window.closesOn,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const earliest =
    window && policy ? new Date(window.closesOn + "T00:00:00Z") : null;
  if (earliest && policy) {
    const day = earliest.getUTCDate();
    earliest.setUTCMonth(earliest.getUTCMonth() - policy.teasMonths, 1);
    earliest.setUTCDate(
      Math.min(
        day,
        new Date(
          Date.UTC(earliest.getUTCFullYear(), earliest.getUTCMonth() + 1, 0),
        ).getUTCDate(),
      ),
    );
  }
  const inWindow = exams.filter(
    (e) => !earliest || e.date >= earliest.toISOString().slice(0, 10),
  );
  const expired = !!exams.length && !inWindow.length;
  const passing = inWindow.filter(
    (e) => threshold !== undefined && e.score >= threshold,
  );
  const selected =
    policy?.teasAttempt === "first"
      ? passing.includes(inWindow[0])
        ? inWindow[0]
        : undefined
      : policy?.teasAttempt === "highest"
        ? [...passing].sort((a, b) => b.score - a.score)[0]
        : policy?.teasAttempt === "latest"
          ? inWindow.at(-1) === passing.at(-1)
            ? passing.at(-1)
            : undefined
          : passing[0];
  const needsRemediation = !!(
    selected &&
    policy?.remediationReview &&
    exams.some(
      (e) =>
        e.date < selected.date &&
        threshold !== undefined &&
        e.score < threshold,
    )
  );
  const exam = needsRemediation || expired ? undefined : selected;
  const method = ofKind(path, "selection")[0]?.value;
  const factors = ofKind(path, "factor");
  const valid =
    (catalog?.guidance !== undefined || path.code === "adn") &&
    !!method?.maxPoints &&
    method.method !== "lottery" &&
    method.maxPoints === factors.reduce((s, f) => s + f.value.max, 0);
  const candidatesForCredit = new Map(
    courses.map((a) => [a, supplementalMatch(a, guidance, catalog)]),
  );
  const supplement = (a: Found) =>
    a.source === "schedule"
      ? undefined
      : (answerFor(notes, "points-courses", a)?.supplement ??
        candidatesForCredit.get(a)?.title);
  // Restrict this planning estimate to matched prerequisites and supplemental
  // coursework. Transcript totals and transfer units cannot determine relevance.
  const mappedSupplements = courses.filter(
    (a) =>
      supplement(a) &&
      factors.some(
        (f) =>
          f.key === "points-courses" &&
          f.value.bands.some((b) => b.label === supplement(a)),
      ),
  );
  function estimatedRanking(equal: boolean) {
    if (!catalog) return null;
    const included = matches.flatMap((m) =>
      m.attempt && (usable(m) || m.lowGradeMatch) ? [m.attempt] : [],
    );
    // A second attempt for the same supplemental item needs a repeat rule.
    const selectionNames = mappedSupplements
      .filter((a) => !!a.grade)
      .map(supplement);
    if (new Set(selectionNames).size !== selectionNames.length) return null;
    const attempts = [...new Set([...included, ...mappedSupplements])].filter(
      (a) =>
        a.source !== "schedule" &&
        !!a.grade &&
        a.units > 0 &&
        !(
          a.rankingCategory &&
          (guidance.ranking.exclude.some((c) => c === a.rankingCategory) ||
            notes?.rankingExclusions.includes(a.rankingCategory))
        ),
    );
    const seen = new Set<string>();
    const items = [];
    for (const a of attempts) {
      const key = a.campus + "|" + a.code;
      if (seen.has(key) || !a.grade || !Object.hasOwn(weights, a.grade))
        return null;
      seen.add(key);
      const d = transcripts.find((t) => t.kind === a.source);
      if (!d) return null;
      const units = equal ? 1 : asSemester(d, a.units);
      items.push({
        units,
        points: units * weights[a.grade],
        attempt: a,
        ref:
          a.code +
          " · " +
          a.campus +
          " · " +
          a.grade +
          " · " +
          formatGPA(units) +
          " units · p. " +
          a.page,
      });
    }
    if (
      matches.some((m) =>
        ["Multiple attempts", "Shared course", "Check credit"].includes(
          m.reason,
        ),
      )
    )
      return null;
    const total = weighted(items);
    return total && { ...total, items };
  }
  const results = factors.map((row): FactorResult => {
    const f = row.value;
    const trace: ProofFact[] = [];
    let formula: string | undefined;
    function equation(gpa: { points: number; units: number; value: number }) {
      formula =
        formatGPA(gpa.points) +
        " grade points ÷ " +
        formatGPA(gpa.units) +
        (f.weighting === "equal" ? " courses = " : " units = ") +
        formatGPA(gpa.value) +
        " GPA";
    }
    function course(a: Found, detail?: string, used = true) {
      const review = matched.find(
        (m) => m.attempt === a && m.status === "review",
      );
      const pending = used && review?.usableForEstimate && review;
      const doc = transcripts.find((d) => d.kind === a.source);
      const units =
        f.weighting === "equal" ? 1 : doc ? asSemester(doc, a.units) : a.units;
      const grade =
        a.grade && Object.hasOwn(weights, a.grade)
          ? weights[a.grade]
          : undefined;
      trace.push({
        ...(review ? { reviewKey: review.row.key } : {}),
        fileIndex: a.fileIndex,
        page: a.page,
        search: a.code,
        label: a.code + " · " + a.campus,
        ...(grade !== undefined && used && !detail
          ? {
              calculation:
                a.code +
                " · " +
                a.grade +
                " (" +
                formatGPA(grade) +
                ") × " +
                Number(formatGPA(units)) +
                (f.weighting === "equal"
                  ? " course = "
                  : " semester units = ") +
                Number(formatGPA(units * grade)) +
                " grade points",
            }
          : {}),
        detail: [
          a.term,
          a.grade ? "Grade " + a.grade : "Awaiting grade",
          detail ??
            (grade !== undefined && used
              ? formatGPA(units) +
                (f.weighting === "equal" ? " course × " : " units × ") +
                grade +
                " = " +
                formatGPA(units * grade) +
                " grade points"
              : "Excluded"),
          ...(pending
            ? [
                pending.reason === "Transfer & lab"
                  ? "Transfer and lab pending"
                  : pending.reason === "Transfer credit"
                    ? "Transfer pending"
                    : pending.labOnly
                      ? "Lab pending"
                      : "College review pending",
              ]
            : []),
        ].join(" · "),
        usage: used ? "basis" : "excluded",
      });
    }
    function gpaFacts() {
      if (f.gpaScope === "allCollege") {
        for (const d of transcripts)
          if (d.total)
            trace.push({
              fileIndex: d.fileIndex,
              page: d.total.page,
              label: "Posted college total",
              detail:
                formatGPA(asSemester(d, d.total.points)) +
                " points / " +
                formatGPA(asSemester(d, d.total.units)) +
                " units",
              usage: "basis",
            });
      } else
        for (const m of f.gpaScope === "lifeScience"
          ? science
          : matched.filter((m) => f.gpaCourseKeys?.includes(m.row.key))) {
          if (m.attempt) {
            const ok =
              usable(m) &&
              !!m.attempt.grade &&
              Object.hasOwn(weights, m.attempt.grade) &&
              m.attempt.units > 0;
            course(m.attempt, ok ? undefined : m.reason, !!ok);
          } else
            trace.push({
              label: m.row.title,
              detail: "No matching course",
              usage: "review",
            });
        }
    }
    const answer = (
      points: number | null,
      summary: string,
      why: string,
      references: string[] = [],
    ): FactorResult => ({
      row,
      points,
      summary,
      why,
      references,
      ...(formula ? { formula } : {}),
      ...(trace.length ? { trace } : {}),
    });
    const numeric = (
      n: number,
      summary: string,
      why: string,
      refs: string[],
    ) => {
      const compared = f.gpaScope ? rangeGpa(n, f.precision) : n;
      const s = scoreBand(f, String(n));
      if (compared !== n)
        why +=
          " The published GPA rule uses " +
          compared.toFixed(2) +
          " to select the point range.";
      return {
        ...answer(
          s.points,
          summary,
          [s.note, why].filter(Boolean).join(" "),
          refs,
        ),
        numericValue: compared,
        ...(s.band ? { band: s.band } : {}),
      };
    };
    if (!valid)
      return answer(
        null,
        "Rubric under review",
        "The current criteria do not reconcile to a published total.",
      );
    switch (row.key) {
      case "points-overall": {
        const refs = transcripts.flatMap((d) =>
          d.total ? [sourceLine(d.kind, d.total.page)] : [],
        );
        const ranking = scoped(f);
        if (!ranking) {
          const relevant = f.gpaScope === "programRelevant";
          const estimate =
            relevant && !f.gpaCourseKeys?.length
              ? estimatedRanking(f.weighting === "equal")
              : null;
          if (estimate) {
            const { value, units, points, items } = estimate;
            equation(estimate);
            for (const item of items) course(item.attempt);
            for (const a of courses)
              if (
                a.source !== "schedule" &&
                !items.some((i) => i.attempt === a)
              )
                course(
                  a,
                  !a.grade ? "No final grade" : "Outside matched coursework",
                  false,
                );
            return {
              ...numeric(
                value,
                formatGPA(value) + " GPA · " + items.length + " courses",
                formatGPA(points) +
                  " grade points ÷ " +
                  formatGPA(units) +
                  (f.weighting === "equal" ? " courses. " : " units. ") +
                  guidance.ranking.basis +
                  ". " +
                  (guidance.ranking.exclude.length
                    ? "Excluded categories include " +
                      guidance.ranking.exclude
                        .map((c) =>
                          c.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase(),
                        )
                        .join(", ") +
                      ". "
                    : "") +
                  (incomplete ? "An original transcript is missing. " : "") +
                  guidance.shortName +
                  " has not published the full course list. This estimate does not change your cumulative GPA.",
                items.map((i) => i.ref),
              ),
              provisional: true,
              question:
                "Which prerequisites, supplemental classes and electives count toward the relevant coursework GPA? How does " +
                guidance.shortName +
                " handle repeats and quarter units?",
            };
          }
          return {
            ...answer(
              null,
              relevant
                ? "Course list pending"
                : incomplete
                  ? "Transcript needed"
                  : "Scope needs review",
              relevant
                ? rankingNote(notes) +
                    (notes?.rankingExclusions.length
                      ? "The eligible course list, repeat policy and quarter-unit rules still need confirmation."
                      : guidance.shortName +
                        " scores relevant coursework separately from the all-college minimum. Its worksheet does not list the exact courses. Electives need a confirmed policy before they can affect ranking.") +
                    (incomplete ? " Reconcile the missing records first." : "")
                : "Confirm the program’s course list and all required transcripts before estimating these points.",
              refs,
            ),
            question: relevant
              ? notes?.rankingExclusions.length
                ? "Is there a list of electives that count toward the relevant coursework GPA for selection points? How does " +
                  guidance.shortName +
                  " handle repeated courses and convert quarter units for that calculation?"
                : "Which courses count toward the Generic ADN relevant-coursework GPA for points? How do you treat electives, repeated courses and quarter units?"
              : undefined,
          };
        }
        gpaFacts();
        equation(ranking);
        return numeric(
          ranking.value,
          formatGPA(ranking.value) + " GPA",
          formatGPA(ranking.points) +
            " grade points ÷ " +
            formatGPA(ranking.units) +
            (f.weighting === "equal"
              ? " courses under the ranking rule."
              : " semester-equivalent units under the ranking rule."),
          refs,
        );
      }
      case "points-science": {
        const refs = graded.map(
          (m) =>
            m.attempt!.code +
            " · " +
            m.attempt!.grade +
            " · " +
            m.attempt!.units +
            " units · " +
            cite(m.attempt!),
        );
        gpaFacts();
        const current = scoped(f);
        if (
          f.gpaScope === "lifeScience" &&
          !scienceReady &&
          policy?.partialScience === false
        )
          return answer(
            null,
            "Final science grades needed",
            "All science courses must qualify before this program awards points.",
            refs,
          );
        if (!current)
          return answer(
            null,
            "No usable grades",
            "Waiting for a graded science course that matches a listed requirement.",
            refs,
          );
        equation(current);
        const partial = f.gpaScope === "lifeScience" && !scienceReady;
        return {
          ...numeric(
            current.value,
            formatGPA(current.value) +
              " · " +
              (f.gpaScope === "lifeScience"
                ? graded.length + " of " + science.length + " sciences"
                : "Selected coursework"),
            formatGPA(current.points) +
              " grade points ÷ " +
              formatGPA(current.units) +
              " units. " +
              (f.gpaScope !== "lifeScience"
                ? "Program GPA policy."
                : partial
                  ? "Provisional points include likely matches. Final grades and required transfer and lab checks can change this score."
                  : "All required courses match the program requirements."),
            refs,
          ),
          provisional: partial,
        };
      }
      case "points-teas": {
        for (const e of docs.flatMap((d) =>
          d.kind === "teas" ? (d.exams ?? []) : [],
        )) {
          trace.push({
            fileIndex: e.fileIndex,
            page: e.page,
            search: String(e.score),
            label: e.score + "% · " + e.date,
            detail:
              e === exam
                ? "Selected attempt"
                : e === selected
                  ? "Eligibility unresolved"
                  : !inWindow.includes(e)
                    ? "Outside application dates"
                    : !passing.includes(e)
                      ? "Below minimum"
                      : "Not the selected attempt",
            usage:
              e === exam ? "basis" : e === selected ? "review" : "excluded",
          });
        }
        if (expired)
          return answer(
            null,
            "Result outside date range",
            "Reports predate " +
              earliest!.toISOString().slice(0, 10) +
              ". Confirm eligibility with the program.",
          );
        if (needsRemediation)
          return answer(
            null,
            "Remediation review needed",
            "An earlier score was below the minimum. The program must confirm remediation approval before this retake can count.",
          );
        if (!window)
          return answer(
            null,
            "Check application dates",
            "The program deadline is needed to check exam dates.",
          );
        if (!exam)
          return answer(
            null,
            exams.length ? "Passing result needed" : "Report needed",
            threshold === undefined
              ? "The exam rule needs confirmation."
              : "A qualifying TEAS 7 attempt is required. Practice tests do not count.",
          );
        return numeric(
          exam.score,
          exam.score + "% · " + exam.date,
          (policy?.teasAttempt === "highest"
            ? "Highest passing"
            : policy?.teasAttempt === "first"
              ? "First"
              : policy?.teasAttempt === "latest"
                ? "Latest passing"
                : "Earliest passing") +
            " TEAS 7 result in the supplied reports. Confirm that your attempt history is complete. Practice scores are excluded.",
          [sourceLine("teas", exam.page)],
        );
      }
      case "points-courses": {
        const label = supplement;
        const reported = (a: Found) =>
          a.source === "schedule"
            ? undefined
            : answerFor(notes, row.key, a)?.supplement;

        const completed = courses.filter(
          (a) =>
            label(a) &&
            a.grade &&
            meetsCourseMinimum(a.grade, f.minimumGrade) &&
            a.units > 0,
        );
        const indexes = [
          ...new Set(
            [...completed.map(label), ...(record.externalCourses ?? [])]
              .map((name) => f.bands.findIndex((b) => b.label === name))
              .filter((i) => i >= 0),
          ),
        ];
        const pending = courses
          .filter((a) => !a.grade && label(a))
          .map((a) => f.bands.find((b) => b.label === label(a)))
          .filter((b) => b && !indexes.includes(f.bands.indexOf(b)));
        const credited = new Set<string>();
        for (const a of courses) {
          const name = label(a);
          if (!name || !f.bands.some((b) => b.label === name)) continue;
          const counts = completed.includes(a) && !credited.has(name);
          course(
            a,
            name +
              (counts
                ? ""
                : credited.has(name)
                  ? " · Already counted"
                  : " · Requires " +
                    supplementalMinimum(f.minimumGrade) +
                    " or better"),
            counts,
          );
          if (counts) credited.add(name);
        }
        const reportedCourses = courses.filter((a) => reported(a));
        const pendingText = [
          ...new Set(
            pending.map(
              (b) => b!.label + " · " + b!.points + " pts pending grade",
            ),
          ),
        ].join(", ");
        const note = completed.some(
          (a) => candidatesForCredit.get(a)?.descriptor,
        )
          ? " Shared C-ID matches are estimates pending program review."
          : "";
        const summary = indexes
          .map((i) => f.bands[i].label + " +" + f.bands[i].points)
          .join(", ");
        const breakdown = indexes.map(
          (i) => f.bands[i].label + " · " + f.bands[i].points + " pts",
        );
        return {
          countedBands: indexes,
          ...answer(
            indexes.length ? tally(f, indexes) : null,
            [summary, pendingText].filter(Boolean).join(" · ") ||
              "No confirmed courses",
            (f.bands.length &&
            f.bands.every((b) => b.points === f.bands[0].points)
              ? f.bands[0].points + " points per distinct course, up to "
              : "Each course counts once, up to ") +
              f.max +
              " points. " +
              (reportedCourses.length || pending.length
                ? "Only a posted grade of " +
                  supplementalMinimum(f.minimumGrade) +
                  " or better counts toward this estimate."
                : record.externalCourses?.length
                  ? "Approved certificate matches are included."
                  : "Outside coursework needs confirmation.") +
              note,
            [
              ...breakdown,
              ...[
                ...new Set([
                  ...completed,
                  ...reportedCourses,
                  ...courses.filter((a) => !a.grade && label(a)),
                ]),
              ].map(
                (a) =>
                  a.code +
                  (candidatesForCredit.get(a)?.descriptor
                    ? " · " + candidatesForCredit.get(a)?.descriptor
                    : "") +
                  " · " +
                  cite(a),
              ),
            ],
          ),
        };
      }
      case "points-degree": {
        const posted = transcripts.flatMap((d) =>
          (d.awards ?? []).map((a) => ({ ...a, source: d.kind })),
        );
        const recognized = posted.filter(
          (a) =>
            window &&
            /^\d{4}-\d{2}(-\d{2})?$/.test(a.date) &&
            a.date <= window.closesOn &&
            (f.awardScope === "anyField" ||
              (f.awardScope === "healthcare" && a.field === "healthcare")),
        );
        const indexFor = (level: string) =>
          f.bands.findIndex((b) => b.label === awardBand(calculation, level));
        const indexes = recognized
          .map((a) => indexFor(a.level))
          .filter((i) => i >= 0);
        for (const a of posted) {
          const level = indexFor(a.level) >= 0;
          const counts = recognized.includes(a) && level;
          trace.push({
            fileIndex: a.fileIndex,
            page: a.page,
            label: a.title,
            search: a.title,
            section: "awards",
            detail:
              a.date +
              " · " +
              (counts
                ? "Qualifying award"
                : !level
                  ? "Degree level outside the rubric"
                  : f.awardScope === "healthcare" && a.field !== "healthcare"
                    ? "Healthcare field not established"
                    : "Award date needs review"),
            usage: counts ? "basis" : "excluded",
          });
        }
        for (const d of transcripts)
          if (!d.awards?.length)
            trace.push({
              fileIndex: d.fileIndex,
              page: d.noAwardPage ?? d.checkAwardPage,
              label: d.noAwardPage
                ? "No award posted"
                : "No conferred award identified",
              detail: "Program history alone cannot establish a degree.",
              usage: "review",
            });
        const degreeCount = posted.filter(
          (a) => a.level !== "certificate",
        ).length;
        const credentialCount = (
          [
            ["degree", degreeCount],
            ["certificate", posted.length - degreeCount],
          ] as const
        )
          .flatMap(([kind, n]) =>
            n ? [n + " " + kind + (n === 1 ? "" : "s")] : [],
          )
          .join(" · ");
        const refs = [
          ...posted.map(
            (a) =>
              (a.level === "certificate"
                ? "Certificate posted · "
                : "Degree conferred · ") +
              a.title +
              " · " +
              a.date +
              " · " +
              sourceLine(a.source, a.page),
          ),
          ...transcripts.flatMap((d) =>
            d.noAwardPage
              ? ["No award posted · " + sourceLine(d.kind, d.noAwardPage)]
              : d.checkAwardPage
                ? [
                    "Check award details · " +
                      sourceLine(d.kind, d.checkAwardPage),
                  ]
                : [],
          ),
        ];
        const policy =
          f.awardScope === "healthcare"
            ? "Only a health care degree or health care certification can score. "
            : "";
        return answer(
          indexes.length
            ? tally(f, indexes)
            : catalog &&
                f.awardScope === "healthcare" &&
                posted.length > 0 &&
                posted.every((a) => a.field === "other") &&
                !transcripts.some((d) => d.checkAwardPage)
              ? 0
              : null,
          indexes.length
            ? "Qualifying award · check proof"
            : posted.length
              ? credentialCount +
                " posted · " +
                (f.awardScope === "healthcare" &&
                posted.every((a) => a.field === "other")
                  ? "Outside health care"
                  : "Eligibility unconfirmed")
              : transcripts.some((d) => d.checkAwardPage)
                ? "Check award details"
                : "No qualifying award shown",
          policy +
            (posted.length
              ? "One qualifying degree or certification earns up to " +
                f.max +
                " points. Additional credentials can change this estimate."
              : "We look for a conferred degree on your transcript. A declared major or expected graduation cannot earn points. " +
                f.proof),
          refs,
        );
      }
    }
    return answer(null, "No evidence", f.proof);
  });
  const scored = results.filter((f) => f.points !== null);
  const subtotal = scored.length
    ? scored.reduce((s, r) => s + r.points!, 0)
    : null;
  return {
    calculation,
    college: catalog?.school ?? lbcc,
    shortName: guidance.shortName,
    pathName: catalog?.pathName ?? path.name ?? "Generic ADN",
    revision: path.digest,
    cohort: path.cohort,
    included: docs.length,
    absent,
    uncovered,
    incomplete,
    matches,
    overall,
    knownOverall: showKnown ? knownOverall : null,
    scienceReady,
    transferGaps: transferOrigins
      .filter((x) => !covered.has(x.campus))
      .map((x) => ({ campus: x.campus, ref: sourceLine(x.source, x.page) })),
    transcriptLines: transcripts.flatMap((d) =>
      d.total
        ? [
            sourceLine(d.kind, d.total.page) +
              " · " +
              d.total.points +
              " grade points / " +
              d.total.units +
              (d.unitSystem === "quarter"
                ? " quarter units"
                : " semester units"),
          ]
        : [],
    ),
    hasQuarter: transcripts.some((d) => d.unitSystem === "quarter"),
    hasRepeat: transcripts.some((d) => d.repeatPage),
    scienceGPA,
    showRankingGpa: factors.some((f) => f.value.gpaScope === "programRelevant"),
    graded: graded.length,
    scienceCount: science.length,
    exam,
    exams,
    minimum: {
      teas: threshold,
      overall: min("gpa-cumulative"),
      science: min("gpa-life"),
    },
    results,
    subtotal,
    possible: valid ? method?.maxPoints : undefined,
    scored: scored.length,
  };
}
export type ComparisonResult = ReturnType<typeof evaluate>;

// Per-attempt relevance for the student record. Keep repeated attempts visible.
// This view never calculates points or declares a requirement satisfied.
export function recordLinks(path: Path, catalog: Catalog, course: Course) {
  const deadline = ofKind(path, "window")[0]?.value.closesOn;
  const links = ofKind(path, "course").flatMap((row) => {
    const code =
      course.campus === guidanceFor(catalog).shortName
        ? (row.value.options.find(
            (o) => normalize(o.code) === normalize(course.code),
          )?.code ?? course.code)
        : course.code;
    const result = match(
      row,
      [{ ...course, code, source: `college:${course.campus}` }],
      path.digest,
      [],
      deadline,
      undefined,
      catalog,
    );
    if (!result.attempt) return [];
    const caution =
      result.status === "unmet"
        ? result.reason
        : result.status === "review" && !result.courseMatched
          ? "Check fit"
          : "";
    return [
      {
        kind: "Prerequisite",
        title: row.title,
        caution,
        detail: result.detail,
      },
    ];
  });
  const supplement = supplementalMatch(course, guidanceFor(catalog), catalog);
  if (supplement)
    links.push({
      kind: "Supplemental",
      title: supplement.title,
      caution: "",
      detail:
        supplement.descriptor ??
        "Potential supplemental credit. Final grade and program approval required.",
    });
  return links;
}
