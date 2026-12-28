import test from "node:test";
import assert from "node:assert/strict";
import { readRelease } from "../scripts/import-guide.mjs";
import { compareSaved } from "../src/onboarding/estimate.ts";
import { reviewEstimate } from "../src/onboarding/reviewEstimate.ts";
import { locateRow } from "../src/points/highlight.ts";
import { studentReturnPath } from "../src/guideRoutes.ts";
import { offerings, lbccId, generic } from "../convex/intake.ts";

const { guide } = await readRelease();
const { pathway, guidance } = guide;
const catalog = { guidance, index: {}, school: guide.school };
const source = (record) => ({ reading: { record, clues: [] }, uploadedAt: 1 });
const exam = (date, score) =>
  source({ kind: "teas", courses: [], exams: [{ date, score, page: 2 }] });
function score(key, docs, choices = [], overrides = {}, path = pathway) {
  const result = compareSaved(path, docs, choices, {
    ...catalog,
    guidance: { ...guidance, scoring: { ...guidance.scoring, ...overrides } },
  });
  assert.ok(result);
  return result.results.find((r) => r.row.key === "points-" + key);
}
const code = (code, grade, page) => ({
  campus: "LBCC",
  code,
  grade,
  page,
  term: "Fall 2026",
  completed: "2026-12-01",
  units: 4,
  inPersonLab: true,
});
const academic = source({
  kind: "lbcc",
  total: { units: 12, points: 32, page: 4 },
  courses: [
    code("ANATOMY 1", "A", 2),
    code("PHYSIOLOGY 1", "B", 3),
    code("ACCT 1", "D", 4),
  ],
  awards: [
    {
      page: 1,
      title: "Associate of Science — Communications",
      field: "other",
      level: "AS",
      date: "2026-06-15",
    },
  ],
});
test("course arithmetic and excluded subjects retain the correct file and page", () => {
  const files = [exam("2026-06-22", 82), academic];
  const r = score("overall", files);
  assert.equal(r.points, 10);
  assert.equal(r.trace.length, 3);
  assert.deepEqual(
    r.trace.map((t) => [t.search, t.fileIndex, t.page, t.usage]),
    [
      ["ANATOMY 1", 1, 2, "basis"],
      ["PHYSIOLOGY 1", 1, 3, "basis"],
      ["ACCT 1", 1, 4, "excluded"],
    ],
  );
  assert.match(r.why, /28.00 grade points ÷ 8.00 units/);
  const s = score("science", files);
  assert.equal(s.points, 20);
  assert.equal(s.provisional, true);
  assert.equal(
    score("science", files, [], { partialScience: false }).points,
    null,
  );
  assert.equal(
    score("science", files, [], { scienceKeys: ["science-anatomy"] }).points,
    25,
  );
  const explicit = structuredClone(pathway);
  const f = explicit.entries.find((e) => e.key === "points-overall").value;
  f.gpaScope = "explicit";
  f.gpaCourseKeys = ["science-anatomy"];
  const scoped = score("overall", files, [], {}, explicit);
  assert.equal(scoped.points, 15);
  assert.equal(scoped.trace[0].search, "ANATOMY 1");
});
test("award exclusion differs from a missing record and from a projection", () => {
  const record = compareSaved(pathway, [academic], ["degree"], catalog);
  const award = score("degree", [academic]);
  assert.equal(award.points, 0);
  assert.equal(award.trace[0].usage, "excluded");
  assert.equal(award.trace[0].page, 1);
  assert.equal(score("degree", []).points, null);
  const row = reviewEstimate(record, ["degree"]).rows.find(
    (r) => r.key === "points-degree",
  );
  assert.deepEqual([row.documented, row.projected], [0, 5]);
  const other = structuredClone(pathway);
  other.entries.find((e) => e.key === "points-degree").value.awardScope =
    "anyField";
  assert.equal(score("degree", [academic], [], {}, other).points, 5);
});
test("TEAS is ordered across files. No score shopping or automatic remediation approval", () => {
  const higher = exam("2026-11-01", 97),
    lower = exam("2026-06-06", 74),
    fail = exam("2026-04-20", 53);
  const r = score("teas", [higher, lower]);
  assert.equal(r.points, 20);
  assert.equal(r.trace.find((t) => t.usage === "basis").fileIndex, 1);
  assert.equal(
    score("teas", [higher, lower], [], { teasAttempt: "highest" }).points,
    30,
  );
  const held = score("teas", [higher, fail]);
  assert.equal(held.points, null);
  assert.match(held.why, /remediation/i);
  assert.equal(
    score("teas", [higher, fail], [], { teasAttempt: "first" }).points,
    null,
  );
  assert.equal(
    score("teas", [higher, fail], [], { remediationReview: false }).points,
    30,
  );
  assert.equal(score("teas", [higher, exam("2025-05-14", 77)]).points, 30);
  assert.equal(score("teas", [exam("2025-05-14", 77)]).points, null);
  assert.equal(
    compareSaved(pathway, [lower, exam("2026-06-06", 72)], [], catalog),
    null,
  );
});
test("letters resolve to their own pages and ambiguous or duplicated hours never stack", () => {
  const label = offerings([lbccId])
    .find((p) => p.id === generic)
    .questions.flatMap((q) => q.options)
    .find((o) => o.id === "hours").proof;
  const doc = (hours) => ({
    uploadedAt: 1,
    label,
    reading: { clues: [{ kind: "hours", hours, page: 3 }] },
  });
  const row = score("hours", [doc(155)], ["hours"]);
  assert.equal(row.points, 2);
  assert.equal(row.trace[0].page, 3);
  assert.equal(score("hours", [doc(100)], ["hours"]).points, null);
  assert.equal(score("hours", [doc(155), doc(240)], ["hours"]).points, null);
  assert.equal(
    score("hours", [doc(155), doc(240)], ["hours"], {
      volunteerAggregate: "largest",
    }).points,
    3,
  );
  assert.equal(score("hours", [doc(155)], []).points, null);
  const letter = {
    uploadedAt: 1,
    requirement: { program: generic, key: "language" },
    reading: { clues: [{ kind: "language", page: 1 }] },
  };
  const language = score("language", [letter], ["language"]);
  assert.equal(language.points, null);
  assert.equal(language.trace[0].usage, "review");
});
test("highlight only a unique row on a cited page and retain the allowlisted route", () => {
  const run = (str, y) => ({
    str,
    transform: [12, 0, 0, 12, 30, y],
    height: 12,
    width: 32,
  });
  assert.equal(locateRow([run("1450 hours", 15)], "450"), undefined);
  assert.equal(
    locateRow([run("ANATOMY", 15), run("1", 15)], "ANATOMY 1").str,
    "ANATOMY",
  );
  assert.equal(
    locateRow([run("BIO 1", 1), run("BIO 1", 11)], "BIO 1"),
    undefined,
  );
  assert.equal(studentReturnPath("?view=points"), "/student/points");
  assert.equal(studentReturnPath("?view=points/other"), "/student");
});

