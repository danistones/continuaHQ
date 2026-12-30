import { j as t } from "./BrandMark.js";
function x(e) {
  return function ({ size: n = 24, strokeWidth: r = 1.5, ...i }) {
    const o =
      r == 1.5
        ? e
        : e.replace(
            /stroke-width="([\d.]+)"/g,
            (a, l) => `stroke-width="${(Number(l) * Number(r)) / 1.5}"`,
          );
    return t.jsx("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      width: n,
      height: n,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": !0,
      ...i,
      dangerouslySetInnerHTML: { __html: o },
    });
  };
}
const p = x(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 1 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12L11 14 15 10"/></g>',
);
function d({ message: e }) {
  return t.jsxs("div", {
    style: {
      maxWidth: "100%",
      minHeight: "44px",
      borderRadius: "11px",
      background: "#ffffff",
      boxShadow:
        "inset 0 0 0 1.1px #e8e8e8, 0px 17.5px 35.1px -13.1px rgba(13, 13, 18, 0.1), 0px 1.1px 2.2px 0px rgba(13, 13, 18, 0.06)",
      display: "flex",
      flexDirection: "row",
      padding: "12.1px 16.4px 12.1px 16.4px",
      gap: "11px",
      justifyContent: "flex-start",
      alignItems: "center",
      boxSizing: "border-box",
    },
    children: [
      t.jsx(p, {
        size: 17.5,
        style: {
          width: "17.5px",
          height: "17.5px",
          flexShrink: 0,
          color: "#18b170",
          display: "block",
        },
      }),
      t.jsx("p", {
        style: {
          margin: 0,
          textAlign: "left",
          whiteSpace: "normal",
          lineHeight: "20px",
          fontFamily: "var(--fu-font)",
          fontSize: "15.3px",
          fontWeight: 500,
          color: "#222222",
        },
        children: e,
      }),
    ],
  });
}
export { d as T };
