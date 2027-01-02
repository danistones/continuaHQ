import {useReviewedProgram} from "../../record/ProgramFeedback";
import {mergeFeedback} from "../../record/mergeFeedback";
import { GridPending } from "../../auth/SessionPending";
import { j as e } from "./BrandMark.js";
import { a as P, r as k } from "./estimate.js";
import { u as C } from "./useGuide.js";
import { B as S, I as u } from "./ui.js";
import { S as x } from "./DocumentReading.js";

function Z({
  files: j,
  choices: a,
  program: o,
  slug: f,
  digest: g,
  cohort: v,
  track: l,
}) {
  const reviewed=useReviewedProgram(o,v);
  const { guide: i, error: y } = C(o, f, g, v);
  if (!i && !y) return e.jsx(GridPending, { label: "Loading selection criteria" });
  if (!i)
    return e.jsx("p", {
      className: "setup-info",
      role: "status",
      children: "Program scoring is unavailable. Your files are saved.",
    });
  const { catalog: b } = i,
    r = i.program.paths[0];
  let t;
  try {
    t = P(r, j, a, b, void 0, o);
  } catch {
    return e.jsx("p", {
      className: "setup-info",
      children:
        "We couldn’t reconcile these reports. Check your files before using the estimate.",
    });
  }
  if (!t)
    return e.jsx("p", {
      className: "setup-info",
      children:
        "Check your files for overlapping reports or conflicting course details before estimating points.",
    });
  const d = mergeFeedback(k(t, a),reviewed,g);
  if (!d)
    return e.jsx("p", {
      className: "setup-info",
      children:
        "The program’s scoring rules need confirmation. Your files are saved.",
    });
  const {
      documented: n,
      projected: c,
      maximum: m,
      coverage: p,
      rows: N,
      needsHours: w,
    } = d,
    h = c - n;
  return e.jsxs("section", {
    className: "review-score",
    "aria-label": "Program points",
    children: [
      e.jsxs("div", {
        className: "score-heading",
        children: [
          e.jsxs("h2", {
            children: [
              t.shortName,
              " · ",
              r.name,
              " estimate",
              r.cohort && " · " + r.cohort,
            ],
          }),
          e.jsx(S, { tone: "neutral", children: "Provisional" }),
        ],
      }),
      e.jsxs("div", {
        className: "score-pair",
        children: [
          e.jsxs("div", {
            children: [
              e.jsx("h3", { children: "From documents" }),
              e.jsxs("p", {
                children: [e.jsx("strong", { children: n }), " / ", m, " pts"],
              }),
              e.jsx("small", {
                children: "Grades, scores and other evidence.",
              }),
            ],
          }),
          e.jsxs("div", {
            children: [
              e.jsx("h3", { children: "With your selections" }),
              e.jsxs("p", {
                children: [e.jsx("strong", { children: c }), " / ", m, " pts"],
              }),
              e.jsx("small", {
                children: h
                  ? "+" + h + " pts if your selections qualify."
                  : "No additional points projected.",
              }),
            ],
          }),
        ],
      }),
      p !== null
        ? e.jsxs("div", {
            className: "score-support",
            children: [
              e.jsx(u, { name: "FileSearch", size: 17 }),
              e.jsxs("span", {
                children: [
                  "Documents support ",
                  e.jsxs("strong", { children: [p, "%"] }),
                  " of projected points.",
                ],
              }),
              e.jsx(x, {
                label: "How support is calculated",
                text:
                  n +
                  " points from records divided by " +
                  c +
                  " projected points, rounded to a whole percentage. This measures evidence coverage only.",
              }),
            ],
          })
        : e.jsx("p", {
            className: "score-support",
            children: "No points can be estimated yet.",
          }),
      w &&
        e.jsx("p", {
          className: "score-exception",
          children:
            "Volunteer points need a documented total that matches a scoring range.",
        }),
      l &&
        e.jsxs("button", {
          type: "button",
          className:
            "mt-3 inline-flex items-center gap-1 text-sm font-semibold text-fu-accent-text hover:underline cursor-pointer",
          onClick: () => l(o),
          "aria-label": "Track points for " + r.name,
          children: [
            "Track points ",
            e.jsx(u, { name: "chevron-right", size: 16 }),
          ],
        }),
      e.jsxs("details", {
        className: "score-breakdown",
        children: [
          e.jsx("summary", { children: "Compare points by criterion" }),
          e.jsxs("table", {
            children: [
              e.jsx("thead", {
                children: e.jsxs("tr", {
                  children: [
                    e.jsx("th", { scope: "col", children: "Criterion" }),
                    e.jsx("th", { scope: "col", children: "Files" }),
                    e.jsx("th", { scope: "col", children: "Projected" }),
                  ],
                }),
              }),
              e.jsx("tbody", {
                children: N.map((s) =>
                  e.jsxs(
                    "tr",
                    {
                      "data-changed": s.projected > s.documented,
                      children: [
                        e.jsxs("th", {
                          scope: "row",
                          children: [
                            s.title,
                            s.scored &&
                              e.jsx(x, {
                                label: s.title + " calculation",
                                text: s.summary,
                              }),
                          ],
                        }),
                        e.jsx("td", {
                          children: s.scored ? s.documented : "—",
                        }),
                        e.jsx("td", {
                          children: s.scored || s.projected ? s.projected : "—",
                        }),
                      ],
                    },
                    s.key,
                  ),
                ),
              }),
            ],
          }),
          e.jsx("small", {
            children:
              "Both use the same grades, TEAS scores and documented hours. Projected points assume your selections qualify and pending courses meet the grade minimum. Category limits apply. A dash means no estimate.",
          }),
        ],
      }),
      e.jsxs("small", {
        children: [t.shortName, " determines eligibility and the final score."],
      }),
    ],
  });
}
export { Z as default };
