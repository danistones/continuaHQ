import type { AcademicRecord, FileKind } from "./record.ts";
// Fictional records only. Identifiers and raw documents never enter this module.
export const expected: FileKind[] = ["lbcc", "district", "schedule", "teas"];
export const example: AcademicRecord = {
  expected,
  docs: [
    {
      kind: "lbcc",
      total: { units: 40, points: 144, page: 2 },
      courses: [
        {
          code: "ANATOMY 1",
          campus: "LBCC",
          units: 5,
          grade: "A",
          term: "Spring 2025",
          completed: "2025-06-02",
          inPersonLab: true,
          page: 1,
        },
        {
          code: "ENGL 1",
          campus: "LBCC",
          units: 4,
          grade: "B",
          term: "Fall 2024",
          page: 1,
        },
      ],
    },
    {
      kind: "district",
      total: { units: 12, points: 42, page: 1 },
      courses: [
        {
          code: "MICRO 020",
          campus: "LACC",
          units: 4,
          grade: "B",
          term: "Summer 2025",
          page: 1,
        },
        {
          code: "BIOLOGY 033",
          campus: "LAHC",
          units: 3,
          grade: "B",
          term: "Fall 2025",
          page: 1,
        },
      ],
    },
    {
      kind: "schedule",
      courses: [
        {
          code: "PHYSIOL 001",
          campus: "LACCD",
          units: 4,
          term: "Fall 2026",
          page: 1,
        },
      ],
    },
    {
      kind: "teas",
      courses: [],
      exams: [{ score: 83.2, date: "2026-09-09", page: 1 }],
    },
  ],
};

// Isolated demonstration. This decision never enters the school catalog.
export function transferExample(revision: string) {
  const record = structuredClone(example);
  const micro = record.docs
    .flatMap((d) => d.courses)
    .find((c) => c.code === "MICRO 020")!;
  Object.assign(micro, {
    campus: "Example College",
    code: "BIOS 208",
    term: "Spring 2025",
    completed: "2025-05-12",
    inPersonLab: true,
  });
  const rule: import("./articulation.ts").Articulation = {
    revision,
    requirement: "science-biology",
    institution: "Example College",
    fromCodes: ["BIOS 208"],
    catalogYear: "2024-2025",
    decision: "equivalent",
    evidence: ["Fictional agreement · Example College · 2024–25"],
  };
  return { record, rules: [rule] };
}