test("scan coordinates keep only uniquely located structured facts, never OCR text", async () => {
  const { evidenceRegions } =
    await import("../program-review/evidenceRegions.ts");
  const box = { page: 3, top: 0.3, left: 0.08, width: 0.6, height: 0.05 };
  const block = {
    type: "Text",
    content: "Private unrelated text. Volunteer hours: 125.",
    bbox: box,
  };
  const read = { clues: [{ kind: "hours", hours: 125, page: 3 }] };
  assert.deepEqual(evidenceRegions(read, [{ blocks: [block] }]), [
    { ...box, term: "125" },
  ]);
  assert.deepEqual(evidenceRegions(read, [{ blocks: [block, block] }]), []);
  assert.deepEqual(
    evidenceRegions(read, [
      { blocks: [{ ...block, bbox: { ...box, top: 0.99 } }] },
    ]),
    [],
  );
  assert.deepEqual(
    evidenceRegions(read, [{ blocks: [{ ...block, content: "1250 hours" }] }]),
    [],
  );
});

test("program grade weights and quarter unit ratios affect the trace and its score together", () => {
  const revised = structuredClone(academic);
  revised.reading.record.courses[0].grade = "A-";
  revised.reading.record.unitSystem = "quarter";
  const scale = guidance.scoring.gradeScale.map((g) =>
    g.grade === "A-" ? { ...g, points: 3.6 } : g,
  );
  const row = score("science", [revised], [], {
    gradeScale: scale,
    quarterRatio: 0.5,
  });
  assert.match(row.formula, /13.20 grade points ÷ 4.00 units = 3.30 GPA/);
  assert.equal(row.points, 20);
  assert.match(row.trace[0].detail, /2.00 units × 3.6/);
});

