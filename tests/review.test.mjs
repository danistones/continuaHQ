import test from "node:test";
import assert from "node:assert/strict";
import { readRelease } from "../scripts/import-guide.mjs";
import { compareSaved } from "../src/onboarding/estimate.ts";
import { interpret } from "../src/onboarding/interpret.ts";
import { reviewEstimate } from "../src/onboarding/reviewEstimate.ts";
import { reviewGroup } from "../src/onboarding/reviewEvidence.ts";
import { offerings, lbccId } from "../convex/intake.ts";

const { guide } = await readRelease();
const catalog = { guidance: guide.guidance, school: guide.school, index: {} };
function reported(choices, files = [], path = guide.pathway) {
  const result = compareSaved(path, files, choices, catalog);
  const snapshot = structuredClone(result);
  const score = reviewEstimate(result, choices);
  assert.deepEqual(result, snapshot);
  if (score) assert.equal(score.documented, result.subtotal ?? 0);
  return score;
}
const teas = {
  uploadedAt: 10,
  reading: {
    clues: [],
    record: {
      kind: "teas",
      courses: [],
      exams: [{ page: 1, date: "2026-09-04", score: 95 }],
    },
  },
};
test("projections use saved academics and add only the difference up to each factor cap", () => {
  const choices = offerings([lbccId])[0].questions.flatMap((g) =>
    g.options.map((o) => o.id),
  );
  const both = reported([...choices, ...choices], [teas]);
  assert.equal(both.documented, 30);
  assert.equal(both.projected, 30 + 10 + 5 + 2 + 2 + 1 + 2 + 3);
  assert.ok(both.needsHours);
  assert.equal(both.maximum, 100);
  assert.equal(both.coverage, 55);
  assert.equal(reported([], []).coverage, null);
  assert.equal(reported(["hours"], [teas]).projected, 30);
  assert.equal(reported(["course-2", "language"], [teas]).coverage, 91);
  assert.equal(reported([], [teas]).coverage, 100);
});
test("documented course and selection are merged by subject, even when an additional course is pending", () => {
  const record = {
    uploadedAt: 1,
    reading: interpret(
      [
        [
          "Long Beach City College",
          "Unofficial Transcript",
          "2026 Spring",
          "TEST 10 Pharmacology 3.00 3.00 A 12.00",
          "TEST 11 Medical Math 3.00 0.00 0.00",
        ].join("\n"),
      ],
      "school",
      false,
    ),
  };
  const score = reported(["course-2", "course-4"], [record]);
  const courses = score.rows.find((r) => r.key === "points-courses");
  assert.equal(courses.documented, 2);
  assert.equal(courses.projected, 4);
  assert.equal(score.projected - score.documented, 2);
  assert.equal(reported(["course-2"], [record]).projected, score.documented);
});
test("rubric revisions change the projection and invalid totals suppress it", () => {
  const path = structuredClone(guide.pathway);
  const courses = path.entries.find((r) => r.key === "points-courses").value;
  courses.bands.reverse();
  courses.bands.find((b) => b.label === "Medical Spanish").points = 3;
  assert.equal(reported(["course-7"], [], path).projected, 3);
  courses.max++;
  assert.equal(reported(["course-7"], [], path), null);
});
test("checked supporting files contribute once, including a certificate alongside an unrelated degree", () => {
  const transcript = {
    uploadedAt: 10,
    reading: {
      clues: [],
      record: {
        kind: "college",
        courses: [],
        awards: [
          {
            level: "BS",
            title: "Economics",
            date: "2026-01-01",
            field: "other",
            page: 1,
          },
        ],
      },
      issuer: "Example College",
    },
  };
  const files = [
    transcript,
    ...[
      ["Healthcare certificate", "certificate"],
      ["Foster care verification or court record", "foster"],
      ["Volunteer site letter with hours on letterhead", "hours"],
    ].map(([label, kind]) => ({
      label,
      uploadedAt: 10,
      reading: { clues: [{ kind, page: 1, hours: 250 }] },
    })),
  ];
  const response = reported(
    ["degree", "certificate", "foster", "income", "hours"],
    files,
  );
  assert.equal(response.documented, 5 + 1 + 3);
  assert.equal(response.projected, 5 + 2 + 3);
  assert.equal(response.needsHours, false);
});
test("evidence statuses distinguish student actions, final grades and college decisions", () => {
  for (const status of ["missing", "not_found", "award_other"])
    assert.equal(reviewGroup({ status, key: "degree" }), "student");
  for (const status of ["review", "award_review"])
    assert.equal(reviewGroup({ status, key: "degree" }), "college");
  assert.equal(reviewGroup({ status: "found", key: "income" }), "college");
  assert.equal(reviewGroup({ status: "found", key: "course-2" }), "matched");
  assert.equal(
    reviewGroup({ status: "pending_grade", key: "course-2" }),
    "grade",
  );
});
