import { j as s } from "./BrandMark.js";
import { I as l, a as t } from "./ui.js";
function x({ progress: e }) {
  return s.jsxs("span", {
    role: "status",
    className: "pdf-checking",
    children: [
      s.jsx("span", {
        "aria-hidden": "true",
        className: "pdf-scan",
        children: s.jsx(l, { name: "FileBulk", size: 18 }),
      }),
      e,
    ],
  });
}
function j({ gaps: e, action: a, dismiss: i }) {
  return e.length
    ? s.jsxs("section", {
        className: "transfer-gaps",
        "aria-label": "Possible missing transcripts",
        children: [
          s.jsxs("h3", {
            children: [
              s.jsx(l, { name: "AlertTriangleBulk", size: 17 }),
              " ",
              e.length === 1
                ? "A transcript may be missing"
                : "Some transcripts may be missing",
            ],
          }),
          s.jsxs("p", {
            children: [
              "Transfer credits mention",
              " ",
              e.length === 1 ? "this school" : "these schools",
              ". If you attended, include the original transcript.",
            ],
          }),
          s.jsx("ul", {
            children: e.map(({ name: n, source: c, page: o }) => {
              const { label: r, run: d } = a(n);
              return s.jsxs(
                "li",
                {
                  "data-evidence": "transfer:" + n,
                  children: [
                    s.jsxs("div", {
                      children: [
                        s.jsx("strong", { children: n }),
                        s.jsxs("small", { children: [c, " · p. ", o] }),
                      ],
                    }),
                    i &&
                      r === "Find college" &&
                      s.jsx(t, {
                        type: "button",
                        variant: "ghost",
                        size: "sm",
                        onClick: () => i(n),
                        children: "I didn’t attend",
                      }),
                    s.jsx(t, {
                      type: "button",
                      variant: "secondary",
                      size: "sm",
                      "aria-label": r + " for " + n,
                      onClick: d,
                      children: r,
                    }),
                  ],
                },
                n,
              );
            }),
          }),
        ],
      })
    : null;
}
export { x as C, j as T };