test("the same course on two files counts once, but conflicting grades halt the estimate", () => {
  const updated = structuredClone(academic);
  updated.reading.record.courses.push(code("BIOLOGY 2", "A", 5));
  const result = score("science", [academic, updated]);
  assert.equal(result.trace.filter((t) => t.usage === "basis").length, 3);
  assert.equal(result.trace.find((t) => t.search === "BIOLOGY 2").fileIndex, 1);
  updated.reading.record.courses[0].grade = "D";
  assert.equal(compareSaved(pathway, [academic, updated], [], catalog), null);
});

test("a remediation attachment is visible without authorizing a passing retake", () => {
  const letter = {
    uploadedAt: 1,
    requirement: { program: generic, key: "teas-remediation" },
    reading: { clues: [] },
  };
  const held = score("teas", [
    exam("2026-03-01", 52),
    letter,
    exam("2026-06-18", 93),
  ]);
  assert.equal(held.points, null);
  assert.equal(held.trace.find((t) => t.fileIndex === 1).usage, "review");
});

test("a repeated title highlights the posted award only in an explicit award block", () => {
  const run = (str, y) => ({
    str,
    transform: [11, 0, 0, 11, 40, y],
    height: 11,
    width: 100,
  });
  const title = "Associate in Science";
  const declared = run(title + " concentration", 660);
  const posted = run(title, 565);
  const header = run("Degrees Awarded", 600);
  const lines = [posted, declared, header];
  assert.equal(locateRow(lines, title), undefined);
  assert.equal(locateRow(lines, title, "awards"), posted);
  assert.equal(
    locateRow([...lines, run(title, 542)], title, "awards"),
    undefined,
  );
  assert.equal(
    locateRow(
      [declared, header, run("Program history", 585), posted],
      title,
      "awards",
    ),
    undefined,
  );
  assert.equal(score("degree", [academic]).trace[0].section, "awards");
});

test("an unverified course certificate opens the matching page without earning points", () => {
  const file = {
    uploadedAt: 1,
    requirement: { program: generic, key: "course-2" },
    reading: {
      clues: [],
      completion: { page: 1 },
      certificates: [{ page: 3, course: "Pharmacology" }],
    },
  };
  const r = score("courses", [file], ["course-2"]);
  assert.equal(r.points ?? 0, 0);
  const fact = r.trace.find((t) => t.fileIndex === 0);
  assert.equal(fact.page, 3);
  assert.equal(fact.search, "Pharmacology");
  assert.equal(fact.usage, "review");
  assert.match(fact.detail, /provider/);
  const empty = score(
    "hours",
    [
      {
        uploadedAt: 1,
        requirement: { program: generic, key: "hours" },
        reading: { clues: [] },
      },
    ],
    ["hours"],
  );
  assert.equal(empty.points, null);
  assert.match(empty.trace[0].detail, /volunteer total/);
});

