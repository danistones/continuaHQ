import { describe, expect, it } from "vitest";
import {
  eligibilityLabel,
  formatDue,
  formatFigure,
  formatOptionalText,
  requirementStatusLabel,
  taskDedupeKey,
} from "./lib/profileDisplay";
import { permissionsForRole } from "./lib/permissions";
import { externalEffectsEnabled } from "./lib/effects";

describe("profile display", () => {
  it("keeps missing figures unknown instead of zero", () => {
    expect(formatFigure(null)).toBe("Unknown");
    expect(formatFigure(undefined)).toBe("Unknown");
    expect(formatFigure(0)).toBe("0");
    expect(formatOptionalText(null)).toBe("Unknown");
    expect(formatOptionalText("")).toBe("Unknown");
    expect(formatDue(null)).toBe("Due date unknown");
  });

  it("never labels an unknown requirement as met", () => {
    expect(requirementStatusLabel("unknown")).toBe("Unknown");
    expect(requirementStatusLabel("needs_review")).toBe("Needs review");
    expect(requirementStatusLabel("met")).toBe("Met");
    expect(requirementStatusLabel("unmet")).toBe("Not met");
    expect(eligibilityLabel("unknown")).toBe("Unknown");
  });

  it("dedupes task titles by normalized text", () => {
    expect(taskDedupeKey("  Record TEAS score ")).toBe(taskDedupeKey("record teas score"));
  });

  it("keeps student profile access on the student account permissions", () => {
    expect(permissionsForRole("student")).toContain("account.readOwn");
    expect(permissionsForRole("student")).toContain("account.manageOwn");
    expect(permissionsForRole("counselor")).toContain("account.readOwn");
  });

  it("keeps external side effects off", () => {
    expect(externalEffectsEnabled()).toBe(false);
  });
});
