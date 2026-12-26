// Use a signed-in CLI when the Vercel resource token is unavailable. This
// script never reads a key, sets a secret, sends mail or prints an identity.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const name = "kindred-shark-107",
  target = "https://" + name + ".convex.cloud";
if (process.argv[2] === "verify") {
  if (process.env.CONTINUA_TARGET_URL !== target)
    throw Error("Unexpected deployment. No functions deployed.");
  console.log("Verified ContinuaHQ production target.");
  process.exit(0);
}
for (const vars of [
  process.env,
  ...[".env.local", ".env"]
    .filter((f) => existsSync(f))
    .map((f) => parseEnv(readFileSync(f, "utf8"))),
]) {
  if (
    [
      "CONVEX_DEPLOY_KEY",
      "CONVEX_SELF_HOSTED_URL",
      "CONVEX_SELF_HOSTED_ADMIN_KEY",
      "CONVEX_DEPLOY_CONFIG",
      "CONVEX_OVERRIDE_ACCESS_TOKEN",
      "CONVEX_PROVISION_HOST",
    ].some((key) => vars[key])
  )
    throw Error(
      "Please use the normal Convex CLI login with no deployment overrides.",
    );
}
const env = { ...process.env, CONVEX_DEPLOYMENT: "prod:" + name };
function convex(args, capture = false) {
  const result = spawnSync(
    process.execPath,
    ["node_modules/convex/bin/main.js", ...args],
    {
      env,
      encoding: "utf8",
      stdio: ["inherit", capture ? "pipe" : "inherit", "inherit"],
    },
  );
  if (result.status !== 0) process.exit(result.status || 1);
  return result.stdout?.trim();
}
if (
  convex(
    ["env", "get", "CLERK_JWT_ISSUER_DOMAIN", "--deployment", name],
    true,
  ) !== "https://clerk.continua.sh"
)
  throw Error("Expected Continua production Clerk issuer.");
const names = convex(
  ["env", "list", "--names-only", "--deployment", name],
  true,
).split(/\s+/);
if (
  ![
    "CONTINUA_OWNER_CLERK_ID",
    "STAFF_EMAIL_FROM",
    "CLERK_SECRET_KEY",
    "RESEND_API_KEY",
  ].every((k) => names.includes(k)) ||
  names.includes("STAFF_EMAIL_TEST_TO")
)
  throw Error("Check production owner and sender configuration.");
convex([
  "deploy",
  "--yes",
  "--cmd-url-env-var-name",
  "CONTINUA_TARGET_URL",
  "--cmd",
  "node scripts/publish-staff-convex.mjs verify",
  "--message",
  "Continua staff access and published Nursing rules",
]);
convex(["run", "admin:prepareProduction", "{}", "--deployment", name]);
console.log("Production owner and Nursing rules verified. No invitation sent.");
