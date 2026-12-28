// Run with the operator's existing Convex CLI login. Never exports a key or
// student data. Convex run --push refuses production deployments.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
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
  spec().url?.replace(/\/$/, "") !== cloud ||
  !cli("env", "list", "--names-only").split(/\s+/).includes("CLERK_SECRET_KEY")
)
  throw Error("Check development deployment and Clerk settings.");
console.log("Verified Continua development and the test Clerk issuer.");
if (process.argv.includes("--check")) process.exit(0);
if (process.argv.includes("--analytics")) {
  const functions = () =>
    spec().functions.flatMap((f) =>
      f.identifier ? [f.identifier.replace(/\.js:/, ":")] : [],
    );
  const before = functions();
  for (const entry of before) {
    const [module, handler] = entry.split(":");
    if (!handler || !/^\w+$/.test(module)) continue;
    const file = "convex/" + module + ".ts";
    if (!existsSync(file) || !readFileSync(file, "utf8").includes(handler))
      throw Error(
        "Development has changes missing here. Reconcile " +
          module +
          " before syncing.",
      );
  }
  const result = JSON.parse(
    cli(
      "run",
      "infoSessions:verifyDevelopmentAnalytics",
      "{}",
      "--push",
      "--codegen",
      "disable",
    ),
  );
  const available = functions();
  for (const name of [
    ...before,
    "infoSessions:analytics",
    "infoSessions:directorAnalytics",
    "staff:confirmEnrollment",
    "onboarding:save",
    "infoSessions:verifyDevelopmentAnalytics",
  ])
    if (!available.includes(name))
      throw Error("Check development handler " + name);
  if (
    result.first + result.returning !== result.students ||
    result.rosterTotal !== result.visits ||
    result.students + result.returning > result.visits ||
    result.progress.accepted > result.progress.submitted ||
    result.progress.enrolled > result.progress.accepted ||
    result.progress.completed > result.progress.began
  )
    throw Error("The report and attendance totals do not reconcile.");
  mkdirSync(".staff-preview", { recursive: true });
  writeFileSync(
    ".staff-preview/analytics-check.json",
    JSON.stringify({ target: name, verifiedAt: Date.now(), ...result }),
    { mode: 0o600 },
  );
  console.log(
    "Development analytics verified · LBCC attendance and progress reconciled. No test records added.",
  );
  process.exit(0);
}
if (process.argv.includes("--sync-only")) {
  const readiness = JSON.parse(
    cli(
      "run",
      "sessionVerification:readiness",
      "{}",
      "--push",
      "--codegen",
      "disable",
    ),
  );
  const functions = spec().functions.map((f) =>
    f.identifier?.replace(/\.js:/, ":"),
  );
  if (
    !readiness.test ||
    readiness.ttl !== 600000 ||
    ![
      "sessionVerification:reserve",
      "sessionVerification:redeem",
      "infoSessions:directorConversions",
      "infoSessions:conversion",
    ].every((f) => functions.includes(f))
  )
    throw Error("Verify development session handlers and email settings.");
  console.log(
    "Ready · Development session tools and test mailbox configured. No emails sent.",
  );
  process.exit(0);
}
const folder = ".staff-preview",
  day = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Los_Angeles",
  }),
  path = folder + "/phone-" + day + ".json";
mkdirSync(folder, { recursive: true });
if (!existsSync(path))
  writeFileSync(
    path,
    JSON.stringify({ token: randomBytes(16).toString("hex") }),
    { flag: "wx", mode: 0o600 },
  );
const { token } = JSON.parse(readFileSync(path, "utf8"));
if (!/^[a-f0-9]{32}$/.test(token)) throw Error("Invalid session link.");
const args = JSON.stringify({ token });
const session = JSON.parse(
  cli("run", "infoSessions:phoneTest", args, "--push", "--codegen", "disable"),
);
const view = JSON.parse(cli("run", "infoSessions:show", args));
if (
  view?.closed !== false ||
  view.mode !== "In person" ||
  view.place !== "Development test · LBCC ADN" ||
  session.closes <= Date.now()
)
  throw Error("The student form is unavailable.");
const ids = spec().functions.map((f) => f.identifier?.replace(/\.js:/, ":"));
for (const id of [
  "infoSessions:checkIn",
  "infoSessions:mine",
  "infoSessions:findCode",
  "infoSessions:roster",
  "infoSessions:addAttendee",
  "applications:sessionPrefill",
  "applications:review",
])
  if (!ids.includes(id)) throw Error("Missing " + id);
console.log(
  "Ready · " +
    view.school +
    " · " +
    view.program +
    " · " +
    session.cohort +
    " · until 11:59 PM Pacific",
);
writeFileSync(
  folder + "/phone-ready.json",
  JSON.stringify({
    date: session.date,
    cohort: session.cohort,
    closes: session.closes,
    token,
  }),
  { mode: 0o600 },
);