test("one graded science explains the grade value and units and identifies an unused transcript", () => {
  const science = source({
    kind: "lbcc",
    total: { units: 4, points: 16, page: 1 },
    courses: [code("ANATOMY 1", "A", 1)],
  });
  const unrelated = source({
    kind: "district",
    total: { units: 3, points: 9, page: 1 },
    courses: [],
  });
  unrelated.reading.issuer = "Example College";
  const row = score("science", [science, unrelated]);
  assert.equal(
    row.trace[0].calculation,
    "ANATOMY 1 · A (4.00) × 4 semester units = 16 grade points",
  );
  assert.equal(row.formula, "16.00 grade points ÷ 4.00 units = 4.00 GPA");
  const unused = row.trace.find((t) => t.fileIndex === 1);
  assert.equal(unused.label, "Example College");
  assert.match(unused.detail, /No grades.*science GPA/);
  assert.equal(unused.usage, "review");
});
test("supporting evidence explicitly linked to one program cannot earn points on another", () => {
  const hours = {
    uploadedAt: 1,
    label: "Volunteer site letter with hours on letterhead",
    requirement: { program: generic, key: "hours" },
    reading: { clues: [{ kind: "hours", hours: 155, page: 1 }] },
  };
  const points = (program) =>
    compareSaved(
      pathway,
      [hours],
      ["hours"],
      catalog,
      undefined,
      program,
    ).results.find((f) => f.row.key === "points-hours").points;
  assert.equal(points(generic), 2);
  assert.equal(points("second-college:adn"), null);
});

test("the published minimum grade controls supplemental course points", () => {
  const path = structuredClone(pathway);
  path.entries.find((e) => e.key === "points-courses").value.minimumGrade = "B";
  const points = (grade) =>
    score(
      "courses",
      [source({ kind: "lbcc", courses: [code("READ 84", grade, 1)] })],
      [],
      {},
      path,
    ).points;
  assert.equal(points("B"), 2);
  assert.equal(points("C") ?? 0, 0);
});

test("the prior onboarding response can use the matching public guide during a rolling release", async () => {
  const { publishedProfile, needsPilotGuide } =
    await import("../src/onboarding/publishedProfile.ts");
  const { selectedPlans } = await import("../convex/intake.ts");
  const { guideCriteria } = await import("../convex/poolModel.ts");
  const { guideRequirements } = await import("../convex/programPolicy.ts");
  const bridge = lbccId + ":lvn-rn";
  const before = {
    draft: { schools: [lbccId], pathways: [generic, bridge] },
    programRules: [
      {
        id: generic,
        revision: 0,
        criteria: guideCriteria(pathway.entries),
        requirements: guideRequirements(pathway.entries),
      },
      { id: bridge, revision: 0, criteria: [], requirements: [] },
    ],
    providers: ["example"],
    courseIndex: [{ file: 1 }],
    documents: [academic],
  };
  const live = { program: { schoolCode: lbccId, paths: [pathway] }, guidance };
  assert.equal(needsPilotGuide(before), true);
  assert.equal(publishedProfile(before, undefined), undefined);
  const view = publishedProfile(before, live);
  const [adn, other] = selectedPlans(view.draft, view.programRules);
  assert.equal(adn.digest, pathway.digest);
  assert.equal(adn.guideSlug, guide.slug);
  assert.equal(adn.method, "points");
  assert.equal(
    adn.window.closes,
    pathway.entries.find((e) => e.value.kind === "window").value.closesOn,
  );
  assert.equal(other.guideSlug, undefined);
  assert.equal(other.method, "gpa");
  assert.equal(view.evidenceByProgram[0].courseIndex, before.courseIndex);
  assert.deepEqual(view.evidenceByProgram[1].courseIndex, []);
  assert.equal(view.documents, before.documents);
  assert.equal(before.programRules[0].guideSlug, undefined);
  assert.equal(
    publishedProfile(before, null).programRules[0].guideSlug,
    undefined,
  );
  const mismatched = structuredClone(live);
  mismatched.program.paths[0].digest += "-rules-2";
  assert.equal(
    publishedProfile(before, mismatched).programRules[0].guideSlug,
    undefined,
  );
  mismatched.program.paths[0].digest = pathway.digest;
  mismatched.program.schoolCode = "different-school";
  assert.equal(
    publishedProfile(before, mismatched).programRules[0].guideSlug,
    undefined,
  );
  assert.equal(needsPilotGuide(view), false);
  assert.equal(publishedProfile(view, mismatched), view);
  const unconfigured = { ...before, programRules: [], evidenceByProgram: [] };
  assert.equal(publishedProfile(unconfigured, live), unconfigured);
});

