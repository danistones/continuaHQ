import { describe, expect, it } from "vitest";
import { qrMatrix } from "./qr";

describe("session QR encoder", () => {
  it("builds a square symbol with finder patterns", () => {
    const matrix = qrMatrix("continua-session:fixture-check-in-token");
    expect(matrix.length).toBe(matrix[0]?.length);
    expect(matrix[0]?.[0]).toBe(true);
    expect(matrix[0]?.[6]).toBe(true);
    expect(matrix[3]?.[3]).toBe(true);
    expect(matrix.length).toBeGreaterThanOrEqual(21);
  });
});
