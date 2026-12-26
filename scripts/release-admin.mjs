// One-off owner analytics release. The normal main build stays frontend-only.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { verifyOwnerRoute } from "./verify-owner-route.mjs";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const target = "kindred-shark-107";
const cloud = "https://" + target + ".convex.cloud";
const projectId = "prj_SWgUFdYtoe1OWhaVNoanFaInjmaS";
const env = { ...process.env, CI: "true" };
const operator = process.argv[2] === "--operator" && !env.VERCEL_ENV;
if (env.VERCEL_ENV === "preview") process.exit(0);
if (operator) {
  if (
    existsSync(".env") ||
    existsSync(".env.local") ||
    env.CONVEX_DEPLOY_KEY ||
    env.CONVEX_DEPLOY_CONFIG ||
    env.CONVEX_SELF_HOSTED_URL ||
    env.CONVEX_SELF_HOSTED_ADMIN_KEY ||
    env.CONVEX_OVERRIDE_ACCESS_TOKEN ||
    env.CONVEX_PROVISION_HOST
  )
    throw Error("Use the signed-in CLI with no deployment override.");
  env.CONVEX_DEPLOYMENT = "dev:abundant-crocodile-963";
  if (
    !run([
      "env",
      "get",
      "CLERK_JWT_ISSUER_DOMAIN",
      "--deployment",
      "abundant-crocodile-963",
    ]).includes("https://known-platypus-9562.clerk.accounts.dev")
  )
    throw Error("Unexpected development issuer.");
  run([
    "run",
    "admin:developmentStatus",
    "{}",
    "--deployment",
    "abundant-crocodile-963",
    "--push",
    "--codegen",
    "disable",
  ]);
  await verifyOwnerRoute("abundant-crocodile-963");
  const dev = run([
    "run",
    "metrics:overview",
    '{"days":7}',
    "--deployment",
    "abundant-crocodile-963",
  ]);
  if (!dev.includes('"priced"'))
    throw Error("Development dashboard verification failed.");
  env.CONVEX_DEPLOYMENT = "prod:" + target;
  const issuer = run([
    "env",
    "get",
    "CLERK_JWT_ISSUER_DOMAIN",
    "--deployment",
    target,
  ]);
  if (!issuer.includes("https://clerk.continua.sh"))
    throw Error("Unexpected production issuer.");
  console.log("Development dashboard verified.");
} else {
  if (
    env.VERCEL_ENV !== "production" ||
    env.VITE_CONVEX_URL !== cloud ||
    (env.VERCEL_PROJECT_ID && env.VERCEL_PROJECT_ID !== projectId) ||
    env.CONVEX_SELF_HOSTED_URL ||
    env.CONVEX_SELF_HOSTED_ADMIN_KEY ||
    env.CONVEX_OVERRIDE_ACCESS_TOKEN ||
    env.CONVEX_PROVISION_HOST
  )
    throw Error("Expected the verified ContinuaHQ production target.");
  if (
    env.CONVEX_DEPLOY_KEY?.startsWith("prod:" + target + "|") ||
    env.CONVEX_DEPLOY_KEY?.startsWith("project:continua:continuahq|")
  ) {
    delete env.CONVEX_DEPLOY_CONFIG;
  } else if (!env.CONVEX_DEPLOY_CONFIG || !env.VERCEL_OIDC_TOKEN) {
    throw Error("A matching production key or Convex integration is required.");
  }
}
function run(args) {
  const result = spawnSync(
    process.execPath,
    ["node_modules/convex/bin/main.js", ...args],
    {
      env,
      encoding: "utf8",
      stdio: "pipe",
      maxBuffer: 8 * 1024 * 1024,
    },
  );
  const report = result.stdout + result.stderr;
  if (result.status !== 0) {
    if (report.includes("ENOTFOUND"))
      throw Error("Convex service DNS unavailable.");
    if (report.includes("Minting a Vercel token"))
      throw Error(
        "Vercel could not issue the integration token " +
          (report.match(/HTTP \d{3}/)?.[0] ?? ""),
      );
    if (report.includes("Exchanging the Vercel token"))
      throw Error("Convex rejected the token exchange.");
    if (/401|403|Unauthorized|unauthorized/.test(report))
      throw Error("Production authorization unavailable.");
    throw Error(
      "Convex stopped during " +
        args[0] +
        (args.includes("--dry-run") ? " preflight." : "."),
    );
  }
  return report;
}
await verifyOwnerRoute(target);
const deploy = ["deploy", "--yes", "--codegen", "disable"];
const report = run([...deploy, "--dry-run"]);
if (
  !report.includes(cloud) ||
  !report.includes("No indexes are deleted by this push")
)
  throw Error(
    "Cannot confirm the production target and preservation of existing indexes.",
  );
console.log(
  "Verified production URL, owner access controls and index preservation.",
);
run([
  ...deploy,
  "--cmd-url-env-var-name",
  "CONTINUA_TARGET_URL",
  "--cmd",
  "node scripts/owner-access.mjs verify",
  "--message",
  "Owner onboarding and Reducto usage metrics",
]);
await verifyOwnerRoute(target);
// Complete the resumable import before opening the dashboard. Keep the
// entire response, including all student codes and counts, out of build logs.
const result = run([
  "run",
  "metrics:overview",
  '{"days":0}',
  ...(operator ? ["--deployment", target] : ["--prod"]),
]);
if (
  !result.includes('"historical"') ||
  !result.includes('"priced"') ||
  !result.includes('"steps"')
)
  throw Error("Production dashboard verification failed.");
console.log(
  "Production admin metrics and historical import verified. Owner route is protected.",
);