test("published GPA weighting and precision apply to the factor without changing eligibility GPA", async () => {
  const { projectGuide } = await import("../convex/programRelease.ts");
  const { guideCriteria } = await import("../convex/poolModel.ts");
  const { guideRequirements } = await import("../convex/programPolicy.ts");
  const snapshot = {
    criteria: guideCriteria(pathway.entries),
    requirements: guideRequirements(pathway.entries),
  };
  const policy = snapshot.criteria.find(
    (f) => f.sourceKey === "points-science",
  ).policy;
  const docs = structuredClone(academic);
  const [a, b] = docs.reading.record.courses;
  a.units = 4;
  b.units = 1;
  const check = () =>
    score("science", [docs], [], {}, projectGuide(guide, snapshot, 1).pathway);
  assert.equal(check().points, 25);
  policy.weighting = "equal";
  assert.equal(check().points, 20);
  assert.match(check().formula, /2.00 courses/);
  policy.weighting = "units";
  a.units = 5.99;
  b.units = 4.01;
  assert.equal(check().points, null);
  policy.precision = "round";
  assert.equal(check().points, 25);
  const { scoreBand } = await import("../program-review/model.ts");
  assert.equal(scoreBand(check().row.value, "3.599").points, 25);
  policy.precision = "truncate";
  assert.equal(check().points, 20);
});

test("campus-specific estimates survive a live catalog without granting transfer or lab approval", () => {
  const district = source({
    kind: "district",
    total: { units: 8, points: 32, page: 1 },
    courses: [
      {
        ...code("ANATOMY 001", "A", 1),
        campus: "ELAC",
        inPersonLab: undefined,
      },
      { ...code("MICRO 020", "A", 1), campus: "LACC", inPersonLab: undefined },
    ],
  });
  const run = () => compareSaved(pathway, [district], [], catalog);
  const r = run();
  assert.equal(r.graded, 2);
  assert.equal(r.scienceReady, false);
  assert.equal(
    r.matches.find((m) => m.row.key === "science-biology").status,
    "review",
  );
  for (const key of ["science", "overall"]) {
    const row = score(key, [district]);
    assert.equal(row.formula, "32.00 grade points ÷ 8.00 units = 4.00 GPA");
    const micro = row.trace.find((t) => t.search === "MICRO 020");
    assert.equal(micro.usage, "basis");
    assert.match(micro.detail, /Transfer and lab pending/);
  }
  assert.equal(score("science", [district]).points, 25);
  assert.equal(
    score("science", [district], [], { partialScience: false }).points,
    null,
  );
  const micro = district.reading.record.courses[1];
  for (const patch of [
    { campus: "LACCD" },
    { term: "Fall 2015", completed: "2015-12-02" },
    { inPersonLab: false },
    { grade: "D" },
    { grade: undefined },
    { units: 0 },
  ]) {
    const original = { ...micro };
    Object.assign(micro, patch);
    assert.equal(run().graded, 1);
    Object.assign(micro, original);
  }
  const other = structuredClone(catalog);
  other.guidance.courseMappings = [
    {
      requirement: "science-biology",
      code: "ZZ 560",
      estimateCampus: "Example College",
    },
  ];
  assert.equal(compareSaved(pathway, [district], [], other).graded, 0);
  Object.assign(micro, {
    campus: "Example College",
    code: "zz560",
    grade: "B",
  });
  const next = compareSaved(pathway, [district], [], other);
  assert.equal(next.scienceGPA.value, 3);
  assert.equal(next.graded, 1);
});
