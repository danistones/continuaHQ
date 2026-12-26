// Preserve the existing development entry point. Ignore legacy Clerk owner settings.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
const root = fileURLToPath(new URL("../", import.meta.url));
const target = "abundant-crocodile-963";
const issuer = "https://known-platypus-9562.clerk.accounts.dev";
process.chdir(root);
function stop(message) {
  console.error(message);
  process.exit(1);
}
for (const vars of [
  process.env,
  ...[".env.local", ".env"]
    .filter((f) => existsSync(f))
    .map((f) => parseEnv(readFileSync(f, "utf8"))),
]) {
  if (
    vars.CONVEX_DEPLOY_KEY ||
    vars.CONVEX_SELF_HOSTED_URL ||
    vars.CONVEX_SELF_HOSTED_ADMIN_KEY ||
    (vars.CONVEX_DEPLOYMENT && vars.CONVEX_DEPLOYMENT !== "dev:" + target)
  )
    stop(
      "Use a clean checkout with a Convex development login and no alternate target or deploy key.",
    );
}
const file = ".env.staff.local";
if (!existsSync(file))
  stop(
    "Set STAFF_EMAIL_TEST_TO and STAFF_EMAIL_FROM in .env.staff.local first.",
  );
const input = readFileSync(file, "utf8");
const { STAFF_EMAIL_FROM, STAFF_EMAIL_TEST_TO } = parseEnv(input);
const settings = { STAFF_EMAIL_FROM, STAFF_EMAIL_TEST_TO };
const email = /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
if (
  !email.test(settings.STAFF_EMAIL_TEST_TO ?? "") ||
  !email.test(settings.STAFF_EMAIL_FROM ?? "") ||
  !settings.STAFF_EMAIL_FROM.endsWith("@mail.continua.sh")
)
  stop("Check the staff test address and sender at mail.continua.sh.");
function convex(args, stdin) {
  const child = spawnSync(
    process.execPath,
    ["node_modules/convex/bin/main.js", ...args, "--deployment", target],
    {
      env: { ...process.env, CONVEX_DEPLOYMENT: "dev:" + target },
      encoding: "utf8",
      stdio: ["pipe", "pipe", "inherit"],
      input: stdin,
    },
  );
  if (child.status !== 0)
    stop(
      "Development setup stopped. Check the CLI login and any configuration conflicts above.",
    );
  return child.stdout.trim();
}
if (convex(["env", "get", "CLERK_JWT_ISSUER_DOMAIN"]) !== issuer)
  stop("The development issuer did not match. No settings changed.");
const names = convex(["env", "list", "--names-only"]).split(/\s+/);
if (!names.includes("CLERK_SECRET_KEY"))
  stop("Set the matching Clerk test key in Convex development first.");
if (!names.includes("RESEND_API_KEY"))
  console.warn(
    "The Resend key is missing. Email delivery will remain disabled.",
  );
console.log(
  "Verified the development target. Applying the two staff email settings without overwriting conflicting values.",
);
convex(
  ["env", "set"],
  Object.entries(settings)
    .map(([k, v]) => k + "=" + v)
    .join("\n") + "\n",
);
const result = spawnSync(
  process.execPath,
  ["scripts/owner-access.mjs", "--development"],
  { stdio: "inherit" },
);
process.exitCode = result.status ?? 1;
