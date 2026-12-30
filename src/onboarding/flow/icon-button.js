import { j as e } from "./BrandMark.js";
import { I as u, c as f } from "./ui.js";
function l({
  icon: o,
  label: t,
  size: s = "md",
  indicator: i,
  className: r,
  ...n
}) {
  return e.jsxs("button", {
    "aria-label": t,
    className: f(
      "relative inline-flex items-center justify-center rounded-fu-sm border border-fu-line-strong bg-fu-surface text-fu-body transition-colors duration-150 hover:bg-fu-hover hover:text-fu-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fu-accent",
      s === "sm" ? "size-8" : "size-9",
      r,
    ),
    ...n,
    children: [
      e.jsx(u, { name: o, size: s === "sm" ? 16 : 18 }),
      i &&
        e.jsx("span", {
          className:
            "absolute right-2 top-2 size-1.5 rounded-full bg-fu-accent ring-2 ring-fu-surface",
        }),
    ],
  });
}
export { l as I };
