// Dedicated release branch only. Use credentials from the Vercel production project.
// Use the existing project binding. Never copy the key to a file or log it.
import { execFileSync } from "node:child_process";
const target = "https://kindred-shark-107.convex.cloud";
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: "inherit" });
if (process.argv[2] === "verify") {
  if (
    process.env.CONTINUA_TARGET_URL !== target ||
    process.env.VITE_CONVEX_URL !== target ||
    process.env.VITE_CLERK_PUBLISHABLE_KEY !==
      "pk_live_Y2xlcmsuY29udGludWEuc2gk" ||
    process.env.VERCEL_ENV !== "production"
  )
    throw Error("Unexpected Convex or Clerk production target.");
  console.log("Verified ContinuaHQ production binding.");
} else if (process.env.VERCEL_ENV === "production") {
  if (
    process.env.VITE_CONVEX_URL !== target ||
    (!process.env.CONVEX_DEPLOY_KEY && !process.env.CONVEX_DEPLOY_CONFIG)
  )
    throw Error("Missing production deployment configuration.");
  // Prefer the existing, deployment-scoped production key when available.
  // This changes only this process. Never remove the project's OIDC configuration.
  if (process.env.CONVEX_DEPLOY_KEY?.startsWith("prod:kindred-shark-107|")) {
    delete process.env.CONVEX_DEPLOY_CONFIG;
  } else if (!process.env.CONVEX_DEPLOY_CONFIG) {
    throw Error("No matching production deployment credential.");
  }
  run("npm", "run", "check");
  run("npm", "run", "build");
  const convex = (...args) =>
    run(process.execPath, "node_modules/convex/bin/main.js", ...args);
  convex(
    "deploy",
    "--cmd-url-env-var-name",
    "CONTINUA_TARGET_URL",
    "--cmd",
    "node scripts/release-staff.mjs verify",
    "--message",
    "Continua Nursing program rules and staff access",
  );
  convex("run", "admin:prepareProduction", "{}");
  console.log(
    "Production owner, mail configuration, guide and Nursing pathways verified.",
  );
} else {
  run("npm", "run", "build");
}
