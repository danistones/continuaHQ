export type CostStatus = "known" | "pending" | "unknown";

export type CostEntry = {
  costStatus: CostStatus;
  costMicros?: number | null;
};

/** Pending and unknown stay labeled. A missing known amount is unknown, never zero. */
export function formatCost(status: CostStatus, micros?: number | null): string {
  if (status === "pending") return "Pending";
  if (status === "unknown" || micros == null || !Number.isFinite(micros)) return "Unknown";
  const dollars = micros / 1_000_000;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(dollars);
}

export function sumKnown(entries: CostEntry[]): {
  knownMicros: number;
  pending: number;
  unknown: number;
  incomplete: boolean;
} {
  let knownMicros = 0;
  let pending = 0;
  let unknown = 0;
  for (const entry of entries) {
    if (entry.costStatus === "pending") {
      pending += 1;
      continue;
    }
    if (entry.costStatus !== "known" || entry.costMicros == null || !Number.isFinite(entry.costMicros)) {
      unknown += 1;
      continue;
    }
    knownMicros += entry.costMicros;
  }
  return { knownMicros, pending, unknown, incomplete: pending > 0 || unknown > 0 };
}

export function budgetAlert(knownMicros: number, limitMicros: number): "none" | "50" | "80" | "100" {
  if (limitMicros <= 0) return "none";
  const ratio = knownMicros / limitMicros;
  if (ratio >= 1) return "100";
  if (ratio >= 0.8) return "80";
  if (ratio >= 0.5) return "50";
  return "none";
}
