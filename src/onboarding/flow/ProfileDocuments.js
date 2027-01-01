import { GridPending } from "../../auth/SessionPending";
import { r as p, j as e } from "./BrandMark.js";
import { a as v } from "./paginated_query_client.js";
import { I as f, B as k, a as x } from "./ui.js";
import { q as N, S as j, u as y, v as b } from "./DocumentReading.js";
import { C } from "./ChangeMarker.js";
import { S, E as w } from "./Editors.js";
import { u as W } from "./use_queries.js";

function te({ show: a }) {
  const s = W(v.records.mine, {}),
    [i, r] = p.useState(),
    [m, o] = p.useState(!1);
  return s
    ? e.jsxs("div", {
        className: "profile-files",
        children: [
          m &&
            e.jsx("p", {
              role: "status",
              className: "sr-hint",
              children: "Correction saved. Original evidence is unchanged.",
            }),
          ["school", "teas", "supplemental"].map((n) => {
            const l = s.documents.filter((d) => d.target.kind === n);
            return l.length
              ? e.jsxs(
                  "section",
                  {
                    children: [
                      e.jsxs("h3", {
                        children: [
                          {
                            school: "College transcripts",
                            teas: "Test reports",
                            supplemental: "Supporting documents",
                          }[n],
                          " ",
                          e.jsx("span", { children: l.length }),
                        ],
                      }),
                      e.jsx(M, {
                        docs: l,
                        show: a,
                        edit: (d) => {
                          (o(!1), r(d));
                        },
                      }),
                    ],
                  },
                  n,
                )
              : null;
          }),
          e.jsx(S, { files: s.syllabi, owner: !0 }),
          !s.documents.length &&
            !s.syllabi.length &&
            e.jsx("p", {
              className: "sr-hint",
              children:
                "No files yet. Choose Manage files to upload a transcript.",
            }),
          i &&
            e.jsx(w, {
              action: { kind: "correction", row: i },
              close: (n) => {
                (r(void 0), o(!!n));
              },
            }),
        ],
      })
    : e.jsx(GridPending, { label: "Loading documents" });
}
function A(a) {
  const s = a.values,
    i = (...r) => r.filter(Boolean).join(" · ") || "No details detected";
  return a.key === "document"
    ? i(s.holder, s.issuer)
    : a.key === "total"
      ? i(
          s.units && s.units + " " + s.unitSystem + " units",
          s.points && s.points + " grade points",
        )
      : a.key.startsWith("exam-")
        ? i(s.score && s.score + "%", s.date)
        : a.key.startsWith("award-")
          ? i(s.title, s.level === "other" ? void 0 : s.level, s.date)
          : a.key.startsWith("history-")
            ? i(s.title, s.date)
            : i(
                s.course,
                s.title,
                s.provider,
                s.campus,
                s.kind,
                s.hours && s.hours + " hours",
              );
}
function M({ docs: a, edit: s, show: i }) {
  return e.jsx("div", {
    className: "sr-files",
    children: a.map((r) => {
      const { items: m } = r,
        o = m.filter((t) => t.key.startsWith("course-")).length,
        n = m.filter((t) => !t.key.startsWith("course-")),
        l = n.filter((t) => t.key.startsWith("history-")),
        d = n.filter((t) => !t.key.startsWith("history-")),
        h = n
          .filter((t) => t.key.startsWith("exam-") && t.values.score)
          .map((t) => t.values.score + "%")
          .join(" · "),
        c =
          r.nameMatch === "different"
            ? "Check name"
            : r.uploadedAt === null
              ? "Missing"
              : r.readable
                ? r.needsAttention
                  ? "Check details"
                  : ""
                : "Check file",
        u = (t) =>
          e.jsxs(
            "div",
            {
              className: "sr-entry sr-split",
              children: [
                e.jsxs("div", {
                  children: [
                    e.jsxs("div", {
                      className: "sr-code",
                      children: [
                        e.jsx("b", { children: t.label }),
                        e.jsx(C, { item: t }),
                        e.jsx(j, {
                          label: "Source for " + t.label,
                          text: b({ doc: r, item: t }),
                        }),
                      ],
                    }),
                    A(t),
                  ],
                }),
                e.jsx(x, {
                  size: "sm",
                  variant: "ghost",
                  "aria-label": "Correct " + t.label,
                  onClick: () => s({ doc: r, item: t }),
                  children: "Correct",
                }),
              ],
            },
            t.key,
          );
      return e.jsxs(
        "details",
        {
          className: "sr-file",
          children: [
            e.jsxs("summary", {
              children: [
                e.jsx(f, { name: "chevron-down", size: 16 }),
                e.jsxs("div", {
                  children: [
                    e.jsx("b", { children: N(r) }),
                    e.jsxs("div", {
                      className: "sr-desc",
                      children: [
                        o > 0 && o + (o === 1 ? " course · " : " courses · "),
                        h && h + " · ",
                        r.uploadedAt !== null &&
                          new Date(r.uploadedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }),
                      ],
                    }),
                    r.requirement &&
                      e.jsxs("div", { children: ["For ", r.requirement] }),
                  ],
                }),
                e.jsx(k, {
                  tone: c ? "warning" : "positive",
                  children: c || "Uploaded",
                }),
              ],
            }),
            e.jsxs("div", {
              className: "sr-file-body",
              children: [
                c &&
                  e.jsx("p", {
                    className: "sr-caution",
                    children:
                      c === "Check name"
                        ? "The name read from this file differs from the profile."
                        : c === "Missing"
                          ? "A transcript is still needed."
                          : c === "Check details"
                            ? "No coursework or test scores could be read. Check the original file."
                            : "The reader could not verify this file.",
                  }),
                e.jsxs("div", {
                  className: "sr-split profile-file-actions",
                  children: [
                    r.name &&
                      e.jsxs("div", {
                        className: "sr-desc",
                        children: [
                          "File name ",
                          e.jsx(j, { label: "File name", text: r.name }),
                        ],
                      }),
                    o > 0 &&
                      e.jsx(x, {
                        size: "sm",
                        variant: "secondary",
                        onClick: () => i(y(r)),
                        children: "View courses",
                      }),
                  ],
                }),
                d.map(u),
                !!l.length &&
                  e.jsxs("details", {
                    className: "profile-history",
                    children: [
                      e.jsxs("summary", {
                        children: [
                          e.jsx(f, { name: "chevron-down", size: 15 }),
                          " Program history ·",
                          " ",
                          l.length,
                        ],
                      }),
                      l.map(u),
                    ],
                  }),
                !n.length &&
                  !o &&
                  !c &&
                  e.jsx("p", {
                    className: "sr-hint",
                    children: "No structured details available.",
                  }),
              ],
            }),
          ],
        },
        y(r),
      );
    }),
  });
}
export { te as default };
