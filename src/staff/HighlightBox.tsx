import { useRef, type PointerEvent } from "react";
import type { DocumentEvent } from "../../convex/profileEvent";

type Area = NonNullable<DocumentEvent["area"]>;
const grips = [
  ["nw", "top left"],
  ["n", "top"],
  ["ne", "top right"],
  ["e", "right"],
  ["se", "bottom right"],
  ["s", "bottom"],
  ["sw", "bottom left"],
  ["w", "left"],
] as const;
function adjust(a: Area, grip: string, dx: number, dy: number) {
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
function changed(a: Area, b: Area) {
  return (
    Math.max(
      Math.abs(a.width - b.width),
      Math.abs(a.height - b.height),
      Math.abs(a.left - b.left),
      Math.abs(a.top - b.top),
    ) > 1e-7
  );
}

// Keep the original bounds and revision through the entire gesture. A concurrent
// edit must not silently rebase this drag onto someone else's rectangle.
export function HighlightBox({
  area,
  revision,
  preview,
  commit,
}: {
  area: Area;
  revision: number;
  preview: (a?: Area) => void;
  commit: (a: Area, revision: number) => void;
}) {
  const drag = useRef<{
    pointer: number;
    x: number;
    y: number;
    width: number;
    height: number;
    area: Area;
    revision: number;
    grip: string;
  } | null>(null);
  function cancel() {
    drag.current = null;
    preview();
  }
  function move(e: PointerEvent<HTMLButtonElement>, done = false) {
    const start = drag.current;
    if (!start || start.pointer !== e.pointerId) return;
    const result = adjust(
      start.area,
      start.grip,
      (e.clientX - start.x) / start.width,
      (e.clientY - start.y) / start.height,
    );
    if (!done) return preview(result);
    drag.current = null;
    if (changed(start.area, result)) commit(result, start.revision);
    else preview();
  }
  return (
    <div
      className="ar-resize"
      role="group"
      aria-label="Resize highlight"
      style={{
        left: area.left * 100 + "%",
        top: area.top * 100 + "%",
        width: area.width * 100 + "%",
        height: area.height * 100 + "%",
      }}
    >
      {grips.map(([key, label]) => (
        <button
          key={key}
          type="button"
          data-grip={key}
          aria-label={"Resize highlight " + label}
          title="Drag to resize or use the arrow keys"
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary || drag.current) return;
            const sheet = e.currentTarget
              .closest(".pt-sheet")
              ?.getBoundingClientRect();
            if (!sheet?.width || !sheet.height) return;
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              pointer: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              width: sheet.width,
              height: sheet.height,
              area,
              revision,
              grip: key,
            };
          }}
          onPointerMove={(e) => move(e)}
          onPointerUp={(e) => move(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={() => {
            if (drag.current) cancel();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && drag.current) {
              e.stopPropagation();
              e.preventDefault();
              cancel();
              return;
            }
            if (drag.current || !e.key.startsWith("Arrow")) return;
            e.preventDefault();
            const step = e.shiftKey ? 0.02 : 0.002;
            const result = adjust(
              area,
              key,
              e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0,
              e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0,
            );
            if (changed(area, result)) commit(result, revision);
          }}
        />
      ))}
    </div>
  );
}
