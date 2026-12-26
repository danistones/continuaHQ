// One release only. The GitHub source tree and normal build on main stay unchanged.
import { spawnSync } from "node:child_process";

const target = "https://kindred-shark-107.convex.cloud";
if (process.env.VERCEL_ENV === "preview") process.exit(0);
if (
  process.env.VERCEL_ENV !== "production" ||
  process.env.VITE_CONVEX_URL !== target ||
  (process.env.VERCEL_PROJECT_ID &&
    process.env.VERCEL_PROJECT_ID !== "prj_SWgUFdYtoe1OWhaVNoanFaInjmaS") ||
  (!process.env.CONVEX_DEPLOY_KEY &&
    !(process.env.CONVEX_DEPLOY_CONFIG && process.env.VERCEL_OIDC_TOKEN))
)
  throw Error(
    "Expected the Continua production build with Convex integration.",
  );

// Convex 1.52.0 opts CI builds out of Sentry unless VERCEL is exactly "1".
// Keep the production guard and Vercel's short-lived integration credentials.
const env = { ...process.env, CI: "true", VERCEL: "true" };
// Prefer an existing production deployment key only if it names this exact deployment.
// Otherwise keep the integration's automatic OIDC exchange.
if (env.CONVEX_DEPLOY_KEY?.startsWith("prod:kindred-shark-107|")) {
  delete env.CONVEX_DEPLOY_CONFIG;
  delete env.VERCEL_OIDC_TOKEN;
}
const deploy = (options, capture) => {
  const result = spawnSync(
    "node_modules/.bin/convex",
    ["deploy", "--yes", "--codegen", "disable", ...options],
    { env, encoding: "utf8", stdio: capture ? "pipe" : "inherit" },
  );
  if (result.status !== 0) {
    const logs = (result.stdout || "") + (result.stderr || "");
    if (logs.includes("Minting a Vercel token"))
      throw Error(
        "The Vercel integration could not issue a Convex token" +
          (logs.includes("HTTP 404") ? " (404)." : "."),
      );
    if (logs.includes("Exchanging the Vercel token"))
      throw Error("Convex could not exchange the Vercel token.");
    if (/401|403|Unauthorized|unauthorized/.test(logs))
      throw Error("Convex production authorization failed.");
    if (logs.includes("Uploading functions"))
      throw Error("Function verification failed.");
    throw Error(
      capture ? "Convex preflight failed." : "Convex release failed.",
    );
  }
  return capture ? result.stdout + result.stderr : "";
};

const report = deploy(["--dry-run"], true);
if (
  !report.includes(target) ||
  !report.includes("No indexes are deleted by this push")
)
  throw Error("Expected the production target and no index deletions.");
console.log("Convex preflight passed. No index deletions.");
deploy(
  [
    "--cmd-url-env-var-name",
    "CONTINUA_TARGET_URL",
    "--cmd",
    "node scripts/owner-access.mjs verify",
    "--message",
    "Published program and cohort rules for point tracker ee97dd8",
  ],
  false,
);
