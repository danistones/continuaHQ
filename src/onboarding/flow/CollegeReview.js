import { r as T, j as s } from "./BrandMark.js";
import { a as G } from "./intake.js";
import { u as K } from "./useGuide.js";
import { I as N, B } from "./ui.js";
import { I as M, S as q } from "./DocumentReading.js";
import { d as A } from "./local.js";
import { r as F, a as D } from "./estimate.js";
import { t as H } from "./model.js";

/* empty css            */

function O(n, c, r, i) {
  const u = n.draft.responses?.find((e) => e.program === c.id),
    w = c.questions.flatMap((e) => e.options),
    y = n.programRules.find((e) => e.id === c.id),
    b = A(n, c.id),
    k = b.files.filter((e) => e.uploadedAt || e.confirmedAt),
    f = [],
    t = ["points-science", "points-overall"].map((e) =>
      i?.results.find((o) => o.row.key === e),
    );
  for (const e of i?.matches ?? []) {
    const o = e.attempt;
    if (e.status !== "review" || !o?.grade || o.fileIndex === void 0) continue;
    const p = k[o.fileIndex];
    if (!p || p.target.kind !== "school") continue;
    const a = t.find((l) => l?.trace?.some((m) => m.reviewKey === e.row.key));
    f.push({
      key: a?.row.key ?? "course-review",
      check: {
        key: e.row.key,
        title: o.code + " (" + o.campus + ")",
        detail: e.detail,
      },
      note:
        e.reason === "Transfer & lab"
          ? "Confirm transfer credit and in-person lab"
          : e.reason === "Lab evidence"
            ? "Confirm in-person lab"
            : e.reason,
      references: [
        {
          index: o.fileIndex,
          label: "College transcript",
          name: p.name,
          page: o.page,
        },
      ],
    });
  }
  for (const e of r) {
    if (e.program !== c.id) continue;
    const o = w.find((m) => m.id === e.key),
      p = u?.sources?.find((m) => m.choice === e.key),
      l = (o ? M([c], n.documents, c.id, o, p) : [])
        .flatMap(({ file: m, target: h }) => {
          if (!m) return [];
          const v = e.document === m.name && e.uploadedAt === m.uploadedAt;
          if (h.kind === "school" && !p && !v) return [];
          const E = k.findIndex((S) => S.target === h),
            C =
              h.kind === "school"
                ? "College transcript"
                : h.kind === "supplemental"
                  ? h.label.split(" · ").at(-1)
                  : "TEAS report";
          return [
            { index: E, label: C, name: m.name, page: v ? e.page : void 0 },
          ];
        })
        .sort((m, h) => +!!h.page - +!!m.page);
    o && f.push({ check: e, references: l, key: o.factor });
  }
  const x = f.filter(
      (e) =>
        e.references.some((o) => o.index >= 0) &&
        b.choices.includes(e.check.key),
    ),
    g =
      i &&
      F(
        i,
        x.map((e) => e.check.key),
      );
  return [...new Set(f.map((e) => e.key))].map((e) => {
    const o = f.filter((d) => d.key === e),
      p = y?.criteria.find((d) => d.sourceKey === e),
      a = i?.results.find((d) => d.row.key === e),
      l = g?.rows.find((d) => d.key === e),
      m = x.filter((d) => d.key === e),
      h = o.filter((d) =>
        a?.trace?.some(
          (j) =>
            j.usage === "basis" &&
            d.references.some((P) => P.index === j.fileIndex) &&
            (d.note
              ? j.reviewKey === d.check.key
              : e !== "points-degree" || j.label === d.check.detail),
        ),
      ),
      v =
        !l?.scored || !h.length
          ? void 0
          : a?.countedBands
            ? H(
                a.row.value,
                a.countedBands.filter((d) =>
                  h.some(
                    (j) =>
                      w.find((P) => P.id === j.check.key)?.band ===
                      a.row.value.bands[d].label,
                  ),
                ),
              ) || void 0
            : l.documented,
      E = l ? l.projected - l.documented : 0,
      C = a?.row.value.max,
      S = e === "points-hours",
      L = S && !l?.scored && m.length && l ? C : void 0;
    return {
      key: e,
      rows: o,
      included: v ?? 0,
      scored: v !== void 0,
      possible: E,
      ceiling: L,
      title:
        l?.title ??
        p?.title ??
        (e === "course-review" ? "Course eligibility" : "Other requirements"),
      available: !!l,
      atLimit: !!m.length && !!C && l?.documented === C && !v,
      hours: S && v !== void 0 ? a?.summary : void 0,
    };
  });
}
const R = (n) => n + (n === 1 ? " pt" : " pts");
function Ce(n) {
  const c = G(n.profile.draft, n.profile.programRules),
    r = n.profile.documents.some(({ file: i }) =>
      i?.reading?.record?.courses.some((u) => u.grade),
    );
  return c
    .filter(
      (i) => (i.guideSlug && r) || n.checks.some((u) => u.program === i.id),
    )
    .map((i) =>
      i.guideSlug
        ? T.createElement(U, {
            ...n,
            plan: i,
            slug: i.guideSlug,
            multiple: c.length > 1,
            key: i.id,
          })
        : T.createElement(z, {
            ...n,
            plan: i,
            multiple: c.length > 1,
            key: i.id,
          }),
    );
}
function U({ slug: n, ...c }) {
  const { plan: r } = c,
    { guide: i, error: u } = K(r.id, n, r.digest, r.cohort);
  return !i && !u
    ? s.jsx("p", { role: "status", children: "Checking program points…" })
    : s.jsx(z, { ...c, guide: i });
}
function z({
  profile: n,
  checks: c,
  plan: r,
  multiple: i,
  guide: u,
  track: w,
}) {
  const y = T.useMemo(() => {
      if (!u) return;
      const { files: t, choices: x } = A(n, r.id);
      try {
        return D(u.program.paths[0], t, x, u.catalog, void 0, r.id);
      } catch {
        return null;
      }
    }, [u, n, r.id]),
    b = O(n, r, c, y),
    k = b.reduce((t, x) => t + x.rows.length, 0);
  if (!k) return null;
  const f = u?.catalog.guidance?.shortName ?? r.college;
  return s.jsxs("details", {
    className: "evidence-set",
    "data-group": "college",
    children: [
      s.jsxs("summary", {
        children: [
          s.jsx(N, { name: "BuildingBankBulk", size: 18 }),
          i ? f + " · " + r.name + " review" : "College review when you apply",
          s.jsx("span", { children: k }),
          s.jsx(N, { name: "chevron-right", size: 16 }),
        ],
      }),
      s.jsx("p", {
        children: y?.possible
          ? "Included points count toward your estimate. Possible points need college approval."
          : "The college confirms eligibility when you apply.",
      }),
      s.jsxs("section", {
        className: "college-review",
        children: [
          !i && s.jsxs("h4", { children: [f, " · ", r.name] }),
          r.guideSlug &&
            !y?.possible &&
            s.jsx("p", {
              children: "Points unavailable. You can still review your files.",
            }),
          b.map((t) => {
            const x = t.available && w;
            return s.jsxs(
              "section",
              {
                className: "review-criterion",
                children: [
                  s.jsxs("div", {
                    className: "review-criterion-head",
                    children: [
                      x
                        ? s.jsxs("button", {
                            type: "button",
                            onClick: () => w(r.id, t.key),
                            "aria-label":
                              "Track points for " + t.title + " · " + r.name,
                            children: [
                              t.title,
                              " ",
                              s.jsx(N, { name: "chevron-right", size: 14 }),
                            ],
                          })
                        : s.jsx("strong", { children: t.title }),
                      s.jsxs("div", {
                        children: [
                          t.scored &&
                            s.jsxs(B, {
                              tone: t.included ? "positive" : "neutral",
                              children: [R(t.included), " included"],
                            }),
                          !!t.possible &&
                            s.jsxs(B, {
                              tone: "warning",
                              children: [R(t.possible), " possible"],
                            }),
                          !!t.ceiling &&
                            s.jsxs(B, {
                              tone: "neutral",
                              children: ["Up to ", R(t.ceiling)],
                            }),
                          t.atLimit && s.jsx(B, { children: "Limit reached" }),
                        ],
                      }),
                    ],
                  }),
                  s.jsx("ul", {
                    children: t.rows.map(
                      ({ check: g, references: I, note: e }) => {
                        const o = I.map(
                            (a) => a.name + (a.page ? " · p. " + a.page : ""),
                          ),
                          p = I[0];
                        return s.jsxs(
                          "li",
                          {
                            children: [
                              s.jsxs("span", {
                                children: [
                                  g.title.split(" · ")[0],
                                  e && s.jsx("small", { children: e }),
                                  t.hours &&
                                    s.jsx("small", { children: t.hours }),
                                ],
                              }),
                              p
                                ? s.jsxs("span", {
                                    className: "review-source",
                                    children: [
                                      s.jsx(N, {
                                        name: "FileTypePdfBulk",
                                        size: 15,
                                      }),
                                      s.jsxs("span", {
                                        children: [
                                          p.label,
                                          I.length > 1
                                            ? " +" + (I.length - 1)
                                            : p.page && " · p. " + p.page,
                                        ],
                                      }),
                                      s.jsx(q, {
                                        label: g.title + " source",
                                        text: s.jsxs(s.Fragment, {
                                          children: [
                                            g.detail &&
                                              s.jsx("div", {
                                                children: g.detail,
                                              }),
                                            o.map((a, l) =>
                                              s.jsx("div", { children: a }, l),
                                            ),
                                          ],
                                        }),
                                      }),
                                    ],
                                  })
                                : s.jsx("span", {
                                    className: "review-source",
                                    children:
                                      g.key === "location"
                                        ? "Home ZIP code"
                                        : "College confirmation",
                                  }),
                            ],
                          },
                          g.key,
                        );
                      },
                    ),
                  }),
                ],
              },
              t.key,
            );
          }),
        ],
      }),
    ],
  });
}
export { Ce as default };
