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
  });
  assert.equal(copy.programs[1], "Example College · ADN · Fall");
  assert.match(copy.tasks[1], /one task/);
  assert.match(copy.profile[1], /^1 document /);
  assert.match(copy.welcome[1], /Alex/);
  assert.doesNotMatch(
    JSON.stringify(copy),
    /submitted|admitted|accepted|verified/i,
  );
});
test("The summary doesn't invent files, programs, tasks or admission outcomes", () => {
  const empty = arrivalCopy({ programs: [], files: 0, tasks: 0 });
  assert.match(empty.tasks[1], /no open document tasks/);
  assert.doesNotMatch(empty.profile[1], /document/);
  assert.equal(empty.welcome[1], "Your student portal is ready.");
  const many = arrivalCopy({
    programs: [{ college: "A" }, { college: "B" }],
    files: 5,
    tasks: 3,
  });
  assert.equal(many.programs[1], "2 pathways across 2 colleges.");
  assert.match(many.profile[1], /^5 documents /);
  assert.match(many.tasks[1], /3 tasks/);
});
test("Each stage allows reading time with a separate portal transition", () => {
  assert.deepEqual(
    arrivalSteps.map(({ id }) => id),
    ["profile", "programs", "tasks", "welcome"],
  );
  assert.ok(arrivalSteps.every(({ ms }) => ms >= 1800));
  assert.equal(
    arrivalSteps.reduce((t, s) => t + s.ms, 0),
    8500,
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
