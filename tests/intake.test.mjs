import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  offerings,
  generic,
  lbccId,
  supplemental,
  evidence,
} from "../convex/intake.ts";
import { interpret } from "../src/onboarding/interpret.ts";
import { estimate } from "../src/onboarding/estimate.ts";
const path = JSON.parse(
  readFileSync(
    new URL("../program-review/published/info.json", import.meta.url),
  ),
).program.paths[0];
const [adn, bridge, directory] = offerings([lbccId, "la-city-college"]);
test("only the selected track generates questions and shared proof appears once", () => {
  assert.equal(adn.id, generic);
  assert.ok(adn.questions.length);
  assert.equal(bridge.questions.length, 0);
  assert.equal(directory.method, "unconfirmed");
  assert.equal(evidence([bridge], [], []).teas, false);
  const needed = evidence(
    [adn, bridge],
    [{ program: generic, choices: ["income", "first", "school"] }],
    [],
  );
  assert.equal(needed.teas, true);
  assert.equal(needed.labels.length, 2);
  const lottery = {
    ...directory,
    method: "lottery",
    required: ["Application form"],
  };
  assert.deepEqual(
    evidence(
      [lottery],
      [],
      [{ program: lottery.id, label: "Exception letter" }],
    ),
    {
      teas: false,
      labels: ["Application form"],
      assigned: ["Exception letter"],
    },
  );
});
const lines = [
  "Long Beach City College",
  "Unofficial Transcript",
  "2026 Spring",
];
function score(titles) {
  const reading = interpret(
    [
      [
        ...lines,
        ...titles.map(
          (t, i) => "TEST " + (i + 10) + " " + t + " 3.00 3.00 A 12.00",
        ),
      ].join("\n"),
    ],
    "school",
    false,
  );
  return estimate(path, [{ reading, confirmedAt: 1 }], []).find(
    (f) => f.title === "Supplemental courses",
  )?.points;
}
test("all eight LBCC course bands score two per distinct subject with a ten point ceiling", () => {
  assert.equal(supplemental.length, 8);
  for (const title of supplemental) assert.equal(score([title]), 2, title);
  assert.equal(score(supplemental), 10);
  assert.equal(score(["Pharmacology", "Pharmacology"]), 2);
  assert.equal(score(["Advanced Pharmacology Research"]), undefined);
});
test("answers alone, pending credentials, unrelated uploads, and unclear scans earn no points", () => {
  const answers = ["veteran", "foster", "hours", "course-2"];
  assert.deepEqual(estimate(path, [], answers), []);
  const reading = interpret(
    ["DD Form 214 Honorable Discharge"],
    "supplemental",
    true,
  );
  assert.deepEqual(estimate(path, [{ reading, label: "DD-214" }], answers), []);
  assert.deepEqual(
    estimate(path, [{ reading, label: "Other", confirmedAt: 1 }], answers),
    [],
  );
  assert.equal(
    estimate(path, [{ reading, label: "DD-214", confirmedAt: 1 }], answers)[0]
      .points,
    2,
  );
  assert.deepEqual(
    interpret(["DD Form 214 Other than honorable"], "supplemental", false)
      .clues,
    [],
  );
  assert.deepEqual(interpret(["unreadable"], "school", true).record, undefined);
  assert.deepEqual(
    interpret(["ATI TEAS Version 7 12/10/2026 91%"], "school", false).record,
    undefined,
  );
  assert.deepEqual(
    interpret(
      ["Volunteer verified a total of 105 hours"],
      "supplemental",
      false,
    ).clues,
    [{ kind: "hours", hours: 105, page: 1 }],
  );
});
