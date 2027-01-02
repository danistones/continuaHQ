import type { DocumentEvent } from "../../convex/profileEvent.ts";
type Area = NonNullable<DocumentEvent["area"]>;
export function adjust(a: Area, grip: string, dx: number, dy: number) {
  if (grip === "move") {
    return {
      ...a,
      left: Math.max(0, Math.min(1 - a.width, a.left + dx)),
      top: Math.max(0, Math.min(1 - a.height, a.top + dy)),
    };
  }
  const right = a.left + a.width,
    bottom = a.top + a.height;
  const minW = Math.min(a.width, 0.008),
    minH = Math.min(a.height, 0.005);
  const left = grip.includes("w")
    ? Math.min(right - minW, Math.max(0, a.left + dx))
    : a.left;
  const top = grip.includes("n")
    ? Math.min(bottom - minH, Math.max(0, a.top + dy))
    : a.top;
  const r = grip.includes("e")
    ? Math.max(left + minW, Math.min(1, right + dx))
    : right;
  const b = grip.includes("s")
    ? Math.max(top + minH, Math.min(1, bottom + dy))
    : bottom;
  return { page: a.page, left, top, width: r - left, height: b - top };
}
export function changed(a: Area, b: Area) {
  return (
    Math.max(
      Math.abs(a.width - b.width),
      Math.abs(a.height - b.height),
      Math.abs(a.left - b.left),
      Math.abs(a.top - b.top),
    ) > 1e-7
  );
}
