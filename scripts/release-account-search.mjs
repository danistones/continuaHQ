// One-time release branch. Use the existing Vercel integration or a local
// operator's signed-in CLI. Never print credentials or query results.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { verifyOwnerRoute } from "./verify-owner-route.mjs";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const target = "kindred-shark-107";
const url = "https://" + target + ".convex.cloud";
const ci = process.env.VERCEL === "1";
if (ci && process.env.VERCEL_ENV !== "production") process.exit(0);
if (ci && (process.env.VERCEL_GIT_COMMIT_REF !== "release/admin-account-search" ||
    process.env.VITE_CONVEX_URL?.replace(/\/$/, "") !== url))
  throw Error("Check release branch and production website target.");
if (!ci && ([".env", ".env.local"].some(existsSync) ||
    Object.keys(process.env).some(k => k.startsWith("CONVEX_") && process.env[k])))
  throw Error("Use the signed-in CLI without deployment overrides.");
if (!["--check", "--release"].includes(process.argv[2]))
  throw Error("Choose --check or --release.");

// Use the existing deployment-scoped key when available. Otherwise the
// official CLI must complete the Vercel integration's token exchange.
const deploymentEnv = { ...process.env };
if (ci && deploymentEnv.CONVEX_DEPLOY_KEY?.startsWith("prod:" + target + "|"))
  delete deploymentEnv.CONVEX_DEPLOY_CONFIG;

function cli(...args) {
  const result = spawnSync(process.execPath, [
    "node_modules/convex/bin/main.js", ...args,
    ...(args[0] === "deploy" ? [] : ci ? ["--prod"] : ["--deployment", target]),
  ], {
    env: {
      ...deploymentEnv,
      ...(!ci && { CONVEX_DEPLOYMENT: "prod:" + target }),
      CONVEX_DISABLE_TELEMETRY: "1",
    },
    timeout: 180000,
    maxBuffer: 24 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
  if (result.status !== 0) {
    // Diagnose the integration without logging CLI output or environment values.
    const labels = [
      "minting", "vercel token", "exchanging", "short-lived", "not found",
      "invalid", "permission", "access denied", "CONVEX_DEPLOY_CONFIG",
      "HTTP 400", "HTTP 401", "HTTP 403", "HTTP 404", "HTTP 409", "HTTP 500",
      "unauthorized", "forbidden", "deployment", "login", "preview", "project",
      "select", "project key", "token", "production", "resource", "integration",
      "version", "cli.bundle", "cannot find module", "node.js", "typeerror",
      "validation", "convex.cloud", "paginatedapispec", "system function",
    ].filter(label => result.stderr?.toLowerCase().includes(label.toLowerCase()));
    console.error("Convex diagnostic categories", result.status, labels.join(", "));
    const kind = /ENOTFOUND|EAI_AGAIN|fetch failed|ETIMEDOUT/i.test(result.stderr) ? "network"
      : /OIDC|unauthorized|authenticat|not logged in|deploy key|CONVEX_DEPLOY_KEY/i.test(result.stderr) ? "authentication"
      : /unknown option|unexpected argument/i.test(result.stderr) ? "CLI option"
      : /index|schema/i.test(result.stderr) ? "schema review" : "CLI error";
    throw Error("Account search release stopped during " + args[0] + " (" + kind + ").");
  }
  return result.stdout.trim();
}
function readJson(...args) {
  const output = cli(...args);
  try { return JSON.parse(output); }
  catch { throw Error("Unexpected response during " + args[0]); }
}
const spec = readJson("function-spec");
if (spec.url?.replace(/\/$/, "") !== url ||
    cli("env", "get", "CLERK_JWT_ISSUER_DOMAIN") !== "https://clerk.continua.sh")
  throw Error("Unexpected Convex deployment or Clerk issuer.");
for (const fn of spec.functions) {
  if (!fn.identifier) continue;
  const [module, name] = fn.identifier.replace(/\.js:/, ":").split(":");
  const file = "convex/" + module + ".ts";
  if (!/^\w+$/.test(module) || !name || !existsSync(file) ||
      !readFileSync(file, "utf8").includes(name))
    throw Error("Reconcile deployed functions before releasing account search.");
}
console.log("Production target, issuer and existing functions verified.");
if (process.argv[2] === "--check") process.exit(0);
cli("deploy", "--yes", "--typecheck", "disable", "--codegen", "disable",
  "--cmd-url-env-var-name", "CONTINUA_TARGET_URL", "--cmd", "node scripts/owner-access.mjs verify",
  "--message", "Production-only admin account search");
console.log("Account search deployed to Convex.");
const probe = readJson("run", "accountSearch:page", JSON.stringify({
  text: "account-search-release@continua.example", cursor: null,
}));
if (probe.environment !== "Production" || !Array.isArray(probe.rows))
  throw Error("Production search query check failed.");
await verifyOwnerRoute(target, fetch, "admin");
console.log("Production account search verified");
