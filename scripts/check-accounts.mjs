// Run the offline fixture in a disposable Chromium profile, never a signed-in browser.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const chrome = [
  process.env.CHROME_BIN,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  process.env.PROGRAMFILES &&
    join(process.env.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"),
].find((p) => p && existsSync(p));
if (!chrome) throw Error("Set CHROME_BIN to a Chrome or Chromium executable.");
const profile = mkdtempSync(join(tmpdir(), "continua-accounts-"));
try {
  const page = pathToFileURL(resolve(".staff-preview/accounts-visual.html"));
  const { status, stdout, error, signal } = spawnSync(
    chrome,
    [
      "--headless",
      "--no-first-run",
      "--disable-background-networking",
      "--disable-sync",
      "--user-data-dir=" + profile,
      "--virtual-time-budget=12000",
      "--dump-dom",
      page.href,
    ],
    { encoding: "utf8", timeout: 45000, maxBuffer: 12 * 1024 * 1024 },
  );
  if (error || status !== 0)
    throw Error(
      "Chromium failed to run the offline layout check. " +
        (error?.code ?? signal ?? status),
    );
  // Never dump bundled scripts or browser logs into CI.
  const result = stdout.match(/<p id="accounts-(passed|failed)">([^<]+)<\/p>/);
  if (!result) throw Error("Accounts visual checks did not finish.");
  if (result[1] === "failed") throw Error(result[2]);
  console.log(result[2]);
} finally {
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
