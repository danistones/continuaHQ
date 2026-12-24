import test from "node:test";
import assert from "node:assert/strict";
import { recordItems, courseKey } from "../convex/recordFields.ts";
import { rowsFor } from "../src/record/model.ts";
import { reconcileReports } from "../program-review/courseIdentity.ts";

const course = {
  campus: "ELAC",
  code: "BIO 009",
  title: "Biology",
  term: "Fall 2025",
  page: 1,
  units: 4,
  grade: "B",
};
const report = (...courses) => ({
  kind: "district",
  courses,
  total: { page: 2, units: 4, points: 12 },
});
function transcript(school, courses, changes = []) {
  return {
    target: { kind: "school", school },
    uploadedAt: 1,
    items: recordItems({ record: report(...courses), clues: [] }, changes),
  };
}
const manual = {
  id: "plan",
  school: "East Los Angeles College",
  course: {
    ...course,
    code: "bio-9",
    status: "Completed",
    grade: "A",
    unitSystem: "semester",
  },
};
const rows = (courses, plans = []) =>
  rowsFor(
    { documents: [transcript("Example district", courses)], plans },
    undefined,
    new Date(2026, 8, 12),
  );
test("match padded numeric codes and a known campus, keep distinct terms, campuses and lab sections", () => {
  assert.equal(
    courseKey(course),
    courseKey({
      ...course,
      campus: manual.school,
      code: "Bio-9",
      term: "fall   2025",
    }),
  );
  for (const change of [
    { campus: "LACC" },
    { term: "Fall 2024" },
    { code: "BIO 9L" },
    { code: "BIO 9H" },
  ])
    assert.notEqual(courseKey(course), courseKey({ ...course, ...change }));
  for (const change of [
    { term: "Unknown" },
    { campus: "Unknown" },
    { campus: "" },
    { code: "" },
  ])
    assert.equal(courseKey({ ...course, ...change }), undefined);
  const uncertain = rows([
    { ...course, term: "" },
    { ...course, term: "" },
  ]);
  assert.equal(uncertain.rows.length, 2);
  assert.ok(uncertain.rows.every((r) => !r.attempts));
});
test("a transcript wins over a plan, with readable duplicate sources and no edits to the manual record", () => {
  const { rows: items, reconciled } = rows(
    [course, { ...course, page: 2, grade: "IP" }],
    [manual],
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].values.grade, "B");
  assert.equal(items[0].sources.length, 2);
  assert.deepEqual(reconciled, [manual]);
  assert.equal(reconciled[0].course.grade, "A");
  assert.equal(rows([], [manual]).rows[0].plan, manual);
});
test("conflicting transcript fields stay unresolved, independent of source order", () => {
  const a = transcript("College", [course]),
    b = transcript("District", [
      { ...course, code: "bio9", units: 3, grade: "A" },
    ]);
  for (const documents of [
    [a, b],
    [b, a],
  ]) {
    const {
      rows: [row],
      rows: items,
    } = rowsFor({ documents, plans: [] });
    assert.equal(items.length, 1);
    assert.deepEqual(row.conflicts, ["grade", "units"]);
    assert.equal(row.status, "Check sources");
    assert.equal(row.values.grade, "");
    assert.equal(row.values.units, "");
    assert.equal(row.links.length, 0);
    assert.equal(row.sources.length, 2);
  }
});
test("retake order is chronological and ignores planned classes", () => {
  const { rows: items } = rows(
    [course, { ...course, term: "Spring 2024", grade: "W" }],
    [
      {
        ...manual,
        course: {
          ...manual.course,
          status: "Planned",
          term: "Spring 2027",
          grade: "",
        },
      },
    ],
  );
  assert.equal(items.length, 3);
  assert.deepEqual(
    items.map((r) => r.attempts?.index),
    [2, 1, undefined],
  );
  assert.deepEqual(items[0].attempts.terms, [
    "Spring 2024 · W",
    "Fall 2025 · B",
  ]);
  assert.equal(items[1].status, "Withdrawn");
});
test("lab-only and grade edits keep their own original and changed fields", () => {
  const doc = transcript(
    "Example",
    [course, { ...course, code: "PSY 3", grade: "" }],
    [
      { key: "course-0", values: { lab: "In person" }, at: 1 },
      { key: "course-1", values: { grade: "A", lab: "No lab" }, at: 2 },
    ],
  );
  const {
    rows: [first, second],
  } = rowsFor({ documents: [doc], plans: [] });
  assert.deepEqual(first.reading.item.change.values, { lab: "In person" });
  assert.equal(first.values.grade, first.reading.item.original.grade);
  assert.equal(second.reading.item.original.grade, "");
  assert.equal(second.values.grade, "A");
  assert.equal(second.reading.item.original.lab, "Unknown");
});
test("a duplicate report or legacy schedule cannot add credit, and conflicting totals block scores", () => {
  const a = report(
    course,
    { ...course, grade: "IP", page: 2 },
    { ...course, term: "Spring 2024", grade: "D" },
  );
  const docs = reconcileReports([
    { kind: "schedule", courses: [{ ...course, code: "BIO 9" }] },
    a,
    structuredClone(a),
  ]);
  assert.equal(docs.length, 2);
  assert.equal(docs[0].courses.length, 2);
  assert.equal(docs[1].courses.length, 0);
  assert.equal(a.courses.length, 3);
  assert.equal(
    reconcileReports([a, { ...a, total: { page: 2, units: 4, points: 16 } }]),
    null,
  );
  assert.equal(reconcileReports([a, { ...a, kind: "college:Other" }]), null);
  assert.equal(
    reconcileReports([report(course, { ...course, grade: "C" })]),
    null,
  );
  assert.equal(
    reconcileReports([report(course, { ...course, units: 3 })]),
    null,
  );
  assert.equal(
    reconcileReports([report({ ...course, grade: "I" }, course)])[0].courses[0]
      .grade,
    "B",
  );
});

