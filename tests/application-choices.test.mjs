import test from "node:test";
import assert from "node:assert/strict";
import { applicationChoices } from "../src/applications/choices.ts";

const college = "long-beach-city-college";
const generic = college + ":adn";
const bridge = college + ":lvn-rn";
const fall = {
  cohortId: "a",
  pathway: generic,
  name: "Fall",
  period: "Open",
  opens: "2027-02-08",
  closes: "2027-02-12",
  step: null,
};
const spring = {
  ...fall,
  cohortId: "b",
  name: "Spring",
  period: "Upcoming",
  opens: "2027-08-02",
};
function choices({
  schools = [college],
  pathways = [generic],
  terms = [],
  submitted = [],
  target,
  selected = {},
} = {}) {
  const cohorts = target ? [{ program: generic, name: target }] : [];
  return applicationChoices(
    { draft: { schools, pathways, cohorts }, programRules: [] },
    { terms, submitted },
    selected,
    (day) => day,
  );
}

test("profile lists saved programs once, even without intake dates, and separates colleges awaiting a pathway", () => {
  const other = "american-river-college";
  const view = choices({
    schools: [college, other],
    pathways: [generic, bridge, generic],
    terms: [fall, spring],
  });
  assert.deepEqual(
    view.programs.map((p) => p.plan.id),
    [generic, bridge],
  );
  assert.equal(view.programs[1].term, undefined);
  assert.deepEqual(
    view.unassigned.map((s) => s.id),
    [other],
  );
  assert.equal(view.reason, "");
  assert.equal(view.ready.length, 1);
  const multi = choices({
    pathways: [generic, bridge],
    terms: [fall, spring, { ...fall, cohortId: "c", pathway: bridge }],
  });
  assert.equal(multi.ready.length, 2);
  assert.equal(multi.ready[1].term.cohortId, "c");
});
test("profile respects cohort preferences and requires a choice if a saved intake disappears", () => {
  const later = choices({ target: "Spring", terms: [fall, spring] });
  assert.match(later.reason, /2027-08-02/);
  assert.equal(later.ready.length, 0);
  const gone = choices({
    target: "Spring",
    terms: [fall],
    selected: { [generic]: "b" },
  });
  assert.equal(gone.programs[0].needsChoice, true);
  assert.equal(gone.ready.length, 0);
  assert.match(gone.reason, /another cohort/);
  assert.equal(
    choices({ target: "Spring", terms: [fall], selected: { [generic]: "a" } })
      .ready[0].term.name,
    "Fall",
  );
});
test("Apply explains unavailable programs and never treats a receipt or closed application as active", () => {
  assert.match(choices({ schools: [], pathways: [] }).reason, /college/);
  assert.match(choices({ pathways: [] }).reason, /pathway/);
  assert.match(choices().reason, /published/);
  assert.match(
    choices({ terms: [{ ...fall, period: "Closed" }] }).reason,
    /closed 2027-02-12/,
  );
  assert.match(
    choices({ submitted: [{ pathway: generic, cohort: "Fall" }] }).reason,
    /already applied/,
  );
});
