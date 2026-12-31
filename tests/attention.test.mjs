import test from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../convex/metricSummary.ts";
import { attention, affectedReads } from "../src/staff/attention.ts";

const usageFor = (rows) => summarize(rows, { unit: "page", usd: 0.01 });
test("step alerts use both thresholds and only the unfinished population", () => {
  const steps = (...counts) =>
    attention({
      students: {
        completed: 120,
        total: 120 + counts.reduce((sum, n) => sum + n, 0),
        steps: counts.map((count, i) => ({
          step: [
            "review",
            "documents",
            "pathways",
            "colleges",
            "personal-information",
          ][i],
          count,
        })),
      },
      usage: usageFor([]),
    });
  assert.deepEqual(steps(4), []);
  assert.deepEqual(steps(5, 4, 4), []);
  assert.deepEqual(steps(6, 5, 4), [{ kind: "review", count: 6, outOf: 15 }]);
  assert.deepEqual(
    steps(5, 5).map((item) => item.kind),
    ["review", "documents"],
  );
});
test("unlinked reads remain visible and earlier imports cannot inflate failure rates", () => {
  const usage = usageFor([
    {
      process: "school",
      failed: true,
      student: "b",
      historical: true,
      cleanupFailed: true,
    },
    { process: "school", failed: true, student: "a" },
    { process: "school", failed: false, student: "a" },
    { process: "school", failed: true, cleanupFailed: true },
    { process: "teas", failed: false, student: "b", cleanupFailed: true },
  ]);
  assert.deepEqual(affectedReads(usage, "failed"), [
    {
      process: "school",
      count: 2,
      attempts: 3,
      codes: [{ student: "a", count: 1, attempts: 2 }],
      unlinked: 1,
    },
  ]);
  assert.equal(affectedReads(usage, "cleanupIssues").length, 2);
  assert.deepEqual(
    attention({ students: { total: 0, completed: 0, steps: [] }, usage }),
    [
      { kind: "failed", count: 2, outOf: 4 },
      { kind: "cleanupIssues", count: 2, outOf: 4 },
    ],
  );
});
