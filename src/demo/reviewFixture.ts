import {
  academicReview,
  average,
  includedCourses,
  reviewChanges,
  reviewNames,
  scopes,
  type ReviewData,
  type Selection,
  type ReviewHistory,
} from "../../convex/reviewModel.ts";
import { recordItems } from "../../convex/recordFields.ts";
import type { StudentData } from "../record/model.ts";
import { choices, comparisonFor, filesFor, guide } from "./scenario.ts";
export type ExampleReview = { selection: Selection; history: ReviewHistory[] };
export function exampleProfile(
  letter = false,
  review?: ExampleReview,
): ReviewData {
  const at = Date.UTC(2026, 10, 5);
  const record: StudentData = {
    studentName: "Amelia Brooks",
    setupPending: false,
    programs: [],
    syllabi: [],
    documents: filesFor(letter).map((f, i) => ({
      target:
        i === 0
          ? { kind: "school", school: "Long Beach City College" }
          : i === 1
            ? { kind: "teas" }
            : { kind: "supplemental", label: "Volunteer site letter" },
      linked: [],
      requirement: undefined,
      readable: true,
      needsAttention: false,
      uploadedAt: at + i * 86400000,
      items: recordItems(f.reading, [], true),
    })),
    plans: [
      ["HIST 2", "World History"],
      ["COMM C1000", "Public Speaking"],
      ["ART 1", "Art Appreciation"],
      ["SOC 1", "Sociology"],
      ["PHIL 6", "Ethics"],
    ].map(([code, title], i) => ({
      id: ("sample-plan-" + i) as StudentData["plans"][number]["id"],
      school: i % 2 ? "Cerritos College" : "Long Beach City College",
      updatedAt: at,
      course: {
        collegeId: i % 2 ? "sample-cerritos" : "sample-lbcc",
        code,
        title,
        term: i < 2 ? "Fall 2026" : "Spring 2027",
        units: 3,
        unitSystem: "semester",
        lab: "No lab",
        grade: i < 2 ? "IP" : "",
        status: i < 2 ? "In progress" : "Planned",
      },
    })),
  };
  const data = academicReview(
    record,
    { path: guide.program.paths[0], catalog: guide.catalog },
    comparisonFor(letter),
    choices,
    new Date(at),
  );
  const { files, archive } = reviewNames(
    { firstName: "Amelia", lastName: "Brooks" },
    record,
  );
  return {
    ...data,
    personal: {
      name: record.studentName,
      preferred: "Amelia",
      continuaId: "C-DEMO-0000-0000-0001",
      email: "amelia@example.test",
      phone: "(562) 555-0142",
      mailing: "100 Example Way, Long Beach, CA 90801",
    },
    files: files.map((f) => ({ ...f, available: true })),
    archive,
    version: String(letter),
    ruleRevision: 0,
    selection: review?.selection ?? data.baseline,
    history:
      review?.history.map((h) => ({
        ...h,
        reviewer: h.reviewer === "You" ? "Maya Chen" : h.reviewer,
        role: h.role ?? "program_director",
        included: h.included ?? [],
      })) ?? [],
    canEdit: true,
  };
}
export function exampleSave(
  data: ReviewData,
  selection: Selection,
  actor?: { name: string; role: NonNullable<ReviewHistory["role"]> },
): ExampleReview {
  const revision = (data.history[0]?.revision ?? 0) + 1;
  return {
    selection,
    history: [
      {
        reviewer: actor?.name ?? "Maya Chen",
        role: actor?.role ?? "program_director",
        ...reviewChanges(data, data.selection, selection),
        at: Date.now(),
        revision,
        included: includedCourses(data, selection),
        values: scopes.map(
          (scope) => average(data, scope, selection[scope]).value,
        ),
        current: true,
      },
      ...data.history,
    ],
  };
}
