import assert from "node:assert/strict";
import test from "node:test";
import { schools, selectedSchools } from "../convex/adnSchools.ts";
import { matchesSchool } from "../src/onboarding/schoolSearch.ts";

const results = (term) =>
  schools.filter((s) => matchesSchool(s, term)).map((s) => s.name);

test("the 2025/26 BRN snapshot has 96 distinct ADN campuses and no closed rows", () => {
  assert.equal(schools.length, 96);
  assert.equal(new Set(schools.map((s) => s.id)).size, schools.length);
  assert.equal(new Set(results("")).size, schools.length);
  for (const school of schools) {
    assert.match(school.id, /^[a-z0-9-]+$/);
    assert.doesNotMatch(
      school.name,
      /Closed|BSN|MSN|Stanbridge|CNI College|Compton Education Center|Mount St. Mary|Bayview College/i,
    );
    assert.ok(matchesSchool(school, school.name));
  }
  assert.deepEqual(results("Carrington"), [
    "Carrington College - Sacramento",
    "Carrington College - Visalia",
  ]);
  assert.deepEqual(results("Compton"), ["Compton College"]);
});

test("search recognizes school names, abbreviations, partial names and punctuation", () => {
  for (const q of ["Long Beach", " LBCC ", "l.b.c.c.", "beach city"])
    assert.deepEqual(results(q), ["Long Beach City College"]);
  assert.deepEqual(results("Los Angeles City"), ["LA City College"]);
  assert.deepEqual(results("L.A. Valley"), ["LA Valley College"]);
  assert.deepEqual(results("East LA"), ["East Los Angeles College"]);
  assert.deepEqual(results("Mount San Antonio"), ["Mt. San Antonio College"]);
  assert.deepEqual(results("Río Hondo"), ["Rio Hondo College"]);
  assert.deepEqual(results("UCLA"), []);
});

test("profile and review show schools in the order selected", () => {
  assert.deepEqual(
    selectedSchools(["yuba-college", "long-beach-city-college"]).map(
      (s) => s.name,
    ),
    ["Yuba College", "Long Beach City College"],
  );
});
