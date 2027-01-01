import assert from "node:assert/strict";
import test from "node:test";
import { run, status, record } from "../convex/pdfMonitor.ts";
import { pdfHealthView } from "../src/staff/pdfHealthView.ts";

const ok = {
  pdfJs: true,
  onePage: true,
  atLimit: true,
  overLimit: true,
  invalid: true,
  fallback: true,
};

test("the monitor records failed checks before failing the release, without private details", async () => {
  for (const fn of [run, status, record]) assert.equal(fn.isInternal, true);
  const saved = [];
  const call = (runAction) =>
    run._handler(
      { runAction, runMutation: async (_, value) => saved.push(value.failed) },
      {},
    );
  await assert.rejects(
    call(async () => ({ ...ok, pdfJs: false })),
    /pdfJs/,
  );
  await assert.rejects(
    call(async () => {
      throw Error("private diagnostic");
    }),
    /probe could not run/,
  );
  assert.deepEqual(await call(async () => ok), ok);
  assert.deepEqual(saved, [["pdfJs"], ["probe"], []]);
});

test("stale and unavailable status cannot be mistaken for a recovery", () => {
  const asOf = 10_000_000;
  const state = (data, offline = false) =>
    pdfHealthView({ asOf, checkedAt: asOf, ...data }, offline).state;
  assert.equal(state({}), "Healthy");
  assert.equal(state({ checkedAt: undefined }), "Waiting");
  assert.equal(state({ checkedAt: asOf - 11 * 60_000 }), "Overdue");
  const incident = { since: 1, count: 2, failed: ["pdfJs"], lastFailedAt: 2 };
  assert.equal(state({ incident }), "Degraded");
  assert.equal(
    state({ incident: { ...incident, failed: ["onePage"] } }),
    "Failing",
  );
  assert.equal(
    state({ incident: { ...incident, failed: ["probe"] } }),
    "Check failed",
  );
  const resolved = { incident: { ...incident, recoveredAt: asOf } };
  assert.equal(state(resolved), "Recovered");
  assert.equal(state(resolved, true), "Unavailable");
  assert.equal(
    state({ incident: { ...incident, recoveredAt: asOf - 3600000 } }),
    "Healthy",
  );
});
