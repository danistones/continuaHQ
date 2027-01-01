import { GridPending } from "../../auth/SessionPending";
import { j as e, r as k } from "./BrandMark.js";
import { D as ee, v as se, s as ne } from "./pool.js";
import { a as T } from "./paginated_query_client.js";
import { a as ue, s as me, r as xe } from "./intake.js";
import { a as y, I as D, B as Y, f as O, P as je } from "./ui.js";
import { e as ge } from "./local.js";
import { C as te, D as _, S as fe, I as V } from "./grading.js";
import { a as t, C as ve } from "./errors.js";
import { u as H, d as W, e as ie } from "./use_queries.js";
import { T as ye } from "./tooltip.js";

/* empty css            */

function be(i, s, p, a) {
  const m = ue(i.draft, i.programRules),
    o = me(i.draft.schools),
    r = o.filter((u) => !m.some((n) => n.id.startsWith(u.id + ":"))),
    x = m.map((u) => {
      const n =
          i.draft.cohorts?.find((d) => d.program === u.id)?.name ?? u.cohort,
        c = (s?.terms ?? []).filter((d) => d.pathway === u.id),
        b = s?.submitted.filter((d) => d.pathway === u.id) ?? [],
        S = c.find((d) => d.cohortId === p[u.id]),
        P =
          S ??
          c.find((d) => d.name === n) ??
          c.find((d) => d.step !== null && d.period !== "Closed") ??
          c.find((d) => d.period === "Open") ??
          c.find((d) => d.period === "Upcoming") ??
          c.at(-1),
        R = !!n && !!P && !S && !c.some((d) => d.name === n);
      return {
        plan: u,
        target: n,
        terms: c,
        term: R ? void 0 : P,
        sent: b,
        needsChoice: R,
      };
    }),
    l = x.filter((u) => u.term?.period === "Open"),
    f = l.filter((u) => !u.term?.taskCount),
    v = x
      .flatMap((u) => (u.term?.period === "Upcoming" ? [u.term.opens] : []))
      .sort(),
    N = x
      .flatMap((u) => (u.term?.period === "Closed" ? [u.term.closes] : []))
      .sort()
      .at(-1);
  function w() {
    return s
      ? f.length
        ? ""
        : l.length
          ? "Complete your tasks in Documents before applying."
          : o.length
            ? m.length
              ? v.length
                ? "Applications open " +
                  a(v[0]) +
                  ". You can prepare a draft now."
                : x.some((u) => u.needsChoice)
                  ? "Choose another cohort to start an application."
                  : x.every(
                        (u) =>
                          u.sent.length &&
                          !u.terms.length &&
                          (!u.target ||
                            u.sent.some((n) => n.cohort === u.target)),
                      )
                    ? "You’ve already applied to your selected programs."
                    : N
                      ? "The application window closed " + a(N) + "."
                      : "Your programs haven’t published an application window in Continua yet."
              : "Choose a pathway for your college first."
            : "Add a college and choose a program first."
      : "Checking application dates…";
  }
  return { schools: o, unassigned: r, programs: x, ready: f, reason: w() };
}
function ke({ open: i }) {
  return e.jsx(ee, {
    trigger: e.jsx(y, {
      type: "button",
      variant: "secondary",
      leading: e.jsx(D, { name: "BookBulk", size: 17 }),
      trailing: e.jsx(D, { name: "chevron-down", size: 16 }),
      children: "Student tools",
    }),
    items: [
      {
        label: "Track points",
        icon: "FileSearch",
        onSelect: () => i("points"),
      },
      {
        label: "Student record",
        icon: "BookBulk",
        onSelect: () => i("record"),
      },
    ],
  });
}
function re({ packet: i }) {
  const { conditions: s, metrics: p } = i,
    a = s.filter((r) => !r.course),
    m = s
      .filter((r) => r.course)
      .sort((r, x) => +(x.state === "blocked") - +(r.state === "blocked")),
    o = a.some((r) => r.state === "blocked");
  return e.jsxs(e.Fragment, {
    children: [
      !!p?.length &&
        e.jsx("section", {
          className: "apply-metrics",
          "aria-label": "Estimated points by criterion",
          children: p.map((r, x) =>
            e.jsxs(
              "div",
              {
                children: [
                  e.jsx("span", { children: r.title }),
                  e.jsxs("div", {
                    children: [
                      e.jsx("b", { children: r.value }),
                      r.points !== null &&
                        e.jsxs("span", {
                          children: [r.points, " / ", r.maximum, " pts"],
                        }),
                    ],
                  }),
                  r.provisional && e.jsx("small", { children: "Provisional" }),
                ],
              },
              x,
            ),
          ),
        }),
      a.length > 0 &&
        e.jsxs("details", {
          open: o || !p?.length,
          className: "apply-limits",
          children: [
            e.jsx("summary", {
              children: o
                ? "Check GPA or test requirements"
                : p?.length
                  ? "GPA and test minimums"
                  : "Eligibility requirements",
            }),
            a.map((r, x) =>
              e.jsxs(
                "div",
                {
                  className: "apply-line",
                  children: [
                    e.jsx("span", { children: r.title }),
                    e.jsxs("span", {
                      className:
                        r.state === "blocked" ? "text-fu-negative-text" : "",
                      children: [
                        r.detail,
                        r.state === "blocked"
                          ? " · Action needed"
                          : r.state === "review" && !p
                            ? " · Pending"
                            : "",
                      ],
                    }),
                  ],
                },
                x,
              ),
            ),
          ],
        }),
      !!m.length &&
        e.jsxs("section", {
          className: "apply-courses",
          "aria-label": "Prerequisite matches",
          children: [
            e.jsx("b", { children: "Prerequisites" }),
            m.map((r, x) => {
              const l = r.course,
                f = r.state === "blocked";
              return e.jsxs(
                "details",
                {
                  children: [
                    e.jsxs("summary", {
                      children: [
                        e.jsxs("div", {
                          children: [
                            e.jsx("b", { children: r.title }),
                            e.jsx("span", { children: l.source || l.note }),
                            f &&
                              l.source &&
                              e.jsx("small", { children: l.note }),
                          ],
                        }),
                        e.jsx(Y, {
                          tone: f
                            ? "negative"
                            : l.matched
                              ? "positive"
                              : "warning",
                          children: f
                            ? "Action needed"
                            : l.matched
                              ? "Matched"
                              : "Check course",
                        }),
                        e.jsx(D, { name: "chevron-right", size: 16 }),
                      ],
                    }),
                    e.jsx("p", { children: l.rule }),
                    l.source && !f && e.jsx("p", { children: l.note }),
                  ],
                },
                r.title + x,
              );
            }),
            m.some((r) => r.course?.matched && r.state === "review") &&
              e.jsx("p", {
                children:
                  "Course matches are provisional. The college confirms transfer credit and labs.",
              }),
          ],
        }),
    ],
  });
}
function X(i, s) {
  return (
    (i.readiness.requiredIssues ?? i.readiness.documentIssues).length > 0 ||
    s.some((p) => !i.options.some((a) => a.valid && a.key === p))
  );
}
function Ce({ data: i, extras: s, select: p, run: a, busy: m }) {
  const { options: o, uploads: r = [] } = i,
    [x, l] = k.useState(null);
  k.useEffect(() => {
    if (!x) return;
    const n = x.target,
      c = o.find(
        (b) =>
          b.key !== x.key &&
          b.target.fileKey === n.fileKey &&
          n.kind === "supplemental" &&
          b.target.kind === "supplemental" &&
          n.label === b.target.label,
      );
    c &&
      (l(null),
      s.includes(x.key) &&
        p([...new Set(s.map((b) => (b === x.key ? c.key : b)))]));
  }, [x, o, s, p]);
  const f = s.filter((n) => ![...o, ...r].some((c) => c.key === n)),
    v = o.filter((n) => n.required && n.valid),
    N = [...r, ...o].filter((n) => !n.required),
    w = (n) => p(s.filter((c) => c !== n));
  function u(n) {
    return e.jsxs(
      "fieldset",
      {
        disabled: m,
        className: "apply-upload min-w-0",
        children: [
          "uploadedAt" in n &&
            e.jsx("p", {
              children:
                "This file needs replacing. Uploading a new PDF also updates your profile.",
            }),
          e.jsx(ge, {
            uploadOnly: !0,
            row: { target: n.target, file: null },
            replaceAt: "uploadedAt" in n ? n.uploadedAt : void 0,
            requirement: "requirement" in n ? n.requirement : void 0,
            run: a,
            added: () => {
              n.required || l(n);
            },
          }),
        ],
      },
      n.key,
    );
  }
  return e.jsxs(e.Fragment, {
    children: [
      f.map((n) =>
        e.jsxs(
          "div",
          {
            className: "apply-line apply-issues",
            children: [
              e.jsx("div", {
                children:
                  "A selected PDF changed or was removed. Clear this selection and choose the file again.",
              }),
              e.jsx(y, {
                type: "button",
                size: "sm",
                disabled: m,
                variant: "secondary",
                onClick: () => w(n),
                children: "Clear selection",
              }),
            ],
          },
          n,
        ),
      ),
      r.filter((n) => n.required).map(u),
      o.filter((n) => n.required && !n.valid).map(u),
      !!N.length &&
        e.jsxs("section", {
          children: [
            e.jsx("b", { children: "Optional documents" }),
            N.map((n) => {
              const c = s.includes(n.key),
                b = "valid" in n && n.valid,
                S =
                  "title" in n
                    ? n.title
                    : n.target.kind === "supplemental"
                      ? n.target.label
                      : "Supporting document";
              return e.jsxs(
                "div",
                {
                  className: "apply-extra",
                  role: "group",
                  "aria-label": S,
                  children: [
                    e.jsxs("div", {
                      className: "apply-line",
                      children: [
                        e.jsxs("div", {
                          children: [
                            e.jsx("b", { children: S }),
                            e.jsx("div", {
                              children: b
                                ? (c ? "Using saved PDF" : "Saved PDF") +
                                  " · " +
                                  O(n.uploadedAt)
                                : c
                                  ? "Upload a PDF to continue"
                                  : "No PDF attached",
                            }),
                          ],
                        }),
                        e.jsx(te, {
                          label: "Include",
                          checked: c,
                          disabled: m,
                          onCheckedChange: (P) =>
                            P ? p([...s, n.key]) : w(n.key),
                        }),
                      ],
                    }),
                    c && (b ? e.jsx("p", { children: n.name }) : u(n)),
                  ],
                },
                n.key,
              );
            }),
          ],
        }),
      !!v.length &&
        e.jsxs("section", {
          children: [
            e.jsxs("div", {
              className: "apply-line",
              children: [
                e.jsx("b", { children: "Included automatically" }),
                e.jsxs(Y, {
                  tone: "positive",
                  children: [v.length, " ", v.length === 1 ? "PDF" : "PDFs"],
                }),
              ],
            }),
            v.map((n) =>
              e.jsxs(
                "details",
                {
                  className: "apply-document",
                  children: [
                    e.jsx("summary", { children: n.title }),
                    e.jsxs("p", { children: [n.name, " · ", O(n.uploadedAt)] }),
                  ],
                },
                n.key,
              ),
            ),
          ],
        }),
      !!i.packet.questions.length &&
        e.jsxs("details", {
          children: [
            e.jsxs("summary", {
              children: ["Selected criteria (", i.packet.questions.length, ")"],
            }),
            e.jsx("ul", {
              children: i.packet.questions.map((n, c) =>
                e.jsx("li", { children: n }, c),
              ),
            }),
          ],
        }),
      e.jsx("p", {
        children:
          "New uploads are saved to your profile. Only the files you include are sent when you submit.",
      }),
    ],
  });
}
function we({
  data: i,
  step: s,
  go: p,
  busy: a,
  blocked: m,
  showPoints: o,
  togglePoints: r,
  changedFiles: x,
}) {
  const { packet: l, readiness: f } = i,
    { score: v, conditions: N } = l,
    w = f.courseIndexes.map((c) => N[c]),
    u = w.filter((c) => c.course?.matched ?? c.state === "matched").length,
    n = (w.length ? w : N).some((c) => c.state === "blocked");
  return e.jsxs(e.Fragment, {
    children: [
      e.jsxs("section", {
        "aria-label": "Application readiness",
        className: "apply-overview",
        children: [
          e.jsxs(y, {
            type: "button",
            variant: "ghost",
            className: "apply-score",
            disabled: !v || !i.breakdown.length || a,
            "aria-expanded": o,
            onClick: r,
            title: "Point breakdown",
            children: [
              e.jsx("span", {
                children: x ? "Saved estimate" : "Estimated points",
              }),
              e.jsxs("span", {
                children: [
                  v
                    ? e.jsxs(e.Fragment, {
                        children: [
                          e.jsx("strong", { children: v.documented }),
                          " / ",
                          v.maximum,
                        ],
                      })
                    : i.scoring
                      ? "Pending"
                      : "N/A",
                  v && e.jsx(D, { name: "chevron-right", size: 14 }),
                ],
              }),
            ],
          }),
          e.jsxs("div", {
            className: "apply-checks",
            children: [
              e.jsxs(y, {
                type: "button",
                variant: "ghost",
                disabled: a,
                onClick: () => p(3),
                "data-tone": m ? "negative" : "positive",
                children: [
                  e.jsx("span", { children: "Documents" }),
                  e.jsx("b", { children: m ? "Check files" : "All attached" }),
                ],
              }),
              e.jsxs(y, {
                type: "button",
                variant: "ghost",
                disabled: a,
                onClick: () => p(2),
                "data-tone": n
                  ? "negative"
                  : u === w.length
                    ? "positive"
                    : "warning",
                children: [
                  e.jsx("span", {
                    children: w.length ? "Prerequisites" : "Coursework",
                  }),
                  e.jsx("b", {
                    children: w.length
                      ? u + " / " + w.length + " matched"
                      : n
                        ? "Check results"
                        : "View results",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      e.jsx("nav", {
        className: "apply-steps",
        "aria-label": "Application steps",
        children: ["Questions", "Coursework", "Documents", "Review"].map(
          (c, b) =>
            e.jsx(
              y,
              {
                type: "button",
                variant: "ghost",
                size: "sm",
                "aria-current": s === b + 1 ? "step" : void 0,
                disabled: a || (b === 3 && m),
                title:
                  b === 3 && m
                    ? "Complete your documents before review"
                    : void 0,
                onClick: () => p(b + 1),
                children: c,
              },
              c,
            ),
        ),
      }),
    ],
  });
}
function Ne({ data: i }) {
  const {
    packet: { score: s },
    breakdown: p,
  } = i;
  return s
    ? e.jsxs("section", {
        className: "apply-rubric",
        "aria-label": "Point breakdown",
        children: [
          e.jsx("b", { children: "Point breakdown" }),
          e.jsxs("table", {
            children: [
              e.jsx("thead", {
                children: e.jsxs("tr", {
                  children: [
                    e.jsx("th", { children: "Criterion" }),
                    e.jsx("th", { children: "Files" }),
                    e.jsx("th", { children: "Projected" }),
                  ],
                }),
              }),
              e.jsx("tbody", {
                children: p.map((a) =>
                  e.jsxs(
                    "tr",
                    {
                      children: [
                        e.jsx("th", { scope: "row", children: a.title }),
                        e.jsx("td", {
                          children: a.scored ? a.documented : "—",
                        }),
                        e.jsx("td", {
                          children: a.scored || a.projected ? a.projected : "—",
                        }),
                      ],
                    },
                    a.key,
                  ),
                ),
              }),
              e.jsx("tfoot", {
                children: e.jsxs("tr", {
                  children: [
                    e.jsx("th", { scope: "row", children: "Total" }),
                    e.jsx("td", { children: s.documented }),
                    e.jsx("td", { children: s.projected }),
                  ],
                }),
              }),
            ],
          }),
          e.jsx("p", {
            children:
              "A dash means the files don’t support an estimate yet. Projections include your selections. The program confirms final points.",
          }),
        ],
      })
    : null;
}
const Se = t.object({
    studentNumber: t.string(),
    attendedOn: t.string(),
    extras: t.array(t.string()),
  }),
  oe = { studentNumber: "", attendedOn: "", extras: [] },
  Pe = t.object({
    title: t.string(),
    detail: t.string(),
    course: t.optional(
      t.object({
        source: t.string(),
        matched: t.boolean(),
        rule: t.string(),
        note: t.string(),
      }),
    ),
    state: t.union(
      t.literal("matched"),
      t.literal("review"),
      t.literal("blocked"),
    ),
  });
t.object({
  program: t.string(),
  college: t.string(),
  pathway: t.string(),
  cohort: t.string(),
  opens: t.string(),
  closes: t.string(),
  zone: t.string(),
  ruleRevision: t.number(),
  deadlineRevision: t.number(),
  guideDigest: t.optional(t.string()),
  instructionsUrl: t.optional(t.string()),
  applicant: t.object({
    name: t.string(),
    email: t.string(),
    phone: t.string(),
    mailing: t.string(),
  }),
  form: Se,
  sessionRecorded: t.optional(t.literal(!0)),
  questions: t.array(t.string()),
  responses: t.array(xe),
  conditions: t.array(Pe),
  metrics: t.optional(
    t.array(
      t.object({
        title: t.string(),
        value: t.string(),
        points: t.union(t.number(), t.null()),
        maximum: t.number(),
        provisional: t.boolean(),
      }),
    ),
  ),
  notices: t.array(t.string()),
  files: t.array(
    t.object({
      key: t.string(),
      name: t.string(),
      title: t.string(),
      uploadedAt: t.number(),
    }),
  ),
  score: t.union(
    t.null(),
    t.object({
      documented: t.number(),
      projected: t.number(),
      maximum: t.number(),
    }),
  ),
});
function G(i) {
  return i instanceof ve && typeof i.data == "string"
    ? i.data
    : "Unable to save. Check your connection and try again.";
}
const le = (i, s) =>
    new Date(i).toLocaleString("en-US", {
      timeZone: s,
      dateStyle: "medium",
      timeStyle: "short",
    }),
  Q = (i) => O(i.opens) + " – " + O(i.closes);
function ps({ profile: i, open: s, greeting: p, applications: a }) {
  const [m, o] = k.useState(null),
    [r, x] = k.useState({}),
    [l, f] = k.useState(!1),
    [v, N] = k.useState(""),
    w = W(T.applications.save),
    u = () => o(null);
  async function n(h) {
    (f(!0), N(""));
    try {
      (h.step === null &&
        (await w({ cohortId: h.cohortId, step: 0, form: oe, revision: 0 })),
        o({ term: h }));
    } catch (j) {
      N(G(j));
    } finally {
      f(!1);
    }
  }
  const {
      schools: c,
      unassigned: b,
      programs: S,
      ready: P,
      reason: R,
    } = be(i, a, r, O),
    d = l ? "Saving your draft…" : R,
    [J, U] = k.useState(!1),
    [z, M] = k.useState(!1);
  return e.jsxs(e.Fragment, {
    children: [
      e.jsxs("div", {
        className: "flex flex-wrap items-center gap-4",
        children: [
          p,
          e.jsxs("div", {
            className: "flex items-center gap-2 sm:ml-auto",
            children: [
              e.jsx(ke, { open: s }),
              d
                ? e.jsx(ye, {
                    content: e.jsx("span", {
                      className: "block max-w-64",
                      children: d,
                    }),
                    side: "bottom",
                    children: e.jsx("span", {
                      className: "apply-disabled",
                      tabIndex: 0,
                      "aria-label": "Apply unavailable. " + d,
                      onPointerDown: (h) => {
                        h.pointerType !== "mouse" && M((j) => !j);
                      },
                      onBlur: () => M(!1),
                      children: e.jsx(y, {
                        type: "button",
                        disabled: !0,
                        trailing: e.jsx(D, { name: "chevron-right", size: 16 }),
                        children: "Apply",
                      }),
                    }),
                  })
                : e.jsx(y, {
                    type: "button",
                    trailing: e.jsx(D, { name: "chevron-right", size: 16 }),
                    onClick: () => {
                      const h = P[0]?.term;
                      P.length === 1 && h ? n(h) : U(!0);
                    },
                    children: "Apply",
                  }),
            ],
          }),
          z &&
            d &&
            e.jsx("p", {
              role: "status",
              className: "apply-info w-full",
              children: d,
            }),
        ],
      }),
      J &&
        e.jsx(_, {
          open: !0,
          title: "Choose a program",
          className: "apply-dialog",
          onOpenChange: (h) => U(h),
          children: e.jsxs("div", {
            className: "apply-list",
            children: [
              P.map(
                ({ plan: h, term: j }) =>
                  j &&
                  e.jsxs(
                    "div",
                    {
                      className: "apply-line",
                      children: [
                        e.jsxs("div", {
                          children: [
                            e.jsxs("b", {
                              children: [h.college, " · ", h.name],
                            }),
                            e.jsxs("div", { children: [j.name, " · ", Q(j)] }),
                          ],
                        }),
                        e.jsx(y, {
                          onClick: () => {
                            (U(!1), n(j));
                          },
                          children:
                            j.step === null
                              ? "Start application"
                              : "Resume draft",
                        }),
                      ],
                    },
                    h.id,
                  ),
              ),
              !P.length && e.jsx("p", { children: d }),
            ],
          }),
        }),
      e.jsxs(je, {
        title: "My programs",
        action: e.jsx(ee, {
          trigger: e.jsx(y, {
            size: "sm",
            variant: "ghost",
            trailing: e.jsx(D, { name: "chevron-down", size: 16 }),
            children: "Manage",
          }),
          items: [
            {
              label: "Add or edit colleges",
              icon: "BuildingBankBulk",
              onSelect: () => s("colleges"),
            },
            {
              label: "Choose pathways and cohorts",
              icon: "BookBulk",
              onSelect: () => s("pathways"),
            },
          ],
        }),
        children: [
          a
            ? e.jsxs("div", {
                className: "apply-list",
                children: [
                  S.map(
                    ({
                      plan: h,
                      term: j,
                      terms: q,
                      target: I,
                      sent: E,
                      needsChoice: A,
                    }) =>
                      !j &&
                      !q.length &&
                      E.length &&
                      (!I || E.some((C) => C.cohort === I))
                        ? null
                        : e.jsxs(
                            "div",
                            {
                              className: "apply-line",
                              children: [
                                e.jsxs("div", {
                                  children: [
                                    e.jsxs("b", {
                                      children: [h.college, " · ", h.name],
                                    }),
                                    j
                                      ? e.jsxs("div", {
                                          children: [
                                            q.length === 1 &&
                                              e.jsxs(e.Fragment, {
                                                children: [j.name, " · "],
                                              }),
                                            j.period === "Closed"
                                              ? "Closed " + O(j.closes)
                                              : Q(j),
                                          ],
                                        })
                                      : e.jsxs("div", {
                                          children: [
                                            I && I + " · ",
                                            A
                                              ? "Choose a different cohort."
                                              : "No published application window yet.",
                                          ],
                                        }),
                                    j &&
                                      j.step !== null &&
                                      e.jsxs("small", {
                                        children: [
                                          "Draft saved · ",
                                          se[Math.max(0, j.step - 1)],
                                        ],
                                      }),
                                  ],
                                }),
                                (q.length > 1 ||
                                  (I &&
                                    q.length > 0 &&
                                    !q.some((C) => C.name === I))) &&
                                  e.jsx(fe, {
                                    ariaLabel:
                                      "Application cohort for " +
                                      h.name +
                                      " at " +
                                      h.college,
                                    value: j?.cohortId ?? "",
                                    options: [
                                      ...(A
                                        ? [
                                            {
                                              value: "",
                                              label: "Select cohort",
                                            },
                                          ]
                                        : []),
                                      ...q.map((C) => ({
                                        value: C.cohortId,
                                        label:
                                          C.name +
                                          (C.period === "Closed"
                                            ? " · Closed"
                                            : C.step !== null
                                              ? " · Draft"
                                              : ""),
                                      })),
                                    ],
                                    onValueChange: (C) =>
                                      x({ ...r, [h.id]: C }),
                                  }),
                                j &&
                                  j.period !== "Closed" &&
                                  (j.taskCount
                                    ? e.jsx(y, {
                                        variant: "secondary",
                                        onClick: () => s("documents"),
                                        trailing: e.jsx(D, {
                                          name: "chevron-right",
                                          size: 16,
                                        }),
                                        children:
                                          j.taskCount === 1
                                            ? "1 document task"
                                            : j.taskCount + " document tasks",
                                      })
                                    : e.jsx(y, {
                                        variant: "secondary",
                                        disabled: l,
                                        onClick: () => {
                                          n(j);
                                        },
                                        trailing: e.jsx(D, {
                                          name: "chevron-right",
                                          size: 16,
                                        }),
                                        children:
                                          j.step !== null
                                            ? "Resume draft"
                                            : j.period === "Open"
                                              ? "Start application"
                                              : "Prepare draft",
                                      })),
                              ],
                            },
                            h.id,
                          ),
                  ),
                  b.map((h) =>
                    e.jsxs(
                      "div",
                      {
                        className: "apply-line",
                        children: [
                          e.jsxs("div", {
                            children: [
                              e.jsx("b", { children: h.name }),
                              e.jsx("div", { children: "No pathway selected" }),
                            ],
                          }),
                          e.jsx(y, {
                            variant: "secondary",
                            onClick: () => s("pathways"),
                            children: "Choose pathway",
                          }),
                        ],
                      },
                      h.id,
                    ),
                  ),
                  !c.length &&
                    e.jsxs("div", {
                      className: "apply-line",
                      children: [
                        e.jsx("div", {
                          children:
                            "Choose a college and program to see application dates.",
                        }),
                        e.jsx(y, {
                          variant: "secondary",
                          onClick: () => s("colleges"),
                          children: "Add college",
                        }),
                      ],
                    }),
                  a.submitted.map((h) =>
                    e.jsxs(
                      "div",
                      {
                        className: "apply-line",
                        children: [
                          e.jsxs("div", {
                            children: [
                              e.jsxs("b", {
                                children: [h.college, " · ", h.program],
                              }),
                              e.jsxs("div", {
                                children: [
                                  h.cohort,
                                  " · Submitted ",
                                  le(h.signedAt, h.zone),
                                ],
                              }),
                            ],
                          }),
                          e.jsx(Y, {
                            tone: ce(h.status),
                            children: ne(h.status),
                          }),
                          e.jsx(y, {
                            variant: "secondary",
                            onClick: () => o({ receipt: h.progressId }),
                            children: "View receipt",
                          }),
                        ],
                      },
                      h.progressId,
                    ),
                  ),
                  a.terms.some((h) => h.period !== "Closed") &&
                    e.jsx("p", {
                      className: "apply-note",
                      children:
                        "Your draft uses saved documents. Program staff can see your progress. Admissions receives the selected files when you submit.",
                    }),
                ],
              })
            : e.jsx(GridPending, { label: "Loading programs" }),
          v && e.jsx("p", { role: "alert", children: v }),
          m &&
            ("receipt" in m
              ? e.jsx(Fe, { progressId: m.receipt, close: u })
              : e.jsx(Ae, {
                  term: m.term,
                  close: u,
                  open: (h) => {
                    (u(), s(h));
                  },
                  done: (h) => o({ receipt: h }),
                })),
        ],
      }),
    ],
  });
}
function ae(i, s) {
  const p = URL.createObjectURL(new Blob([i], { type: "application/pdf" })),
    a = document.createElement("a");
  ((a.href = p),
    (a.download = s),
    a.click(),
    setTimeout(() => URL.revokeObjectURL(p), 3e4));
}
function ce(i) {
  return i === "Waitlisted"
    ? "warning"
    : i === "Rejected"
      ? "negative"
      : ["In review", "Offer declined"].includes(i)
        ? "neutral"
        : "positive";
}
function de({ packet: i }) {
  return i.instructionsUrl
    ? e.jsxs("a", {
        className: "apply-link",
        href: i.instructionsUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        children: [
          "College application instructions ",
          e.jsx(D, { name: "arrow-up-right", size: 14 }),
        ],
      })
    : null;
}
function pe({ packet: i }) {
  const { applicant: s, form: p } = i;
  return e.jsx("dl", {
    className: "apply-contact",
    children: Object.entries({
      "Legal name": s.name,
      Email: s.email,
      Phone: s.phone,
      "Mailing address": s.mailing,
      "Student ID": p.studentNumber,
      [i.sessionRecorded
        ? "Session · Session form"
        : "Session · Self-reported"]: p.attendedOn && O(p.attendedOn),
    }).map(([a, m]) =>
      m
        ? e.jsxs(
            "div",
            {
              children: [
                e.jsx("dt", { children: a }),
                e.jsx("dd", { children: m }),
              ],
            },
            a,
          )
        : null,
    ),
  });
}
function he({ receipt: i = !1, packet: s, download: p }) {
  return e.jsxs(e.Fragment, {
    children: [
      i &&
        e.jsxs("div", {
          children: [
            e.jsxs("b", { children: [s.college, " · ", s.program] }),
            e.jsxs("p", { children: [s.cohort, " · ", Q(s)] }),
          ],
        }),
      e.jsx(de, { packet: s }),
      e.jsx(pe, { packet: s }),
      s.questions.length > 0 &&
        e.jsxs("div", {
          children: [
            e.jsx("b", { children: "Selected criteria" }),
            e.jsx("p", { children: s.questions.join(" · ") }),
          ],
        }),
      e.jsxs("details", {
        children: [
          e.jsx("summary", { children: "Coursework and eligibility checks" }),
          e.jsx(re, { packet: s }),
        ],
      }),
      e.jsxs("div", {
        children: [
          e.jsxs("b", {
            children: [
              i ? "Submitted files" : "Attachments",
              " (",
              s.files.length,
              ")",
            ],
          }),
          e.jsx("div", {
            className: "apply-list",
            children: s.files.map((a) =>
              e.jsxs(
                "div",
                {
                  className: "apply-line",
                  children: [
                    e.jsxs("div", {
                      children: [
                        e.jsx("b", { children: a.title }),
                        e.jsx("div", { children: a.name }),
                      ],
                    }),
                    e.jsx(y, {
                      "aria-label": "Download " + a.name,
                      variant: "secondary",
                      size: "sm",
                      onClick: () => p(a.key, a.name),
                      children: "PDF",
                    }),
                  ],
                },
                a.key,
              ),
            ),
          }),
        ],
      }),
      i &&
        s.score &&
        e.jsxs("p", {
          children: [
            "File estimate · ",
            s.score.documented,
            " of ",
            s.score.maximum,
            " ",
            "points. The program confirms the final score.",
          ],
        }),
    ],
  });
}
function Ae(i) {
  const s = H(T.applications.review, { cohortId: i.term.cohortId }),
    [p, a] = k.useState(!1),
    m = k.useRef(null);
  return e.jsx(_, {
    open: !0,
    className: s ? "apply-dialog apply-draft" : "apply-dialog",
    title: "Program application",
    onOpenChange: (o) => {
      !o && !p && (m.current ?? i.close)();
    },
    children:
      s === void 0
        ? e.jsx(GridPending, { label: "Loading application" })
        : s === null
          ? e.jsx("p", {
              children:
                "Close this window to see the latest status in your profile.",
            })
          : k.createElement(Ie, {
              ...i,
              key: s.revision,
              saveOnClose: m,
              data: s,
              busy: p,
              setBusy: a,
            }),
  });
}
function $({ title: i, items: s }) {
  return s.length
    ? e.jsxs("div", {
        className: "apply-issues",
        children: [
          e.jsx("b", { children: i }),
          e.jsx("ul", {
            children: s.map((p) => e.jsx("li", { children: p }, p)),
          }),
        ],
      })
    : null;
}
function Ie({
  saveOnClose: i,
  term: s,
  close: p,
  open: a,
  done: m,
  data: o,
  busy: r,
  setBusy: x,
}) {
  const { packet: l, issues: f, period: v } = o,
    N = W(T.applications.save),
    w = W(T.applications.submit),
    u = ie(T.transcripts.preview);
  async function n(g, F) {
    const B = o.options.find((K) => K.key === g);
    if (B) {
      z("");
      try {
        const K = await u({ target: B.target, uploadedAt: B.uploadedAt });
        ae(K, F);
      } catch {
        z("Check the file in Documents and review the latest version.");
      }
    }
  }
  const [c, b] = k.useState(l.form),
    [S, P] = k.useState(!1),
    R = X(o, c.extras),
    d = o.step === 4 && X(o, l.form.extras) ? 3 : Math.max(1, o.step),
    J = k.useRef(null),
    [U, z] = k.useState(""),
    [M, h] = k.useState({ version: o.version, signature: "", certify: !1 }),
    j = k.useRef(null);
  k.useEffect(() => {
    (j.current?.focus({ preventScroll: !0 }), J.current?.scrollTo({ top: 0 }));
  }, [d, S]);
  const q = M.version === o.version,
    I = q ? M.signature : "",
    E = q && M.certify;
  async function A(g, F) {
    if (!(r || (g >= 4 && R))) {
      (z(""), x(!0));
      try {
        if (g === 5) {
          const B = await w({
            cohortId: s.cohortId,
            version: o.version,
            signature: I,
            certify: E,
          });
          m(B);
        } else
          (await N({
            cohortId: s.cohortId,
            revision: o.revision,
            step: g,
            form: l.sessionRecorded ? { ...c, attendedOn: "" } : c,
          }),
            F === "close" ? p() : F && a(F));
      } catch (B) {
        z(G(B));
      } finally {
        x(!1);
      }
    }
  }
  const C = (g, F) =>
      e.jsx(y, {
        type: "button",
        variant: "secondary",
        size: "sm",
        disabled: r,
        onClick: () => {
          A(d, g);
        },
        children: F,
      }),
    L = v === "Closed";
  return (
    k.useEffect(() => {
      const g =
        c.studentNumber !== l.form.studentNumber ||
        (!l.sessionRecorded && c.attendedOn !== l.form.attendedOn) ||
        JSON.stringify(c.extras) !== JSON.stringify(l.form.extras);
      return (
        (i.current =
          !L && g
            ? () => {
                A(d, "close");
              }
            : null),
        () => {
          i.current = null;
        }
      );
    }),
    e.jsxs("div", {
      className: "apply-body",
      children: [
        e.jsxs("div", {
          children: [
            e.jsxs("div", {
              className: "apply-line",
              children: [
                e.jsxs("div", {
                  className: "apply-meta",
                  children: [l.college, " · ", l.program, " · ", l.cohort],
                }),
                e.jsx(Y, { children: L ? "Closed" : "Draft · Not submitted" }),
              ],
            }),
            !L &&
              e.jsx(we, {
                data: o,
                step: d,
                busy: r,
                blocked: R,
                showPoints: S,
                togglePoints: () => P(!S),
                changedFiles:
                  JSON.stringify(c.extras) !== JSON.stringify(l.form.extras),
                go: (g) => {
                  (P(!1),
                    g === d
                      ? (J.current?.scrollTo({ top: 0 }),
                        j.current?.focus({ preventScroll: !0 }))
                      : A(g));
                },
              }),
          ],
        }),
        e.jsxs("div", {
          className: "apply-scroll",
          ref: J,
          children: [
            e.jsxs("h3", {
              className: "sr-only",
              tabIndex: -1,
              ref: j,
              children: [
                e.jsxs("span", { children: [d, " of 4"] }),
                " ",
                se[d - 1],
              ],
            }),
            !L && S && e.jsx(Ne, { data: o }),
            L
              ? e.jsxs("p", {
                  role: "alert",
                  children: ["This window closed on ", O(l.closes), "."],
                })
              : e.jsxs(e.Fragment, {
                  children: [
                    d === 1 &&
                      e.jsxs(e.Fragment, {
                        children: [
                          e.jsxs("div", {
                            className: "apply-line",
                            children: [
                              e.jsx("b", {
                                children: "From your student profile",
                              }),
                              C("personal-information", "Edit profile"),
                            ],
                          }),
                          e.jsx(pe, { packet: { ...l, form: oe } }),
                          o.idPrompt &&
                            e.jsx(V, {
                              label: "College student ID",
                              required: !0,
                              maxLength: 40,
                              hint: o.idPrompt,
                              value: c.studentNumber,
                              onChange: (g) =>
                                b({ ...c, studentNumber: g.target.value }),
                            }),
                          l.sessionRecorded
                            ? e.jsxs("div", {
                                className: "apply-line",
                                children: [
                                  e.jsxs("div", {
                                    children: [
                                      e.jsx("b", {
                                        children:
                                          "Information session attended",
                                      }),
                                      e.jsx("div", {
                                        children: O(l.form.attendedOn),
                                      }),
                                    ],
                                  }),
                                  e.jsx(Y, {
                                    tone: "positive",
                                    children: "Session form",
                                  }),
                                ],
                              })
                            : o.attendancePrompt &&
                              e.jsx(V, {
                                type: "date",
                                max: o.today,
                                required: !0,
                                label: "Information session attended",
                                hint: "Self-reported. " + o.attendancePrompt,
                                value: c.attendedOn,
                                onChange: (g) =>
                                  b({ ...c, attendedOn: g.target.value }),
                              }),
                          o.step > 0 &&
                            o.readiness.questionIssues.length > 0 &&
                            c.studentNumber === l.form.studentNumber &&
                            (l.sessionRecorded ||
                              c.attendedOn === l.form.attendedOn) &&
                            e.jsx($, {
                              title: "Before you submit",
                              items: o.readiness.questionIssues,
                            }),
                          e.jsx(de, { packet: l }),
                          l.notices.length > 0 &&
                            e.jsxs("details", {
                              children: [
                                e.jsx("summary", {
                                  children: "Program instructions",
                                }),
                                l.notices.map((g) =>
                                  e.jsx("p", { children: g }, g),
                                ),
                              ],
                            }),
                        ],
                      }),
                    d === 2 &&
                      e.jsxs(e.Fragment, {
                        children: [
                          e.jsx(re, { packet: l }),
                          e.jsxs("div", {
                            className: "apply-buttons",
                            children: [
                              C("record", "Student record"),
                              C("documents", "Update documents"),
                            ],
                          }),
                        ],
                      }),
                    d === 3 &&
                      e.jsxs(e.Fragment, {
                        children: [
                          e.jsx($, {
                            title: "Check your documents",
                            items:
                              o.readiness.requiredIssues ??
                              o.readiness.documentIssues,
                          }),
                          e.jsx(Ce, {
                            data: o,
                            extras: c.extras,
                            busy: r,
                            select: (g) => b((F) => ({ ...F, extras: g })),
                            run: async (g) => {
                              if (!r) {
                                (x(!0), z(""));
                                try {
                                  await g();
                                } catch (F) {
                                  z(G(F));
                                } finally {
                                  x(!1);
                                }
                              }
                            },
                          }),
                          e.jsx("div", {
                            children: C("documents", "Manage documents"),
                          }),
                        ],
                      }),
                    d === 4 &&
                      e.jsxs(e.Fragment, {
                        children: [
                          v === "Upcoming" &&
                            e.jsxs("p", {
                              className: "apply-info",
                              children: [
                                "Your draft can be submitted from ",
                                O(l.opens),
                                " ",
                                "through ",
                                O(l.closes),
                                " (",
                                l.zone,
                                ").",
                              ],
                            }),
                          f.length > 0 &&
                            e.jsxs("div", {
                              className: "apply-issues",
                              children: [
                                e.jsx("b", {
                                  children: "Before you can submit",
                                }),
                                e.jsx("ul", {
                                  children: f.map((g) =>
                                    e.jsx("li", { children: g }, g),
                                  ),
                                }),
                                e.jsxs("div", {
                                  className: "apply-buttons",
                                  children: [
                                    e.jsx(y, {
                                      disabled: r,
                                      size: "sm",
                                      variant: "secondary",
                                      onClick: () => {
                                        A(1);
                                      },
                                      children: "Program questions",
                                    }),
                                    l.conditions.some(
                                      (g) => g.state === "blocked",
                                    ) &&
                                      e.jsx(y, {
                                        disabled: r,
                                        size: "sm",
                                        variant: "secondary",
                                        onClick: () => {
                                          A(2);
                                        },
                                        children: "Check coursework",
                                      }),
                                    C("documents", "Manage documents"),
                                    C("personal-information", "Edit profile"),
                                  ],
                                }),
                              ],
                            }),
                          !f.length &&
                            e.jsx("p", {
                              className: "apply-info",
                              children:
                                "All required files are attached. The college will confirm eligibility after submission.",
                            }),
                          e.jsx(he, { packet: l, download: n }),
                          e.jsx("p", {
                            className: "apply-info",
                            children:
                              "This submits to the program’s Continua workspace. If your college requires its own application portal, complete that step separately.",
                          }),
                          v === "Open" &&
                            !f.length &&
                            e.jsxs(e.Fragment, {
                              children: [
                                e.jsx(te, {
                                  checked: E,
                                  label: o.attestation,
                                  onCheckedChange: (g) =>
                                    h({
                                      version: o.version,
                                      signature: I,
                                      certify: g,
                                    }),
                                }),
                                e.jsx(V, {
                                  label: "Type your full legal name to sign",
                                  autoComplete: "off",
                                  maxLength: 322,
                                  placeholder: l.applicant.name,
                                  value: I,
                                  onChange: (g) =>
                                    h({
                                      version: o.version,
                                      signature: g.target.value,
                                      certify: E,
                                    }),
                                }),
                              ],
                            }),
                        ],
                      }),
                  ],
                }),
          ],
        }),
        !L &&
          e.jsxs(e.Fragment, {
            children: [
              U &&
                e.jsx("p", {
                  className: "apply-issues",
                  role: "alert",
                  children: U,
                }),
              e.jsxs("div", {
                className: "apply-footer",
                children: [
                  d > 1 &&
                    e.jsx(y, {
                      variant: "ghost",
                      disabled: r,
                      onClick: () => {
                        A(d - 1);
                      },
                      children: "Back",
                    }),
                  e.jsx(y, {
                    variant:
                      d === 4 && (v !== "Open" || f.length > 0)
                        ? "primary"
                        : "secondary",
                    disabled: r,
                    onClick: () => {
                      A(d, "close");
                    },
                    children: "Save & close",
                  }),
                  d < 4
                    ? e.jsx(y, {
                        disabled: r || (d === 3 && R),
                        onClick: () => {
                          A(d + 1);
                        },
                        children: d === 3 ? "Review application" : "Continue",
                      })
                    : v === "Open" &&
                      !f.length &&
                      e.jsx(y, {
                        disabled: r || !E || !I.trim(),
                        onClick: () => {
                          A(5);
                        },
                        children: r ? "Submitting…" : "Submit application",
                      }),
                ],
              }),
            ],
          }),
      ],
    })
  );
}
function Fe({ progressId: i, close: s, asStaff: p = !1, downloadNames: a }) {
  const m = H(T.applications.submitted, { progressId: i, asStaff: p }),
    o = ie(T.applications.download),
    [r, x] = k.useState("");
  async function l(f, v) {
    x("");
    try {
      const N = await o({ progressId: i, key: f, asStaff: p });
      ae(N, a?.get(f) ?? v);
    } catch {
      x("We couldn’t open that attachment. Please try again.");
    }
  }
  return e.jsx(_, {
    title: p ? "Submitted application" : "Application receipt",
    open: !0,
    className: "apply-dialog",
    onOpenChange: (f) => {
      f || s();
    },
    children: m
      ? e.jsxs("div", {
          className: "apply-body",
          children: [
            e.jsxs("div", {
              className: "apply-info",
              children: [
                e.jsx(Y, { tone: ce(m.status), children: ne(m.status) }),
                " ",
                "Submitted in Continua · ",
                le(m.signedAt, m.packet.zone),
                e.jsxs("p", { children: ["Reference · ", i] }),
              ],
            }),
            r && e.jsx("p", { role: "alert", children: r }),
            e.jsx(he, { receipt: !0, packet: m.packet, download: l }),
            e.jsxs("details", {
              children: [
                e.jsxs("summary", { children: ["Signed by ", m.signature] }),
                e.jsx("p", { children: m.attestation }),
              ],
            }),
            !p &&
              e.jsx("p", {
                children:
                  "Keep this receipt. Check the college’s instructions for any separate filing requirements.",
              }),
            e.jsx("div", {
              className: "apply-footer",
              children: e.jsx(y, { onClick: s, children: "Done" }),
            }),
          ],
        })
      : e.jsx(GridPending, { label: "Loading submission" }),
  });
}
export { Fe as Receipt, ps as default };
