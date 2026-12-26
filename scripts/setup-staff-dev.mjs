// Operator-only. Connect an existing, verified development Clerk subject to the
// local owner portal. Never read provider secrets, impersonate a user or send mail.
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
    "Set CONTINUA_OWNER_CLERK_ID, STAFF_EMAIL_TEST_TO and STAFF_EMAIL_FROM in .env.staff.local first.",
  );
const input = readFileSync(file, "utf8");
const settings = parseEnv(input);
const email = /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
if (
  !/^user_[a-zA-Z0-9]+$/.test(settings.CONTINUA_OWNER_CLERK_ID ?? "") ||
  !email.test(settings.STAFF_EMAIL_TEST_TO ?? "") ||
  !email.test(settings.STAFF_EMAIL_FROM ?? "") ||
  !settings.STAFF_EMAIL_FROM.endsWith("@mail.continua.sh") ||
  Object.keys(settings).length !== 3
)
  stop(
    "Check the owner subject, staff test address and sender at mail.continua.sh.",
  );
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
  "Verified the development target. Applying the three staff settings without overwriting conflicting values.",
);
convex(
  ["env", "set"],
  Object.entries(settings)
    .map(([k, v]) => k + "=" + v)
    .join("\n") + "\n",
);
console.log("Syncing only the development schema and functions.");
const status = JSON.parse(
  convex(["run", "admin:developmentStatus", "{}", "--push"]),
);
if (status.ownerVerified !== true)
  stop("Could not verify the development owner.");
convex(["run", "admin:initializePrograms", "{}"]);
console.log("Owner verified · http://localhost:3000/admin");
console.log(
  status.mailConfigured
    ? "Ready to test an invitation. No email sent."
    : "Mail is disabled. Check the development Resend settings.",
);
