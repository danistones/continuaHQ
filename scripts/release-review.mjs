// Run in the signed-in operator's Terminal after local type, test and build checks.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { verifyOwnerRoute } from "./verify-owner-route.mjs";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
if (
  process.argv.length !== 3 ||
  !["--release", "--development"].includes(process.argv[2]) ||
  [".env", ".env.local"].some(existsSync) ||
  Object.keys(process.env).some(
    (k) => k.startsWith("CONVEX_") && process.env[k],
  )
) {
  console.error(
    "Use --development or --release in the clean applicant-evidence checkout.",
  );
  process.exit(1);
}
const prod = process.argv[2] === "--release";
function run(name, ...args) {
  console.log("Checking", name);
  const r = spawnSync(
    process.execPath,
    [
      "--disable-warning=ExperimentalWarning",
      "--experimental-strip-types",
      ...args,
    ],
    { encoding: "utf8", maxBuffer: 4 * 1024 * 1024, timeout: 300000 },
  );
  console.log((r.stdout ?? "").trim());
  if (r.status !== 0) {
    const err = (r.stderr ?? "")
      .split("\n")
      .filter((l) =>
        /^(Browser check stopped|Error: |AssertionError |TypeError: |ConvexError: )/.test(
          l,
        ),
      )
      .slice(-3);
    for (const msg of err)
      if (
        msg.length < 200 &&
        !/secret|token|adminKey|https:|credential|@/i.test(msg)
      )
        console.error(msg);
    console.error("Stopped during " + name + ".");
    process.exit(1);
  }
}
run("local browser workflows", "scripts/profile-local/start.mjs", "--qa");
function install(stage) {
  const name = stage === "prod" ? "production" : "development";
  const cli = spawnSync(
    process.execPath,
    [
      "node_modules/convex/bin/main.js",
      "env",
      "get",
      "CLERK_JWT_ISSUER_DOMAIN",
      "--deployment",
      stage === "prod" ? "kindred-shark-107" : "abundant-crocodile-963",
    ],
    { encoding: "utf8", timeout: 60000 },
  );
  if (
    cli.status !== 0 ||
    cli.stdout.trim() !==
      (stage === "prod"
        ? "https://clerk.continua.sh"
        : "https://known-platypus-9562.clerk.accounts.dev")
  ) {
    console.error("Check Convex sign-in and " + name + " issuer.");
    process.exit(1);
  }
  run(
    name + " backend",
    "scripts/backend/release.mjs",
    stage,
    "--publish",
    "--applicants",
  );
}
install("dev");
if (prod) {
  await verifyOwnerRoute("kindred-shark-107", fetch, "admin");
  install("prod");
  await verifyOwnerRoute("kindred-shark-107", fetch, "admin");
  console.log("PRODUCTION applicant workflows verified.");
}
