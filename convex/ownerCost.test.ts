import { describe, expect, it } from "vitest";
import { budgetAlert, formatCost, sumKnown } from "./lib/ownerCost";
import { permissionsForRole } from "./lib/permissions";

describe("owner cost", () => {
  it("labels pending and unknown cost without treating them as zero", () => {
    expect(formatCost("pending", 0)).toBe("Pending");
    expect(formatCost("unknown", 0)).toBe("Unknown");
    expect(formatCost("known", undefined)).toBe("Unknown");
    expect(formatCost("known", 0)).toBe("$0.00");
    expect(formatCost("known", 18000)).toBe("$0.018");
  });

  it("sums only known amounts and marks pending or unknown as incomplete", () => {
    const total = sumKnown([
      { costStatus: "known", costMicros: 18000 },
      { costStatus: "known", costMicros: 0 },
      { costStatus: "pending", costMicros: 0 },
      { costStatus: "unknown" },
      { costStatus: "known" },
    ]);
    expect(total.knownMicros).toBe(18000);
    expect(total.pending).toBe(1);
    expect(total.unknown).toBe(2);
    expect(total.incomplete).toBe(true);
  });

  it("raises budget alerts from known spend", () => {
    expect(budgetAlert(20_000_000, 50_000_000)).toBe("none");
    expect(budgetAlert(25_000_000, 50_000_000)).toBe("50");
    expect(budgetAlert(40_000_000, 50_000_000)).toBe("80");
    expect(budgetAlert(50_000_000, 50_000_000)).toBe("100");
  });

  it("keeps the owner dashboard on the founder role", () => {
    expect(permissionsForRole("founder")).toContain("owner.dashboard");
    expect(permissionsForRole("founder")).toContain("owner.usage");
    for (const role of ["student", "counselor", "program_director", "program_coordinator", "program_admin"] as const) {
      expect(permissionsForRole(role)).not.toContain("owner.dashboard");
    }
  });
});
