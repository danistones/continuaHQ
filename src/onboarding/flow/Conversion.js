import { r as u, j as e } from "./BrandMark.js";
import { a as A, S as y, E as b, f as S } from "./ui.js";
import { S as g } from "./grading.js";
const k = [
    ["began", "Started onboarding"],
    ["completed", "Completed onboarding"],
    ["started", "Started application"],
    ["submitted", "Applied"],
    ["accepted", "Accepted"],
    ["enrolled", "Enrolled"],
  ],
  p = (s, t) => (t ? Math.round((100 * s) / t) + "%" : "—"),
  l = (s) => s.toLocaleString("en-US");
function m({ counts: s, stage: t }) {
  const i = s[t],
    r = s.students;
  return e.jsxs("td", {
    children: [
      e.jsxs("div", {
        children: [
          e.jsx("strong", { children: l(i) }),
          " ",
          e.jsx("span", { children: p(i, r) }),
        ],
      }),
      e.jsx("div", {
        className: "sa-track",
        "aria-hidden": "true",
        children: e.jsx("div", {
          style: { width: r ? (100 * i) / r + "%" : "0%" },
        }),
      }),
    ],
  });
}
function C({ report: s, days: t, setDays: i, retry: r }) {
  const [o, h] = u.useState("all"),
    a = o === "since" ? s?.since : s?.all,
    d = a?.all.students ?? 0;
  return e.jsxs("section", {
    className: "sa",
    "aria-label": "Attendee analytics",
    children: [
      e.jsxs("div", {
        className: "sa-head",
        children: [
          e.jsx("h2", { children: "Attendee analytics" }),
          e.jsx(g, {
            ariaLabel: "Attendance period",
            value: String(t),
            onValueChange: (n) => i(Number(n)),
            options: [
              { value: "0", label: "All time" },
              { value: "90", label: "Last 90 days" },
              { value: "30", label: "Last 30 days" },
            ],
          }),
        ],
      }),
      r
        ? e.jsxs("div", {
            className: "sa-error",
            role: "alert",
            children: [
              "Couldn’t load attendee analytics.",
              " ",
              e.jsx(A, {
                size: "sm",
                variant: "secondary",
                onClick: r,
                children: "Retry",
              }),
            ],
          })
        : !s || !a
          ? e.jsxs("div", {
              role: "status",
              className: "sa-loading",
              children: [
                e.jsx(y, {}),
                e.jsx("span", {
                  className: "sr-only",
                  children: "Loading attendee analytics",
                }),
              ],
            })
          : d
            ? e.jsxs(e.Fragment, {
                children: [
                  e.jsxs("div", {
                    className: "sa-summary",
                    children: [
                      e.jsxs("div", {
                        className: "sa-total",
                        children: [
                          e.jsx("span", { children: "Unique attendees" }),
                          e.jsx("strong", { children: l(d) }),
                          e.jsxs("p", {
                            children: [
                              l(s.attendances),
                              " ",
                              s.attendances === 1 ? "visit" : "visits",
                              " across",
                              " ",
                              l(s.meetings.length),
                              " ",
                              s.meetings.length === 1 ? "session" : "sessions",
                            ],
                          }),
                        ],
                      }),
                      e.jsxs("div", {
                        className: "sa-breakdown",
                        children: [
                          e.jsxs("div", {
                            className: "sa-legend",
                            children: [
                              e.jsxs("div", {
                                children: [
                                  e.jsx("span", { children: "First-time" }),
                                  e.jsxs("strong", {
                                    children: [
                                      l(a.first.students),
                                      " ",
                                      e.jsx("small", {
                                        children: p(a.first.students, d),
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              e.jsxs("div", {
                                children: [
                                  e.jsx("span", { children: "Returning" }),
                                  e.jsxs("strong", {
                                    children: [
                                      l(a.returning.students),
                                      " ",
                                      e.jsx("small", {
                                        children: p(a.returning.students, d),
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                          e.jsx("div", {
                            className: "sa-split",
                            "aria-hidden": "true",
                            children: e.jsx("div", {
                              style: {
                                width: (100 * a.first.students) / d + "%",
                              },
                            }),
                          }),
                          e.jsx("p", {
                            children:
                              "Returning students attended at least two sessions, including earlier dates.",
                          }),
                        ],
                      }),
                    ],
                  }),
                  e.jsxs("div", {
                    className: "sa-head",
                    children: [
                      e.jsx("h3", { children: "Student progress" }),
                      e.jsx(g, {
                        ariaLabel: "Milestone timing",
                        value: o,
                        onValueChange: h,
                        options: [
                          { value: "all", label: "All progress" },
                          { value: "since", label: "Since first visit" },
                        ],
                      }),
                    ],
                  }),
                  e.jsxs("p", {
                    className: "sa-note",
                    children: [
                      o === "all"
                        ? "Each student counts once per milestone, including progress before attendance."
                        : "Each milestone counts independently when its date is known to follow the first visit. Earlier or undated starts are excluded.",
                      " ",
                      "Percentages use each column’s attendee count.",
                    ],
                  }),
                  e.jsxs("table", {
                    className: "sa-table",
                    "aria-label": "Student progress by attendance history",
                    children: [
                      e.jsx("thead", {
                        children: e.jsxs("tr", {
                          children: [
                            e.jsx("th", {
                              scope: "col",
                              children: "Milestone",
                            }),
                            e.jsxs("th", {
                              scope: "col",
                              children: [
                                "All ",
                                e.jsxs("span", { children: ["(", l(d), ")"] }),
                              ],
                            }),
                            e.jsxs("th", {
                              scope: "col",
                              children: [
                                "First-time ",
                                e.jsxs("span", {
                                  children: ["(", l(a.first.students), ")"],
                                }),
                              ],
                            }),
                            e.jsxs("th", {
                              scope: "col",
                              children: [
                                "Returning ",
                                e.jsxs("span", {
                                  children: ["(", l(a.returning.students), ")"],
                                }),
                              ],
                            }),
                          ],
                        }),
                      }),
                      e.jsx("tbody", {
                        children: k.map(([n, x]) =>
                          e.jsxs(
                            "tr",
                            {
                              children: [
                                e.jsx("th", { scope: "row", children: x }),
                                e.jsx(m, { stage: n, counts: a.all }),
                                e.jsx(m, { stage: n, counts: a.first }),
                                e.jsx(m, { stage: n, counts: a.returning }),
                              ],
                            },
                            n,
                          ),
                        ),
                      }),
                    ],
                  }),
                  e.jsx("p", {
                    className: "sa-note",
                    children:
                      "Applied means submitted. Accepted counts admission offers, including declined offers. Enrollment requires college confirmation.",
                  }),
                  e.jsxs("details", {
                    className: "sa-sessions",
                    children: [
                      e.jsxs("summary", {
                        children: [
                          "Attendance by session ",
                          e.jsxs("span", {
                            children: ["(", s.meetings.length, ")"],
                          }),
                        ],
                      }),
                      e.jsx("p", {
                        className: "sa-note",
                        children:
                          "Each visit is classified on the session date. A student can be a first-time attendee at one session and return at another.",
                      }),
                      e.jsxs("table", {
                        className: "sa-table",
                        "aria-label":
                          "First-time and returning visits on each date",
                        children: [
                          e.jsx("thead", {
                            children: e.jsxs("tr", {
                              children: [
                                e.jsx("th", {
                                  scope: "col",
                                  children: "Session",
                                }),
                                e.jsx("th", {
                                  scope: "col",
                                  children: "Visits",
                                }),
                                e.jsx("th", {
                                  scope: "col",
                                  children: "First-time",
                                }),
                                e.jsx("th", {
                                  scope: "col",
                                  children: "Returning",
                                }),
                              ],
                            }),
                          }),
                          e.jsx("tbody", {
                            children: s.meetings.map((n, x) =>
                              e.jsxs(
                                "tr",
                                {
                                  children: [
                                    e.jsxs("th", {
                                      scope: "row",
                                      children: [
                                        S(n.date),
                                        n.start &&
                                          " · " +
                                            new Date(
                                              "2000-01-01T" + n.start + ":00Z",
                                            ).toLocaleTimeString("en-US", {
                                              timeZone: "UTC",
                                              hour: "numeric",
                                              minute: "2-digit",
                                            }) +
                                            " PT",
                                        e.jsx("small", { children: n.title }),
                                      ],
                                    }),
                                    e.jsx("td", {
                                      children: l(n.first + n.returning),
                                    }),
                                    e.jsx("td", { children: l(n.first) }),
                                    e.jsx("td", { children: l(n.returning) }),
                                  ],
                                },
                                x,
                              ),
                            ),
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              })
            : e.jsx(b, {
                icon: "UserCheckBulk",
                title: "No verified attendance",
                description: t
                  ? "Try a longer period to see more sessions."
                  : "Attendance will appear here once a student verifies their details.",
              }),
      !!s?.pending &&
        e.jsxs("p", {
          className: "sa-note",
          children: [
            s.pending,
            " unverified",
            " ",
            s.pending === 1 ? "entry is" : "entries are",
            " excluded until linked to a student.",
          ],
        }),
    ],
  });
}
function U({ load: s, refresh: t }) {
  const [i, r] = u.useState(0),
    [o, h] = u.useState(),
    [a, d] = u.useState(!1),
    [n, x] = u.useState(0),
    f = u.useRef(s);
  return (
    (f.current = s),
    u.useEffect(() => {
      let c = !0,
        j = !1;
      async function v() {
        if (!j) {
          j = !0;
          try {
            const w = await f.current(i);
            c && (h(w), d(!1));
          } catch {
            c && d(!0);
          } finally {
            j = !1;
          }
        }
      }
      v();
      const N = window.setInterval(() => {
        document.hidden || v();
      }, 3e4);
      return () => {
        ((c = !1), clearInterval(N));
      };
    }, [i, t, n]),
    e.jsx(C, {
      report: o,
      days: i,
      setDays: (c) => {
        c !== i && (h(void 0), d(!1), r(c));
      },
      retry: a
        ? () => {
            (d(!1), x((c) => c + 1));
          }
        : void 0,
    })
  );
}
function E({ counts: s }) {
  const t = [
    ["Attended", s.attendees],
    ["Started application", s.started],
    ["Submitted application", s.submitted],
    ["Received offers", s.offered],
  ];
  return e.jsx("dl", {
    className: "sc-metrics",
    "aria-label": "Session conversion",
    children: t.map(([i, r], o) => {
      const h = s.attendees ? Math.round((r * 100) / s.attendees) : 0;
      return e.jsxs(
        "div",
        {
          children: [
            e.jsx("dt", { children: i }),
            e.jsxs("dd", {
              children: [r, o > 0 && e.jsxs("span", { children: [h, "%"] })],
            }),
            e.jsx("div", {
              className: "sc-track",
              "aria-hidden": "true",
              children: e.jsx("div", { style: { width: h + "%" } }),
            }),
          ],
        },
        i,
      );
    }),
  });
}
function F({ rows: s }) {
  return s
    ? s.length
      ? e.jsx("div", {
          className: "sc-list",
          children: s.map((t, i) =>
            e.jsxs(
              "section",
              {
                className: "sw-panel sc-panel",
                children: [
                  e.jsx("h2", { children: t.title }),
                  e.jsxs("p", {
                    children: [
                      S(t.date),
                      " ·",
                      " ",
                      new Date(
                        "2000-01-01T" + t.start + ":00Z",
                      ).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: "UTC",
                      }),
                      " ",
                      "PT · ",
                      t.mode,
                    ],
                  }),
                  e.jsx(E, { counts: t.counts }),
                ],
              },
              i,
            ),
          ),
        })
      : e.jsx(b, {
          title: "No attendance yet",
          icon: "UserCheckBulk",
          description:
            "Session outcomes will appear when students attend for this pathway.",
        })
    : e.jsx(y, {});
}
export { C as A, E as C, F as S, U as a };
