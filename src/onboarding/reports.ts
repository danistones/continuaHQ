import { reconcileReports } from "../../program-review/courseIdentity.ts";
import type { Reading } from "../../convex/readings.ts";
import type { SourceDoc } from "../../program-review/record.ts";

export function checkedReports(confirmed: { reading: Reading }[]) {
  const originals: SourceDoc[] = [];
  for (const [fileIndex, { reading }] of confirmed.entries()) {
    const raw = reading.record;
    if (!raw) continue;
    const a = {
      ...raw,
      fileIndex,
      courses: raw.courses.map((c) => ({ ...c, fileIndex })),
      exams: raw.exams?.map((e) => ({ ...e, fileIndex })),
      awards: raw.awards?.map((a) => ({ ...a, fileIndex })),
    };
    if (a.kind === "college") {
      if (reading.issuer)
        originals.push({ ...a, kind: `college:${reading.issuer}` });
    } else originals.push({ ...a, kind: a.kind });
  }
  return reconcileReports(originals);
}
