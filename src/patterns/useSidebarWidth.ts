import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const compact = 64;
const min = 176;
const max = 300;
const initial = { width: 218, collapsed: false };

function load(key: string) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      Number.isInteger(value?.width) &&
      value.width >= min &&
      value.width <= max &&
      typeof value.collapsed === "boolean"
    )
      return {
        width: value.width as number,
        collapsed: value.collapsed as boolean,
      };
  } catch {
    // Storage may be unavailable in a private window or offline preview.
  }
  return initial;
}

export function useSidebarWidth(key: string) {
  const [size, set] = useState(() => load(key));
  const [dragging, drag] = useState(false);
  const start = useRef<{
    pointer: number;
    x: number;
    size: typeof initial;
  } | null>(null);
  const width = size.collapsed ? compact : size.width;

  function save(next: typeof initial) {
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Resizing still works for the current page.
    }
  }
  function toggle() {
    save({ ...size, collapsed: !size.collapsed });
  }
  function resized(x: number) {
    const from = start.current!;
    const target = Math.round(
      (from.size.collapsed ? compact : from.size.width) + x - from.x,
    );
    // Snap to an icon rail instead of clipping labels. Remember the prior width.
    return target < (min + compact) / 2
      ? { ...from.size, collapsed: true }
      : { width: Math.min(max, Math.max(min, target)), collapsed: false };
  }
  function cancel() {
    if (!start.current) return;
    set(start.current.size);
    start.current = null;
    drag(false);
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") return cancel();
    if (start.current || e.altKey || e.ctrlKey || e.metaKey) return;
    switch (e.key) {
      case "Enter":
      case " ":
        toggle();
        break;
      case "Home":
        save({ ...size, collapsed: true });
        break;
      case "End":
        save({ width: max, collapsed: false });
        break;
      case "ArrowLeft":
        save(
          width <= min
            ? { ...size, collapsed: true }
            : { width: Math.max(min, width - 10), collapsed: false },
        );
        break;
      case "ArrowRight":
        save({
          width: Math.min(max, Math.max(min, width + 10)),
          collapsed: false,
        });
        break;
      default:
        return;
    }
    e.preventDefault();
  }
  const handle = {
    role: "separator",
    tabIndex: 0,
    "aria-orientation": "vertical" as const,
    "aria-label": "Sidebar width",
    "aria-valuemin": compact,
    "aria-valuemax": max,
    "aria-valuenow": width,
    "aria-valuetext": size.collapsed ? "Icons only" : width + " pixels",
    title: "Drag to resize or use the arrow keys. Double-click to reset.",
    onKeyDown,
    onDoubleClick: () => save(initial),
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!e.isPrimary || e.button !== 0 || start.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = { pointer: e.pointerId, x: e.clientX, size };
      drag(true);
    },
    onPointerMove(e: PointerEvent) {
      if (start.current?.pointer === e.pointerId) set(resized(e.clientX));
    },
    onPointerUp(e: PointerEvent) {
      if (start.current?.pointer !== e.pointerId) return;
      save(resized(e.clientX));
      start.current = null;
      drag(false);
    },
    onLostPointerCapture: cancel,
    onPointerCancel: cancel,
  };
  return { width, collapsed: size.collapsed, dragging, toggle, handle };
}
