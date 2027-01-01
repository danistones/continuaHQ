import { test } from "node:test";
import assert from "node:assert/strict";
import {
  arrivalCopy,
  arrivalState,
  arrivalSteps,
  visibleTimer,
  exitMs,
} from "../src/onboarding/documentPackage/arrival.mjs";

test("Only a successful own finish and a saved home step can start the welcome sequence", () => {
  const pending = { key: "one", done: false },
    saved = { ...pending, done: true };
  assert.deepEqual(arrivalState(pending, "one", "review"), {
    visible: true,
    ready: false,
  });
  assert.equal(arrivalState(pending, "one", "home").ready, false);
  assert.equal(arrivalState(saved, "one", "review").ready, false);
  assert.deepEqual(arrivalState(saved, "one", "home"), {
    visible: true,
    ready: true,
  });
  for (const [state, key, step] of [
    [undefined, "one", "review"],
    [undefined, "one", "home"],
    [saved, "two", "home"],
    [saved, "one", "documents"],
  ]) {
    assert.deepEqual(arrivalState(state, key, step), {
      visible: false,
      ready: false,
    });
  }
});
test("The welcome uses the student's actual program, files and tasks", () => {
  const copy = arrivalCopy({
    name: "Alex",
    programs: [{ name: "ADN", college: "Example College", cohort: "Fall" }],
    files: 1,
    tasks: 1,
    nextTask: { target: "teas", action: "Upload your ATI TEAS score report." },
  });
  assert.deepEqual(copy.programs, ["You chose ADN", "Example College · Fall"]);
  assert.deepEqual(copy.tasks, [
    "1 task before you apply",
    "Upload your ATI TEAS score report.",
  ]);
  assert.deepEqual(copy.profile, [
    "We saved your profile",
    "1 document is on file.",
  ]);
  assert.equal(copy.welcome[0], "Welcome, Alex!");
  assert.match(copy.welcome[1], /account is active/);
  assert.doesNotMatch(
    JSON.stringify(copy),
    /submitted|admitted|accepted|verified/i,
  );
});
test("The summary doesn't invent files, programs, tasks or admission outcomes", () => {
  const empty = arrivalCopy({ programs: [], files: 0, tasks: 0 });
  assert.equal(empty.tasks[0], "No open tasks");
  assert.match(empty.tasks[1], /Choose a program/);
  assert.doesNotMatch(empty.profile[1], /document/);
  assert.equal(empty.welcome[0], "Welcome to Continua!");
  const many = arrivalCopy({
    programs: [{ college: "A" }, { college: "B" }],
    files: 5,
    tasks: 3,
  });
  assert.deepEqual(many.programs, ["You chose 2 programs", "A · B"]);
  assert.match(many.profile[1], /^5 documents /);
  assert.match(many.tasks[0], /3 tasks/);
  assert.match(many.tasks[1], /Tasks in your portal/);
});
test("A single open task gives the right action without displaying record details", () => {
  const facts = {
    programs: [{ name: "Generic ADN", college: "College" }],
    files: 2,
    tasks: 1,
  };
  for (const [target, action, expected] of [
    ["coverage", "", /every college transcript/],
    ["school:College", "Upload your transcript.", /missing college transcript/],
    [
      "school:College",
      "Upload an updated transcript when the final grades post.",
      /when final grades post/,
    ],
    [
      "teas",
      "Replace this file with a readable copy.",
      /Review your ATI TEAS report/,
    ],
    ["transfer:College", "", /another transcript/],
    ["overlap", "", /duplicate entries/],
    ["proof:example", "sensitive details", /under Tasks/],
  ]) {
    const nextTask = { target, action, details: ["private file.pdf"] };
    const copy = arrivalCopy({ ...facts, nextTask });
    assert.match(copy.tasks[1], expected);
    assert.doesNotMatch(copy.tasks[1], /sensitive|private/);
  }
  const clear = arrivalCopy({ ...facts, tasks: 0 });
  assert.equal(clear.tasks[0], "No open tasks");
  assert.doesNotMatch(clear.tasks[1], /eligible|ready to apply/i);
});
test("Long program titles keep the full selection in the supporting line", () => {
  const program = {
    name: "Associate Degree in Nursing",
    college: "College",
    cohort: "Spring",
  };
  const copy = arrivalCopy({ programs: [program], files: 0, tasks: 0 });
  assert.deepEqual(copy.programs, [
    "Program saved",
    "College · Associate Degree in Nursing · Spring",
  ]);
});
test("Three pairs enter in 5.4 seconds and the welcome waits for explicit dismissal", () => {
  assert.deepEqual(
    arrivalSteps.map(({ id }) => id),
    ["profile", "programs", "tasks", "welcome"],
  );
  const recap = arrivalSteps.slice(0, -1);
  assert.equal(arrivalSteps.at(-1).ms, undefined);
  assert.ok(recap.every(({ ms }) => ms >= 1800));
  assert.equal(
    recap.reduce((t, s) => t + s.ms, 0),
    5400,
  );
  assert.ok(exitMs < 600);
});
test("Background time and cancelled views can't advance the welcome", () => {
  const view = new EventTarget();
  let now = 0,
    remaining,
    callback,
    events = 0;
  const clock = {
    performance: { now: () => now },
    setTimeout(fn, ms) {
      callback = fn;
      remaining = ms;
      return 1;
    },
    clearTimeout() {
      callback = null;
    },
  };
  const toggle = (hidden) => {
    view.hidden = hidden;
    view.dispatchEvent(new Event("visibilitychange"));
  };
  const cancel = visibleTimer(2100, () => events++, view, clock);
  now = 600;
  toggle(true);
  assert.equal(callback, null);
  now = 18500;
  toggle(false);
  assert.equal(remaining, 1500);
  cancel();
  toggle(false);
  assert.equal(callback, null);
  visibleTimer(2000, () => events++, view, clock);
  callback();
  assert.equal(events, 1);
  toggle(true);
  toggle(false);
  assert.equal(callback, null);
});
