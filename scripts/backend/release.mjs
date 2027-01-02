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
import { patchMonitor, verifySchema } from "./pdf-monitor-patch.mjs";
import {
  patchApplicant,
  checkSchema,
  checkIndexes,
  verifyPicks,
} from "./applicant-patch.mjs";
const targets = { dev: "abundant-crocodile-963", prod: "kindred-shark-107" };
const [stage, mode = "--dry-run", ...extra] = process.argv.slice(2);
const applicant = extra.length === 1 && extra[0] === "--applicants";
assert(
  Object.hasOwn(targets, stage) &&
    ["--dry-run", "--publish", "--verify"].includes(mode) &&
    (!extra.length || applicant),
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
  if (applicant) {
    await patchApplicant(modules);
    if (before === digest(modules)) {
      if (mode === "--publish") await verifyPdfHealth(run);
      console.log("Profile modules already current.");
      return;
    }
  } else await patchMonitor(modules, stage);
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
    if (applicant)
      for (const diff of Object.values(startPush.schemaChange.indexDiffs ?? {}))
        checkIndexes(diff);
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
            message: applicant
              ? "Review applicant evidence, resolve notes and save verified course equivalencies"
              : "Record PDF check failures and automatic recoveries for admin",
          },
          true,
        ),
    });
    assert(!diff.authDiff.added.length && !diff.authDiff.removed.length);
    for (const [component, change] of Object.entries(diff.componentDiffs)) {
      assert(
        component === "" &&
          change.diffType.type === "modify" &&
          !change.udfConfigDiff,
      );
      if (change.schemaDiff)
        (applicant ? checkSchema : verifySchema)(
          change.schemaDiff.previous_schema,
          change.schemaDiff.next_schema,
        );
      if (applicant) checkIndexes(change.indexDiff);
      else
        assert(
          Object.values(change.indexDiff).every(
            (entries) => entries.length === 0,
          ),
        );
      assert(
        !change.moduleDiff.removed.length &&
          change.moduleDiff.added.every(
            (name) => !applicant && name === "pdfMonitor.js",
          ),
      );
      assert(
        !change.cronDiff.deleted.length &&
          !change.cronDiff.added.length &&
          change.cronDiff.updated.every((name) => name === "Check PDF uploads"),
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
if (applicant && mode !== "--dry-run") {
  const totals = await verifyPicks(client, stage);
  if (stage === "dev" && totals.shared === 0)
    throw Error("No shared development profiles to check.");
  console.log(
    stage === "dev"
      ? "DEVELOPMENT profile verified"
      : "PRODUCTION profile verified",
  );
}
