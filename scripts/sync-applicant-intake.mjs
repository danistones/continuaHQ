// Run with the operator's existing Convex CLI login. Never exports a key or
// student data. Convex run --push refuses production deployments.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
if (
  process.argv.length !== 3 ||
  !["--check", "--development", "--profile"].includes(process.argv[2])
)
  throw Error("Use --check, --profile or --development.");
const name = "abundant-crocodile-963",
  cloud = "https://" + name + ".convex.cloud";
const issuer = "https://known-platypus-9562.clerk.accounts.dev";
if (
  [".env", ".env.local"].some(existsSync) ||
  Object.keys(process.env).some(
    (k) =>
      k.startsWith("CONVEX_") &&
      process.env[k] &&
      !(k === "CONVEX_DEPLOYMENT" && process.env[k] === "dev:" + name),
  )
)
  throw Error("Remove Convex deployment overrides before testing.");
function cli(...args) {
  const r = spawnSync(
    process.execPath,
    ["node_modules/convex/bin/main.js", ...args, "--deployment", name],
    {
      encoding: "utf8",
      env: { ...process.env, CONVEX_DEPLOYMENT: "dev:" + name },
      maxBuffer: 12 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  if (r.status !== 0) throw Error("Development " + args[0] + " failed.");
  return r.stdout.trim();
}
const spec = () => JSON.parse(cli("function-spec"));
if (
  cli("env", "get", "CLERK_JWT_ISSUER_DOMAIN") !== issuer ||
  spec().url?.replace(/\/$/, "") !== cloud
)
  throw Error("Check development deployment and Clerk settings.");
console.log("Verified Continua development and the test Clerk issuer.");
if (process.argv.includes("--check")) process.exit(0);

// Profile work changes permissions and rendering, without an index rebuild.
// Only run a read-only query with an invalid session token after the dev push.
if (process.argv[2] === "--profile") {
  const result = cli(
    "run",
    "infoSessions:show",
    '{"token":"invalid"}',
    "--push",
    "--codegen",
    "disable",
  );
  if (result !== "" && result !== "null")
    throw Error("Invalid link was accepted.");
  const ids = new Set(
    spec().functions.map((f) => f.identifier?.replace(/\.js:/, ":")),
  );
  for (const id of [
    "records:acknowledgeAccess",
    "records:sharing",
    "onboarding:save",
    "applicantReview:profile",
    "applicantReview:preview",
    "applicantReview:save",
    "staff:pool",
  ]) {
    if (!ids.has(id)) throw Error("Missing development function " + id);
  }
  console.log("DEVELOPMENT applicant profile verified. No records changed.");
  process.exit(0);
}

// Deploy only to the verified development target. Rebuild the derived
// index in batches. We never export student IDs or log the page cursor.
let cursor = null,
  batches = 0;
for (;;) {
  const args = JSON.stringify({ cursor });
  const flags = cursor === null ? ["--push", "--codegen", "disable"] : [];
  const next = JSON.parse(
    cli("run", "staff:backfillInterests", args, ...flags),
  );
  batches++;
  if (next.done === true) break;
  if (
    next.done !== false ||
    !next.cursor ||
    typeof next.cursor !== "string" ||
    next.cursor === cursor
  )
    throw Error("Could not continue the applicant index rebuild.");
  cursor = next.cursor;
}
const ids = spec().functions.map((f) => f.identifier?.replace(/\.js:/, ":"));
for (const id of [
  "staff:pool",
  "applicantReview:profile",
  "applicantReview:receipts",
  "applicantReview:save",
  "records:mine",
  "infoSessions:checkIn",
])
  if (!ids.includes(id)) throw Error("Missing " + id);
console.log(
  "DEVELOPMENT applicant index refreshed and handlers verified (" +
    batches +
    " batches).",
);
