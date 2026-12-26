import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import { api, internal } from "../convex/_generated/api.js";
import schema from "../convex/schema.ts";
import { readRelease, publish } from "../scripts/import-guide.mjs";
function db() {
  return convexTest(schema, {
    "../convex/guides.ts": () => import("../convex/guides.ts"),
    "../convex/_generated/server.js": () =>
      import("../convex/_generated/server.js"),
  });
}
test("Guide pins one complete catalog, including every title in a required sequence", async () => {
  const t = db();
  const { guide, entries } = await readRelease();
  const { slug, catalogVersion: version } = guide;
  assert.equal(await t.query(api.guides.get, { slug }), null);
  await assert.rejects(
    t.mutation(internal.guides.publish, guide),
    /Incomplete catalog/,
  );
  const incomplete = structuredClone(entries[0]);
  incomplete.subjects[0].approvals[0].titles = [];
  await assert.rejects(
    t.mutation(internal.guides.stageCatalog, {
      version,
      colleges: [incomplete],
    }),
    /code and title/,
  );
  await publish(t);
  const saved = await t.query(api.guides.get, { slug });
  assert.deepEqual(saved.program.paths[0], guide.pathway);
  assert.deepEqual(saved.guidance, guide.guidance);
  assert.equal(
    await t.query(api.guides.catalog, { slug, version: "unpublished" }),
    null,
  );
  const rows = await t.query(api.guides.catalog, { slug, version });
  assert.equal(rows.length, entries.length);
  const seq = rows
    .find((r) => r.college === guide.school)
    .subjects.find((s) => s.descriptor === "MATH 110")
    .approvals.find((a) => a.codes.includes("MATH 21A"));
  assert.equal(seq.titles.length, 2);
  assert.ok(seq.titles.every(Boolean));
  const changed = structuredClone(entries[0]);
  changed.subjects[0].approvals[0].titles[0] = "Other";
  await assert.rejects(
    t.mutation(internal.guides.stageCatalog, { version, colleges: [changed] }),
    /new catalog version/,
  );
  await t.mutation(internal.guides.stageCatalog, {
    version,
    colleges: [entries[0]],
  });
  const sources = structuredClone(guide.sources);
  sources[0].url = "javascript:void(0)";
  await assert.rejects(
    t.mutation(internal.guides.publish, { ...guide, sources }),
    /Incomplete/,
  );
});
import { scenarioColor } from "../program-review/scoreColor.ts";
import {
  recordDestination,
  comparisonIntent,
  comparisonURL,
} from "../src/guideRoutes.ts";
import { lookup } from "../program-review/transfer.ts";
test("Scenario colors follow the percentage and stay smooth across score changes", () => {
  assert.equal(scenarioColor(15, 100).meter, "#f04744");
  assert.equal(scenarioColor(55, 100).meter, "#f6be22");
  assert.equal(scenarioColor(85, 100).meter, "#80d873");
  assert.equal(scenarioColor(90, 100).meter, "#20ce63");
  assert.deepEqual(scenarioColor(45, 50), scenarioColor(90, 100));
  assert.notDeepEqual(scenarioColor(0), scenarioColor(0, 100));
  for (let i = 1; i <= 100; i++) {
    const channels = (n) =>
      scenarioColor(n, 100)
        .meter.slice(1)
        .match(/../g)
        .map((c) => parseInt(c, 16));
    assert.ok(
      channels(i).every((c, j) => Math.abs(c - channels(i - 1)[j]) <= 20),
    );
  }
});
test("Only the approved comparison survives Clerk, and Documents respects student progress", () => {
  assert.equal(comparisonIntent("?compare=https://example.com"), "");
  assert.equal(
    comparisonIntent("?compare=lbcc/adn&next=/staff"),
    "?compare=lbcc/adn",
  );
  assert.equal(
    comparisonURL(true),
    "https://student.continua.sh/home?compare=lbcc/adn",
  );
  assert.equal(recordDestination("home", true, true), null);
  assert.equal(recordDestination("home", false, true), "/documents");
  assert.equal(
    recordDestination("review", false, false),
    "/student/onboarding/documents",
  );
  assert.equal(
    recordDestination("personal-information", false, true),
    "/onboarding/personal-information",
  );
});
test("Course matches follow the active program, without applying another college's notes", async () => {
  const { guide } = await readRelease();
  const { guidance, school } = guide;
  const catalog = { guidance, school, index: {} };
  const match = () =>
    lookup(
      catalog,
      guidance.defaultSender,
      school,
      "MICRO 020",
      "Fall 2026",
      "science-biology",
    );
  assert.equal(match().kind, "note");
  guidance.notes = [];
  assert.equal(match().kind, "unknown");
  guidance.notes = [
    {
      text: "Different program",
      match: {
        campus: guidance.defaultSender,
        code: "MICRO 020",
        target: "TEST 100",
        requirement: "science-biology",
      },
    },
  ];
  assert.deepEqual(match().targets, ["TEST 100"]);
});

