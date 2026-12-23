import test from "node:test";
import assert from "node:assert/strict";
import { extract } from "../program-review/draft.ts";
import { stage, localDatabase } from "../program-review/stage.mjs";
import {
  ofKind,
  scoreBand,
  tally,
  checkCourse,
  decisions,
} from "../program-review/model.ts";

const capture = (key, text) => ({
  key,
  text,
  title: key,
  url: "https://school.example/" + key,
  hash: key.repeat(64).slice(0, 64),
  rawHash: key.repeat(64).slice(0, 64),
  capturedAt: "2026-12-20T20:35:00Z",
  kind: "html",
});
const input = [
  capture(
    "adn",
    "Fall 2027 Cohort open on February 8-12, 2027. Step 2 area 2 Mathematical GE (math 45). STAT 1 or STAT C1000 is recommended. All prerequisites must be completed before applying. multi-criteria selection",
  ),
  capture("rn", "Fall 2027 Cohort -February 8-12, 2027"),
  capture(
    "sessions",
    "January 27, 2027 - 3:00pm-5:00pm- G104, (Little Theater) Sign up",
  ),
  capture(
    "points",
    "Science Courses (subjects) 25 Points max 4.0-3.6 = 25 3.59-3.3= 20 3.0 = 15 2.99-2.75= 10 2.75-2.5= 5 Unofficial. Total Points 100",
  ),
  capture("archive", "2019 application"),
];
const base = Object.fromEntries(
  input.map(({ key, url, hash }) => [key, { url, hash }]),
);
const read = (rows = input) => extract(rows, base);
const generic = (review) => review.program.paths[0];
test("scope, hours, rooms and GE course alternatives survive extraction", async () => {
  const review = read(),
    p = generic(review);
  const w = ofKind(p, "window")[0].value;
  assert.equal(w.opensOn, "2027-02-08");
  assert.equal(w.closesAtLocal, undefined);
  assert.equal(ofKind(p, "session")[0].value.starts, "15:00");
  assert.match(ofKind(p, "session")[0].value.location, /G104/);
  const math = ofKind(p, "course")[0].value;
  assert.deepEqual(
    math.options.map((o) => o.relation),
    ["example", "recommended", "recommended"],
  );
  assert.equal(ofKind(review.program.paths[1], "window").length, 0);
  const counts = await stage(review);
  assert.equal(counts.programPathways, 2);
  assert.equal(counts.admissionCycles, 1);
  assert.equal(counts.entryReviews, 0);
  assert.equal(counts.programReleases, 0);
});
test("a course name alone cannot approve GE or transfer credit", () => {
  const math = ofKind(generic(read()), "course")[0].value;
  const example = {
    origin: "home",
    code: "STAT C1000",
    grade: "A",
    lab: "",
    age: "",
  };
  assert.match(checkCourse(math, example, false).join(" "), /recommendation/);
  assert.match(
    checkCourse(math, { ...example, origin: "external" }, false).join(" "),
    /counselor/,
  );
  assert.match(
    checkCourse(math, { ...example, code: "X", grade: "D" }, false).join(" "),
    /Below/,
  );
  const notes = checkCourse(
    { ...math, lab: "inPerson", years: 5 },
    { ...example, age: "older", lab: "no" },
    true,
  ).join(" ");
  assert.match(notes, /Online labs/);
  assert.match(notes, /recency/);
  assert.match(notes, /clarify/);
});
test("score bands with holes and overlaps stay unresolved", () => {
  const f = ofKind(generic(read()), "factor")[0].value;
  for (const bad of ["", "-1", "NaN", "4.1", "3.15", "2.75", "2.4"])
    assert.equal(scoreBand(f, bad).points, null);
  for (const [grade, points] of [
    ["4", 25],
    ["3.35", 20],
    ["3", 15],
    ["2.8", 10],
    ["2.6", 5],
  ])
    assert.equal(scoreBand(f, grade).points, points);
  const hours = {
    bands: [
      { low: 400, high: 500, points: 4 },
      { low: 500, excludeLow: true, points: 5 },
    ],
  };
  assert.equal(scoreBand(hours, "500").points, 4);
  assert.equal(scoreBand(hours, "501").points, 5);
});
test("the same course earns points once and optional categories respect caps", () => {
  const f = {
    calculation: "add",
    bands: Array.from({ length: 8 }, () => ({ points: 2 })),
    max: 10,
  };
  assert.equal(tally(f, [0, 0, 1]), 4);
  assert.equal(tally(f, [0, 1, 2, 3, 4, 5, 6]), 10);
  assert.equal(tally({ ...f, calculation: "chooseOne" }, [0, 1, 2]), 2);
});
test("drift, incomplete matches, URL changes and duplicate captures withhold the window", () => {
  for (const rows of [
    input.slice(2),
    [...input, input[1]],
    ...["hash", "url", "text"].map((key) =>
      input.map((r) => (r.key === "rn" ? { ...r, [key]: "changed" } : r)),
    ),
  ]) {
    const p = generic(read(rows));
    assert.equal(ofKind(p, "window").length, 0);
    assert.ok(p.gaps.length);
  }
});
test("invalid dates, archived evidence, missing locators and duplicates fail closed", async () => {
  for (const [edit, error] of [
    [(e) => (e.value.closesOn = "2027-02-31"), /Invalid cycle/],
    [(e) => (e.value.opensOn = "2027-03-01"), /Invalid cycle/],
    [(e) => (e.evidence[0].source = "archive"), /Unusable/],
    [(e) => (e.evidence = []), /Missing/],
    [(e) => (e.evidence[0].locator = " "), /Unusable/],
    [(e) => e.evidence.push(e.evidence[0]), /Duplicate/],
  ]) {
    const r = read();
    edit(ofKind(generic(r), "window")[0]);
    await assert.rejects(stage(r), error);
  }
  const r = read();
  generic(r).entries.push(generic(r).entries[0]);
  await assert.rejects(stage(r), /duplicate/);
});
function fixture(method) {
  const r = read(),
    p = generic(r);
  r.program.paths = [p];
  p.gaps = [];
  p.entries = ofKind(p, "selection");
  p.entries[0].value = {
    kind: "selection",
    method,
    summary: "Example",
    drawRules: "Qualified pool",
    stages: [{ method: "lottery", description: "Draw after eligibility" }],
  };
  if (method === "hybrid")
    p.entries[0].value.stages.unshift({
      method: "screen",
      description: "Screen before drawing",
    });
  return r;
}
test("a lottery has no invented maximum and a hybrid stores ordered phases", async () => {
  for (const method of ["lottery", "hybrid"]) {
    const r = fixture(method);
    assert.equal((await stage(r)).programEntries, 1);
    const v = generic(r).entries[0].value;
    if (method === "lottery") v.maxPoints = 100;
    else v.stages.pop();
    await assert.rejects(stage(r), /lottery|Hybrid/);
  }
});
test("an exact review can be replayed once, a change invalidates it and nothing is published", async () => {
  const db = localDatabase(),
    r = fixture("lottery"),
    p = generic(r);
  await stage(r, null, db);
  const log = {
    digest: p.digest,
    history: [{ key: "selection", decision: "confirm", note: "", at: 123 }],
  };
  assert.equal(decisions(p, log).ready, true);
  const once = await stage(r, log, db);
  assert.equal(once.entryReviews, 1);
  assert.equal(once.programReleases, 0);
  assert.deepEqual(await stage(r, log, db), once);
  p.entries[0].value.summary = "Revised rule";
  await assert.rejects(stage(r, log, db), /stale/);
  const fresh = await stage(r, null, db);
  assert.equal(fresh.programRevisions, 2);
  assert.equal(fresh.programReleases, 0);
});
test("conflicts and corrections block founder confirmation", async () => {
  const r = fixture("hybrid"),
    p = generic(r);
  p.entries[0].issue = "Conflict";
  await stage(r);
  const log = {
    digest: p.digest,
    history: [{ key: "selection", decision: "confirm", at: 1, note: "" }],
  };
  assert.throws(() => decisions(p, log), /conflict/);
  log.history[0].decision = "correct";
  assert.throws(() => decisions(p, log), /correction/);
  log.history[0].note = "Resolve draw order";
  assert.equal(decisions(p, log).ready, false);
});
test("the change report isolates affected rows by pathway", async () => {
  const { compareVersions } = await import("../program-review/model.ts");
  const changed = read(input.filter((x) => x.key !== "rn"));
  const diff = compareVersions(read(), changed);
  assert.deepEqual(
    diff.map((d) => d.affected.map((r) => r.key)),
    [["dates"], []],
  );
});

