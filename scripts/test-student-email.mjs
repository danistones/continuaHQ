// Images are passed to the private development action for inline delivery.
// Neither the recipient nor the Resend key is supplied on the command line.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [flag, run, ...extra] = process.argv.slice(2);
if (
  flag !== undefined &&
  (flag !== "--send" || !run || !/^[a-z0-9-]{1,48}$/.test(run) || extra.length)
) {
  throw new Error(
    "Use npm run email:test or npm run email:test -- --send <batch-name>.",
  );
}
if (process.env.CONVEX_DEPLOY_KEY)
  throw new Error("Use your Convex development login without a deploy key.");
const base = new URL("../", import.meta.url);
const read = (name) =>
  readFileSync(new URL("public/email/" + name, base), "base64");
const args = {
  logo: read("continua.png"),
  campus: read("campus.jpg"),
  sendRun: run,
};
const deployment = "abundant-crocodile-963";
let result;
try {
  const output = execFileSync(
    process.execPath,
    [
      fileURLToPath(new URL("node_modules/convex/bin/main.js", base)),
      "run",
      "--deployment",
      deployment,
      "mailTest:testSequence",
      JSON.stringify(args),
    ],
    {
      cwd: fileURLToPath(base),
      env: { ...process.env, CONVEX_DEPLOYMENT: "dev:" + deployment },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  result = JSON.parse(output);
} catch {
  // An execFile error contains the full encoded attachment arguments.
  console.error(
    "Could not run the email check. Check your development login and deployment. After an interrupted send, reuse the same batch name.",
  );
  process.exit(1);
}
console.log(result);
if (result.stoppedAt) process.exitCode = 1;
