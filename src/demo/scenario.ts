import { holdsSeat, statusError, type Status } from "../../convex/cohorts.ts";
import { generic } from "../../convex/intake.ts";
import { statusLabel, type Applicant } from "../../convex/poolModel.ts";
import type { Reading } from "../../convex/readings.ts";
import type { Guide } from "../../program-review/useGuide.ts";
import info from "../../program-review/published/info.json" with { type: "json" };
import guidance from "../../program-review/published/guidance.json" with { type: "json" };
import { compareSaved } from "../onboarding/estimate.ts";
import { reviewEstimate } from "../onboarding/reviewEstimate.ts";
import { sampleRows, seed } from "../staff/fixture.ts";
import type { Board } from "../staff/model.ts";

// A fixed, public reference release. The example uses only local LBCC courses.
export const guide = {
  ...info,
  catalog: {
    index: {},
    school: info.program.school,
    pathName: info.program.paths[0].name,
    guidance,
  },
} as unknown as Guide;
export const choices = ["hours", "language"];
export const courses = [
  ["ANATOMY 1", "Human Anatomy", "A"],
  ["PHYSIOLOGY 1", "Human Physiology", "B"],
  ["BIOLOGY 2", "Microbiology", "A"],
  ["ENGL C1000", "English Composition", "A"],
  ["STAT C1000", "Statistics", "B"],
].map(([code, title, grade]) => ({
  campus: "LBCC",
  code,
  title,
  grade,
  term: "Fall 2026",
  units: 4,
  page: 1,
}));
type ExampleFile = {
  name: string;
  uploadedAt: number;
  reading: Reading;
  requirement?: { program: string; key: string };
};
export function filesFor(letter: boolean) {
  const files: ExampleFile[] = [
    {
      name: "College transcript.pdf",
      uploadedAt: 1,
      reading: {
        method: "text",
        pages: 1,
        issuer: info.program.school,
        clues: [],
        record: {
          kind: "lbcc",
          courses,
          total: { units: 20, points: 72, page: 1 },
        },
      },
    },
    {
      name: "TEAS score report.pdf",
      uploadedAt: 2,
      reading: {
        method: "text",
        pages: 1,
        issuer: "Example testing center",
        clues: [],
        record: {
          kind: "teas",
          courses: [],
          exams: [{ date: "2026-11-01", score: 88, page: 1 }],
        },
      },
    },
  ];
  if (letter)
    files.push({
      name: "Volunteer site letter.pdf",
      uploadedAt: 3,
      requirement: { program: generic, key: "hours" },
      reading: {
        method: "text",
        pages: 1,
        issuer: "Harbor Community Clinic",
        clues: [{ kind: "hours", hours: 240, page: 1 }],
      },
    });
  return files;
}
export function comparisonFor(letter: boolean) {
  return compareSaved(
    guide.program.paths[0],
    filesFor(letter),
    choices,
    guide.catalog,
    undefined,
    generic,
  );
}
export function estimateFor(letter: boolean) {
  const result = comparisonFor(letter);
  const total = result && reviewEstimate(result, choices);
  if (!total) throw Error("Check the demonstration rubric");
  return total;
}
export const caseId = sampleRows[0].id;
export function fresh() {
  const rows = structuredClone(sampleRows);
  rows[0] = {
    ...rows[0],
    stage: 4,
    cohort: "Fall 2027",
    detail: "Review and sign",
    status: "Draft",
    submittedAt: null,
    score: null,
  };
  return {
    review: undefined as import("./reviewFixture.ts").ExampleReview | undefined,
    boards: [seed(0), seed(1)],
    rows,
    letter: false,
    offerAccepted: false,
    shared: true,
    correction: false,
    log: ["Amelia completed onboarding and selected Generic ADN."],
  };
}
export type Scenario = ReturnType<typeof fresh>;
export function visibleRows(s: Scenario) {
  const { documented, projected, maximum } = estimateFor(s.letter);
  return s.rows.map((r) =>
    r.id !== caseId
      ? r
      : {
          ...r,
          score: s.shared ? { documented, projected, maximum } : null,
          reason: s.shared ? "" : "Private",
        },
  );
}
export function replaceBoard(s: Scenario, board: Board) {
  return {
    ...s,
    boards: s.boards.map((b) => (b.programId === board.programId ? board : b)),
  };
}
export function changeStatus(
  s: Scenario,
  id: string,
  status: Status,
  actor: "Student" | "Staff" = "Staff",
): Scenario {
  const row = s.rows.find((r) => r.id === id);
  const board = s.boards.find((b) => b.programId === row?.programId);
  const cohort = board?.cohorts.find((c) => c.settings.name === row?.cohort);
  if (
    !row ||
    !board ||
    !cohort ||
    row.stage < 4 ||
    row.status === "Ready to apply" ||
    row.status === "Prospect"
  )
    throw Error("No application for this cohort.");
  const error = statusError(row.status, status, cohort.settings, cohort.held);
  if (error) throw Error(error);
  if (
    (actor === "Student") !==
      (status === "Submitted" || status === "Offer declined") ||
    (status === "Offer declined" && s.offerAccepted)
  )
    throw Error("Invalid action for this applicant.");
  const now = Date.now();
  const action = actor + " · " + row.name + " · " + statusLabel(status);
  const next: Applicant = {
    ...row,
    stage: 5,
    detail: "Submitted",
    status,
    submittedAt: row.submittedAt ?? Date.UTC(2027, 1, 9, 18),
  };
  const updated: Board = {
    ...board,
    cohorts: board.cohorts.map((c) =>
      c === cohort
        ? {
            ...c,
            held:
              c.held +
              Number(holdsSeat(status)) -
              Number(holdsSeat(row.status)),
          }
        : c,
    ),
    events:
      actor === "Student"
        ? board.events
        : [
            {
              id: ("sim-" + now) as Board["events"][number]["id"],
              actor: board.me,
              member: null,
              at: now,
              action,
            },
            ...board.events,
          ].slice(0, 60),
  };
  return {
    ...replaceBoard(s, updated),
    rows: s.rows.map((r) => (r === row ? next : r)),
    log: id === caseId ? [action, ...s.log] : s.log,
  };
}
export function attachLetter(s: Scenario): Scenario {
  if (s.rows[0].status !== "Draft" || s.letter)
    throw Error("Attach a letter only once before submission.");
  return {
    ...s,
    letter: true,
    log: ["Amelia attached the 240-hour site letter.", ...s.log],
  };
}
export function acceptOffer(s: Scenario): Scenario {
  if (s.rows[0].status !== "Accepted" || s.offerAccepted)
    throw Error("No pending offer.");
  return {
    ...s,
    offerAccepted: true,
    log: ["Amelia accepted the offer of admission.", ...s.log],
  };
}
