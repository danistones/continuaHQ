import { reconcileReports } from "../../program-review/courseIdentity.ts";
import type { Reading } from "../../convex/readings.ts";
import type { SourceDoc } from "../../program-review/record.ts";

export function checkedReports(confirmed: { reading: Reading }[]) {
  const originals: SourceDoc[] = [];
  for (const { reading } of confirmed) {
    const a = reading.record;
    if (!a) continue;
    if (a.kind === "college") {
      if (reading.issuer)
        originals.push({ ...a, kind: `college:${reading.issuer}` });
    } else originals.push({ ...a, kind: a.kind });
  }
  return reconcileReports(originals);
}
