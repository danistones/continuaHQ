import { test } from "node:test";
import assert from "node:assert/strict";
import {
  selection,
  locateRows,
} from "../src/onboarding/documentPackage/highlights.ts";
import {
  sciencePoints,
  estimatePackage,
} from "../src/onboarding/documentPackage/estimates.mjs";
import {
  packageModel,
  groupsFor,
  marksFor,
} from "../src/onboarding/documentPackage/package.mjs";
import { scoreBand, tally } from "../program-review/model.ts";
import guide from "../program-review/published/info.json" with { type: "json" };

import guidance from "../program-review/published/guidance.json" with { type: "json" };
const rule = guide.program.paths[0].entries.find(
  (e) => e.key === "points-science",
).value;
const policy = guidance.scoring;
const requirements = policy.scienceKeys.map((key, i) => ({
  key,
  program: "adn",
  release: "r1",
  target: "science:adn:" + key,
  title: ["Anatomy", "Physiology", "Microbiology"][i],
}));
const course = {
  code: "ANATOMY 1",
  title: "Human Anatomy",
  page: 1,
  term: "Fall 2026",
  grade: "A",
  campus: "LBCC",
  units: 4,
};
const word = (text, left, y) => ({
  text,
  left,
  y,
  right: left + text.length * 5,
  h: 10,
});
const science = (grades, overrides = {}) =>
  sciencePoints({
    policy,
    rule,
    band: scoreBand,
    requirements,
    selected: grades.map((grade, i) => ({
      key: requirements[i].key,
      course: { ...course, grade },
      verified: true,
      id: "E01",
    })),
    ...overrides,
  });
test("posted sciences use the published bands and projections assume A only after one grade", () => {
  assert.equal(science([]).projected, null);
  assert.equal(science(["A"]).documented, 25);
  assert.equal(science(["A", "A"]).documented, 25);
  assert.equal(science(["B"]).documented, 15);
  assert.equal(science(["B"]).projected, 25);
  assert.equal(science(["B", "B", "B"]).projected, 15);
  assert.equal(science(["B", "B", "B"]).partial, false);
  assert.equal(
    science(["A"], { policy: { ...policy, partialScience: false } }).projected,
    null,
  );
  assert.equal(
    science(["A"], {
      selected: [{ course, key: requirements[0].key, verified: false }],
    }).documented,
    null,
  );
  assert.equal(science(["IP"]).projected, null);
});
test("ambiguous point ranges are not rounded into invented bands", () => {
  assert.equal(
    science(["A", "B"], {
      rule: {
        ...rule,
        bands: [
          { low: 3, high: 4, points: 3 },
          { low: 3.5, high: 4, points: 5 },
        ],
      },
    }).documented,
    null,
  );
});
test("marks accept tokenized and padded course codes and don't match a longer course", () => {
  const pick = selection(course, "Anatomy", {});
  const words = [
    word("ANATOMY 10", 5, 20),
    word("ANATOMY", 5, 40),
    word("001", 48, 40),
    word("Human Anatomy", 75, 40),
    word("A", 360, 40),
  ];
  const [a] = locateRows(words, 600, 800, [pick]);
  assert.ok(a.box.top < 0.05 && a.box.top > 0.03 && a.box.width > 0.5);
  assert.equal(
    locateRows(words.slice(0, 1), 600, 800, [pick])[0].box,
    undefined,
  );
});
test("repeats need distinct term evidence and OCR must be row-sized", () => {
  const region = {
    term: course.code,
    page: 1,
    top: 0.2,
    left: 0.1,
    width: 0.7,
    height: 0.02,
  };
  const words = [word(course.code, 10, 50), word(course.code, 10, 102)];
  const pick = selection(course, "Anatomy", {
    record: { courses: [course, { ...course, term: "Fall 2025" }] },
    regions: [region],
  });
  assert.equal(locateRows(words, 600, 800, [pick])[0].box, undefined);
  assert.ok(
    locateRows(
      [...words, word("Fall 2025", 10, 25), word("Fall 2026", 10, 80)],
      600,
      800,
      [pick],
    )[0].box.top > 0.11,
  );
  assert.equal(
    selection(course, "Anatomy", { regions: [region] }).region,
    region,
  );
  assert.equal(
    selection(course, "Anatomy", { regions: [{ ...region, height: 0.27 }] })
      .region,
    undefined,
  );
});
test("version, program and file changes cannot reuse a highlight", () => {
  const row = {
    target: { kind: "school" },
    collegeId: "A",
    file: { uploadedAt: 1, reading: { record: { courses: [course] } } },
  };
  const pick = { ...requirements[0], source: { index: 0 } };
  const marks = (p, r = row) =>
    marksFor(r, requirements, [p], [row], (_, ref) =>
      ref ? { course, row } : null,
    );
  assert.equal(marks(pick).length, 1);
  assert.equal(marks({ ...pick, program: "bridge" }).length, 0);
  assert.equal(marks({ ...pick, release: "old" }).length, 0);
  assert.equal(
    marks(pick, { ...row, file: { ...row.file, uploadedAt: 2 } }).length,
    0,
  );
});
test("provider certificates stay in review, even with a matched title; admissions checks stay off the package", () => {
  const files = [
    {
      id: "E01",
      title: "Math · Certificate of completion",
      row: {
        target: { kind: "supplemental" },
        file: {
          name: "certificate",
          uploadedAt: 1,
          reading: { completion: { page: 1 } },
        },
      },
    },
  ];
  const bundle = packageModel({
    files,
    plan: {
      id: "p",
      questions: [{ options: [{ id: "course-0", factor: "points-courses" }] }],
    },
    items: [
      {
        source: 0,
        target: "p:course-0",
        title: "Math · Certificate of completion",
        status: "Satisfied",
      },
      { title: "Information session" },
      { title: "GPA", target: "science", overviewOnly: true },
    ],
    checks: [
      {
        document: "certificate",
        uploadedAt: 1,
        status: "found",
        key: "course-0",
      },
    ],
    requirements: [],
    picks: [],
    rows: [],
  });
  assert.equal(bundle.items[0].title, "Math");
  assert.equal(bundle.items[0].status, "College review");
  assert.deepEqual(
    groupsFor(bundle).map(([name]) => name),
    ["Supplemental courses"],
  );
});
test("only the transcript share of a mixed supplemental factor counts toward files", () => {
  const factor = {
    row: {
      key: "points-courses",
      value: {
        max: 10,
        calculation: "add",
        bands: [
          { label: "Medical math", points: 2 },
          { label: "Pharmacology", points: 2 },
        ],
      },
    },
    points: 4,
    trace: [
      {
        usage: "basis",
        fileIndex: 0,
        label: "MATH 1",
        detail: "Spring · Grade A · Medical math",
        page: 1,
      },
    ],
  };
  const result = estimatePackage({
    assessment: { results: [factor] },
    guide: { catalog: { guidance } },
    options: [
      { id: "course-1", factor: "points-courses", band: "Pharmacology" },
    ],
    answer: { sources: [{ choice: "course-1", via: "external" }] },
    files: [{ id: "E01", row: { target: { kind: "school" } } }],
    items: [],
    estimates: {
      maximum: 10,
      rows: [{ documented: 4, projected: 4, scored: true }],
    },
    band: scoreBand,
    tally,
  });
  assert.equal(result.score.documented, 2);
  assert.equal(result.score.projected, 4);
});

