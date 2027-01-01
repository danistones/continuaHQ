// The Convex CLI's --run fires only on initial startup. Watch for each
// successful push, including rebuilds, with the same CLI target and env file.
import { execFile, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { stripVTControlCharacters, promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { action, verifyPdfHealth } from "./health.mjs";

export function onPush(line) {
  return stripVTControlCharacters(line).includes("Convex functions ready!");
}

export async function watch(argv, cli = "node_modules/convex/bin/main.js") {
  const flag = argv.indexOf("--env-file");
  const file = argv.find((opt) => opt.startsWith("--env-file="));
  const target = flag >= 0 ? argv.slice(flag, flag + 2) : file ? [file] : [];
  const child = spawn(process.execPath, [cli, "dev", ...argv], {
    stdio: ["inherit", "inherit", "pipe"],
  });
  const closed = new Promise((resolve) =>
    child.on("close", (code) => resolve(code)),
  );
  const lines = createInterface({ input: child.stderr });
  child.stderr.pipe(process.stderr);
  let seen = false;
  try {
    for await (const line of lines) {
      if (!onPush(line)) continue;
      seen = true;
      await verifyPdfHealth(async () => {
        const { stdout } = await promisify(execFile)(
          process.execPath,
          [cli, "run", action, "{}", ...target],
          { timeout: 25000 },
        );
        return JSON.parse(stdout);
      });
    }
    const code = await closed;
    if (code === 0 && !seen && !argv.includes("--help")) {
      throw new Error("Could not verify a successful backend push.");
    }
    return code ?? 1;
  } finally {
    if (child.exitCode === null) child.kill();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = await watch(process.argv.slice(2));
}
