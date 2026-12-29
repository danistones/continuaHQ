// One-time verified rollout from the approved checkout. Use a signed-in
// terminal. Only the aggregate account audit is written to the ignored folder.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { verifyOwnerRoute } from "./verify-owner-route.mjs";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const target = "kindred-shark-107";
const cloud = "https://" + target + ".convex.cloud";
const mode = process.argv[2];
if (
  !["--release", "--verify"].includes(mode) ||
  [".env", ".env.local"].some(existsSync) ||
  Object.keys(process.env).some(
    (k) => k.startsWith("CONVEX_") && process.env[k],
  )
)
  throw Error(
    "Choose --release or --verify with a signed-in CLI and no deployment overrides.",
  );
const source = spawnSync(
  "git",
  ["status", "--porcelain", "--", "convex", "scripts"],
  { encoding: "utf8" },
);
if (source.status || source.stdout.trim())
  throw Error("Check for local backend edits first.");
function cli(...args) {
  const result = spawnSync(
    process.execPath,
    [
      "node_modules/convex/bin/main.js",
      ...args,
      ...(args[0] === "deploy" ? [] : ["--deployment", target]),
    ],
    {
      env: {
        ...process.env,
        CONVEX_DEPLOYMENT: "prod:" + target,
        CONVEX_DISABLE_TELEMETRY: "1",
      },
      encoding: "utf8",
      timeout: 240000,
      maxBuffer: 20 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  if (result.status !== 0) {
    const message = /ENOTFOUND|EAI_AGAIN|fetch failed/.test(result.stderr)
      ? "Network unavailable."
      : /authenticate|login|unauthorized/i.test(result.stderr)
        ? "Check Convex login."
        : "Check the deployment in Convex.";
    throw Error("Stopped during " + args[0] + ". " + message);
  }
  return result.stdout.trim();
}
function json(...args) {
  const value = cli(...args);
  try {
    return JSON.parse(value);
  } catch {
    throw Error("Check the response from " + args[0]);
  }
}
function inspect() {
  const spec = json("function-spec");
  if (
    spec.url?.replace(/\/$/, "") !== cloud ||
    cli("env", "get", "CLERK_JWT_ISSUER_DOMAIN") !== "https://clerk.continua.sh"
  )
    throw Error("Production deployment or Clerk issuer mismatch.");
  const names = new Set();
  for (const fn of spec.functions) {
    if (!fn.identifier) continue;
    const id = fn.identifier.replace(/\.js:/, ":");
    const [module, name] = id.split(":");
    const file = "convex/" + module + ".ts";
    if (
      !/^\w+$/.test(module) ||
      !name ||
      !existsSync(file) ||
      !readFileSync(file, "utf8").includes(name)
    )
      throw Error(
        "Stop and reconcile a newer Convex deployment before publishing.",
      );
    names.add(id);
  }
  if (!names.has("accountSearch:page"))
    throw Error("Expected account search baseline is missing.");
  return names;
}
let names = inspect();
if (mode === "--release") {
  console.log("Production target, issuer and existing functions verified.");
  cli(
    "deploy",
    "--yes",
    "--codegen",
    "disable",
    "--typecheck",
    "disable",
    "--cmd-url-env-var-name",
    "CONTINUA_TARGET_URL",
    "--cmd",
    "node scripts/owner-access.mjs verify",
    "--message",
    "Tester permissions, guarded reset, reporting and staff directory",
  );
  names = inspect();
}
for (const fn of [
  "testAccounts:setTester",
  "testAccounts:resetSubject",
  "testAccounts:resetVerified",
  "testAccounts:reset",
])
  if (!names.has(fn)) throw Error("Missing production tester function.");
const page = json(
  "run",
  "accountSearch:page",
  JSON.stringify({ text: "tester-check@continua.example", cursor: null }),
);
if (page.environment !== "Production" || !Array.isArray(page.rows))
  throw Error("Check account search.");
await verifyOwnerRoute(target, fetch, "admin");
for (const op of ["setTester", "resetTestAccount"]) {
  const r = await fetch("https://" + target + ".convex.site/admin", {
    method: "POST",
    headers: {
      Origin: "https://continua.sh",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ op }),
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (r.status !== 401)
    throw Error("Unauthenticated operation was not rejected as expected.");
}
console.log(
  "Production tester controls verified. Checking for detached records (read only).",
);
const audit = spawnSync(
  process.execPath,
  ["scripts/account-audit.mjs", "production"],
  {
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 360000,
  },
);
if (audit.status !== 0) {
  console.log("Tester release verified. Inventory incomplete.");
} else {
  const { totals, issues, inventory } = JSON.parse(audit.stdout);
  const counts = {
    users: totals.users,
    students: totals.students,
    staffLinks: issues["programMemberships.userId"]?.count ?? 0,
    brokenLinks: Object.entries(issues)
      .filter(([key]) => /\.(userId|studentId|progressId)$/.test(key))
      .reduce((sum, [, v]) => sum + v.count, 0),
    detachedFiles: inventory.detachedOnly,
    unreferencedFiles: inventory.unreferenced,
    receipts: totals.deletionRequests,
    providerTasks: totals.deletionTasks,
    packets: totals.applicationPackets,
  };
  mkdirSync(".staff-preview", { recursive: true });
  writeFileSync(
    ".staff-preview/tester-audit.json",
    JSON.stringify({ totals, issues, inventory }),
    { mode: 0o600 },
  );
  console.log("Tester release verified.", JSON.stringify(counts));
}