test("load only pinned, program-specific articulation evidence and reject invalid GPA keys", async () => {
  const { readArticulations } = await import("../program-review/stage.mjs");
  const review = read(),
    p = generic(review),
    t = localDatabase();
  await stage(review, null, t);
  const external = await t.run(async ({ db }) => {
    const e = (await db.query("programEntries").collect()).find(
      (e) => e.key === "math",
    );
    const id = await db.insert("institutions", {
      name: "Fictional Campus",
      code: "Demo",
      active: true,
    });
    await db.insert("courseArticulations", {
      entryId: e._id,
      fromInstitutionId: id,
      fromCodes: ["XX 101"],
      catalogYear: "2025-2026",
      decision: "equivalent",
      evidence: e.evidence,
    });
    return id;
  });
  assert.ok(external);
  const matches = await readArticulations(t, review.program, p);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].institution, "Demo");
  assert.equal(matches[0].revision, p.digest);
  assert.equal(matches[0].requirement, "math");
  assert.ok(matches[0].evidence.length > 0);
  assert.deepEqual(
    await readArticulations(t, review.program, { ...p, digest: "unpublished" }),
    [],
  );
  const factor = ofKind(p, "factor")[0].value;
  factor.gpaScope = "explicit";
  factor.gpaCourseKeys = ["unknown"];
  await assert.rejects(() => stage(review, null, t), /Invalid GPA scope/);
});
