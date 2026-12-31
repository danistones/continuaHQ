import { SessionPending } from "../../auth/SessionPending";
import { r as x, j as s } from "./BrandMark.js";
import { C as us, R as ms } from "./Workspace.js";
import { a as F } from "./paginated_query_client.js";
import { h as Z, o as xs, g as z, p as js } from "./intake.js";
import {
  w as G,
  x as ps,
  u as Q,
  q as W,
  S as L,
  v as H,
  y as gs,
  z as _,
  B as fs,
  C as vs,
} from "./DocumentReading.js";
import { b as Ns } from "./useGuide.js";
import { p as Cs } from "./guideRoutes.js";
import { a as j, I as f, B as R, T as bs } from "./ui.js";
import { k as Ss } from "./SchoolPicker.js";
import { D as ys, S as q } from "./grading.js";
import { f as ks } from "./local.js";
import { C as b } from "./ChangeMarker.js";
import { E as As } from "./Editors.js";
import { u as B } from "./use_queries.js";
import { S as rs } from "./pool.js";
import { T as ws } from "./tabs.js";
import { T as Ps } from "./toast.js";

/* empty css            */

function $(e) {
  return xs([e])
    .filter((r) => !r.unavailable)
    .map(({ id: r, college: o, name: i }) => ({ id: r, college: o, name: i }));
}
function zs({ current: e, select: r }) {
  const [o, i] = x.useState(!1),
    [n, t] = x.useState(""),
    [h, d] = x.useState(""),
    [c, u] = x.useState(""),
    g = $(h),
    l = g.find((m) => m.id === c);
  function S(m) {
    (r(m), i(!1));
  }
  return s.jsxs(s.Fragment, {
    children: [
      s.jsx(j, {
        variant: "secondary",
        leading: s.jsx(f, { name: "BuildingBankBulk", size: 17 }),
        onClick: () => {
          (d(e?.id.split(":")[0] ?? ""), u(e?.id ?? ""), t(""), i(!0));
        },
        children: e ? "Change program" : "Select program",
      }),
      o &&
        s.jsxs(ys, {
          open: !0,
          onOpenChange: i,
          title: "Program fit",
          description: "Compare courses without changing your saved interests.",
          className: "sr-dialog",
          children: [
            s.jsxs("div", {
              className: "sr-college",
              children: [
                s.jsx("span", { children: "College" }),
                h
                  ? s.jsxs("div", {
                      className: "sr-split",
                      children: [
                        s.jsx("b", {
                          children: Z.find((m) => m.id === h)?.name,
                        }),
                        s.jsx(j, {
                          variant: "ghost",
                          size: "sm",
                          onClick: () => {
                            (d(""), u(""));
                          },
                          children: "Change",
                        }),
                      ],
                    })
                  : s.jsx(Ss, {
                      label: "Search colleges",
                      items: Z,
                      chosen: [],
                      query: n,
                      setQuery: t,
                      onSelect: (m) => {
                        d(m.id);
                        const y = $(m.id);
                        u(y.length === 1 ? y[0].id : "");
                      },
                    }),
              ],
            }),
            h &&
              s.jsxs("div", {
                className: "sr-pick sr-path",
                children: [
                  s.jsx("span", { children: "Program" }),
                  s.jsx(q, {
                    ariaLabel: "Program",
                    value: c,
                    options: [
                      ...(c ? [] : [{ label: "Choose a program", value: "" }]),
                      ...g.map((m) => ({ label: m.name, value: m.id })),
                    ],
                    onValueChange: u,
                  }),
                ],
              }),
            s.jsxs("div", {
              className: "sr-form-end",
              children: [
                e &&
                  s.jsx(j, {
                    size: "sm",
                    variant: "ghost",
                    onClick: () => S(),
                    children: "Clear program",
                  }),
                s.jsx(j, {
                  size: "sm",
                  variant: "ghost",
                  onClick: () => i(!1),
                  children: "Cancel",
                }),
                s.jsx(j, {
                  size: "sm",
                  disabled: !l,
                  onClick: () => S(l),
                  children: "Show fit",
                }),
              ],
            }),
          ],
        }),
    ],
  });
}
const ss = { ...G, status: "Status", note: "Note" };
function Ls() {
  const {
    results: e,
    status: r,
    loadMore: o,
  } = ks(F.records.history, {}, { initialNumItems: 15 });
  return s.jsxs("div", {
    className: "sr-files",
    children: [
      s.jsx("h3", {
        className: "sr-history-title",
        children: "Course history",
      }),
      r === "LoadingFirstPage"
        ? s.jsx("p", { role: "status", children: "Loading changes…" })
        : e.length
          ? null
          : s.jsx("p", {
              className: "sr-hint",
              children: "Course edits and restorations will appear here.",
            }),
      e.map(({ id: i, at: n, action: t, before: h, after: d, manualId: c }) => {
        const u = d.code ? d : h,
          g = [...new Set([...Object.keys(h), ...Object.keys(d)])].filter(
            (l) => l !== "collegeId" && (h[l] || "") !== (d[l] || ""),
          );
        return s.jsxs(
          "details",
          {
            className: "sr-file",
            children: [
              s.jsxs("summary", {
                children: [
                  s.jsx(f, { name: "chevron-down", size: 16 }),
                  s.jsxs("div", {
                    children: [
                      s.jsxs("b", {
                        children: [
                          u.code,
                          " ·",
                          " ",
                          ((t === "Corrected" || t === "Edited") &&
                            g.map((l) => ss[l] ?? l).join(", ")) ||
                            t,
                        ],
                      }),
                      s.jsxs("div", {
                        className: "sr-desc",
                        children: [u.campus, " · ", u.term],
                      }),
                    ],
                  }),
                  s.jsxs("span", {
                    className: "sr-desc",
                    children: [
                      c ? "Manual entry" : "Transcript correction",
                      " ·",
                      " ",
                      new Date(n).toLocaleString(),
                    ],
                  }),
                ],
              }),
              s.jsxs("div", {
                className: "sr-file-body",
                children: [
                  g.map((l) =>
                    s.jsxs(
                      "div",
                      {
                        className: "sr-delta",
                        children: [
                          s.jsx("span", { children: ss[l] ?? G[l] ?? l }),
                          s.jsx("del", { children: h[l] || "—" }),
                          s.jsx("span", {
                            "aria-label": "changed to",
                            children: "→",
                          }),
                          s.jsx("b", { children: d[l] || "—" }),
                        ],
                      },
                      l,
                    ),
                  ),
                  !g.length &&
                    s.jsx("p", {
                      className: "sr-desc",
                      children: "No fields changed.",
                    }),
                ],
              }),
            ],
          },
          i,
        );
      }),
      r === "CanLoadMore" &&
        s.jsx(j, {
          variant: "ghost",
          onClick: () => o(15),
          children: "Show older changes",
        }),
    ],
  });
}
const es = (e) => e.map((r) => ({ value: r, label: r }));
function V() {
  return s.jsx("p", {
    className: "setup-summary",
    role: "status",
    children: "Loading student record…",
  });
}
function be(e) {
  const r = B(F.records.mine, {});
  return r ? s.jsx(ts, { data: r, access: e }) : s.jsx(SessionPending, {});
}
function Se({ programId: e }) {
  const [r, o] = x.useState(),
    [i, n] = x.useState(""),
    t = B(F.records.roster, { programId: e }),
    h = B(F.records.shared, r ? { programId: e, shareId: r } : "skip");
  if (!t) return s.jsx(V, {});
  if (r && t.some((c) => c.shareId === r) && h !== null)
    return s.jsxs(s.Fragment, {
      children: [
        s.jsx(j, {
          className: "justify-self-start",
          variant: "ghost",
          leading: s.jsx(f, { name: "ChevronLeft", size: 16 }),
          onClick: () => o(void 0),
          children: "Shared records",
        }),
        h ? s.jsx(ts, { data: h }, r) : s.jsx(V, {}),
      ],
    });
  const d = t.filter((c) =>
    c.name.toLowerCase().includes(i.toLowerCase().trim()),
  );
  return s.jsxs("section", {
    className: "sr-panel sr-roster",
    children: [
      s.jsxs("div", {
        className: "sr-split",
        children: [
          s.jsx("h2", { children: "Shared student records" }),
          !!t.length &&
            s.jsx(rs, {
              shortcut: "",
              placeholder: "Find a student",
              "aria-label": "Find a student",
              value: i,
              onChange: (c) => n(c.target.value),
            }),
        ],
      }),
      !d.length &&
        s.jsx("p", {
          className: "sr-hint",
          children: t.length
            ? "No matching students."
            : "No student records are shared with this program yet.",
        }),
      d.map((c) =>
        s.jsxs(
          "div",
          {
            className: "sr-entry sr-split",
            children: [
              s.jsx("b", { children: c.name }),
              s.jsx(j, {
                variant: "secondary",
                size: "sm",
                onClick: () => o(c.shareId),
                children: "View record",
              }),
            ],
          },
          c.shareId,
        ),
      ),
    ],
  });
}
function Fs(e) {
  const { guide: r, error: o } = Ns(
    Cs,
    e.data.programs.find((i) => i.id === z)?.cohort,
  );
  return s.jsx(as, { ...e, guide: r, loading: !r && !o, failed: o });
}
function ts(e) {
  return e.access || e.data.programs.some((r) => r.id === z)
    ? s.jsx(Fs, { ...e })
    : s.jsx(as, { ...e });
}
function Ts(e) {
  switch (e) {
    case "Check sources":
    case "Grade pending":
      return "warning";
    case "No credit":
      return "negative";
    case "Planned":
    case "In progress":
      return "accent";
    case "Completed":
      return "positive";
    default:
      return "neutral";
  }
}
function M(e) {
  return e === 1 ? "1 course" : e + " courses";
}
function Es({ row: e, edit: r, mapped: o, syllabi: i }) {
  const { values: n, reading: t, plan: h, status: d, links: c } = e,
    u = t?.item,
    g =
      e.manualSources.some((l) => i.has(_(fs(l)))) ||
      e.sources.some((l) => {
        const S = vs(l);
        return S && i.has(_(S));
      });
  return s.jsxs("tr", {
    "data-state": d,
    children: [
      s.jsxs("td", {
        children: [
          s.jsxs("div", {
            className: "sr-code",
            children: [
              s.jsx("b", { children: n.code }),
              s.jsx(b, {
                item: u,
                fields: ["code", "campus", "term"],
                includeNote: !0,
              }),
              e.attempts &&
                s.jsxs("span", {
                  className: "sr-attempt",
                  children: [
                    "Attempt " +
                      e.attempts.index +
                      " of " +
                      e.attempts.terms.length,
                    s.jsx(L, {
                      label: "Other terms · " + n.code,
                      text: e.attempts.terms.join(`
`),
                    }),
                  ],
                }),
              g && s.jsx(R, { tone: "neutral", children: "Syllabus" }),
            ],
          }),
          s.jsx("span", {
            className: "sr-desc",
            children: n.title || "Title unavailable",
          }),
          s.jsx(b, { item: u, fields: ["title"] }),
          n.lab &&
            n.lab !== "Unknown" &&
            s.jsxs("div", {
              className: "sr-lab",
              children: [
                n.lab === "No lab" ? "No lab" : "Lab · " + n.lab,
                s.jsx(b, { item: u, fields: ["lab"] }),
              ],
            }),
        ],
      }),
      s.jsxs("td", {
        "data-label": "Units",
        children: [
          n.units && n.unitSystem
            ? s.jsxs(s.Fragment, {
                children: [
                  n.units,
                  " ",
                  s.jsx("span", {
                    className: "sr-desc",
                    children: n.unitSystem === "quarter" ? "qtr" : "sem",
                  }),
                ],
              })
            : "—",
          s.jsx(b, {
            item: n.units && n.unitSystem ? u : void 0,
            fields: ["units", "unitSystem"],
          }),
        ],
      }),
      s.jsxs("td", {
        "data-label": "Grade",
        children: [
          s.jsx("b", { children: n.grade === "IP" ? "—" : n.grade || "—" }),
          s.jsx(b, {
            item: e.conflicts.includes("grade") ? void 0 : u,
            fields: ["grade"],
          }),
        ],
      }),
      s.jsx("td", {
        "data-label": "Status",
        children: s.jsx(R, { tone: Ts(d), children: d }),
      }),
      s.jsx("td", {
        "data-label": "Program",
        children: c.length
          ? c.map((l) =>
              s.jsxs(
                "div",
                {
                  children: [
                    s.jsxs("div", {
                      className: "sr-code",
                      children: [
                        s.jsx(R, {
                          tone: l.caution
                            ? "warning"
                            : l.kind === "Supplemental"
                              ? "accent"
                              : "positive",
                          children: l.kind,
                        }),
                        s.jsx(L, {
                          label: l.title + " match details",
                          text: l.detail,
                        }),
                      ],
                    }),
                    s.jsx("span", { className: "sr-desc", children: l.title }),
                    l.caution &&
                      s.jsxs("span", {
                        className: "sr-caution",
                        children: [" · ", l.caution],
                      }),
                  ],
                },
                l.kind + l.title,
              ),
            )
          : s.jsx("span", {
              className: "sr-desc",
              children:
                e.conflicts.length && o ? "Pending" : o ? "No match" : "N/A",
            }),
      }),
      s.jsx("td", {
        "data-label": "Source",
        children: s.jsx("div", {
          className: "sr-code",
          children: t
            ? s.jsxs(s.Fragment, {
                children: [
                  e.sources.length > 1
                    ? e.sources.length + " sources"
                    : t.doc.target.kind === "school"
                      ? "Transcript"
                      : "Document",
                  s.jsx(L, {
                    label: "Source for " + n.code,
                    text: [
                      ...e.sources.map(H),
                      ...e.manualSources.map(
                        (l) => "Matched manual entry · " + l.course.code,
                      ),
                    ].join(`
`),
                  }),
                  s.jsx(b, { item: u, fields: ["page"] }),
                ],
              })
            : s.jsx(s.Fragment, {
                children: s.jsxs("div", {
                  className: "sr-manual",
                  children: [
                    s.jsxs("b", {
                      children: [
                        s.jsx(f, { name: "Pencil", size: 15 }),
                        "Manual",
                      ],
                    }),
                    s.jsx("span", {
                      className: "sr-desc",
                      children: "No transcript yet",
                    }),
                  ],
                }),
              }),
        }),
      }),
      r &&
        s.jsx("td", {
          children: e.conflicts.length
            ? s.jsx("span", {
                className: "sr-desc",
                children: "See sources above",
              })
            : s.jsx(j, {
                variant: "ghost",
                size: "sm",
                "aria-label":
                  (t ? "Correct " : "Edit ") + n.code + " · " + e.term,
                onClick: () =>
                  r(
                    t
                      ? { kind: "correction", row: t }
                      : { kind: "plan", plan: h },
                  ),
                children: t ? "Correct" : "Edit",
              }),
        }),
    ],
  });
}
function Is({ rows: e, edit: r }) {
  const o = e
    .filter((n) => n.sources.length + n.manualSources.length > 1)
    .sort((n, t) => t.conflicts.length - n.conflicts.length);
  if (!o.length) return null;
  const i = o.some((n) => n.conflicts.length);
  return s.jsxs(
    "details",
    {
      className: "sr-overlaps",
      open: i,
      children: [
        s.jsxs("summary", {
          children: [
            s.jsx(f, { name: "chevron-down", size: 16 }),
            i ? "Check conflicting sources" : "Matching sources",
            " ·",
            " ",
            M(o.length),
          ],
        }),
        s.jsx("p", {
          className: "sr-hint",
          children:
            "Each course counts once per college and term. Uploaded records take priority over manual entries.",
        }),
        o.map((n) =>
          s.jsxs(
            "div",
            {
              className: "sr-entry",
              children: [
                s.jsxs("b", {
                  children: [n.values.code, " · ", n.school, " · ", n.term],
                }),
                n.conflicts.length > 0 &&
                  s.jsxs("p", {
                    className: "sr-caution",
                    children: [
                      "Check",
                      " ",
                      n.conflicts.map((t) => G[t].toLowerCase()).join(", "),
                    ],
                  }),
                n.sources.map((t) => {
                  const { doc: h, item: d } = t,
                    c = d.values;
                  return s.jsxs(
                    "div",
                    {
                      className: "sr-split",
                      children: [
                        s.jsxs("div", {
                          children: [
                            s.jsxs("span", {
                              children: [
                                W(h),
                                " · ",
                                c.code,
                                " ",
                                c.title,
                                " · Page ",
                                c.page,
                                " ·",
                                " ",
                                c.units,
                                " ",
                                c.unitSystem,
                                " units · ",
                                c.grade || "No grade",
                                c.lab && c.lab !== "Unknown" && " · " + c.lab,
                              ],
                            }),
                            s.jsx(b, { item: d }),
                            s.jsx(L, { label: "File details", text: H(t) }),
                          ],
                        }),
                        s.jsx(ns, { edit: r, row: t }),
                      ],
                    },
                    Q(h) + d.key,
                  );
                }),
                n.manualSources.map((t) =>
                  s.jsxs(
                    "div",
                    {
                      className: "sr-split",
                      children: [
                        s.jsxs("div", {
                          children: [
                            "Manual · ",
                            t.course.code,
                            " ",
                            t.course.title,
                            " ·",
                            " ",
                            t.course.units,
                            " ",
                            t.course.unitSystem,
                            " units ·",
                            " ",
                            t.course.grade || t.course.status,
                            t.course.lab &&
                              t.course.lab !== "Unknown" &&
                              " · " + t.course.lab,
                          ],
                        }),
                        r &&
                          s.jsx(j, {
                            size: "sm",
                            variant: "ghost",
                            onClick: () => r({ kind: "plan", plan: t }),
                            children: "Edit",
                          }),
                      ],
                    },
                    t.id,
                  ),
                ),
              ],
            },
            n.id,
          ),
        ),
      ],
    },
    String(i),
  );
}
function Rs({ rows: e, edit: r, mapped: o, fitFirst: i, syllabi: n }) {
  return gs(e, i).map(({ school: t, terms: h }) =>
    s.jsxs(
      "details",
      {
        open: !0,
        className: "sr-school",
        children: [
          s.jsxs("summary", {
            children: [
              s.jsx(f, { name: "chevron-down", size: 18 }),
              s.jsx("span", { children: t }),
              s.jsx("small", {
                children: M(h.reduce((d, c) => d + c.classes.length, 0)),
              }),
            ],
          }),
          h.map(({ term: d, classes: c }) =>
            s.jsxs(
              "details",
              {
                open: !0,
                className: "sr-term",
                children: [
                  s.jsxs("summary", {
                    children: [
                      s.jsx(f, { name: "chevron-down", size: 16 }),
                      d,
                      s.jsx("small", { children: c.length }),
                    ],
                  }),
                  s.jsxs("table", {
                    className: "sr-table",
                    "aria-label": t + " · " + d,
                    children: [
                      s.jsx("thead", {
                        children: s.jsxs("tr", {
                          children: [
                            s.jsx("th", { children: "Course" }),
                            s.jsx("th", { children: "Units" }),
                            s.jsx("th", { children: "Grade" }),
                            s.jsx("th", { children: "Status" }),
                            s.jsx("th", { children: "Program fit" }),
                            s.jsx("th", { children: "Source" }),
                            r &&
                              s.jsx("th", {
                                children: s.jsx("span", {
                                  className: "sr-only",
                                  children: "Actions",
                                }),
                              }),
                          ],
                        }),
                      }),
                      s.jsx("tbody", {
                        children: c.map((u) =>
                          s.jsx(
                            Es,
                            { row: u, edit: r, mapped: o, syllabi: n },
                            u.id,
                          ),
                        ),
                      }),
                    ],
                  }),
                ],
              },
              d,
            ),
          ),
        ],
      },
      t,
    ),
  );
}
function ns({ edit: e, row: r }) {
  return e
    ? s.jsx(j, {
        size: "sm",
        variant: "ghost",
        onClick: () => e({ kind: "correction", row: r }),
        children: "Correct",
      })
    : null;
}
function Bs({ changes: e, edit: r }) {
  return s.jsxs("div", {
    className: "sr-files",
    children: [
      e.length
        ? s.jsx("p", {
            className: "sr-hint",
            children:
              "Student edits are shown alongside the original values. Estimates use the original documents.",
          })
        : s.jsx("p", {
            className: "sr-empty",
            children: "No corrections to uploaded records.",
          }),
      e.map(({ doc: o, item: i }) =>
        s.jsxs(
          "div",
          {
            className: "sr-change",
            children: [
              s.jsxs("div", {
                className: "sr-split",
                children: [
                  s.jsxs("div", {
                    className: "sr-code",
                    children: [
                      s.jsx("b", { children: i.values.code || i.label }),
                      s.jsx(b, { item: i }),
                      s.jsx(L, {
                        label: "Original document",
                        text: H({ doc: o, item: i }),
                      }),
                    ],
                  }),
                  s.jsx(ns, { edit: r, row: { doc: o, item: i } }),
                ],
              }),
              s.jsxs("div", {
                className: "sr-desc",
                children: [
                  W(o),
                  " · ",
                  new Date(i.change.at).toLocaleDateString(),
                ],
              }),
              Object.keys(i.change.values).map((n) =>
                s.jsxs(
                  "div",
                  {
                    className: "sr-delta",
                    children: [
                      s.jsx("span", { children: G[n] }),
                      s.jsx("del", { children: i.original[n] || "Blank" }),
                      s.jsx("span", {
                        "aria-label": "changed to",
                        children: "→",
                      }),
                      s.jsx("b", { children: i.values[n] || "Blank" }),
                    ],
                  },
                  n,
                ),
              ),
              i.change.note && s.jsx("p", { children: i.change.note }),
            ],
          },
          Q(o) + i.key,
        ),
      ),
    ],
  });
}
function Ms({ open: e }) {
  const o = B(F.records.sharing, {})?.some((i) => i.needsNotice);
  return s.jsx(j, {
    variant: o ? "secondary" : "ghost",
    size: "sm",
    leading: s.jsx(f, { name: "LockBulk", size: 16 }),
    onClick: e,
    children: o ? "Review updated file access" : "Record access",
  });
}
function as({ data: e, access: r, guide: o, loading: i, failed: n }) {
  const [t, h] = x.useState(),
    [d, c] = x.useState(!1);
  x.useEffect(() => {
    if (!d) return;
    const a = window.setTimeout(() => c(!1), 3e3);
    return () => window.clearTimeout(a);
  }, [d]);
  const [u, g] = x.useState("courses"),
    [l, S] = x.useState(""),
    [m, y] = x.useState("All statuses"),
    [k, K] = x.useState("All courses"),
    [is, ls] = x.useState(r?.initialFile ?? ""),
    [J, cs] = x.useState(),
    [P, X] = x.useState(!1),
    N = r ? (e.programs.find((a) => a.id === J?.id) ?? J) : e.programs[0],
    os = new Set(e.syllabi.map((a) => a.anchor)),
    v = N?.id === z ? o : void 0,
    { rows: C } = x.useMemo(() => ps(e, v), [e, v]),
    T = e.documents
      .flatMap((a) =>
        a.items.flatMap((p) => (p.change ? [{ doc: a, item: p }] : [])),
      )
      .sort((a, p) => p.item.change.at - a.item.change.at),
    E = e.documents
      .filter((a) => a.uploadedAt !== null)
      .flatMap((a) => a.items.filter((p) => p.key.startsWith("exam-"))),
    D = E.length === 1 ? E[0] : void 0,
    I = C.filter((a) => a.status === "Grade pending").length,
    Y = (a) => C.filter((p) => p.status === a).length,
    ds = C.filter((a) => a.links.length).length,
    U = r ? h : void 0,
    A = e.documents.find((a) => Q(a) === is),
    w = C.filter(
      (a) =>
        (!A || a.sources.some((p) => p.doc === A)) &&
        (m === "All statuses" || a.status === m) &&
        (k === "All courses" ||
          !v ||
          a.links.some((p) => k === "Program courses" || p.kind === k)) &&
        [
          a.school,
          a.term,
          a.values.code,
          a.values.title,
          ...a.links.map((p) => p.title),
        ]
          .join(" ")
          .toLowerCase()
          .includes(l.toLowerCase().trim()),
    );
  function O() {
    (S(""), ls(""), K("All courses"), y("All statuses"));
  }
  const hs = s.jsxs(s.Fragment, {
    children: [
      N &&
        s.jsxs("div", {
          className: "sr-fit sr-split",
          children: [
            s.jsxs("span", {
              children: [s.jsx("b", { children: N.college }), " · ", js(N)],
            }),
            v &&
              s.jsx(j, {
                size: "sm",
                variant: P ? "secondary" : "ghost",
                "aria-pressed": P,
                leading: s.jsx(f, { name: "ArrowUpDownBulk", size: 16 }),
                onClick: () => X(!P),
                children: P ? "Program fit first" : "Sort by program fit",
              }),
          ],
        }),
      s.jsxs("div", {
        className: "sr-toolbar",
        children: [
          s.jsx(rs, {
            "aria-label": "Search coursework",
            shortcut: "",
            placeholder: "Course, college or term",
            value: l,
            onChange: (a) => S(a.target.value),
          }),
          s.jsx(q, {
            ariaLabel: "Program relevance",
            disabled: !v,
            value: v ? k : "All courses",
            options: es([
              "All courses",
              "Program courses",
              "Prerequisite",
              "Supplemental",
            ]),
            onValueChange: K,
          }),
          s.jsx(q, {
            ariaLabel: "Course status",
            value: m,
            options: es([
              "All statuses",
              "Check sources",
              "Grade pending",
              "In progress",
              "Planned",
              "Completed",
              "No credit",
              "Withdrawn",
              "Audit",
            ]),
            onValueChange: y,
          }),
          s.jsx("span", {
            className: "sr-desc",
            role: "status",
            children:
              w.length === C.length
                ? M(C.length)
                : w.length + " of " + M(C.length),
          }),
          (A || l || m !== "All statuses" || k !== "All courses") &&
            s.jsx(j, {
              size: "sm",
              variant: "ghost",
              onClick: O,
              children: "Clear filters",
            }),
        ],
      }),
      T.some(({ item: a }) => a.key.startsWith("course-")) &&
        s.jsxs("div", {
          className: "sr-legend",
          children: [
            s.jsx(f, { name: "Edit", size: 15 }),
            " Student edit · Hover or tap for the original value",
          ],
        }),
      A &&
        s.jsxs("div", {
          className: "sr-notice",
          children: ["Courses from ", W(A)],
        }),
      s.jsx(Is, { rows: w, edit: U }),
      I > 0 &&
        m !== "Grade pending" &&
        !A &&
        !l &&
        m === "All statuses" &&
        k === "All courses" &&
        s.jsxs("div", {
          className: "sr-notice",
          children: [
            s.jsxs("span", {
              children: [
                s.jsx("b", {
                  children: I === 1 ? "1 grade pending" : I + " grades pending",
                }),
                " ",
                "· Check the original transcript for updates.",
              ],
            }),
            s.jsx(j, {
              variant: "ghost",
              size: "sm",
              onClick: () => y("Grade pending"),
              children: "Show courses",
            }),
          ],
        }),
      w.length
        ? s.jsx(Rs, {
            rows: w,
            edit: U,
            mapped: !!v,
            fitFirst: P && !!v,
            syllabi: os,
          })
        : s.jsx("div", {
            className: "sr-empty",
            children: C.length
              ? "No courses match these filters."
              : r
                ? "No courses yet. Add a course here or upload a transcript in your profile."
                : "No courses available.",
          }),
    ],
  });
  return s.jsxs("div", {
    className: "student-record",
    children: [
      r &&
        s.jsxs("div", {
          className: "sr-split",
          children: [
            s.jsx(j, {
              variant: "secondary",
              leading: s.jsx(f, { name: "ChevronLeft", size: 16 }),
              onClick: r.home,
              children: e.setupPending ? "Continue setup" : "Student profile",
            }),
            !e.setupPending && s.jsx(Ms, { open: () => h({ kind: "share" }) }),
          ],
        }),
      s.jsxs("div", {
        className: "sr-heading sr-split",
        children: [
          s.jsx("div", {
            children: r
              ? s.jsx("h1", { children: "Student record" })
              : s.jsx("h2", { children: "Student record" }),
          }),
          r
            ? s.jsxs("div", {
                className: "sr-buttons",
                children: [
                  s.jsx(zs, {
                    current: N,
                    select: (a) => {
                      (cs(a), X(!1), O(), g("courses"));
                    },
                  }),
                  s.jsx(j, {
                    leading: s.jsx(f, { name: "plus", size: 16 }),
                    onClick: () => h({ kind: "plan" }),
                    children: "Add course",
                  }),
                ],
              })
            : s.jsx(R, { tone: "neutral", children: "Read only" }),
        ],
      }),
      s.jsxs("section", {
        className: "sr-insights sr-panel",
        "aria-label": "Record overview",
        children: [
          s.jsxs("div", {
            className: "sr-program",
            children: [
              s.jsx(bs, { icon: "UserCheckBulk" }),
              s.jsxs("div", {
                children: [
                  s.jsx("small", { children: "Legal name" }),
                  s.jsx("div", {
                    children: s.jsx("b", {
                      children: e.studentName || "Name pending",
                    }),
                  }),
                  s.jsx(us, { value: e.continuaId }),
                  s.jsx(ms, { receipts: e.receipts, showProgram: !0 }),
                ],
              }),
            ],
          }),
          s.jsx("div", {
            className: "sr-metrics",
            children: [
              ["Courses", C.length],
              ["Program related", v ? ds : "N/A"],
              ["In progress", Y("In progress")],
              ["Planned", Y("Planned")],
              ["Grade pending", I],
              [
                E.length > 1 ? "TEAS attempts" : "TEAS score",
                D ? D.values.score + "%" : E.length || "—",
              ],
            ].map(([a, p]) =>
              s.jsxs(
                "div",
                {
                  children: [
                    s.jsx("small", { children: a }),
                    s.jsx("b", { children: p }),
                    a === "TEAS score" && s.jsx(b, { item: D }),
                  ],
                },
                a,
              ),
            ),
          }),
        ],
      }),
      N &&
        !v &&
        s.jsx("p", {
          className: "sr-hint",
          role: "status",
          children:
            N?.id === z && i
              ? "Checking program matches…"
              : N?.id === z && n
                ? "Couldn’t load program rules. Refresh to try again."
                : "Course matching is unavailable for this pathway.",
        }),
      s.jsx("section", {
        className: "sr-panel sr-main",
        children: s.jsx(ws, {
          ariaLabel: "Student record sections",
          value: u,
          onValueChange: g,
          items: [
            { value: "courses", label: "Coursework", content: hs },
            {
              value: "corrections",
              label: "Corrections" + (T.length ? " (" + T.length + ")" : ""),
              content: s.jsxs(s.Fragment, {
                children: [
                  s.jsx(Bs, { changes: T, edit: U }),
                  r && s.jsx(Ls, {}),
                ],
              }),
            },
          ],
        }),
      }),
      u === "courses" &&
        s.jsx("small", {
          className: "sr-hint",
          children:
            N || !r
              ? "Student entries and corrections don’t change documented points."
              : "Select a college and program to see how your courses fit.",
        }),
      d &&
        !t &&
        s.jsx("div", {
          className: "sr-saved",
          role: "status",
          children: s.jsx(Ps, { message: "Student record updated" }),
        }),
      t &&
        r &&
        s.jsx(As, {
          action: t,
          close: (a) => {
            (a &&
              ((t.kind === "plan" || (u === "courses" && !w.length)) &&
                (O(), g("courses")),
              c(!0)),
              h(void 0));
          },
        }),
    ],
  });
}
export { Se as StaffRecords, be as default };
