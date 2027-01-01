// Hosted releases patch reviewed modules in the live runtime. The older full
// convex/ checkout is not the release artifact. Keep every publish on checkedPush.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";
import { ConvexHttpClient } from "convex/browser";
import { action, checkedPush, verifyPdfHealth } from "./health.mjs";
import {
  patchCrons,
  patchReader,
} from "../document-package/build-reader-patch.mjs";

const targets = { dev: "abundant-crocodile-963", prod: "kindred-shark-107" };
const [stage, mode = "--dry-run", ...extra] = process.argv.slice(2);
assert(
  Object.hasOwn(targets, stage) &&
    ["--dry-run", "--publish", "--verify"].includes(mode) &&
    !extra.length,
  "Use backend:release -- dev|prod [--dry-run|--publish|--verify]",
);
const deploymentName = targets[stage];
const url = "https://" + deploymentName + ".convex.cloud";
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const version = json("node_modules/convex/package.json").version;
assert.equal(
  version,
  "1.52.0",
  "Review the deployment API after changing the Convex CLI version.",
);
const headers = {
  "Content-Type": "application/json",
  "Convex-Client": "npm-cli-" + version,
};
const auth = await fetch(
  "https://api.convex.dev/api/deployment/authorize_within_current_project",
  {
    method: "POST",
    headers: {
      ...headers,
      Authorization:
        "Bearer " + json(join(homedir(), ".convex/config.json")).accessToken,
    },
    body: JSON.stringify({
      selectedDeploymentName: deploymentName,
      projectSelection: {
        kind: "deploymentName",
        deploymentName,
        deploymentType: stage,
      },
    }),
  },
);
assert(auth.ok, "Sign in to Convex for this project.");
const credentials = await auth.json();
assert(
  credentials.deploymentName === deploymentName &&
    credentials.deploymentType === stage &&
    credentials.url === url &&
    credentials.adminKey,
  "Unexpected deployment.",
);
const client = new ConvexHttpClient(url, { logger: false });
client.setAdminAuth(credentials.adminKey);
const run = () => client.action(action, {});
console.log("Verified Convex target", stage, deploymentName);

async function post(endpoint, data, compressed = false) {
  const body = JSON.stringify({ adminKey: credentials.adminKey, ...data });
  const response = await fetch(url + "/api/" + endpoint, {
    method: "POST",
    headers: {
      ...headers,
      Authorization: "Convex " + credentials.adminKey,
      ...(compressed ? { "Content-Encoding": "br" } : {}),
    },
    body: compressed ? brotliCompressSync(body, { params: { 1: 4 } }) : body,
  });
  assert(response.ok, endpoint + " failed with HTTP " + response.status);
  return response.json();
}

function digest(modules) {
  const rows = modules
    .map((m) => [m.path, m.source, m.sourceMap, m.environment])
    .sort(([a], [b]) => a.localeCompare(b));
  return createHash("sha256").update(JSON.stringify(rows)).digest("hex");
}

async function config() {
  const current = await post("get_config", { version });
  const meta = await post("get_config_hashes", { version });
  assert(
    current.udfServerVersion === version &&
      meta.nodeVersion == null &&
      meta.nodeDefaultMemoryMb == null,
    "Review runtime settings before publishing.",
  );
  return current.modules;
}

async function deploy() {
  const modules = await config();
  const before = digest(modules);
  const mod = (path) => modules.find((m) => m.path === path);
  // Change only this plan for the next release. Each transform checks its
  // reviewed input digest and rejects unexpected or already-patched source.
  for (const [path, patch] of [
    ["documentReader.js", patchReader],
    ["crons.js", patchCrons],
  ]) {
    const target = mod(path);
    assert(target && !target.sourceMap);
    target.source = await patch(target.source);
  }
  const nodeDependencies = ["pdfjs-dist", "@napi-rs/canvas"].map((name) => ({
    name,
    version: json("node_modules/" + name + "/package.json").version,
  }));
  const appDefinition = {
    schema: mod("schema.js"),
    definition: mod("convex.config.js"),
    dependencies: [],
    changedModules: modules.filter(
      (m) => !["schema.js", "convex.config.js"].includes(m.path),
    ),
    unchangedModuleHashes: [],
    udfServerVersion: version,
  };
  for (const dryRun of mode === "--publish" ? [true, false] : [true]) {
    const startPush = await post(
      "deploy2/start_push",
      {
        dryRun,
        functions: "convex/",
        appDefinition,
        componentDefinitions: [],
        nodeDependencies,
        forCodegen: false,
      },
      true,
    );
    assert(startPush.externalDepsId, "Missing PDF.js runtime dependencies.");
    for (let attempt = 0; ; attempt++) {
      const state = await post("deploy2/wait_for_schema", {
        schemaChange: startPush.schemaChange,
        timeoutMs: 5000,
        dryRun,
      });
      if (state.type === "complete") break;
      assert(
        state.type === "inProgress" && attempt < 39,
        "Unexpected schema change.",
      );
    }
    if (!dryRun)
      assert.equal(
        digest(await config()),
        before,
        "Deployment changed. Review new code before publishing.",
      );
    const diff = await checkedPush({
      dryRun,
      run,
      finish: () =>
        post(
          "deploy2/finish_push",
          {
            startPush,
            dryRun,
            message: "Monitor PDF upload health after Convex deployments",
          },
          true,
        ),
    });
    assert(!diff.authDiff.added.length && !diff.authDiff.removed.length);
    for (const [component, change] of Object.entries(diff.componentDiffs)) {
      assert(
        component === "" &&
          change.diffType.type === "modify" &&
          !change.schemaDiff &&
          !change.udfConfigDiff,
      );
      assert(
        [
          ...Object.values(change.indexDiff),
          ...Object.values(change.moduleDiff),
        ].every((entries) => entries.length === 0),
      );
      assert(
        !change.cronDiff.deleted.length &&
          !change.cronDiff.updated.length &&
          change.cronDiff.added.every((name) => name === "Check PDF uploads"),
      );
    }
    if (dryRun) console.log("Dry run complete.");
    else {
      assert.equal(
        digest(await config()),
        digest(modules),
        "Unexpected published code.",
      );
      console.log("Verified deployed modules and PDF upload health.");
    }
  }
}

if (mode === "--verify") await verifyPdfHealth(run);
else await deploy();
