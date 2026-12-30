// Read-only. The credential stays in the CLI process. Never use it in Vite.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ConvexHttpClient } from "convex/browser";

const release =
  "2a0a7658d3830505f6addcf3f8e5d093f07484210691a6ff30ffa61c36fc82a8";
const config = JSON.parse(
  readFileSync(join(homedir(), ".convex/config.json"), "utf8"),
);
async function verify(stage, deploymentName) {
  const deploymentUrl = "https://" + deploymentName + ".convex.cloud";
  const headers = {
    "Content-Type": "application/json",
    "Convex-Client": "npm-cli-1.52.0",
  };
  const auth = await fetch(
    "https://api.convex.dev/api/deployment/authorize_within_current_project",
    {
      method: "POST",
      headers: { ...headers, Authorization: "Bearer " + config.accessToken },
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
  assert(auth.ok, "Sign into the Continua Convex project to verify this build");
  const a = await auth.json();
  assert(
    a.deploymentName === deploymentName &&
      a.url === deploymentUrl &&
      a.deploymentType === stage,
  );
  const resp = await fetch(deploymentUrl + "/api/get_config", {
    method: "POST",
    headers: { ...headers, Authorization: "Convex " + a.adminKey },
    body: JSON.stringify({ version: "1.52.0", adminKey: a.adminKey }),
  });
  assert(resp.ok, "Unable to verify Convex modules");
  const { modules } = await resp.json();
  const hash = createHash("sha256")
    .update(
      JSON.stringify(
        modules.map((m) => [m.path, m.source, m.environment]).sort(),
      ),
    )
    .digest("hex");
  const client = new ConvexHttpClient(deploymentUrl, { logger: false });
  client.setAdminAuth(a.adminKey);
  const { active } = await client.query(
    "_system/frontend/getSchemas:default",
    {},
  );
  const tables = JSON.parse(active).tables;
  for (const [table, fields] of Object.entries({
    students: [
      "documentSteps",
      "sciencePicks",
      "bsnInterests",
      "skipEmptyTranscriptConfirmation",
    ],
    transcripts: ["excludedTransfers"],
    readerUsage: ["failureStage", "failureStatus"],
  })) {
    const spec = tables.find((t) => t.tableName === table)?.documentType.value;
    for (const field of fields)
      assert(spec?.[field], table + "." + field + " missing");
  }
  let cursor = null;
  const ids = new Set();
  do {
    const part = await client.query("_system/cli/modules:paginatedApiSpec", {
      paginationOpts: { cursor, numItems: 50 },
    });
    for (const item of part.page)
      if (item.visibility?.kind === "public") ids.add(item.identifier);
    if (part.isDone) break;
    cursor = part.continueCursor;
  } while (cursor);
  for (const id of [
    "onboarding.js:get",
    "onboarding.js:save",
    "transcripts.js:upload",
    "transcripts.js:addSchools",
    "transcripts.js:restoreRemovalPrompt",
    "transcripts.js:reviewTransfer",
    "transcripts.js:preview",
    "transcripts.js:setCoverage",
    "portals.js:session",
  ])
    assert(ids.has(id), id + " missing");
  const anon = new ConvexHttpClient(deploymentUrl, { logger: false });
  const guide = await anon.query("guides:get", { slug: "lbcc/adn" });
  assert(guide?.program?.paths?.length, "Unavailable ADN guide");
  const schools = await anon.query("guides:catalog", {
    slug: "lbcc/adn",
    version: guide.catalogVersion,
  });
  assert(schools?.length, "Unavailable program catalog");
  console.log(
    stage,
    modules.length,
    "modules",
    tables.length,
    "tables",
    schools.length,
    "catalog entries",
    hash,
  );
  assert.equal(
    hash,
    release,
    "Deployment differs from the December onboarding release. Compare subsequent changes before publishing.",
  );
}
await verify("dev", "abundant-crocodile-963");
await verify("prod", "kindred-shark-107");
