import type { CycleRecord, GpaResult, PointScenario } from "./types";

function band(value: number | null, label: string, key: string): PointScenario["criteria"][number] {
  if (value === null) {
    return {
      key,
      label,
      points: null,
      awarded: false,
      reason: `${label} is unknown, so points are not awarded.`,
    };
  }
  const points = value >= 3.5 ? 20 : value >= 3 ? 15 : value >= 2.5 ? 10 : 0;
  return {
    key,
    label,
    points,
    awarded: true,
    reason: `${label} of ${value.toFixed(2)} maps to ${points} provisional points on the illustrative rubric.`,
  };
}

/**
 * Advisory selection points for one cycle.
 * Unknown evidence is excluded. It is not scored as zero.
 */
export function simulatePoints(gpas: GpaResult[], cycle: CycleRecord): PointScenario {
  const science = gpas.find((row) => row.scope === "science");
  const cumulative = gpas.find((row) => row.scope === "cumulative");
  const criteria = [
    band(science?.value ?? null, "Science GPA", "science-gpa"),
    band(cumulative?.value ?? null, "Cumulative GPA", "cumulative-gpa"),
    {
      key: "teas",
      label: "TEAS",
      points: null,
      awarded: false,
      reason: "TEAS evidence is not on this plan, so points are not awarded.",
    },
  ];
  const awarded = criteria.filter((row) => row.awarded && row.points !== null);
  const total = awarded.length === 0 ? null : awarded.reduce((sum, row) => sum + (row.points ?? 0), 0);
  return {
    advisory: true,
    label: `Advisory and provisional points for ${cycle.label}. Not an admission decision.`,
    total,
    criteria,
  };
}
