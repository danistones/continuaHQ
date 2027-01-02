import { adjust, changed } from "./placement";
import { Icon } from "../ui";
import { useRef, type PointerEvent, type KeyboardEvent } from "react";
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
// Keep the original bounds and revision through the entire gesture. A concurrent
// edit must not silently rebase this drag onto someone else's rectangle.
type Controls = {
  area: Area;
  revision: number;
  preview: (a?: Area) => void;
  commit: (a: Area, revision: number) => void;
};
export function useHighlightDrag() {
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
  return (
    { area, revision, preview, commit }: Controls,
    key: string,
    begin?: () => void,
  ) => {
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
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0 || !e.isPrimary || drag.current) return;
        const sheet = e.currentTarget
          .closest(".pt-sheet")
          ?.getBoundingClientRect();
        if (!sheet?.width || !sheet.height) return;
        e.preventDefault();
        e.stopPropagation();
        begin?.();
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
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => move(e),
      onPointerUp: (e: PointerEvent<HTMLButtonElement>) => move(e, true),
      onPointerCancel: cancel,
      onLostPointerCapture: () => {
        if (drag.current) cancel();
      },
      onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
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
        if (changed(area, result)) {
          begin?.();
          commit(result, revision);
        }
      },
    };
  };
}
export function HighlightBox(
  props: Controls & { draft: boolean; save?: () => void; cancel?: () => void },
) {
  const { area, save, cancel, draft } = props;
  const handlers = useHighlightDrag();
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
      {draft && (
        <button
          type="button"
          className="ar-move"
          aria-label="Move highlight"
          title="Drag to move"
          {...handlers(props, "move")}
        />
      )}
      {grips.map(([key, label]) => (
        <button
          key={key}
          type="button"
          data-grip={key}
          aria-label={"Resize highlight " + label}
          title="Drag to resize or use the arrow keys"
          {...handlers(props, key)}
        />
      ))}
      {save && (
        <div
          className="ar-place"
          data-below={area.top < 0.12}
          data-left={area.left + area.width < 0.32}
        >
          <button
            type="button"
            title="Save placement (Enter)"
            aria-label={
              draft ? "Save new highlight" : "Save highlight placement"
            }
            onClick={save}
          >
            <Icon name="check" size={16} />
          </button>
          <button
            type="button"
            title="Cancel changes"
            aria-label="Cancel placement"
            onClick={cancel}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
