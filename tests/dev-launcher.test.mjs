import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function launch(t, file, overrides = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "continua-launch-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  cpSync("scripts", join(cwd, "scripts"), { recursive: true });
  if (file) writeFileSync(join(cwd, ".env.local"), file);
  writeFileSync(join(cwd, "vite"), '#!/bin/sh\necho "$VITE_CONVEX_URL $*"\n', { mode: 0o700 });
  return spawnSync("bash", ["scripts/dev.sh"], {
    cwd, encoding: "utf8",
    env: { PATH: cwd + ":" + process.env.PATH, ...overrides },
  });
}

test("a clean clone runs localhost against the cloud development deployment", t => {
  const r = launch(t);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /https:\/\/abundant-crocodile-963\.convex\.cloud --host 127\.0\.0\.1 --port 3000 --strictPort/);
  assert.doesNotMatch(r.stdout, /pk_(test|live)_|sk_(test|live)_/);
});

test("cloud mode ignores stale loopback URLs and respects an explicit cloud override", t => {
  const stale = "VITE_CONVEX_URL=http://127.0.0.1:3210";
  assert.match(launch(t, stale).stdout, /convex\.cloud --host/);
  const r = launch(t, stale, { VITE_CONVEX_URL: "https://example-project-123.convex.cloud" });
  assert.match(r.stdout, /example-project-123\.convex\.cloud --host/);
});

test("the development launcher rejects invalid hosts and production keys", t => {
  assert.notEqual(launch(t, "VITE_CONVEX_URL=https://example.invalid").status, 0);
  assert.notEqual(launch(t, "VITE_CLERK_PUBLISHABLE_KEY=pk_live_invalid").status, 0);
});
