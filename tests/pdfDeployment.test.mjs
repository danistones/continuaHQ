import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import crons from "../convex/crons.ts";
import {
  checkedPush,
  verifyPdfHealth,
  action,
} from "../scripts/backend/health.mjs";
import { assertPdfHealth } from "../convex/pdfHealth.ts";
import { watch } from "../scripts/backend/dev.mjs";

const ok = {
  pdfJs: true,
  onePage: true,
  atLimit: true,
  overLimit: true,
  invalid: true,
  fallback: true,
};
const pause = async () => {};

test("verify the just-published deployment after every successful push", async () => {
  const calls = [];
  const finish = async () => {
    calls.push("finish");
    return "diff";
  };
  const run = async () => {
    calls.push("health");
    return ok;
  };
  for (const dryRun of [true, false, false]) {
    assert.equal(await checkedPush({ finish, run, dryRun }), "diff");
  }
  await assert.rejects(
    checkedPush({
      finish: async () => {
        throw new Error("push failed");
      },
      run,
      dryRun: false,
    }),
    /push failed/,
  );
  assert.deepEqual(calls, ["finish", "finish", "health", "finish", "health"]);
});

test("failed or missing results stop a release without repeating the deployment or leaking diagnostics", async () => {
  for (const key of Object.keys(ok)) {
    for (const value of [false, undefined, "true", 1]) {
      assert.throws(
        () => assertPdfHealth({ ...ok, [key]: value }),
        new RegExp(key),
      );
    }
  }
  let pushes = 0;
  await assert.rejects(
    checkedPush({
      dryRun: false,
      finish: async () => pushes++,
      run: async () => ({ ...ok, pdfJs: false }),
    }),
    /pdfJs/,
  );
  assert.equal(pushes, 1);
  let attempts = 0;
  await assert.rejects(
    verifyPdfHealth(
      async () => {
        attempts++;
        throw Error("private diagnostic");
      },
      { pause },
    ),
    (err) => err.message.includes(action) && !err.message.includes("private"),
  );
  assert.equal(attempts, 3);
});

test("retry only the probe for transient errors and bound an unresponsive action", async () => {
  let calls = 0;
  await verifyPdfHealth(
    async () => {
      if (++calls === 1) throw Error();
      return ok;
    },
    { pause },
  );
  assert.equal(calls, 2);
  await assert.rejects(
    verifyPdfHealth(() => new Promise(() => {}), { timeout: 5, pause }),
    /pdfMonitor/,
  );
});

test("local watch mode runs one check per rebuild and keeps the selected deployment", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "pdf-dev-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = join(dir, "cli.mjs");
  const log = join(dir, "runs");
  writeFileSync(
    cli,
    `
    import { appendFileSync } from 'node:fs';
    if(process.argv[2]==='dev'){
      console.error('Preparing Convex functions...');
      console.error('✔ 10:00:00 Convex functions ready! (2s)');
      console.error('✔ 10:02:00 Convex functions ready! (1s)');
    } else {
      appendFileSync(${JSON.stringify(log)},JSON.stringify(process.argv.slice(2))+'\\n');
      console.log(JSON.stringify(${JSON.stringify(ok)}));
    }
  `,
  );
  const env = ["--env-file", join(dir, "test.env")];
  writeFileSync(env[1], "");
  assert.equal(await watch(env, cli), 0);
  const args = ["run", action, "{}", ...env];
  assert.deepEqual(
    readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .map((x) => JSON.parse(x)),
    [args, args],
  );
});

test("the hosted schedule runs only the fixed internal PDF probe with no input", () => {
  assert.deepEqual(JSON.parse(crons.export())["Check PDF uploads"], {
    name: action,
    args: [{}],
    schedule: { type: "interval", minutes: 5 },
  });
});
