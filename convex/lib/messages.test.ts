import { describe, expect, it } from "vitest";
import { normalizeTrack, trackDisplay, validateBody, validateSubject } from "./messages";

describe("messenger labels", () => {
  it("treats a blank track as missing", () => {
    expect(normalizeTrack("  ")).toBeNull();
    expect(trackDisplay("")).toEqual({ missing: true, label: "Track label missing" });
    expect(trackDisplay("ADN")).toEqual({ missing: false, label: "ADN" });
    expect(trackDisplay("LVN-ADN")).toEqual({ missing: false, label: "LVN-ADN" });
  });

  it("rejects an empty message body", () => {
    expect(validateBody("   ")).toBe("Enter a message before sending.");
    expect(validateSubject("")).toBe("Enter a subject for this question.");
  });
});
