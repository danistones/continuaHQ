import test from "node:test";
import assert from "node:assert/strict";
import { seed, demoCommands, sampleRows } from "../src/staff/fixture.ts";
import {
  calculateGpa,
  zipMatch,
  policyError,
  requirementsError,
  sciences,
} from "../convex/programPolicy.ts";
import {
  evaluate,
  ruleError,
  reviewStatus,
  statusLabel,
} from "../convex/poolModel.ts";
import {
  cohortError,
  library,
  statusError,
  transitions,
} from "../convex/cohorts.ts";

const data = seed(0);
const [overall, science, degree, courses, exam, hours, , , , , zip] =
  data.rules.criteria;
const language = data.rules.criteria.find((r) => r.policy.kind === "language");
const records = sciences.split(", ").map((code, i) => ({
  code,
  term: 1,
  gradePoints: i === 0 ? 4 : 3,
  units: i === 0 ? 5 : 4,
}));
records.push({ code: "OTHER 1", term: 1, gradePoints: 1, units: 5 });

test("ADN separates eligibility checks from scoring factors", () => {
  const { requirements, criteria } = data.rules;
  assert.equal(requirementsError(requirements), "");
  assert.equal(ruleError(criteria), "");
  assert.equal(
    requirements.find((r) => r.title === "Cumulative GPA").minimum,
    2.5,
  );
  assert.equal(
    requirements.find((r) => r.title === "Science GPA").courses,
    sciences,
  );
  assert.equal(requirements.filter((r) => r.years === 5).length, 3);
  assert.equal(
    requirements.find((r) => r.kind === "attendance").due,
    "application",
  );
  assert.equal(overall.policy.scope, "relevant");
  assert.equal(evaluate(overall, { grades: records }), null);
  assert.ok(requirementsError([{ ...requirements[0], years: -1 }]));
  assert.ok(
    ruleError([
      { ...science, bands: [{ low: 4, high: 1, points: 1, label: "Bad" }] },
    ]),
  );
});
test("GPA includes only resolved coursework, with explicit repeat, exclusion, precision and weighting policies", () => {
  const p = science.policy;
  assert.equal(calculateGpa(p, records).raw, 44 / 13);
  assert.equal(evaluate(science, { grades: records }), 20);
  assert.equal(calculateGpa(p, records.slice(1)), null);
  assert.equal(
    calculateGpa(
      { ...p, scope: "all", excluded: "other 1", precision: "round" },
      records,
    ).value,
    3.38,
  );
  assert.equal(calculateGpa({ ...p, scope: "all" }, records).value, 49 / 18);
  assert.equal(
    calculateGpa({ ...p, weighting: "equal", precision: "truncate" }, records)
      .value,
    3.33,
  );
  assert.equal(
    calculateGpa({ ...p, scope: "relevant", included: "anatomy   1" }, records)
      .value,
    4,
  );
  const repeated = [...records, { ...records[0], term: 2, gradePoints: 2 }];
  assert.equal(calculateGpa(p, repeated), null);
  assert.equal(
    calculateGpa({ ...p, repeats: "latest" }, repeated).value,
    34 / 13,
  );
  assert.equal(
    calculateGpa({ ...p, repeats: "highest" }, repeated).value,
    44 / 13,
  );
  assert.equal(calculateGpa({ ...p, repeats: "all" }, repeated).value, 54 / 18);
  assert.ok(policyError({ ...p, excluded: "ANATOMY 1" }));
  assert.equal(
    evaluate(science, {
      grades: records.map((r) => ({ ...r, gradePoints: 2.75 })),
    }),
    null,
  );
  assert.equal(evaluate(hours, { measurement: 100 }), null);
  assert.equal(evaluate(hours, { measurement: 501 }), 5);
  assert.equal(evaluate(exam, { examAttempts: [60, 70, 96] }), 20);
});
test("current ZIP requires valid versioned approval and exact five-digit membership", () => {
  const p = {
    ...zip.policy,
    source: "Synthetic pool",
    asOf: "2026-12-01",
    codes: "00123, 99999\n00123",
  };
  assert.equal(zipMatch(p, "00123"), null);
  const ready = { ...p, approved: true };
  assert.equal(zipMatch(ready, "00123-4567"), true);
  assert.equal(zipMatch(ready, "0012"), null);
  assert.equal(zipMatch(ready, "00124"), false);
  assert.equal(
    evaluate({ ...zip, policy: ready }, { residentialZip: "00123" }),
    3,
  );
  assert.equal(
    evaluate({ ...zip, policy: ready }, { residentialZip: "00124" }),
    0,
  );
  for (const bad of [
    { codes: "" },
    { codes: "1234" },
    { source: "" },
    { asOf: "2027-02-29" },
  ])
    assert.ok(policyError({ ...ready, ...bad }));
});
test("credentials, coursework and letters use the configured evidence choices", () => {
  const award = {
    name: "Health-related AS",
    field: "healthcare",
    posted: true,
    accreditationVerified: true,
  };
  assert.equal(
    evaluate(degree, {
      awards: [award, { ...award, name: "Health-related MS" }],
    }),
    5,
  );
  assert.equal(evaluate(degree, { awards: [{ ...award, posted: false }] }), 0);
  const row = structuredClone(courses);
  row.bands[0].aliases = "NSG 101, NUR 01";
  assert.equal(
    evaluate(row, { completedCourses: ["NSG 101", "NUR 01", "READ 84"] }),
    4,
  );
  assert.equal(
    evaluate(row, { completedCourses: row.bands.map((b) => b.label) }),
    10,
  );
  const letter = {
    issuer: "Preceptor",
    language: "Spanish",
    letterhead: true,
    contact: true,
    healthcareFluent: true,
  };
  assert.equal(evaluate(language, { letter }), 0);
  const extended = {
    ...language,
    policy: { ...language.policy, issuers: "Teacher, Employer, Preceptor" },
  };
  assert.equal(evaluate(extended, { letter }), 1);
  assert.equal(
    evaluate(extended, { letter: { ...letter, contact: false } }),
    0,
  );
});
test("cohort form validates calendar, capacity and attendance and retains its original draft", async () => {
  let d = seed(0);
  const cmd = () =>
    demoCommands(d, (next) => {
      d = next;
    });
  const settings = { ...d.cohorts[0].settings, name: "Example" };
  for (const bad of [
    { seats: 0 },
    { seats: 1.1 },
    { opens: "2027-02-30" },
    { closes: "2026-01-01" },
    { confirmBy: settings.closes },
    { sessionDate: settings.confirmBy },
    { location: "" },
  ])
    assert.ok(cohortError({ ...settings, ...bad }));
  await cmd().saveCohort({ settings, revision: 0, ruleRevision: 0 });
  await cmd().saveRules({ criteria: [courses, science], revision: 0 });
  await cmd().saveRules({ criteria: [courses], revision: 1 });
  assert.ok(
    library(d.rules.library, d.rules.criteria).some(
      (x) => x.title === "Science GPA",
    ),
  );
  await cmd().saveCohort({
    settings: { ...settings, seats: 52 },
    revision: 1,
    ruleRevision: 0,
  });
  assert.equal(d.cohorts[0].snapshot.criteria.length, 11);
  assert.equal(d.cohorts[0].settings.seats, 52);
  await assert.rejects(
    cmd().saveCohort({
      settings: { ...settings, name: "  example " },
      revision: 0,
      ruleRevision: 2,
    }),
    /already/,
  );
  assert.equal(seed(1).cohorts.length, 2);
});
test("decision choices ignore orientation and historical labels keep their meaning", () => {
  const c = data.cohorts[0].settings;
  assert.deepEqual(transitions("Submitted", c), ["In review"]);
  for (const state of ["In review", "Reviewed", "Needs information"]) {
    assert.equal(reviewStatus(state), "In review");
    assert.deepEqual(transitions(state, c), [
      "Accepted",
      "Waitlisted",
      "Rejected",
    ]);
  }
  for (const old of ["Seat confirmed", "Session attended"]) {
    assert.equal(statusLabel(reviewStatus(old)), "Admitted");
    assert.deepEqual(transitions(old, c), ["Offer declined"]);
  }
  assert.ok(statusError("In review", "Accepted", c, c.seats));
  assert.equal(statusError("Waitlisted", "Accepted", c, 0), "");
  for (const status of [
    "Reviewed",
    "Seat confirmed",
    "Session attended",
    "Needs information",
  ]) {
    assert.ok(statusError("In review", status, c, 0));
    assert.ok(!sampleRows.some((r) => r.status === status));
  }
});
