import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sectionContents,
  confirmedFor,
  signatures,
  comparisonRows,
  applicationPeriod,
  returnToReview,
} from "../src/onboarding/documentPackage/reviewModel.mjs";

const plans = [
  { id: "a", college: "College A", name: "ADN", cohort: "Fall", digest: "one" },
  { id: "b", name: "ADN", college: "College B" },
];
const data = {
  programRules: [{ id: "a", revision: 1 }],
  revision: 4,
  email: "example@example.test",
  documents: [{ target: { kind: "school" }, file: { uploadedAt: 2 } }],
  draft: {
    firstName: "Example",
    lastName: "Student",
    schools: ["one", "two"],
    pathways: ["a", "b"],
    preferredFirstName: "",
    documentSteps: ["transcripts"],
    responses: [{ program: "a", choices: ["v", "c"] }],
    sciencePicks: [{ program: "a", source: { index: 1 } }],
  },
};
const rows = [
  {
    id: "a",
    score: { documented: 12 },
    scores: [{ key: "gpa", title: "Science GPA", maximum: 25, documented: 12 }],
  },
  {
    id: "b",
    scores: [
      { key: "gpa", title: "Science GPA", maximum: 15, documented: 10 },
      { key: "life", title: "Experience", maximum: 5 },
    ],
  },
];
const snapshot = (
  profile = data,
  programs = plans,
  scores = rows,
  user = "first",
) => signatures(user, sectionContents(profile, programs, scores));
test("Review confirmations are account-specific and snapshots exclude plain personal details", async () => {
  const x = await snapshot(),
    y = await snapshot(data, plans, rows, "second");
  assert.notEqual(x.key, y.key);
  assert.ok(x.values.every((v) => /^[a-f0-9]{64}$/.test(v)));
  assert.deepEqual(confirmedFor(x.values, y.values), [false, false, false]);
  assert.deepEqual(confirmedFor({}, x.values), [false, false, false]);
});
test("No-op saves, group visits and selection ordering keep all confirmations", async () => {
  const d = structuredClone(data);
  d.revision++;
  d.draft.documentSteps.push("teas");
  d.draft.schools.reverse();
  d.draft.responses[0].choices.reverse();
  assert.deepEqual(
    await snapshot(d, plans.toReversed(), rows.toReversed()),
    await snapshot(),
  );
});
test("Editing a personal field, a BSN choice, a course, or a program invalidates only dependent confirmations", async () => {
  const previous = await snapshot();
  for (const [change, marks] of [
    [{ preferredFirstName: "Test" }, [false, true, true]],
    [
      { bsnInterests: [{ program: "a", option: "other" }] },
      [true, false, true],
    ],
    [{ sciencePicks: [] }, [true, true, false]],
    [{ responses: [] }, [true, true, false]],
    [{ cohorts: [{ program: "a", name: "Spring" }] }, [true, false, false]],
    [{ pathways: ["a"] }, [true, false, false]],
  ]) {
    const value = await snapshot({
      ...data,
      draft: { ...data.draft, ...change },
    });
    assert.deepEqual(confirmedFor(previous.values, value.values), marks);
  }
});
test("A replaced transcript, scoring revision or recalculated total requires fresh points review", async () => {
  const previous = await snapshot();
  const d = structuredClone(data);
  d.documents[0].file.uploadedAt = 7;
  const p = structuredClone(plans);
  p[0].digest = "two";
  const updated = structuredClone(rows);
  updated[0].score.documented = 15;
  for (const value of [
    await snapshot(d),
    await snapshot(data, p),
    await snapshot(data, plans, updated),
  ]) {
    assert.deepEqual(confirmedFor(previous.values, value.values), [
      true,
      true,
      false,
    ]);
  }
});
test("Criterion comparison preserves each program’s own maximum and missing categories", () => {
  const compare = comparisonRows(rows);
  assert.equal(compare.length, 2);
  assert.deepEqual(
    [...compare[0].byProgram.values()].map((v) => v.maximum),
    [25, 15],
  );
  assert.equal(compare[1].byProgram.has("a"), false);
});
test("Use only the selected application window and format without timezone drift", () => {
  const dates = { name: "Fall", opens: "2027-02-01", closes: "2027-02-25" };
  assert.equal(
    applicationPeriod({ cohort: "Fall", cohorts: [dates] }).dates,
    "Feb 1, 2027 – Feb 25, 2027",
  );
  assert.equal(
    applicationPeriod({ cohort: "Spring", window: dates }).dates,
    undefined,
  );
  assert.equal(
    applicationPeriod({ window: { ...dates, closes: "2027-02-31" } }).dates,
    undefined,
  );
});
test("Edit returns use only validated steps, pausing for new pathways", async () => {
  for (const [step, needs, want, calls] of [
    ["personal-information", false, "review", ["draft"]],
    ["colleges", true, "pathways", ["next"]],
    ["colleges", false, "review", ["next", "next", "next"]],
    ["pathways", false, "review", ["next", "next"]],
    ["documents", false, "review", ["next"]],
  ]) {
    const seen = [];
    const target = await returnToReview(step, needs, async (v) => seen.push(v));
    assert.equal(target, want);
    assert.deepEqual(seen, calls);
  }
});
test("A failed save stops return navigation without finishing or skipping checks", async () => {
  let count = 0;
  await assert.rejects(
    returnToReview("colleges", false, async () => {
      if (++count === 2) throw Error("Unavailable cohort");
    }),
    /Unavailable cohort/,
  );
  assert.equal(count, 2);
});
