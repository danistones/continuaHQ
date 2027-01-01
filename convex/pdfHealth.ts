// Shared by the internal probe and release runner. Missing or stale fields must
// fail the release even if the remote action returns HTTP 200.
export const checks = [
  "pdfJs",
  "onePage",
  "atLimit",
  "overLimit",
  "invalid",
  "fallback",
] as const;

export function failedChecks(value: unknown) {
  return checks.filter(
    (key) =>
      !value ||
      typeof value !== "object" ||
      !Object.hasOwn(value, key) ||
      (value as Record<string, unknown>)[key] !== true,
  );
}

export function assertPdfHealth(value: unknown) {
  const failed = failedChecks(value);
  if (failed.length)
    throw new Error("PDF upload health check failed for " + failed.join(", "));
}
