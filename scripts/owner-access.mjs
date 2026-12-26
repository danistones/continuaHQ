import { verifyOwnerRoute } from "./verify-owner-route.mjs";
import { pilotPathways } from "./owner-pathways.mjs";
import { createInterface } from "node:readline/promises";
// Run in a private signed-in terminal. Raw codes are generated here and
// shown only on the TTY. No command argument or file contains a credential.
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const production = "kindred-shark-107",
  development = "abundant-crocodile-963";
const mode = process.argv[2];
if (mode === "verify") {
  if (
    process.env.CONTINUA_TARGET_URL !==
    "https://" + production + ".convex.cloud"
  )
    throw Error("Unexpected production deployment.");
  process.exit(0);
}
if (
  ![
    "--repair-production",
    "--release",
    "--release-refresh-development",
    "--development",
    "--rotate-production",
    "--rotate-development",
  ].includes(mode) ||
  !process.stdout.isTTY ||
  !process.stdin.isTTY
)
  throw Error("Use a private terminal with --development or --release.");
for (const vars of [
  process.env,
  ...[".env.local", ".env"]
    .filter((p) => existsSync(p))
    .map((p) => parseEnv(readFileSync(p, "utf8"))),
]) {
  if (
    [
      "CONVEX_DEPLOY_KEY",
      "CONVEX_SELF_HOSTED_URL",
      "CONVEX_SELF_HOSTED_ADMIN_KEY",
      "CONVEX_DEPLOY_CONFIG",
      "CONVEX_OVERRIDE_ACCESS_TOKEN",
      "CONVEX_PROVISION_HOST",
    ].some((k) => vars[k])
  )
    throw Error("Use your normal Convex login with no deployment overrides.");
}
function client(target) {
  const live = target === production;
  const env = {
    ...process.env,
    CONVEX_DEPLOYMENT: (live ? "prod:" : "dev:") + target,
  };
  return (args, input) => {
    const deploy = args[0] === "deploy";
    const r = spawnSync(
      process.execPath,
      [
        "node_modules/convex/bin/main.js",
        ...args,
        ...(deploy ? [] : ["--deployment", target]),
      ],
      {
        env,
        encoding: "utf8",
        stdio: ["pipe", deploy ? "inherit" : "pipe", "inherit"],
        input,
      },
    );
    if (r.status !== 0)
      throw Error(
        "Convex stopped on " +
          target +
          ". Check your CLI login and the message above.",
      );
    return r.stdout?.trim();
  };
}
const name = "CONTINUA_OWNER_CODE_HASH";
function verify(target) {
  const cli = client(target);
  const live = target === production;
  const issuer = live
    ? "https://clerk.continua.sh"
    : "https://known-platypus-9562.clerk.accounts.dev";
  if (cli(["env", "get", "CLERK_JWT_ISSUER_DOMAIN"]) !== issuer)
    throw Error("Unexpected issuer on " + target);
  const names = cli(["env", "list", "--names-only"]).split(/\s+/);
  if (
    !["CLERK_SECRET_KEY", "RESEND_API_KEY", "STAFF_EMAIL_FROM"].every((k) =>
      names.includes(k),
    ) ||
    names.includes("STAFF_EMAIL_TEST_TO") === live
  )
    throw Error(
      "Check the staff sender, recipient and provider settings on " + target,
    );
  if (
    live &&
    cli(["env", "get", "STAFF_EMAIL_FROM"]) !== "staff@mail.continua.sh"
  )
    throw Error("Confirm the staff sender before deployment.");
  return names;
}
async function activate(target, names) {
  const live = target === production;
  const cli = client(target);
  const cloud = "https://" + target + ".convex.cloud";
  const label = live ? "PRODUCTION" : "DEVELOPMENT";
  const rotate = mode.startsWith("--rotate-");
  let code;
  const replace = rotate || (!live && mode === "--release-refresh-development");
  if (mode === "--repair-production" && (!live || !names.includes(name)))
    throw Error("Expected the existing production verifier. No changes made.");
  if (replace || !names.includes(name)) {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    code = Array.from(randomBytes(16), (n) => alphabet[n % 32]).join("");
    const hash = createHash("sha256")
      .update("continua-owner-v1:" + cloud + ":" + code)
      .digest("hex");
    cli(
      ["env", "set", ...(replace ? ["--force"] : [])],
      name + "=" + hash + "\n",
    );
    const input = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    process.stdout.write("\x1b[?1049h\x1b[2J\x1b[H");
    try {
      console.log(
        "Continua • " +
          label +
          " owner code\n\n" +
          code.match(/.{4}/g).join("-") +
          "\n\nSave this code in your password manager. Do not send it in chat.",
      );
      await input.question("Press Return once you have saved it. ");
    } finally {
      process.stdout.write("\x1b[2J\x1b[H\x1b[?1049l");
      input.close();
    }
  } else console.log(label + " retains its existing owner code.");
  if (!rotate) {
    if (live) {
      cli([
        "deploy",
        "--yes",
        "--cmd-url-env-var-name",
        "CONTINUA_TARGET_URL",
        "--cmd",
        "node scripts/owner-access.mjs verify",
        "--message",
        "Independent owner dashboard and code verification",
      ]);
      cli(["run", "admin:prepareProduction", "{}"]);
    } else {
      const check = JSON.parse(
        cli(["run", "admin:developmentStatus", "{}", "--push"]),
      );
      if (!check.ownerVerified || !check.mailConfigured)
        throw Error("Check development configuration.");
      cli(["run", "admin:initializePrograms", "{}"]);
    }
  }
  await verifyOwnerRoute(target);
  console.log(
    label +
      " owner route verified. Browser preflight and protected POST passed.",
  );
  const send = async (body) => {
    const r = await fetch("https://" + target + ".convex.site/owner", {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Origin: live ? "https://continua.sh" : "http://localhost:3000",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok)
      throw Error(
        label +
          " owner check failed (" +
          r.status +
          "). Keep your code private.",
      );
    return r.json();
  };
  if (code) {
    const { session } = await send({ op: "open", code });
    try {
      const { programs, canSend } = await send({ op: "directory", session });
      if (!canSend) throw Error("Check the verified staff sender.");
      for (const p of pilotPathways(programs)) {
        const board = await send({
          op: "board",
          session,
          args: { programId: p.id },
        });
        if (board.me !== "owner" || !board.activeRules?.requirements?.length)
          throw Error(
            label +
              " LBCC " +
              p.code +
              " is missing published rules. No invitation sent.",
          );
        console.log(
          label +
            " LBCC " +
            p.code +
            " verified with " +
            board.activeRules.requirements.length +
            " requirements.",
        );
      }
    } finally {
      await send({ op: "lock", session });
    }
    console.log(
      label + " dashboard opened, both pathways verified, session locked.",
    );
  }
  console.log(label + " configured. No invitation sent.");
}
if (mode === "--release" || mode === "--release-refresh-development") {
  const devNames = verify(development),
    prodNames = verify(production);
  await activate(development, devNames);
  await activate(production, prodNames);
  console.log("Release complete. Keep both codes private.");
} else {
  const target =
    mode === "--rotate-production" || mode === "--repair-production"
      ? production
      : development;
  await activate(target, verify(target));
}
