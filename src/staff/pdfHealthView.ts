import type { PdfFailure, PdfSnapshot } from "../../convex/pdfStatus";

export const checkNames: Record<PdfFailure, string> = {
  pdfJs: "Primary reader",
  fallback: "Backup reader",
  onePage: "Accept a one-page PDF",
  atLimit: "Accept a 40-page PDF",
  overLimit: "Reject a 41-page PDF",
  invalid: "Reject invalid input",
  probe: "Run the PDF check",
};

export function pdfHealthView(data: PdfSnapshot | undefined, offline: boolean) {
  const issue = data?.incident;
  const active = issue && !issue.recoveredAt ? issue : undefined;
  const delayed =
    !!data?.checkedAt && data.asOf - data.checkedAt >= 11 * 60_000;
  if (offline)
    return {
      state: "Unavailable",
      tone: "warning",
      note: active
        ? "The last check failed. Waiting for a status update."
        : "Couldn’t refresh the status. Retrying automatically.",
    } as const;
  if (!data?.checkedAt)
    return {
      state: data ? "Waiting" : "Checking",
      tone: "neutral",
      note: "",
    } as const;
  if (delayed)
    return {
      state: "Overdue",
      tone: "warning",
      note: active
        ? "The last check failed. Two scheduled checks are overdue."
        : "Two scheduled checks are overdue. Check the monitoring job.",
    } as const;
  if (active) {
    const failed = active.failed;
    if (failed.includes("probe"))
      return {
        state: "Check failed",
        tone: "negative",
        note: "The monitor couldn’t run the PDF checks. Check the reader logs.",
      } as const;
    if (failed.length === 1 && failed[0] === "pdfJs")
      return {
        state: "Degraded",
        tone: "warning",
        note: "The primary reader failed. The backup passed its checks.",
      } as const;
    if (failed.length === 1 && failed[0] === "fallback")
      return {
        state: "Degraded",
        tone: "warning",
        note: "The backup reader failed. The primary reader is working.",
      } as const;
    return {
      state: "Failing",
      tone: "negative",
      note:
        "Failed checks · " + failed.map((code) => checkNames[code]).join(", "),
    } as const;
  }
  if (issue?.recoveredAt && data.asOf - issue.recoveredAt < 60 * 60_000)
    return {
      state: "Recovered",
      tone: "positive",
      note:
        "All checks passed after " +
        issue.count +
        (issue.count === 1 ? " failed run." : " failed runs."),
    } as const;
  return { state: "Healthy", tone: "positive", note: "" } as const;
}
