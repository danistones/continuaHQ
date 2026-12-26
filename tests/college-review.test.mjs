import test from "node:test";
import assert from "node:assert/strict";
import { readRelease } from "../scripts/import-guide.mjs";
import { evidenceChecks } from "../convex/evidence.ts";
import {
  courseProof,
  generic,
  lbccId,
  selectedPlans,
} from "../convex/intake.ts";
import { guideCriteria } from "../convex/poolModel.ts";
import { confirmedRecords } from "../src/onboarding/confirmed.ts";
import { compareSaved } from "../src/onboarding/estimate.ts";
import { reviewItems } from "../src/onboarding/reviewItems.ts";
import { reviewGroup } from "../src/onboarding/reviewEvidence.ts";

const { guide } = await readRelease();
const catalog = { guidance: guide.guidance, school: guide.school, index: {} };
const proof = (label, kind, hours, requirement) => ({
  target: { kind: "supplemental", label },
  file: {
    name: label + ".pdf",
    checkedKind: "supplemental",
    uploadedAt: 12,
    reading: { method: "text", clues: kind ? [{ kind, hours, page: 3 }] : [] },
  },
  requirement,
});
function review(choices, documents, path = guide.pathway) {
  const draft = {
    schools: [lbccId],
    pathways: [generic],
    responses: [
      {
        program: generic,
        choices,
        sources: choices
          .filter((key) => key.startsWith("course-"))
          .map((choice) => ({ choice, via: "external" })),
      },
    ],
  };
  const programRules = [
    {
      id: generic,
      method: "points",
      name: path.name,
      criteria: guideCriteria(path.entries),
      requirements: [],
    },
  ];
  const plan = selectedPlans(draft, programRules)[0];
  const checks = evidenceChecks(
    draft,
    documents,
    guide.guidance,
    catalog,
    "healthcare",
    undefined,
    [],
    programRules,
  );
  const profile = { draft, programRules, checks, documents };
  const { files } = confirmedRecords(profile, plan.id);
  const result = compareSaved(path, files, choices, catalog);
  const college = checks.filter((c) => reviewGroup(c) === "college");
  return reviewItems(profile, plan, college, result);
}

test("one shared PDF links both life checks with one capped potential, without awarding points", () => {
  const pdf = proof("Financial aid record (FAFSA)", "financial");
  const groups = review(["first", "income", "location"], [pdf]);
  const life = groups.find((g) => g.key === "points-life");
  assert.equal(life.included, 0);
  assert.equal(life.possible, 2);
  assert.deepEqual(
    life.rows.map((i) => i.references[0].page),
    [3, 3],
  );
  const address = groups.find((g) => g.key === "points-location");
  assert.equal(address.possible, 0);
  assert.equal(address.rows[0].references.length, 0);
  const changed = structuredClone(guide.pathway);
  const bands = changed.entries.find((e) => e.key === "points-life").value
    .bands;
  bands.forEach((b) => (b.points = 2));
  assert.equal(review(["first", "income"], [pdf], changed)[0].possible, 2);
});

test("pending certificates show actual program weights and keep unrelated programs out", () => {
  const course = proof(courseProof("course-0"));
  const other = proof(courseProof("course-4"), undefined, undefined, {
    program: "other:adn",
    key: "course-4",
  });
  const changed = structuredClone(guide.pathway);
  changed.entries
    .find((e) => e.key === "points-courses")
    .value.bands.find((b) => b.label === "Introduction to nursing").points = 3;
  const [group] = review(["course-0", "course-4"], [course, other], changed);
  assert.equal(group.possible, 3);
  assert.equal(group.included, 0);
  assert.equal(group.rows.length, 1);
  assert.equal(group.rows[0].references[0].name, course.file.name);
  assert.deepEqual(review(["course-0"], []), []);
});

test("a linked volunteer letter shows hours actually counted, while unresolved hours have only a ceiling", () => {
  const doc = (n) =>
    proof("Volunteer site letter with hours on letterhead", "hours", n);
  const [counted] = review(["hours"], [doc(175)]);
  assert.equal(counted.included, 2);
  assert.equal(counted.possible, 0);
  assert.match(counted.hours, /175/);
  const [pending] = review(["hours"], [doc(175), doc(220)]);
  assert.equal(pending.included, 0);
  assert.equal(pending.possible, 0);
  assert.equal(pending.ceiling, 5);
  assert.equal(pending.rows[0].references.length, 2);
});

test("one transcript with two provisional science grades links its GPA once, including in a profile with no questionnaire selections", () => {
  const course = (code, campus) => ({
    code,
    campus,
    term: "Fall 2026",
    grade: "A",
    units: 4,
    page: 1,
    completed: "2026-12-02",
  });
  const record = {
    kind: "district",
    courses: [course("ANATOMY 001", "ELAC"), course("MICRO 020", "LACC")],
    total: { units: 8, points: 32, page: 1 },
  };
  const transcript = {
    target: { kind: "school", school: "Example district" },
    file: {
      name: "Example.pdf",
      uploadedAt: 1,
      checkedKind: "school",
      reading: { method: "text", record, clues: [] },
    },
  };
  const groups = review([], [transcript]);
  assert.equal(groups.length, 1);
  const [group] = groups;
  assert.equal(group.key, "points-science");
  assert.equal(group.included, 25);
  assert.equal(group.possible, 0);
  assert.equal(group.rows.length, 2);
  const micro = group.rows.find((r) => r.check.key === "science-biology");
  assert.match(micro.note, /transfer credit and in-person lab/i);
  assert.equal(micro.references[0].page, 1);
  assert.equal(micro.references[0].name, transcript.file.name);

  record.courses[0] = { ...course("ANATOMY 1", "LBCC"), inPersonLab: true };
  record.courses[1].campus = "Other district";
  const [unmapped] = review([], [transcript]);
  assert.equal(unmapped.included, 0);
  assert.equal(unmapped.scored, false);
  assert.equal(unmapped.rows.length, 1);
  record.courses[1].grade = undefined;
  assert.deepEqual(review([], [transcript]), []);
});
