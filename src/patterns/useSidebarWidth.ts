import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const compact = 64;
const min = 216;
const max = 300;
const initial = { width: 240, collapsed: false };

function load(key: string) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      Number.isInteger(value?.width) &&
      value.width >= 176 &&
      value.width <= max &&
      typeof value.collapsed === "boolean"
    )
      return {
        // Keep the previous collapsed preference, even for older narrow rails.
        width: Math.max(min, value.width),
        collapsed: value.collapsed as boolean,
      };
  } catch {
    // Storage may be unavailable in a private window or offline preview.
  }
  return initial;
}

export function useSidebarWidth(key: string) {
  const [size, set] = useState(() => load(key));
  const sidebar = useRef<HTMLElement>(null);
  const [dragging, drag] = useState(false);
  const start = useRef<{
    pointer: number;
    divider: HTMLElement;
    offset: number;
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
    if (start.current) return;
    save({ ...size, collapsed: !size.collapsed });
  }
  function dragWidth(x: number) {
    return Math.min(
      max,
      Math.max(compact, Math.round(x - start.current!.offset)),
    );
  }
  function endDrag() {
    const from = start.current;
    if (!from) return;
    start.current = null;
    sidebar.current?.style.removeProperty("width");
    if (from.divider.hasPointerCapture(from.pointer))
      from.divider.releasePointerCapture(from.pointer);
    drag(false);
  }
  function cancel(e: PointerEvent) {
    if (start.current?.pointer === e.pointerId) endDrag();
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") return endDrag();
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
      const side = sidebar.current;
      if (!side || !e.isPrimary || e.button !== 0 || start.current) return;
      // Catch a moving rail where it is, even mid-transition.
      const current = side.getBoundingClientRect().width;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.focus({ preventScroll: true });
      side.style.width = current + "px";
      start.current = {
        pointer: e.pointerId,
        divider: e.currentTarget,
        offset: e.clientX - current,
      };
      drag(true);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (start.current?.pointer !== e.pointerId || !sidebar.current) return;
      // One write, no layout reads, React renders or storage writes per move.
      sidebar.current.style.width = dragWidth(e.clientX) + "px";
    },
    onPointerUp(e: PointerEvent) {
      if (start.current?.pointer !== e.pointerId) return;
      const target = dragWidth(e.clientX);
      // Follow the pointer continuously. Only settle to a usable width on release.
      save(
        target < (min + compact) / 2
          ? { ...size, collapsed: true }
          : { width: Math.max(min, target), collapsed: false },
      );
      endDrag();
    },
    onLostPointerCapture: cancel,
    onPointerCancel: cancel,
  };
  return {
    sidebar,
    width,
    collapsed: size.collapsed,
    dragging,
    toggle,
    handle,
  };
}