test("a gap, or an overlapping endpoint in the pilot rubric, stays unresolved", () => {
  for (const [grades, value] of [
    [["B", "B+"], 3.15],
    [["B", "C"], 2.75],
  ]) {
    const selected = grades.map((grade, i) => ({
      key: requirements[i].key,
      id: "E01",
      course: { ...course, grade, units: i === 0 && value === 2.75 ? 3 : 1 },
      verified: true,
    }));
    const score = science(grades, { selected });
    assert.equal(score.needsBandReview, true);
    assert.equal(score.documented, null);
    assert.ok(score.summary.includes(String(value)));
  }
});
test("one exam, a posted award and a reviewed claim have separate evidence totals", () => {
  const build = (key, points, trace) => ({
    row: { key, value: { max: 30 } },
    points,
    trace,
  });
  const results = [
    build("points-teas", 25, []),
    build("points-degree", 5, [
      {
        fileIndex: 0,
        usage: "basis",
        section: "awards",
        label: "Health science",
        page: 1,
      },
    ]),
    build("points-life", 1, []),
  ];
  const input = {
    assessment: { results, exam: { score: 85 } },
    guide: { catalog: { guidance } },
    options: [{ factor: "points-life", id: "income" }],
    files: [{ id: "E01", row: { target: { kind: "school" } } }],
    items: [
      { target: "teas", status: "Satisfied" },
      { option: "income", status: "College review" },
    ],
    estimates: {
      maximum: 100,
      rows: results.map((f) => ({
        scored: true,
        documented: f.points,
        projected: f.points,
      })),
    },
  };
  const { score } = estimatePackage(input);
  assert.equal(score.documented, 30);
  assert.equal(score.projected, 31);
  input.files[0].row.target.kind = "supplemental";
  input.items[0].status = "Needs attention";
  assert.equal(estimatePackage(input).score.documented, 0);
});
