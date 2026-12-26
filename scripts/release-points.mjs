// Run only on the temporary release branch. Never import student data or seed guides.
import { spawnSync } from "node:child_process";
const target = "https://kindred-shark-107.convex.cloud";
const vars = process.env;
if (vars.VERCEL_ENV === "preview") process.exit(0);
if (
  vars.VERCEL_ENV !== "production" ||
  vars.VITE_CONVEX_URL !== target ||
  (vars.VERCEL_PROJECT_ID &&
    vars.VERCEL_PROJECT_ID !== "prj_SWgUFdYtoe1OWhaVNoanFaInjmaS") ||
  !vars.CONTINUA_RELEASE_KEY?.startsWith("prod:kindred-shark-107|")
)
  throw Error("Missing Continua production deployment authorization.");

// Give only the deployment process the temporary Convex credential.
// Stay in CI mode without diagnostics, OIDC or interactive sign-in.
function deploy(args) {
  const result = spawnSync(
    "node_modules/.bin/convex",
    ["deploy", "--yes", "--codegen", "disable", ...args],
    {
      env: {
        HOME: vars.HOME,
        PATH: vars.PATH,
        CI: "true",
        VERCEL_ENV: "production",
        CONVEX_DEPLOY_KEY: vars.CONTINUA_RELEASE_KEY,
      },
      encoding: "utf8",
      stdio: "pipe",
      maxBuffer: 4 * 1024 * 1024,
    },
  );
  const report = (result.stdout || "") + (result.stderr || "");
  if (result.status !== 0) {
    if (/401|403|Unauthorized|unauthorized/.test(report))
      throw Error("Convex production authorization failed.");
    if (report.includes("Uploading functions"))
      throw Error("Convex function validation failed.");
    throw Error("Convex deployment could not start.");
  }
  return report;
}
const check = deploy(["--dry-run"]);
if (
  !check.includes(target) ||
  !check.includes("No indexes are deleted by this push")
)
  throw Error("Expected production and no index deletions.");
console.log("Production target verified. No index deletions.");
deploy([
  "--cmd-url-env-var-name",
  "CONTINUA_TARGET_URL",
  "--cmd",
  "node scripts/owner-access.mjs verify",
  "--message",
  "Point tracker program and cohort rules from main 892f7d6",
]);
console.log("Convex production deployment complete for 892f7d6.");
