// Signed-in operator release. This never needs an owner code or a student record.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { readRelease } from "./import-guide.mjs";
import { verifyOwnerRoute } from "./verify-owner-route.mjs";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const development = "abundant-crocodile-963";
const production = "kindred-shark-107";
const mode = process.argv[2];
const slug = "lbcc/adn";
if (mode === "verify") {
  if (
    process.env.CONTINUA_TARGET_URL !==
    "https://" + production + ".convex.cloud"
  )
    throw Error("Unexpected production deployment.");
  process.exit(0);
}
if (!["--release", "--check"].includes(mode))
  throw Error("Use --check for read-only verification or --release to deploy.");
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
    throw Error("Use the Convex CLI login with no deployment overrides.");
}

function connection(target) {
  const live = target === production;
  const label = live ? "PRODUCTION" : "DEVELOPMENT";
  function cli(args) {
    const deploy = args[0] === "deploy";
    const result = spawnSync(
      process.execPath,
      [
        "node_modules/convex/bin/main.js",
        ...args,
        ...(deploy ? [] : ["--deployment", target]),
      ],
      {
        env: {
          ...process.env,
          CONVEX_DEPLOYMENT: (live ? "prod:" : "dev:") + target,
        },
        encoding: "utf8",
        stdio: ["ignore", deploy ? "inherit" : "pipe", "inherit"],
        maxBuffer: 8 * 1024 * 1024,
      },
    );
    if (result.status !== 0)
      throw Error(
        label +
          " stopped at " +
          args.slice(0, 2).join(" ") +
          ". See the Convex error above.",
      );
    return result.stdout?.trim();
  }
  function run(fn, args = {}, flags = []) {
    const out = cli(["run", fn, JSON.stringify(args), ...flags]);
    try {
      return JSON.parse(out || "null");
    } catch {
      throw Error(label + " returned unexpected output from " + fn);
    }
  }
  const issuer = live
    ? "https://clerk.continua.sh"
    : "https://known-platypus-9562.clerk.accounts.dev";
  const names = cli(["env", "list", "--names-only"]).split(/\s+/);
  if (
    cli(["env", "get", "CLERK_JWT_ISSUER_DOMAIN"]) !== issuer ||
    !names.includes("CONTINUA_OWNER_CODE_HASH") ||
    (live && names.includes("STAFF_EMAIL_TEST_TO"))
  )
    throw Error("Check the deployment settings on " + target);
  const checkIdentity = (guide) => {
    if (
      guide?.program.schoolCode !== "long-beach-city-college" ||
      guide.program.paths[0]?.code !== "adn" ||
      !guide.guidance.scoring
    )
      throw Error(
        label + " needs the reviewed LBCC Generic ADN scoring guide.",
      );
  };
  if (live) checkIdentity(run("guides:get", { slug }));
  return async () => {
    if (mode === "--release") {
      if (!live) {
        const current = run("guides:get", { slug }, ["--push"]);
        if (!current) {
          const { entries, guide } = await readRelease();
          for (let i = 0; i < entries.length; i += 4)
            run("guides:stageCatalog", {
              version: guide.catalogVersion,
              colleges: entries.slice(i, i + 4),
            });
          run("guides:publish", guide);
        } else checkIdentity(current);
      } else {
        cli([
          "deploy",
          "--yes",
          "--cmd-url-env-var-name",
          "CONTINUA_TARGET_URL",
          "--cmd",
          "node scripts/publish-scoring.mjs verify",
          "--message",
          "Pin LBCC scoring to published cohort references",
        ]);
      }
      run("guides:installCalculation", { target });
    }
    const { current, cohorts } = run("guides:checkCalculationRelease");
    const guide = run("guides:get", { slug });
    checkIdentity(guide);
    const marker = "-rules-" + current.revision;
    if (
      !guide.guidance.calculation ||
      !guide.program.paths[0].digest
        .split(marker)
        .slice(1)
        .some((s) => !s || s.startsWith("-")) ||
      !guide.guidance.scoring.revision.includes(marker) ||
      (live && !cohorts.some((c) => c.cohort === "Fall 2027"))
    )
      throw Error(
        label + " public guide or Fall 2027 cohort needs verification.",
      );
    const results = [current, ...cohorts];
    for (const r of results) {
      if (
        !Number.isInteger(r.revision) ||
        !Number.isFinite(r.documented) ||
        !(r.maximum > 0) ||
        r.documented < 0 ||
        r.documented > r.maximum ||
        (r.revision === 0 && (r.documented !== 30 || r.maximum !== 100))
      )
        throw Error(label + " unexpected TEAS 95 calibration for " + r.cohort);
    }
    await verifyOwnerRoute(target);
    console.log(
      label +
        " scoring verified · TEAS 95 · " +
        results
          .map(
            (r, i) =>
              (i ? r.cohort : "current") +
              " v" +
              r.revision +
              " " +
              r.documented +
              "/" +
              r.maximum,
          )
          .join(" · "),
    );
  };
}

// Validate both environments before any changes. Halt on the first failed check.
const checkDev = connection(development);
const checkProd = connection(production);
await checkDev();
await checkProd();