test("profile waits on the original transcript and shows a pending course once per attempt", async () => {
  const { awaitingTranscriptGrades } =
    await import("../src/onboarding/reviewEvidence.ts");
  const ip = { ...course, grade: "IP" };
  const later = { ...ip, term: "Spring 2026" };
  assert.deepEqual(awaitingTranscriptGrades([ip, ip, later]), [ip, later]);
  assert.deepEqual(awaitingTranscriptGrades([ip, course, later]), [later]);
  assert.deepEqual(awaitingTranscriptGrades([course, ip]), []);
});
test("legacy manual duplicates keep both versions, never create fictitious retakes", () => {
  const alt = {
    ...manual,
    id: "prior",
    course: { ...manual.course, code: "Bio 009", grade: "B" },
  };
  const { rows: items } = rows([], [manual, alt]);
  assert.equal(items.length, 1);
  assert.equal(items[0].attempts, undefined);
  assert.equal(items[0].status, "Check sources");
  assert.equal(items[0].manualSources.length, 2);
  const { rows: transcriptRows } = rows([course], [manual, alt]);
  assert.equal(transcriptRows.length, 1);
  assert.equal(transcriptRows[0].manualSources.length, 2);
  assert.equal(transcriptRows[0].values.grade, "B");
  assert.equal(transcriptRows[0].plan, undefined);
});
test("profile and estimate share the same decisions on report overlaps and conflicting facts", async () => {
  const { checkedReports } = await import("../src/onboarding/reports.ts");
  const file = {
    reading: {
      issuer: "Example College",
      record: { ...report(course), kind: "college" },
    },
  };
  assert.equal(
    checkedReports([file, structuredClone(file)])[0].kind,
    "college:Example College",
  );
  assert.equal(
    checkedReports([
      file,
      {
        reading: {
          issuer: "Example Community District",
          record: file.reading.record,
        },
      },
    ]),
    null,
  );
  assert.equal(
    checkedReports([
      { reading: { record: report(course, { ...course, grade: "C" }) } },
    ]),
    null,
  );
});