test("Guide and onboarding estimate use one set of confirmed evidence and scoring bands", async () => {
  const { guide } = await readRelease();
  const { compareSaved, estimate } =
    await import("../src/onboarding/estimate.ts");
  const catalog = {
    guidance: guide.guidance,
    school: guide.school,
    pathName: guide.pathway.name,
    index: {},
  };
  const files = [
    {
      label: "DD-214",
      reading: { clues: [{ kind: "veteran", page: 1 }] },
      confirmedAt: 10,
    },
    {
      reading: {
        clues: [],
        record: {
          kind: "teas",
          courses: [],
          exams: [{ page: 1, date: "2026-09-04", score: 95 }],
        },
      },
      confirmedAt: 11,
    },
  ];
  const args = [guide.pathway, files, ["veteran"], catalog];
  const comparison = compareSaved(...args);
  assert.equal(comparison.subtotal, 32);
  assert.equal(
    comparison.subtotal,
    estimate(...args).reduce((n, r) => n + r.points, 0),
  );
  const dup = compareSaved(guide.pathway, [...files, files[1]], [], catalog);
  assert.equal(dup, null);
});

test("a program can revise scoring inputs, but invalid thresholds and course references never replace its policy", async () => {
  const t = db();
  await publish(t);
  const { guide } = await readRelease();
  const current = guide.guidance.scoring;
  const edit = (patch) =>
    t.mutation(internal.guides.publish, {
      ...guide,
      guidance: { ...guide.guidance, scoring: { ...current, ...patch } },
    });
  for (const bad of [
    { scienceKeys: ["nonexistent"] },
    { quarterRatio: 0 },
    { teasMonths: -1 },
    { gradeScale: [{ grade: "A", points: 9 }] },
  ])
    await assert.rejects(edit(bad), /Invalid scoring/);
  const get = async () =>
    (await t.query(api.guides.get, { slug: guide.slug })).guidance.scoring;
  await assert.rejects(
    edit({ teasAttempt: "highest" }),
    /new scoring revision/,
  );
  assert.deepEqual(await get(), current);
  await edit({
    revision: "synthetic-2",
    teasAttempt: "first",
    partialScience: false,
  });
  assert.equal((await get()).teasAttempt, "first");
});

test("a stored evidence decision changes both saved and projected credit without changing the bands", async () => {
  const t = db();
  const { guide } = await readRelease();
  await publish(t);
  const { compareSaved } = await import("../src/onboarding/estimate.ts");
  const { reviewEstimate } =
    await import("../src/onboarding/reviewEstimate.ts");
  const { selectedPlans, generic, lbccId } =
    await import("../convex/intake.ts");
  const { guideCriteria } = await import("../convex/poolModel.ts");
  async function read() {
    const { program, guidance } = await t.query(api.guides.get, {
      slug: guide.slug,
    });
    const [path] = program.paths;
    const [plan] = selectedPlans({ schools: [lbccId], pathways: [generic] }, [
      {
        id: generic,
        method: "points",
        revision: 0,
        criteria: guideCriteria(path.entries),
        requirements: [],
        calculation: guidance.calculation,
      },
    ]);
    const choices = ["veteran"];
    const result = compareSaved(
      path,
      [
        {
          label: "DD-214",
          reading: { clues: [{ kind: "veteran", page: 1 }] },
          uploadedAt: 1,
        },
      ],
      choices,
      { index: {}, guidance, school: program.school },
    );
    const score = reviewEstimate(result, choices);
    return [
      score.documented,
      score.projected,
      plan.questions.flatMap((q) => q.options).find((o) => o.id === "veteran")
        .label,
    ];
  }
  assert.deepEqual(await read(), [2, 2, "Veteran with an honorable discharge"]);
  const config = guide.guidance.calculation;
  const option = config.groups
    .flatMap((g) => g.options)
    .find((o) => o.id === "veteran");
  option.credit = "review";
  option.projection = "none";
  option.label = "Send discharge for review";
  await assert.rejects(
    t.mutation(internal.guides.publish, guide),
    /new scoring revision/,
  );
  guide.guidance.scoring.revision = "synthetic-review-only";
  await t.mutation(internal.guides.publish, guide);
  assert.deepEqual(await read(), [0, 0, "Send discharge for review"]);
  option.band = "Nonexistent";
  await assert.rejects(
    t.mutation(internal.guides.publish, guide),
    /Invalid scoring/,
  );
  assert.deepEqual(await read(), [0, 0, "Send discharge for review"]);
});
