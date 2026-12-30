import { components } from "./science-package.js";
import { r as n, j as r } from "./BrandMark.js";
import { g as C, U as I, V as D } from "./pdf.worker.min.js";
import { I as H } from "./ui.js";
import { f as O, n as q } from "./estimate.js";
import { I as z } from "./icon-button.js";
import { S as B } from "./grading.js";

function W(y, w, l) {
  const b = O(w);
  if (!b) return;
  const u = new Map();
  for (const m of y) {
    if (!m.str.trim() || m.transform[1] !== 0 || m.transform[2] !== 0) continue;
    const o = Math.round(m.transform[5]),
      f = u.has(o - 1) ? o - 1 : u.has(o + 1) ? o + 1 : o,
      p = u.get(f) ?? [];
    (p.push(m), u.set(f, p));
  }
  const v = [],
    i = [];
  let a;
  for (const [m, o] of [...u].sort(([f], [p]) => p - f)) {
    o.sort((p, P) => p.transform[4] - P.transform[4]);
    const f = q(o.map((p) => p.str).join(" "));
    (l === "awards" &&
      (/^(?:(?:degrees?|certificates?|credentials?) (?:awarded|conferred)|awards? (?:earned|granted)|conferred degrees?)$/.test(
        f,
      )
        ? (a = m)
        : /\b(?:program history|coursework|academic history|transfer credit|in progress|intended major|declared major|program of study|concentration)\b/.test(
            f,
          ) && (a = void 0)),
      b.test(f) &&
        (v.push(o[0]),
        a !== void 0 && a - m <= o[0].height * 12 && i.push(o[0])));
  }
  if (i.length === 1) return i[0];
  if (v.length === 1) return v[0];
}
function te({
  showIntegrity: y = true,
  load: w,
  fact: l,
  nameMatch: b,
  issuer: u,
  region: v,
}) {
  const i = n.useRef(w),
    [a, m] = n.useState(),
    [o, f] = n.useState(false),
    [p, P] = n.useState(100),
    [j, S] = n.useState(1),
    [R, N] = n.useState([]),
    E = n.useRef(null);
  n.useEffect(() => {
    let e = false,
      t;
    async function d() {
      const h = await i.current();
      if (e) return;
      t = C({
        data: new Uint8Array(h),
        useWorkerFetch: false,
        useWasm: false,
        disableFontFace: true,
        verbosity: D.ERRORS,
        maxImageSize: 24e6,
      });
      const c = await t.promise;
      if (e) return;
      if (!c.numPages || c.numPages > 40) throw Error();
      const x = await Promise.all(
        Array.from({ length: c.numPages }, async (F, T) => {
          const k = (await c.getPage(T + 1)).getViewport({ scale: 1 });
          if (
            !Number.isFinite(k.height / k.width) ||
            k.height / k.width > 6 ||
            k.height / k.width < 0.15
          )
            throw Error();
          return k.width / k.height;
        }),
      );
      e || (N(x), m(c));
    }
    return (
      d().catch(() => {
        e || f(true);
      }),
      () => {
        ((e = true), t?.destroy());
      }
    );
  }, []);
  function s(e) {
    const t = E.current,
      d = t?.children[e - 1];
    if (!t || !d) return;
    const h = d.querySelector("mark"),
      c = h
        ? h.getBoundingClientRect().top -
          t.getBoundingClientRect().top +
          t.scrollTop -
          t.clientHeight * 0.38
        : d.offsetTop - 10;
    (t.scrollTo({ top: c, left: 0 }), S(e));
  }
  if (
    (n.useEffect(() => {
      a && s(l.page ?? 1);
    }, [a, l.page, l.search]),
    n.useEffect(() => {
      a && s(j);
    }, [p]),
    o)
  )
    return r.jsx("p", {
      className: "pt-empty",
      role: "alert",
      children: "Preview unavailable. Refresh to check the latest upload.",
    });
  if (!a)
    return r.jsx("p", {
      role: "status",
      className: "pt-empty",
      children: "Checking and opening PDF\u2026",
    });
  const g = l.page && l.page > a.numPages;
  return r.jsxs(r.Fragment, {
    children: [
      r.jsxs("div", {
        className: "pt-toolbar",
        children: [
          r.jsxs("div", {
            className: "pt-tools",
            children: [
              r.jsx(z, {
                type: "button",
                size: "sm",
                icon: "ChevronLeft",
                disabled: j <= 1,
                label: "Previous page",
                onClick: () => s(j - 1),
              }),
              r.jsxs("span", { children: [j, " / ", a.numPages] }),
              r.jsx(z, {
                type: "button",
                size: "sm",
                icon: "chevron-right",
                disabled: j >= a.numPages,
                label: "Next page",
                onClick: () => s(j + 1),
              }),
            ],
          }),
          l.page &&
            !g &&
            r.jsxs("button", {
              type: "button",
              className: "pt-page-link",
              onClick: () => s(l.page),
              children: ["Source p. ", l.page],
            }),
          r.jsx(B, {
            ariaLabel: "Zoom PDF",
            value: String(p),
            options: [100, 125, 150, 200].map((e) => ({
              label: e === 100 ? "Fit" : e + "%",
              value: String(e),
            })),
            onValueChange: (e) => P(+e),
          }),
        ],
      }),
      g
        ? r.jsx("p", {
            role: "alert",
            children:
              "The cited page is unavailable. Check the original document.",
          })
        : null,
      r.jsx("div", {
        className: "pt-pages",
        ref: E,
        role: "region",
        tabIndex: 0,
        "aria-label": "Scrollable PDF",
        onScroll: (e) => {
          const t = e.currentTarget,
            d = Array.from(t.children).findIndex(
              (h) =>
                h.offsetTop + h.clientHeight >
                t.scrollTop + t.clientHeight * 0.35,
            );
          d !== -1 && S(d + 1);
        },
        children: R.map((e, t) =>
          r.jsx(
            A,
            {
              pdf: a,
              index: t + 1,
              zoom: p,
              ratio: e,
              region: t + 1 === v?.page ? v : void 0,
              search:
                t + 1 === l.page &&
                !l.marks?.some(
                  (m2) =>
                    m2.course.page === l.page && m2.course.code === l.search,
                )
                  ? l.search
                  : void 0,
              section: l.section,
              marks: l.marks,
              focus: t + 1 === l.page ? l.search : void 0,
            },
            t,
          ),
        ),
      }),
      y &&
        r.jsxs("details", {
          className: "pt-integrity",
          children: [
            r.jsxs("summary", {
              children: [
                r.jsx(H, { name: "ShieldBulk", size: 15 }),
                "File integrity checked \xB7 Issuer unverified",
              ],
            }),
            r.jsx("p", {
              children:
                "The PDF matches the bytes saved at upload. Only the issuer or a trusted verification service can confirm authenticity.",
            }),
            r.jsxs("p", {
              children: [
                u ? "Institution read as " + u + ". " : "",
                b === "different"
                  ? "Name differs from the profile. Check ownership."
                  : !b || b === "unknown"
                    ? "Name unavailable for matching."
                    : "Name matches a profile spelling.",
              ],
            }),
          ],
        }),
    ],
  });
}
function A({
  pdf: y,
  index: w,
  zoom: l,
  ratio: b,
  search: u,
  section: v,
  region: i,
  marks,
  focus,
}) {
  const a = n.useRef(null),
    m = n.useRef(null),
    o = n.useRef(""),
    [f, p] = n.useState(false),
    [P, j] = n.useState(0),
    [S, R] = n.useState(),
    [N, E] = n.useState(false);
  return (
    n.useEffect(() => {
      const s = a.current,
        g = new ResizeObserver(() => j(s.clientWidth)),
        e = new IntersectionObserver(([t]) => p(t.isIntersecting), {
          root: s.parentElement,
          rootMargin: "360px",
        });
      return (
        e.observe(s),
        g.observe(s),
        () => {
          (e.disconnect(), g.disconnect());
        }
      );
    }, []),
    n.useEffect(() => {
      const s = m.current;
      let g = false,
        e;
      if (!f || !P) {
        s.width = s.height = 0;
        return;
      }
      E(false);
      async function t() {
        const d = await y.getPage(w);
        if (g) return;
        const h =
            Math.min(
              P * Math.min(2, Math.max(1.5, devicePixelRatio)),
              2200,
              Math.sqrt(5e6 * b),
            ) / d.getViewport({ scale: 1 }).width,
          c = d.getViewport({ scale: h });
        ((s.width = Math.ceil(c.width)), (s.height = Math.ceil(c.height)));
        const x = d.render({ canvas: s, viewport: c });
        ((e = () => x.cancel()), await x.promise);
      }
      return (
        t().catch(() => {
          g || E(true);
        }),
        () => {
          ((g = true), e?.());
        }
      );
    }, [f, P, y, w]),
    n.useEffect(() => {
      if ((R(void 0), u || (o.current = ""), !u || !f)) return;
      let s = false;
      async function g() {
        const e = await y.getPage(w),
          t = e.getViewport({ scale: 1 });
        if (t.rotation !== 0) throw Error();
        const d = await e.getTextContent(),
          h = W(
            d.items.flatMap((T) => ("str" in T ? [T] : [])),
            u,
            v,
          );
        if (s) return;
        if (!h && !i) {
          R(null);
          return;
        }
        const c = h
          ? (I.transform(t.transform, h.transform)[5] - h.height * 0.35) /
            t.height
          : i.top + i.height / 2;
        if (c < 0 || c > 1) {
          R(null);
          return;
        }
        R(h ? c : null);
        const x = a.current,
          F = x?.parentElement;
        x &&
          F &&
          o.current !== u &&
          ((F.scrollTop =
            x.offsetTop + c * x.clientHeight - F.clientHeight * 0.38),
          (o.current = u));
      }
      return (
        g().catch(() => {
          s || R(null);
        }),
        () => {
          s = true;
        }
      );
    }, [f, y, w, u, v, i]),
    r.jsxs("div", {
      className: "pt-sheet",
      ref: a,
      style: { width: l + "%", aspectRatio: b },
      children: [
        r.jsx("canvas", { ref: m, "aria-label": "PDF page " + w }),
        marks?.length > 0 &&
          r.jsx(CourseLayer, { pdf: y, index: w, active: f, marks, focus }),
        typeof S == "number" &&
          r.jsx("mark", {
            "aria-label": "Matching text row",
            style: { top: S * 100 + "%" },
          }),
        S === null &&
          i &&
          !N &&
          r.jsx("mark", {
            "aria-label": "Matching document block",
            style: {
              left: i.left * 100 + "%",
              top: i.top * 100 + "%",
              width: i.width * 100 + "%",
              height: i.height * 100 + "%",
              transform: "none",
            },
          }),
        (N || (S === null && !i)) &&
          r.jsx("span", {
            className: "pt-paper-note",
            children: N
              ? "Page could not be rendered"
              : "Page reference only \xB7 No unique text match",
          }),
      ],
    })
  );
}
const { CourseLayer } = components({ React: n });
export { te as default };
