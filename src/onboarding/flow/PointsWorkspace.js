import {mergeFeedback,mergeComparison} from "../../record/mergeFeedback";
import { GridPending } from "../../auth/SessionPending";
import { r as j, j as e } from "./BrandMark.js";
import { I, a as B, B as R } from "./ui.js";
import { p as G } from "./intake.js";
import { a as J, r as U } from "./estimate.js";
import { S as K } from "./DocumentReading.js";
import { S as L } from "./grading.js";
import { b as W } from "./pool.js";
import { I as O } from "./icon-button.js";
const q = j.lazy(() => (() => import("./PdfReader.js"))());
function _({ children: s, documents: l }) {
  return e.jsxs("div", {
    role: "status",
    className: "pt-empty",
    children: [
      e.jsx("p", { children: s }),
      l &&
        e.jsx(B, {
          type: "button",
          variant: "secondary",
          onClick: l,
          children: "Go to documents",
        }),
    ],
  });
}
function le({ plans: s, initialPlan: l, home: a, children: p }) {
  const [h, r] = j.useState(l ?? ""),
    o = s.find((n) => n.id === h);
  return e.jsxs("div", {
    className: "points-page",
    children: [
      e.jsxs("button", {
        type: "button",
        className: "pt-back",
        onClick: a,
        children: [
          e.jsx(I, { name: "ChevronLeft", size: 15 }),
          "Student profile",
        ],
      }),
      e.jsxs("header", {
        className: "pt-heading",
        children: [
          e.jsx("h1", { children: "Point tracker" }),
          s.length > 0 &&
            e.jsx(L, {
              className: "pt-select",
              ariaLabel: "College and program",
              value: o?.id ?? "",
              options: [
                ...(o
                  ? []
                  : [{ value: "", label: "Choose a college and program" }]),
                ...s.map((n) => ({
                  value: n.id,
                  label: n.college + " · " + G(n),
                })),
              ],
              onValueChange: r,
            }),
        ],
      }),
      o
        ? e.jsx("div", { children: p(o) }, JSON.stringify([o.id, o.cohort]))
        : e.jsx(_, {
            children: s.length
              ? "Select a college and program to see how points are calculated."
              : "Choose a college and pathway in your profile first.",
          }),
    ],
  });
}
function re({
  reviewed, digest,
  guide: s,
  initialCriterion: l,
  files: a,
  choices: p,
  documents: h,
  loadFile: r,
}) {
  const [o, n] = j.useState("Files"),
    [c, C] = j.useState(typeof l == "string" ? l : ""),
    u = o === "Projected",
    P = j.useRef(null),
    w = j.useRef(null),
    b = s.program.paths[0];
  let d;
  try {
    d = J(b, a, p, s.catalog, void 0, s.program.schoolCode + ":" + b.code);
  } catch {
    d = null;
  }
  if (!d) return e.jsx(Q, { files: a, loadFile: r, documents: h });
  const g = mergeFeedback(U(d, p),reviewed,digest);
  d=mergeComparison(d,reviewed,digest);
  if (!g || !d)
    return e.jsx(_, {
      children: "Scoring rules for this program need confirmation.",
    });
  const { rows: v, documented: z, maximum: M } = g,
    x = v.find((i) => i.key === c),
    S = d.results.find((i) => i.row.key === c),
    y = typeof c == "number" ? a[c] : void 0,
    D = u ? g.projected : z;
  function f() {
    (C(""), (w.current ?? P.current)?.focus());
  }
  return e.jsxs("div", {
    className: "pt-split",
    "data-open": !!x || !!y,
    children: [
      e.jsxs("section", {
        className: "pt-card pt-list",
        "aria-label": "Compare points by criterion",
        children: [
          e.jsxs("div", {
            className: "pt-summary",
            children: [
              e.jsxs("div", {
                className: "pt-horizontal",
                children: [
                  e.jsxs("span", {
                    className: "pt-small",
                    children: [
                      d.shortName,
                      " · ",
                      b.name,
                      " estimate",
                      b.cohort && " · " + b.cohort,
                    ],
                  }),
                  e.jsx(W, { options: ["Files", "Projected"], onChange: n }),
                ],
              }),
              e.jsxs("div", {
                className: "pt-total",
                "aria-live": "polite",
                children: [
                  e.jsx("strong", { children: D }),
                  " / ",
                  M,
                  " pts",
                  " ",
                  e.jsx(R, {
                    tone: u ? "warning" : "neutral",
                    children: u ? "Projected" : "Provisional",
                  }),
                ],
              }),
              e.jsx("div", {
                className: "pt-progress",
                children: e.jsx("div", {
                  style: { width: (100 * D) / M + "%" },
                }),
              }),
              e.jsx("p", {
                children: u
                  ? "Includes " +
                    (g.projected - z) +
                    " possible points from your selections."
                  : "Choose a criterion to see how your points were calculated.",
              }),
              a.length > 0 &&
                r &&
                e.jsxs("button", {
                  type: "button",
                  className: "pt-show",
                  "aria-expanded": !!y,
                  "aria-controls": y ? "pt-evidence" : void 0,
                  ref: P,
                  onClick: () => C(y ? "" : 0),
                  children: [
                    e.jsx(I, { name: "FileSearch", size: 15 }),
                    "Review ",
                    a.length,
                    " ",
                    a.length === 1 ? "file" : "files",
                  ],
                }),
            ],
          }),
          e.jsxs("table", {
            children: [
              e.jsx("caption", {
                className: "sr-only",
                children: "Compare points by criterion",
              }),
              e.jsx("thead", {
                children: e.jsxs("tr", {
                  children: [
                    e.jsx("th", { scope: "col", children: "Criterion" }),
                    e.jsx("th", {
                      scope: "col",
                      "data-active": !u,
                      children: "Files",
                    }),
                    e.jsx("th", {
                      scope: "col",
                      "data-active": u,
                      children: "Projected",
                    }),
                    e.jsx("th", { scope: "col", children: "Max" }),
                    e.jsx("th", { "aria-label": "Details" }),
                  ],
                }),
              }),
              e.jsx("tbody", {
                children: v.map((i, N) => {
                  const m = d.results[N];
                  return e.jsxs(
                    "tr",
                    {
                      "data-current": i.key === c,
                      children: [
                        e.jsxs("th", {
                          scope: "row",
                          children: [
                            e.jsx("button", {
                              type: "button",
                              "aria-expanded": i.key === c,
                              "aria-controls":
                                i.key === c ? "pt-evidence" : void 0,
                              ref: i.key === c ? w : void 0,
                              onClick: () => C(i.key === c ? "" : i.key),
                              children: i.title,
                            }),
                            m.formula &&
                              m.provisional &&
                              m.points !== null &&
                              e.jsx("small", { children: m.summary }),
                            u && i.projected > i.documented
                              ? e.jsxs("small", {
                                  children: [
                                    "+",
                                    i.projected - i.documented,
                                    " if eligible",
                                  ],
                                })
                              : !i.scored &&
                                !!m.trace?.length &&
                                e.jsx("small", { children: "Needs review" }),
                          ],
                        }),
                        e.jsx("td", {
                          "data-active": !u,
                          children: i.scored ? i.documented : "—",
                        }),
                        e.jsx("td", {
                          "data-active": u,
                          children: i.scored || i.projected ? i.projected : "—",
                        }),
                        e.jsx("td", { children: m.row.value.max }),
                        e.jsx("td", {
                          children: e.jsx(I, {
                            name: "chevron-right",
                            size: 15,
                          }),
                        }),
                      ],
                    },
                    i.key,
                  );
                }),
              }),
            ],
          }),
          e.jsxs("footer", {
            className: "pt-footer",
            children: [
              "A dash means no estimate yet. ",
              d.shortName,
              " determines final eligibility.",
              h &&
                e.jsx("button", {
                  type: "button",
                  onClick: h,
                  children: "Manage documents",
                }),
            ],
          }),
        ],
      }),
      typeof c == "number" &&
        y &&
        r &&
        e.jsx(H, {
          files: a,
          loadFile: r,
          index: c,
          select: C,
          close: f,
          criteria: v.flatMap((i, N) => {
            const m = d.results[N].trace?.filter((E) => E.fileIndex === c);
            return m?.length
              ? [
                  {
                    ...i,
                    used:
                      i.documented > 0 && m.some((E) => E.usage === "basis"),
                  },
                ]
              : [];
          }),
        }),
      x &&
        S &&
        e.jsx(
          Z,
          {
            row: x,
            factor: S,
            revision: s.catalog.guidance?.scoring?.revision,
            projected: u,
            choices: p,
            files: a,
            close: f,
            loadFile: r,
            documents: h,
          },
          JSON.stringify([c, b.digest, a.map((i) => [i.name, i.uploadedAt])]),
        ),
    ],
  });
}
function V() {
  const s = j.useRef(null);
  return (
    j.useEffect(() => {
      (s.current?.focus({ preventScroll: !0 }),
        matchMedia("(max-width: 900px)").matches &&
          s.current?.scrollIntoView({ block: "start" }));
    }, []),
    s
  );
}
function H({
  files: s,
  loadFile: l,
  index: a,
  select: p,
  close: h,
  criteria: r,
}) {
  const o = V();
  return e.jsxs("aside", {
    className: "pt-card pt-panel",
    id: "pt-evidence",
    tabIndex: -1,
    ref: o,
    "aria-label": "Uploaded files",
    onKeyDown: (n) => {
      n.key === "Escape" && h();
    },
    children: [
      e.jsxs("div", {
        className: "pt-pad",
        children: [
          e.jsxs("div", {
            className: "pt-horizontal",
            children: [
              e.jsx("h2", { children: "Uploaded files" }),
              e.jsx(O, {
                type: "button",
                icon: "x",
                label: "Close preview",
                size: "sm",
                onClick: h,
              }),
            ],
          }),
          e.jsxs("div", {
            "aria-live": "polite",
            children: [
              e.jsx("p", {
                className: "pt-result",
                children:
                  s[a].label || s[a].reading.issuer || "Uploaded record",
              }),
              r.length
                ? r.map((n) =>
                    e.jsxs(
                      "p",
                      {
                        className: "pt-horizontal",
                        children: [
                          e.jsx("span", { children: n.title }),
                          e.jsx(R, {
                            tone: n.used ? "positive" : "neutral",
                            children: n.used
                              ? "Counted"
                              : "No points from this file",
                          }),
                        ],
                      },
                      n.key,
                    ),
                  )
                : e.jsx("p", {
                    children:
                      "This file is in your records. It isn’t linked to a scoring criterion for this program.",
                  }),
            ],
          }),
        ],
      }),
      e.jsx(T, {
        files: s,
        loadFile: l,
        indexes: s.map((n, c) => c),
        select: p,
        fact: { fileIndex: a, usage: "review", label: "File", detail: "" },
      }),
    ],
  });
}
function Z({
  factor: s,
  row: l,
  revision: a,
  projected: p,
  choices: h,
  files: r,
  loadFile: o,
  close: n,
  documents: c,
}) {
  const C = V(),
    [u, P] = j.useState(0),
    [w, b] = j.useState(!1),
    d = (s.trace ?? [])
      .slice()
      .sort((t, k) => +(k.usage === "basis") - +(t.usage === "basis")),
    g = d.filter((t) => t.fileIndex !== void 0 && r[t.fileIndex]),
    v = g[u] ?? g[0],
    z = r[v?.fileIndex ?? -1],
    M = [...new Set(g.map((t) => t.fileIndex))],
    x = s.row.value,
    S = l.projected - l.documented,
    y = l.labels;
  function D(t) {
    P(g.indexOf(t));
  }
  const f = d.filter((t) => t.usage === "basis"),
    i = x.gpaScope === "allCollege",
    N = p && S ? l.projected : s.points,
    m =
      p && S
        ? "+" +
          S +
          " possible points from " +
          y.join(", ") +
          ". These selections still need evidence."
        : null,
    E = w || d.length <= 2 ? d : [v ?? d[0]];
  return e.jsxs("aside", {
    className: "pt-card pt-panel",
    id: "pt-evidence",
    tabIndex: -1,
    "aria-label": l.title + " evidence",
    ref: C,
    onKeyDown: (t) => {
      t.key === "Escape" && n();
    },
    children: [
      e.jsxs("div", {
        className: "pt-pad",
        children: [
          e.jsxs("div", {
            className: "pt-horizontal",
            children: [
              e.jsxs("div", {
                className: "pt-title",
                children: [
                  e.jsx("h2", { children: l.title }),
                  e.jsx(K, {
                    label: "How scoring works",
                    text: e.jsxs("div", {
                      className: "pt-rules",
                      children: [
                        s.formula &&
                          e.jsx("p", {
                            children: i
                              ? "Divide posted grade points by graded semester units across the included transcripts."
                              : "Multiply each grade value by its semester units. Divide the sum by all counted units.",
                          }),
                        [...new Set([x.proof, x.guidance])]
                          .filter((t) => t && t !== s.why)
                          .map((t) => e.jsx("p", { children: t }, t)),
                        x.bands.map((t, k) =>
                          e.jsxs(
                            "div",
                            {
                              className: "pt-horizontal",
                              "data-band": t.label === s.band,
                              children: [
                                e.jsx("span", { children: t.label }),
                                e.jsxs("strong", {
                                  children: [
                                    t.points,
                                    " ",
                                    t.points === 1 ? "pt" : "pts",
                                  ],
                                }),
                              ],
                            },
                            k,
                          ),
                        ),
                        e.jsxs("p", {
                          children: [
                            "Maximum ",
                            x.max,
                            " points.",
                            " ",
                            x.calculation === "add"
                              ? "Distinct items are added up to the limit."
                              : "Only one eligible band counts.",
                          ],
                        }),
                        a &&
                          e.jsxs("small", { children: ["Rule version ", a] }),
                      ],
                    }),
                  }),
                ],
              }),
              e.jsxs("div", {
                className: "pt-tools",
                children: [
                  e.jsx(R, {
                    tone: m ? "warning" : N ? "positive" : "neutral",
                    children:
                      N === null ? "Pending" : N + " / " + x.max + " pts",
                  }),
                  e.jsx(O, {
                    type: "button",
                    icon: "x",
                    label: "Close evidence",
                    size: "sm",
                    onClick: n,
                  }),
                ],
              }),
            ],
          }),
          m && e.jsx("p", { className: "pt-projection", children: m }),
          s.formula &&
            e.jsxs("p", {
              className: "pt-calculation",
              children: [
                s.provisional && "Provisional · ",
                f.length === 1 && !i
                  ? (f[0].calculation ?? f[0].detail)
                  : i
                    ? "Posted totals across " +
                      f.length +
                      (f.length === 1 ? " transcript" : " transcripts")
                    : f.length + " graded courses · Weighted by semester units",
              ],
            }),
          e.jsx("p", {
            className: "pt-result",
            children: s.formula ?? s.summary,
          }),
          s.band &&
            e.jsxs("p", {
              className: "pt-tier",
              children: [
                s.band,
                " ",
                x.unit === "hours" ? "hours" : s.formula ? "GPA" : "%",
                " →",
                " ",
                s.points,
                " pts",
              ],
            }),
          !s.formula && e.jsx("p", { children: s.why }),
          s.formula &&
            !s.band &&
            e.jsx("p", {
              children: "No single scoring range matches this GPA.",
            }),
          d.length > 0 &&
            e.jsx("div", {
              className: "pt-facts",
              children: E.map((t, k) => {
                const A = t.fileIndex !== void 0 && !!r[t.fileIndex];
                return e.jsxs(
                  "button",
                  {
                    type: "button",
                    disabled: !A,
                    "aria-pressed": t === v,
                    "data-usage": t.usage,
                    onClick: () => D(t),
                    children: [
                      e.jsxs("span", {
                        children: [
                          e.jsx("strong", { children: t.label }),
                          e.jsx("small", { children: t.detail }),
                        ],
                      }),
                      A &&
                        e.jsxs("span", {
                          className: "pt-page-link",
                          children: [
                            t.page ? "p. " + t.page : "Open PDF",
                            " ",
                            e.jsx(I, { name: "chevron-right", size: 13 }),
                          ],
                        }),
                    ],
                  },
                  k,
                );
              }),
            }),
          d.length > 2 &&
            e.jsx("button", {
              type: "button",
              className: "pt-show",
              onClick: () => b(!w),
              children: w ? "Show less" : "Show all " + d.length + " entries",
            }),
        ],
      }),
      !z || !v || !o
        ? e.jsx(_, {
            documents: c,
            children: z
              ? "Document previews require file access."
              : l.key === "points-location"
                ? "This criterion uses a residential ZIP code. The program must confirm the eligible area."
                : "No supporting PDF linked to this criterion.",
          })
        : e.jsx(T, {
            files: r,
            loadFile: o,
            fact: v,
            indexes: M,
            select: (t) => P(g.findIndex((k) => k.fileIndex === t)),
          }),
    ],
  });
}
function Q({ files: s, loadFile: l, documents: a }) {
  const [p, h] = j.useState(),
    r = s.flatMap((n, c) => (n.reading.record ? [c] : [])),
    o = p !== void 0 && r.includes(p) && l;
  return e.jsxs("div", {
    className: "pt-split",
    "data-open": !!o,
    children: [
      e.jsxs("section", {
        className: "pt-card pt-pad",
        children: [
          e.jsx("h2", { children: "Check overlapping reports" }),
          e.jsx("p", {
            className: "pt-small",
            children:
              "Estimates are paused. Compare the course grades, GPA totals and exam dates on these files. Replace or remove an outdated report in Documents.",
          }),
          l &&
            e.jsx("div", {
              className: "pt-facts",
              children: r.map((n) =>
                e.jsxs(
                  "button",
                  {
                    type: "button",
                    "aria-pressed": n === p,
                    onClick: () => h(n),
                    children: [
                      e.jsx("strong", { children: s[n].name }),
                      e.jsx(I, { name: "chevron-right", size: 15 }),
                    ],
                  },
                  n,
                ),
              ),
            }),
          a &&
            e.jsx(B, {
              type: "button",
              className: "mt-4",
              onClick: a,
              children: "Manage documents",
            }),
        ],
      }),
      o &&
        e.jsxs("aside", {
          className: "pt-panel pt-card",
          "aria-label": "Check original file",
          children: [
            e.jsxs("div", {
              className: "pt-horizontal pt-pad",
              children: [
                e.jsx("h2", { children: "Original file" }),
                e.jsx(O, {
                  type: "button",
                  icon: "x",
                  label: "Close preview",
                  onClick: () => h(void 0),
                }),
              ],
            }),
            e.jsx(T, {
              files: s,
              indexes: r,
              loadFile: l,
              select: h,
              fact: {
                fileIndex: p,
                usage: "review",
                label: "Conflict",
                detail: "Check original",
              },
            }),
          ],
        }),
    ],
  });
}
function T({ files: s, loadFile: l, fact: a, indexes: p, select: h }) {
  const r = a.fileIndex,
    o = s[r];
  return e.jsxs("div", {
    className: "pt-reader",
    children: [
      o.nameMatch === "different" &&
        e.jsx("p", {
          className: "pt-projection",
          role: "status",
          children:
            "The name on this file differs from your profile. The program needs to check it.",
        }),
      e.jsxs("div", {
        className: "pt-source",
        children: [
          e.jsx(I, { name: "FileTypePdfBulk", size: 19 }),
          e.jsx(L, {
            ariaLabel: "Evidence document",
            className: "pt-select",
            value: String(a.fileIndex),
            options: p.map((n, c) => ({
              label: c + 1 + " / " + p.length + " · " + s[n].name,
              value: String(n),
            })),
            onValueChange: (n) => h(Number(n)),
          }),
        ],
      }),
      e.jsx(j.Suspense, {
        fallback: e.jsx(GridPending, { label: "Preparing preview" }),
        children: e.jsx(
          q,
          {
            load: () => l(r),
            fact: a,
            region: o.reading.regions?.find(
              (n) => n.page === a.page && n.term === a.search,
            ),
            nameMatch: o.nameMatch,
            issuer: o.reading.issuer,
          },
          JSON.stringify([r, o.uploadedAt, o.name]),
        ),
      }),
    ],
  });
}
export { re as P, le as a };
