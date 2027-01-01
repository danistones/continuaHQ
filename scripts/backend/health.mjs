import { setTimeout as delay } from "node:timers/promises";
import { assertPdfHealth } from "../../convex/pdfHealth.ts";

export const action = "documentReader:pdfHealth";

// Retry the read-only probe on transport errors. A negative result is final.
// Never log raw client exceptions or a deployment credential.
export async function verifyPdfHealth(
  run,
  { pause = delay, timeout = 30_000 } = {},
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    let timer, result;
    try {
      result = await Promise.race([
        run(),
        new Promise((_, reject) => {
          timer = setTimeout(reject, timeout);
        }),
      ]);
    } catch {
      if (attempt === 2) {
        throw new Error(
          "The PDF upload check failed. Inspect documentReader:pdfHealth in Convex logs.",
        );
      }
      await pause(1000 * 2 ** attempt);
      continue;
    } finally {
      clearTimeout(timer);
    }
    assertPdfHealth(result);
    console.log(
      "PDF upload checks passed (PDF.js, 1 page, 40 pages, 41 pages, invalid input, fallback).",
    );
    return;
  }
}

// The deployment may already be live when a check fails. Never retry a push.
export async function checkedPush({ finish, run, dryRun }) {
  const diff = await finish();
  if (!dryRun) {
    console.log("Backend deployed. Checking PDF uploads…");
    await verifyPdfHealth(run);
  }
  return diff;
}
