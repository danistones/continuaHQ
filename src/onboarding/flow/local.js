import { g as _i, S as Pi, D as Ls } from "./pool.js";
import { createReview } from "./science-package.js";
import {
  components,
  packageModel,
  marksFor,
  shortTitle,
} from "./science-package.js";
import { s as scoreBand, t as scoreTally } from "./model.js";

import { b as _t, a as De } from "./index.js";
import { r as u, j as n, B as Os } from "./BrandMark.js";
import {
  r as Wt,
  S as Ge,
  D as Le,
  u as hi,
  b as pi,
  c as mi,
  p as fi,
  g as gi,
  d as xi,
  e as yi,
  F as vi,
  I as Te,
  C as it,
} from "./grading.js";
import { a as te } from "./paginated_query_client.js";
import {
  a as B,
  P as Fe,
  S as We,
  I as G,
  T as ki,
  B as fe,
  f as wn,
} from "./ui.js";

import { p as zs } from "./guideRoutes.js";

import {
  d as Jt,
  S as Rn,
  a as Fs,
  h as Bs,
  p as Xe,
  b as kt,
  e as Re,
  s as Ai,
  R as Ds,
  r as Ri,
  t as Ui,
  c as Oi,
  f as Ti,
  m as Mi,
} from "./DocumentReading.js";

import { d as Se, u as Ue, e as ot } from "./use_queries.js";
import { C as Pt } from "./errors.js";
import {
  c as qs,
  a as Cn,
  p as gt,
  b as Yn,
  d as Wi,
  e as Ks,
  f as Un,
  r as qi,
  g as at,
  h as Ki,
  s as Bt,
  j as Vi,
  k as $i,
  v as On,
  l as Gi,
  m as Hi,
  n as ln,
  o as Qe,
  q as Yi,
  t as Ji,
  u as Zi,
} from "./setup.js";
import {
  t as Tn,
  a as Mn,
  u as Xi,
  b as Qi,
  c as eo,
  g as to,
  C as no,
  d as so,
  e as ro,
  f as io,
  h as oo,
  i as ao,
  j as lo,
  S as zn,
  k as co,
  l as uo,
  m as ho,
} from "./SchoolPicker.js";
import {
  l as po,
  o as Vs,
  g as Ve,
  s as Et,
  a as He,
  p as Ln,
  c as mo,
  b as be,
  d as fo,
  e as St,
  f as go,
  h as xo,
  w as yo,
  i as vo,
  j as ko,
} from "./intake.js";
import { g as jo, z as bo } from "./programPolicy.js";
import { T as $s } from "./tooltip.js";
import { a as Zn, u as wo } from "./useGuide.js";
import { t as It, a as Gs, b as Hs, l as Ys } from "./documentIdentity.js";
import { I as ze } from "./icon-button.js";
import { c as Co, a as So, r as _o } from "./estimate.js";
import { c as Sn } from "./transfer.js";
import { C as Js, T as Po } from "./auton.js";
import { i as Xn } from "./transferOrigins.js";

import { useUser as dr, useClerk as et } from "@clerk/react";
import { usePaginatedQuery as No } from "convex/react";
import { portal } from "../../authTarget";
import "./flow.css";
import "../documentPackage/package.css";
import "../documentPackage/review.css";
import "../documentPackage/arrival.css";
function vc(e) {
  const s = Tn(e);
  return Array.isArray(s)
    ? s.flatMap((t) =>
        typeof t?.program == "string" && typeof t?.option == "string"
          ? [{ program: t.program, option: t.option }]
          : [],
      )
    : [];
}
function kc(e) {
  const { user: s } = dr(),
    t = s?.id,
    r = t ? "continua.bsn." + t : "",
    i = De && !!e && e.draft.bsnInterests === void 0,
    [o, a] = u.useState(),
    l = u.useMemo(() => {
      if (!e || !i) return e;
      const d = o?.key === r ? o.items : vc(r);
      return {
        ...e,
        draft: { ...e.draft, bsnInterests: qs(e.draft.pathways, d) },
      };
    }, [e, i, r, o]);
  function c(d) {
    (Mn(r, d), a({ key: r, items: d }));
  }
  return { account: t, profile: l, saveLocal: i ? c : void 0 };
}
function Pn(e) {
  return !!e && !e.evidenceByProgram && e.draft.schools.includes(po);
}
function jc(e, s) {
  if (!e || e.evidenceByProgram) return e;
  if (Pn(e) && s === void 0) return;
  const t = Vs(e.draft.schools),
    r = e.programRules.map((l) => ({
      ...l,
      name: l.name ?? t.find((c) => c.id === l.id)?.name ?? l.id,
      method: l.method ?? (l.criteria.length ? "unconfirmed" : "gpa"),
    })),
    i = s?.program.paths[0],
    o = r.find((l) => l.id === Ve);
  if (
    s &&
    i &&
    Pn(e) &&
    s.program.schoolCode + ":" + i.code === Ve &&
    s.guidance.scoring &&
    i.digest &&
    Number(/-rules-(\d+)(?:-|$)/.exec(i.digest)?.[1] ?? 0) ===
      (o?.revision ?? 0)
  ) {
    const l = i.entries.find((d) => d.value.kind === "selection")?.value,
      c = i.entries.find((d) => d.value.kind === "window")?.value;
    if (
      l?.kind === "selection" &&
      (l.method === "points" || l.method === "hybrid")
    ) {
      const d = {
        id: Ve,
        name: i.name,
        revision: o?.revision ?? 0,
        method: l.method,
        guideSlug: zs,
        calculation: s.guidance.calculation,
        digest: i.digest,
        criteria: o?.criteria ?? _i(i.entries),
        requirements: o?.requirements ?? jo(i.entries),
        ...(c?.kind === "window"
          ? {
              window: {
                name: i.cohort ?? "",
                opens: c.opensOn,
                closes: c.closesOn,
              },
            }
          : {}),
      };
      o ? Object.assign(o, d) : r.push(d);
    }
  }
  const a = r.map(({ id: l }) => ({
    id: l,
    providers: l === Ve ? e.providers : [],
    courseIndex: l === Ve ? e.courseIndex : [],
    awardScope: l === Ve ? e.awardScope : void 0,
  }));
  return { ...e, programRules: r, evidenceByProgram: a };
}
const En = { zoom: 1, x: 0, y: 0 },
  nt = 0.6,
  Ct = 3;
function Dt(e, s) {
  const t = Math.max(nt, Math.min(Ct, s.zoom)),
    r = t / Math.min(e.width, e.height),
    i = e.width * r,
    o = e.height * r;
  function a(l, c) {
    const d = Math.abs(c - 1) / 2;
    return d === 0 ? 0 : Math.max(-d, Math.min(d, l));
  }
  return { width: i, height: o, zoom: t, x: a(s.x, i), y: a(s.y, o) };
}
function bc(e, s, t) {
  const r = Math.max(nt, Math.min(Ct, t)),
    i = r / s.zoom;
  return Dt(e, { zoom: r, x: s.x * i, y: s.y * i });
}
function wc({ image: e, canvas: s, crop: t, change: r, disabled: i }) {
  const o = u.useRef(null);
  u.useLayoutEffect(() => {
    const l = s.current,
      c = l?.getContext("2d");
    if (!l || !c) return;
    const d = l.width,
      { x: m, y, width: g, height: h } = Dt(e, t);
    ((c.fillStyle = "#fff"),
      c.fillRect(0, 0, d, d),
      (c.imageSmoothingQuality = "high"),
      c.drawImage(
        e,
        d * ((1 - g) / 2 + m),
        d * ((1 - h) / 2 + y),
        d * g,
        d * h,
      ));
  }, [e, s, t]);
  const a = (l) => r(bc(e, t, Math.round(l * 100) / 100));
  return n.jsxs(n.Fragment, {
    children: [
      n.jsx("canvas", {
        "aria-label":
          "Profile photo preview. Drag or use arrow keys to reposition.",
        tabIndex: 0,
        ref: s,
        width: 512,
        height: 512,
        className: "photo-crop",
        onPointerDown: (l) => {
          i ||
            !l.isPrimary ||
            l.button !== 0 ||
            (l.currentTarget.setPointerCapture(l.pointerId),
            (o.current = {
              pointer: l.pointerId,
              x: l.clientX,
              y: l.clientY,
              start: t,
            }));
        },
        onPointerMove: (l) => {
          const c = o.current;
          if (i || !c || c.pointer !== l.pointerId) return;
          const d = l.currentTarget.getBoundingClientRect().width;
          r(
            Dt(e, {
              zoom: c.start.zoom,
              x: c.start.x + (l.clientX - c.x) / d,
              y: c.start.y + (l.clientY - c.y) / d,
            }),
          );
        },
        onLostPointerCapture: () => {
          o.current = null;
        },
        onKeyDown: (l) => {
          if (i) return;
          const c = l.shiftKey ? 0.05 : 0.01,
            d = l.key === "ArrowLeft" ? -c : l.key === "ArrowRight" ? c : 0,
            m = l.key === "ArrowUp" ? -c : l.key === "ArrowDown" ? c : 0;
          (!d && !m) ||
            (l.preventDefault(),
            r(Dt(e, { zoom: t.zoom, x: t.x + d, y: t.y + m })));
        },
      }),
      n.jsx("p", {
        className: "text-fu-muted",
        children:
          t.zoom === 1 && e.width === e.height
            ? "Adjust zoom to reposition"
            : "Drag or use arrow keys to move",
      }),
      n.jsxs("div", {
        className: "photo-zoom",
        children: [
          n.jsx(B, {
            type: "button",
            variant: "secondary",
            size: "sm",
            disabled: i || t.zoom <= nt,
            "aria-label": "Zoom out",
            onClick: () => a(t.zoom - 0.1),
            children: "\u2212",
          }),
          n.jsx("input", {
            "aria-label": "Photo zoom",
            type: "range",
            min: nt,
            max: Ct,
            step: 0.01,
            disabled: i,
            style: {
              "--zoom-progress": ((t.zoom - nt) / (Ct - nt)) * 100 + "%",
            },
            value: t.zoom,
            "aria-valuetext": Math.round(t.zoom * 100) + "%",
            onChange: (l) => a(l.target.valueAsNumber),
          }),
          n.jsx(B, {
            type: "button",
            variant: "secondary",
            size: "sm",
            disabled: i || t.zoom >= Ct,
            "aria-label": "Zoom in",
            onClick: () => a(t.zoom + 0.1),
            children: "+",
          }),
          n.jsxs("span", { children: [Math.round(t.zoom * 100), "%"] }),
        ],
      }),
      n.jsx(B, {
        type: "button",
        variant: "ghost",
        size: "sm",
        disabled: i,
        onClick: () => r(En),
        children: "Reset framing",
      }),
    ],
  });
}
async function Cc(e) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(e.type))
    throw new RangeError("Choose a JPG, PNG or WebP image.");
  if (e.size > 10 * 1024 * 1024)
    throw new RangeError("Choose an image smaller than 10 MB.");
  const s = await createImageBitmap(e);
  if (!s.width || !s.height) throw (s.close(), new Error());
  return s;
}
async function Sc(e) {
  if (!e || !e.getContext("2d")) throw new Error();
  const s = await new Promise((t) => e.toBlob(t, "image/jpeg", 0.92));
  if (!s) throw new Error();
  return new File([s], "profile.jpg", { type: "image/jpeg" });
}
function Wn({ initials: e }) {
  const { user: s } = dr(),
    t = u.useRef(null),
    r = u.useRef(null),
    [i, o] = u.useState(false),
    [a, l] = u.useState(false),
    [c, d] = u.useState(null),
    [m, y] = u.useState(""),
    [g, h] = u.useState(),
    [k, C] = u.useState(En),
    x = u.useRef(null),
    w = u.useRef(null);
  u.useEffect(() => () => w.current?.abort(), []);
  const [_, f] = u.useState(),
    p = s?.hasImage ? s.imageUrl : void 0,
    b = p === _ ? void 0 : p,
    I = p ? "Change profile photo" : "Upload profile photo";
  u.useEffect(
    () => () => {
      g?.close();
    },
    [g],
  );
  function O() {
    (w.current?.abort(), d(null), l(false), r.current?.focus());
  }
  async function H(U) {
    if (!U || c) return;
    const T = new AbortController();
    ((w.current = T), l(true), y(""), d("Reading"));
    try {
      let F;
      if (typeof U == "string") {
        const v = await fetch(U, {
          credentials: "omit",
          signal: T.signal,
          referrerPolicy: "no-referrer",
        });
        if (!v.ok) throw new Error();
        F = await v.blob();
      } else F = U;
      const W = await Cc(F);
      if (T.signal.aborted) {
        W.close();
        return;
      }
      (C(En), h(W));
    } catch (F) {
      if (T.signal.aborted) return;
      if (typeof U == "string") {
        y("Choose the original photo from your device to adjust it.");
        return;
      }
      y(
        F instanceof RangeError
          ? F.message
          : "We couldn\u2019t read that image. Choose another photo.",
      );
    } finally {
      T.signal.aborted || d(null);
    }
  }
  async function M(U = false) {
    if (!(!s || c)) {
      (d("Saving"), y(""));
      try {
        const T = U ? null : await Sc(x.current);
        (await s.setProfileImage({ file: T }), f(void 0), O());
      } catch {
        y("Your photo couldn\u2019t be updated. Please try again.");
      } finally {
        d(null);
      }
    }
  }
  return n.jsxs(n.Fragment, {
    children: [
      n.jsx($s, {
        content: I,
        side: "bottom",
        children: n.jsxs("button", {
          type: "button",
          className: "setup-avatar",
          ref: r,
          "aria-label": I,
          disabled: !s || !!c,
          onClick: () => (p ? l(true) : t.current?.click()),
          children: [
            b
              ? n.jsx("img", { alt: "", src: b, onError: () => f(b) })
              : e || n.jsx(G, { name: "user", size: 22 }),
            n.jsx("span", {
              "aria-hidden": "true",
              children: n.jsx(G, { name: p ? "Edit" : "plus", size: 13 }),
            }),
          ],
        }),
      }),
      n.jsx("input", {
        hidden: true,
        ref: t,
        type: "file",
        "aria-label": "Choose profile photo",
        accept: "image/jpeg,image/png,image/webp",
        onChange: (U) => {
          const T = U.currentTarget.files?.[0];
          ((U.currentTarget.value = ""), H(T));
        },
      }),
      n.jsx(Le, {
        open: a,
        onOpenChange: (U) => {
          !U && c !== "Saving" && O();
        },
        className: "onboarding-card photo-card",
        onAfterClose: () => {
          (o(false), h(void 0), y(""));
        },
        icon: "image",
        title: i ? "Remove your photo?" : g ? "Adjust photo" : "Profile photo",
        description: i
          ? "Your initials will appear in its place."
          : "Anyone with the photo link can view it.",
        footer: n.jsxs(n.Fragment, {
          children: [
            p &&
              !g &&
              !i &&
              n.jsx(B, {
                type: "button",
                variant: "ghost",
                className: "remove-photo",
                disabled: !!c,
                onClick: () => o(true),
                children: "Remove photo",
              }),
            n.jsx(B, {
              type: "button",
              variant: "secondary",
              disabled: c === "Saving",
              onClick: () => (i ? o(false) : O()),
              children: g || i ? "Cancel" : "Done",
            }),
            i
              ? n.jsx(B, {
                  type: "button",
                  variant: "danger",
                  disabled: !!c,
                  onClick: () => M(true),
                  children: c ? "Removing\u2026" : "Remove photo",
                })
              : g &&
                n.jsx(B, {
                  type: "button",
                  disabled: !!c,
                  onClick: () => M(),
                  children: c === "Saving" ? "Saving\u2026" : "Save photo",
                }),
          ],
        }),
        children: n.jsxs("div", {
          className: "profile-photo-options",
          "data-editing": !!g,
          "aria-busy": !!c,
          children: [
            g
              ? n.jsx(wc, {
                  image: g,
                  canvas: x,
                  crop: k,
                  change: C,
                  disabled: !!c,
                })
              : b
                ? n.jsx("img", { alt: "Profile photo preview", src: b })
                : n.jsx("span", { className: "setup-avatar", children: e }),
            !i &&
              n.jsxs("div", {
                className: "photo-actions",
                children: [
                  b &&
                    !g &&
                    n.jsx(B, {
                      type: "button",
                      leading: n.jsx(G, { name: "Edit", size: 16 }),
                      disabled: !!c,
                      onClick: () => H(b),
                      children: "Adjust photo",
                    }),
                  n.jsx(B, {
                    type: "button",
                    disabled: !!c,
                    variant: g ? "ghost" : "secondary",
                    leading: n.jsx(G, { name: "image", size: 16 }),
                    onClick: () => t.current?.click(),
                    children:
                      c === "Reading"
                        ? "Reading\u2026"
                        : g
                          ? "Choose another photo"
                          : p
                            ? "Replace photo"
                            : "Choose photo",
                  }),
                  !g &&
                    n.jsx("small", {
                      children: "JPG, PNG or WebP \xB7 Up to 10 MB",
                    }),
                ],
              }),
            m &&
              n.jsx("p", {
                className: "text-fu-negative-text",
                role: "alert",
                children: m,
              }),
          ],
        }),
      }),
    ],
  });
}
const _c = u.forwardRef(function (s, t) {
  const {
      render: r,
      className: i,
      style: o,
      initialFocus: a,
      finalFocus: l,
      ...c
    } = s,
    d = Xi(),
    m = Qi(),
    y = d.useState("mounted"),
    g = d.useState("open"),
    h = d.useState("openMethod"),
    k = d.useState("instantType"),
    C = d.useState("popupProps"),
    x = d.useState("transitionStatus"),
    w = d.useState("inputInsidePopup"),
    _ = d.useState("inputElement"),
    f = d.useState("modal"),
    p = d.useState("id"),
    b = eo(),
    I = c.id ?? (w ? to(p) : void 0);
  (hi(
    () => (
      d.set("popupElementId", d.context.popupRef.current?.id || I),
      () => {
        d.set("popupElementId", void 0);
      }
    ),
    [d, I],
  ),
    pi({
      open: g,
      ref: d.context.popupRef,
      onComplete() {
        g && d.context.onOpenChangeComplete?.(true);
      },
    }));
  const O = {
      open: g,
      side: m.side,
      align: m.align,
      anchorHidden: m.anchorHidden,
      transitionStatus: x,
      empty: b,
      instant: k,
    },
    H = mi("div", s, {
      state: O,
      ref: [t, d.context.popupRef, d.useStateSetter("popupElement")],
      props: [
        C,
        {
          id: I,
          role: w ? "dialog" : "presentation",
          onFocus(W) {
            const v = gi(W.nativeEvent);
            h !== "touch" &&
              (xi(d.state.listElement, v) || v === W.currentTarget) &&
              d.context.inputRef.current?.focus();
          },
        },
        yi(x),
        c,
      ],
      stateAttributesMapping: fi,
    }),
    U =
      a === void 0
        ? w
          ? (W) => (W === "touch" ? d.context.popupRef.current : _)
          : false
        : a,
    T = l ?? (w ? void 0 : false),
    F = !w || f;
  return n.jsx(vi, {
    store: d.interactions,
    disabled: !y,
    modal: F,
    openInteractionType: h,
    initialFocus: U,
    returnFocus: T,
    getInsideElements: () => [
      d.context.startDismissRef.current,
      d.context.endDismissRef.current,
    ],
    children: n.jsxs(u.Fragment, {
      children: [H, F && n.jsx(no, { ref: d.context.endDismissRef })],
    }),
  });
});
function Mr(e, s, t, r, i) {
  if (
    !(!e || !t || !/^[a-z]{2}$/i.test(r) || !/^\d{5}(-\d{4})?$/.test(i)) &&
    ![e, t, s].some((o) => o.length > 160)
  )
    return { street: e, unit: s, city: t, state: r.toUpperCase(), zip: i };
}
function Pc(e, s = "") {
  if (e.length > 600) return;
  const t = e
    .trim()
    .split(/\s*(?:,|\r?\n)\s*/)
    .filter(Boolean);
  /^(US|USA|United States)$/i.test(t.at(-1) ?? "") && t.pop();
  const r = t.pop()?.match(/^(?:(.+)\s+)?([a-z]{2})\s+(\d{5}(?:-\d{4})?)$/i);
  if (!r) return;
  const i = r[1]?.trim() || t.pop();
  if (!i || t.length < 1 || t.length > 2) return;
  const [o, a] = t;
  if (!(
    !/\d/.test(o) ||
    (a && !/^(?:(?:ap(?:t|artment)|unit|suite|ste|floor|fl)\b|#)/i.test(a))
  ))
    return Mr(o, a || s, i, r[2], r[3]);
}
function Ec(e, s = "") {
  if (e?.country_code?.toUpperCase() !== "US") return;
  const t = e.address_line1?.trim();
  if (!(!t || !/\d/.test(t)))
    return Mr(
      t,
      e.address_line2?.trim() || s,
      e.address_level2?.trim() ?? "",
      e.address_level1?.trim() ?? "",
      e.postcode?.trim() ?? "",
    );
}
function Ic(e) {
  const s = e.trim();
  return !zr ||
    !/^\d/.test(s) ||
    /[,\n#@]|\b(?:apartment|apt|unit|ste|suite|floor|fl)\b/i.test(s)
    ? ""
    : s.length >= 3 && s.length <= 160
      ? s
      : "";
}
const zr = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
async function Nc() {
  const { AddressAutofillCore: e, SessionToken: s } = await (async () => {
    const { AddressAutofillCore: t, SessionToken: r } =
      await import("./index-esm.js");
    return { AddressAutofillCore: t, SessionToken: r };
  })();
  return {
    client: new e({
      accessToken: zr,
      country: "us",
      language: "en",
      streets: false,
      limit: 4,
    }),
    sessionToken: new s(),
  };
}
function Ac({ kind: e, value: s, change: t, ...r }) {
  const i = e + "-street",
    [o, a] = u.useState(""),
    [l, c] = u.useState([]),
    [d, m] = u.useState(""),
    [y, g] = u.useState(false),
    h = u.useRef(null),
    k = u.useRef(null),
    C = u.useRef(null),
    x = "Suggestions unavailable. Enter the address manually.";
  function w() {
    (c([]), a(""), m(""), g(false), k.current?.abort());
  }
  (u.useEffect(() => () => k.current?.abort(), []),
    u.useEffect(() => {
      if (!o || !zr) return;
      const p = new AbortController(),
        { signal: b } = p,
        I = window.setTimeout(async () => {
          try {
            const O = h.current ?? (await Nc());
            if (b.aborted) return;
            h.current = O;
            const H = await O.client.suggest(o, {
              sessionToken: O.sessionToken,
              signal: b,
            });
            if (b.aborted) return;
            const M = H.suggestions.filter((U) => O.client.canRetrieve(U));
            (c(M),
              M.length ||
                m("No suggestions. You can enter the address manually."));
          } catch {
            b.aborted || m(x);
          }
        }, 280);
      return () => {
        (clearTimeout(I), p.abort());
      };
    }, [o]));
  async function _(p) {
    const b = h.current;
    if (!b) return;
    (w(), (h.current = null));
    const I = new AbortController();
    k.current = I;
    const { signal: O } = I;
    g(true);
    try {
      const H = await b.client.retrieve(p, {
        sessionToken: b.sessionToken,
        signal: O,
      });
      if (O.aborted || !C.current?.matches(":focus:enabled")) return;
      const M = Ec(H.features[0]?.properties, s.unit);
      if (!M) {
        m("Incomplete suggestion. Enter the address manually.");
        return;
      }
      (t(M),
        requestAnimationFrame(() => {
          C.current === document.activeElement &&
            document.getElementById(e + "-unit")?.focus();
        }));
    } catch {
      O.aborted || m(x);
    } finally {
      O.aborted || g(false);
    }
  }
  const f = {
    ...r,
    className: "setup-street",
    id: i,
    label: e === "mailing" ? "Street address or PO Box" : "Street address",
    required: true,
    maxLength: 160,
    placeholder: "Type or paste full address",
    autoComplete: "section-" + e + " address-line1",
    trailing: y
      ? n.jsx("span", {
          className: "sync-busy",
          role: "status",
          "aria-label": "Getting address",
        })
      : void 0,
    onPaste(p) {
      const b = p.currentTarget;
      if (
        b.value &&
        (b.selectionStart !== 0 || b.selectionEnd !== b.value.length)
      )
        return;
      const I = Pc(p.clipboardData.getData("text/plain"), s.unit);
      I && (p.preventDefault(), w(), t(I));
    },
    onBlur(p) {
      (w(), (h.current = null));
      const b = Cn(p.target.value);
      b !== p.target.value && t({ ...s, street: b });
    },
  };
  return n.jsxs(so, {
    items: l,
    value: null,
    inputValue: s.street,
    filter: null,
    itemToStringLabel: (p) => p.feature_name,
    open: !!l.length || !!d,
    onOpenChange: (p, b) => {
      !p && b.reason !== "item-press" && w();
    },
    onInputValueChange: (p, b) => {
      b.reason === "input-change" &&
        (w(),
        t({ ...s, street: p }),
        document.activeElement === C.current && a(Ic(p)));
    },
    onValueChange: (p) => {
      p && _(p);
    },
    children: [
      n.jsx(ro, {
        id: i,
        ref: C,
        render: n.jsx(Te, { ...f }),
        onKeyDown: (p) => {
          p.key === "Escape" && w();
        },
      }),
      n.jsx(io, {
        children: n.jsx(oo, {
          className: "address-results",
          sideOffset: 6,
          align: "start",
          children: n.jsxs(_c, {
            className: "address-popup",
            children: [
              n.jsx(ao, {
                "aria-label": "Address suggestions",
                children: (p) =>
                  n.jsxs(
                    lo,
                    {
                      value: p,
                      children: [
                        n.jsx("span", { children: p.feature_name }),
                        n.jsx("small", { children: p.description }),
                      ],
                    },
                    p.mapbox_id || p.action.id,
                  ),
              }),
              d && n.jsx("p", { role: "status", children: d }),
              n.jsx("small", { children: "Powered by Mapbox" }),
            ],
          }),
        }),
      }),
    ],
  });
}
function st(e, s) {
  return e === s
    ? { "aria-invalid": true, "aria-describedby": "setup-feedback" }
    : {};
}
function Rc({ names: e, problem: s, update: t }) {
  const r = u.useRef(null);
  function i(o, a, l) {
    t(e.map((c, d) => (d === o ? { ...c, [a]: l } : c)));
  }
  return n.jsxs("div", {
    className: "other-names",
    role: "group",
    "aria-label": "Other names used",
    children: [
      n.jsxs("div", {
        className: "other-heading",
        children: [
          n.jsx("div", {
            children: n.jsx("small", {
              children: "Have a different name on your documents?",
            }),
          }),
          n.jsx("div", {
            ref: r,
            children: n.jsx(B, {
              type: "button",
              variant: "secondary",
              size: "sm",
              leading: n.jsx(G, { name: "plus", size: 15 }),
              onClick: () => {
                (t([...e, { firstName: "", lastName: "" }]),
                  requestAnimationFrame(() =>
                    document.getElementById("other-first-" + e.length)?.focus(),
                  ));
              },
              children: "Add name",
            }),
          }),
        ],
      }),
      e.map((o, a) =>
        n.jsxs(
          "div",
          {
            className: "other-row",
            role: "group",
            "aria-label": "Other name " + (a + 1),
            children: [
              n.jsx(Te, {
                id: "other-first-" + a,
                ...st(s, "other-first-" + a),
                label: "First name",
                autoComplete: "off",
                maxLength: 160,
                value: o.firstName,
                onChange: (l) => i(a, "firstName", l.target.value),
              }),
              n.jsx(Te, {
                id: "other-last-" + a,
                ...st(s, "other-last-" + a),
                label: "Last name",
                autoComplete: "off",
                maxLength: 160,
                value: o.lastName,
                onChange: (l) => i(a, "lastName", l.target.value),
              }),
              n.jsx(B, {
                type: "button",
                variant: "ghost",
                size: "sm",
                "aria-label": "Remove other name " + (a + 1),
                onClick: () => {
                  (t(e.filter((l, c) => a !== c)),
                    r.current?.querySelector("button")?.focus());
                },
                children: n.jsx(G, { name: "Trash", size: 17 }),
              }),
            ],
          },
          a,
        ),
      ),
    ],
  });
}
const Uc = [
  ["same", "Same as mailing"],
  ["street", "Street address"],
  ["box", "PO Box"],
];
function Oc({
  data: e,
  problem: s,
  report: t,
  email: r,
  editing: i,
  locked: o,
  change: a,
}) {
  const [l, c] = u.useState(() =>
      e.physical
        ? !e.physical.unit && gt(e.physical.street) !== null
          ? "box"
          : "street"
        : "same",
    ),
    d = u.useRef({ street: Yn(), box: { ...Yn(), street: "PO Box" } });
  function m(h) {
    (l !== "same" && e.physical && (d.current[l] = e.physical),
      c(h),
      a({ physical: h === "same" ? null : d.current[h] }));
  }
  const y = (h) => {
      const k = e[h],
        C = h === "physical" && l === "box",
        x = gt(k.street) !== null,
        w = qi(e),
        _ = k.boxName || w[0],
        f = !!_ && !w.includes(_),
        p = (b, I, O, H = "") =>
          n.jsx(Te, {
            id: h + "-" + b,
            label: I,
            ...st(s, h + "-" + b),
            required: b !== "unit" && b !== "boxStreet",
            placeholder:
              b === "unit" || b === "boxStreet"
                ? "Optional"
                : b === "state"
                  ? "CA"
                  : void 0,
            className: H,
            inputMode: b === "zip" ? "numeric" : void 0,
            maxLength: b === "state" ? 2 : b === "zip" ? 10 : 160,
            autoComplete: O === "off" ? "off" : "section-" + h + " " + O,
            value: k[b] ?? "",
            onBlur: (M) => {
              const U = b === "zip" ? Ki(M.target.value) : Cn(M.target.value);
              U !== M.target.value && a({ [h]: { ...k, [b]: U } });
            },
            onChange: (M) =>
              a({
                [h]: {
                  ...k,
                  [b]:
                    b === "state"
                      ? M.target.value.toUpperCase()
                      : M.target.value,
                },
              }),
          });
      return n.jsxs("div", {
        className: "setup-address",
        children: [
          C
            ? n.jsx(Te, {
                id: "physical-street",
                label: "PO Box number",
                ...st(s, "physical-street"),
                required: true,
                autoComplete: "off",
                inputMode: "numeric",
                maxLength: 153,
                value: gt(k.street) ?? "",
                onChange: (b) => {
                  const I = b.target.value,
                    O = gt(I) ?? I.replace(/^\s*#?\s*/, "");
                  a({ physical: { ...k, street: "PO Box " + O } });
                },
              })
            : n.jsxs(n.Fragment, {
                children: [
                  n.jsx(
                    Ac,
                    {
                      kind: h,
                      value: k,
                      ...st(s, h + "-street"),
                      change: (b) => a({ [h]: b }),
                    },
                    h,
                  ),
                  p(
                    "unit",
                    "Apt, suite or unit",
                    "address-line2",
                    "setup-unit",
                  ),
                ],
              }),
          x &&
            n.jsxs("div", {
              className:
                "box-recipient " + (C ? "setup-recipient" : "setup-full"),
              children: [
                n.jsx("label", {
                  htmlFor: h + "-boxName",
                  children: "Name on PO Box",
                }),
                n.jsx(Ge, {
                  id: h + "-boxName",
                  className: "recipient-picker",
                  feedbackId: s === h + "-boxName" ? "setup-feedback" : void 0,
                  ariaLabel: "Name on PO Box",
                  value: _,
                  options: [...(f ? [_] : []), ...w].map((b) => ({
                    value: b,
                    label: b || "Your legal name",
                  })),
                  onValueChange: (b) =>
                    a({ [h]: { ...k, boxName: b === w[0] ? void 0 : b } }),
                }),
              ],
            }),
          p("city", "City", "address-level2", "setup-city"),
          p("state", "State", "address-level1"),
          p("zip", "ZIP code", "postal-code"),
          x &&
            n.jsxs(n.Fragment, {
              children: [
                n.jsxs("details", {
                  className: "setup-full box-street",
                  open: k.boxStreet !== void 0 || void 0,
                  children: [
                    n.jsx("summary", {
                      children: "Post office street addressing (optional)",
                    }),
                    n.jsx("small", {
                      children:
                        "Only use this if your post office offers it. We\u2019ll add the box number as the unit.",
                    }),
                    p("boxStreet", "Post office street address", "off"),
                  ],
                }),
                gt(k.street) &&
                  n.jsx("div", {
                    className: "setup-full postal-label",
                    children: at(k, e).map((b, I) =>
                      n.jsx("span", { children: b }, I),
                    ),
                  }),
              ],
            }),
        ],
      });
    },
    g = (h) => ({
      id: h,
      ...st(s, h),
      value: e[h],
      maxLength: 160,
      required: h !== "preferredFirstName",
      onBlur: (k) => {
        const C = k.target.value,
          x = h === "phone" ? Un(C) : Cn(C);
        x !== C && a({ [h]: x });
      },
      onChange: (k) => a({ [h]: k.target.value }),
    });
  return n.jsxs("div", {
    className: "personal-fields",
    onBlurCapture: (h) => {
      const k = h.target,
        C = k.closest(".other-row");
      C
        ? C.contains(h.relatedTarget) ||
          t(Array.from(C.querySelectorAll("input"), (x) => x.id))
        : k instanceof HTMLInputElement &&
          k.value.trim() &&
          !["checkbox", "radio", "file"].includes(k.type) &&
          t([k.id]);
    },
    children: [
      n.jsxs("section", {
        className: "personal-group",
        "aria-labelledby": "name-heading",
        children: [
          n.jsx("h2", { id: "name-heading", children: "Name" }),
          n.jsxs("div", {
            children: [
              n.jsxs("div", {
                className: "mobile-picture",
                children: [
                  n.jsx(Wn, {
                    initials: (e.firstName[0] || "") + (e.lastName[0] || ""),
                  }),
                  n.jsxs("span", {
                    children: [
                      "Profile photo ",
                      n.jsx("small", { children: "Optional" }),
                    ],
                  }),
                ],
              }),
              n.jsxs("div", {
                className: "setup-names",
                children: [
                  n.jsx(Te, {
                    label: "Legal first name",
                    autoComplete: "given-name",
                    ...g("firstName"),
                  }),
                  n.jsx(Te, {
                    label: "Legal last name",
                    autoComplete: "family-name",
                    ...g("lastName"),
                  }),
                  n.jsx(Te, {
                    label: "Preferred first name",
                    autoComplete: "nickname",
                    placeholder: "Optional",
                    ...g("preferredFirstName"),
                  }),
                ],
              }),
              n.jsx(Rc, {
                problem: s,
                names: e.otherNames ?? [],
                update: (h) => a({ otherNames: h }),
              }),
            ],
          }),
        ],
      }),
      n.jsxs("section", {
        className: "personal-group",
        "aria-labelledby": "contact-heading",
        children: [
          n.jsx("h2", { id: "contact-heading", children: "Contact" }),
          n.jsxs("div", {
            children: [
              n.jsxs("div", {
                className: "setup-pair",
                children: [
                  n.jsx(Te, {
                    label: "Phone number",
                    type: "tel",
                    autoComplete: "tel",
                    placeholder: "(000) 000-0000",
                    ...g("phone"),
                    maxLength: 32,
                  }),
                  n.jsx(Te, {
                    label: "Date of birth",
                    type: "date",
                    autoComplete: "bday",
                    ...g("dateOfBirth"),
                  }),
                ],
              }),
              r &&
                n.jsxs("div", {
                  className: "verified-email",
                  children: [
                    n.jsx(G, { name: "CircleCheck", size: 15 }),
                    " ",
                    n.jsxs("span", { children: ["Verified email \xB7 ", r] }),
                  ],
                }),
            ],
          }),
        ],
      }),
      n.jsxs("section", {
        className: "personal-group",
        "aria-labelledby": "mailing-heading",
        children: [
          n.jsx("h2", { id: "mailing-heading", children: "Mailing address" }),
          y("mailing"),
        ],
      }),
      n.jsxs("section", {
        className: "personal-group",
        "aria-labelledby": "physical-heading",
        children: [
          n.jsx("h2", { id: "physical-heading", children: "Physical address" }),
          n.jsxs("div", {
            children: [
              n.jsx("div", {
                className: "physical-options",
                role: "radiogroup",
                "aria-labelledby": "physical-heading",
                children: Uc.map(([h, k]) =>
                  n.jsxs(
                    "label",
                    {
                      children: [
                        n.jsx("input", {
                          type: "radio",
                          name: "physical-address",
                          id: "physical-" + (h === "street" ? "different" : h),
                          value: h,
                          checked: l === h,
                          onChange: () => m(h),
                        }),
                        k,
                      ],
                    },
                    h,
                  ),
                ),
              }),
              e.physical && y("physical"),
            ],
          }),
        ],
      }),
      n.jsxs("section", {
        className: "personal-group",
        "aria-labelledby": "permission-heading",
        children: [
          n.jsxs("h2", {
            id: "permission-heading",
            children: [
              "Permissions",
              !i && n.jsx("small", { children: "Required" }),
            ],
          }),
          n.jsxs("div", {
            className: "setup-consent",
            children: [
              n.jsx(it, {
                id: "contactConsent",
                label:
                  "I agree that Continua may contact me by email or phone about my student account and applications.",
                disabled: !!o?.contactConsent,
                checked: e.contactConsent,
                onCheckedChange: (h) => a({ contactConsent: h }),
              }),
              n.jsx(it, {
                id: "documentConsent",
                label:
                  "I authorize Continua to store my documents and send each new PDF to Reducto to read and check my records.",
                disabled: !!o?.documentConsent,
                checked: !!e.documentConsent,
                onCheckedChange: (h) => a({ documentConsent: h }),
              }),
              o
                ? n.jsx("small", {
                    children:
                      "These permissions are required while you have pathways with full access. Remove those pathways before changing permissions.",
                  })
                : i &&
                  n.jsx("small", {
                    children:
                      "Clearing document permission and saving stops future uploads and ends program access to your record.",
                  }),
            ],
          }),
        ],
      }),
    ],
  });
}
function Tc({ editing: e, data: s, change: t, rules: r }) {
  const i = s.pathways,
    o = s.schools.filter(
      (a) => i.filter((l) => l.startsWith(a + ":")).length !== 1,
    ).length;
  return n.jsxs(n.Fragment, {
    children: [
      s.schools.length > 0 &&
        n.jsxs("div", {
          className: "pathway-lead",
          children: [
            n.jsx("p", { children: "Select one pathway per college." }),
            s.schools.length > 1 &&
              n.jsxs("span", {
                role: "status",
                children: [
                  s.schools.length - o,
                  " of ",
                  s.schools.length,
                  " ",
                  "colleges with a pathway",
                ],
              }),
          ],
        }),
      !s.schools.length &&
        n.jsx("p", {
          className: "setup-info",
          children: "Choose a college first.",
        }),
      Et(s.schools).map((a) => {
        const l = (d) => d.startsWith(a.id + ":"),
          c = i.filter(l);
        return n.jsxs(
          "section",
          {
            className: "pathway-school",
            "aria-labelledby": "paths-" + a.id,
            children: [
              n.jsxs("h2", {
                id: "paths-" + a.id,
                children: [n.jsx(zn, { school: a }), a.name],
              }),
              c.length > 1 &&
                n.jsx("p", {
                  className: "setup-hint",
                  role: "status",
                  children:
                    "Two pathways were saved here. Select the one to keep.",
                }),
              n.jsx("div", {
                className: "setup-list",
                role: "radiogroup",
                "aria-labelledby": "paths-" + a.id,
                children: He(
                  { schools: [a.id], pathways: Vs([a.id]).map((d) => d.id) },
                  r,
                ).map((d) => {
                  const m = c.length === 1 && c[0] === d.id,
                    y = s.bsnInterests === void 0 ? [] : Wi(d.id),
                    g = Ks(d.id, s.bsnInterests),
                    h = d.cohorts ?? [],
                    k = s.cohorts?.find((f) => f.program === d.id)?.name,
                    C = h.find((f) => f.name === k),
                    x = k && d.cohort === k && !C,
                    w = (s.cohorts ?? []).filter((f) => f.program !== d.id);
                  function _(f) {
                    return f ? [...w, { program: d.id, name: f }] : w;
                  }
                  return n.jsxs(
                    "div",
                    {
                      className: "setup-pathway",
                      children: [
                        n.jsxs("label", {
                          className: "setup-option",
                          "data-selected": m,
                          "data-muted": !m && c.length === 1,
                          children: [
                            n.jsx("input", {
                              type: "radio",
                              className: "sr-only",
                              name: "pathway-" + a.id,
                              "aria-label": d.name,
                              disabled: d.unavailable,
                              checked: m,
                              onChange: () =>
                                t({
                                  cohorts: _(
                                    k ?? (h.length === 1 ? h[0].name : void 0),
                                  ),
                                  pathways: [...i.filter((f) => !l(f)), d.id],
                                }),
                            }),
                            n.jsx(ki, {
                              icon: d.id.endsWith(":adn")
                                ? "BookBulk"
                                : "Stack2",
                            }),
                            n.jsxs("span", {
                              className: "grow",
                              children: [
                                n.jsx("strong", { children: d.name }),
                                n.jsx("small", {
                                  children: d.unavailable
                                    ? "Unavailable"
                                    : d.description,
                                }),
                                !m &&
                                  y.length > 0 &&
                                  n.jsx("small", {
                                    className: "bsn-available",
                                    children: "BSN pathway available",
                                  }),
                                !m &&
                                  h.length === 1 &&
                                  n.jsx("small", { children: Zn(h[0]) }),
                                !m &&
                                  h.length > 1 &&
                                  n.jsxs("small", {
                                    children: [h.length, " cohorts available"],
                                  }),
                              ],
                            }),
                            n.jsx("span", {
                              "aria-hidden": "true",
                              className: "pathway-dot",
                            }),
                          ],
                        }),
                        m &&
                          n.jsxs("div", {
                            className: "setup-cohort",
                            children: [
                              h.length || k
                                ? n.jsxs("div", {
                                    className: "pathway-setting",
                                    children: [
                                      n.jsx("span", {
                                        className: "font-medium",
                                        children: "Entry cohort",
                                      }),
                                      n.jsx(Ge, {
                                        ariaLabel:
                                          "Entry cohort for " +
                                          d.name +
                                          " at " +
                                          a.name,
                                        className: "setup-term",
                                        value: k ?? "",
                                        options: [
                                          ...(C
                                            ? []
                                            : [
                                                {
                                                  value: k ?? "",
                                                  label: k
                                                    ? k +
                                                      (x
                                                        ? " \xB7 Closed"
                                                        : " \xB7 Unavailable")
                                                    : "Choose a cohort",
                                                },
                                              ]),
                                          ...h.map((f) => ({
                                            value: f.name,
                                            label: f.name,
                                          })),
                                        ],
                                        onValueChange: (f) =>
                                          t({ cohorts: _(f) }),
                                      }),
                                      n.jsx("small", {
                                        role: "status",
                                        children: C
                                          ? Zn({ ...C, name: "" })
                                          : x
                                            ? "Applications have closed."
                                            : k
                                              ? "Choose another cohort or remove this pathway."
                                              : "Select a term to see application dates.",
                                      }),
                                    ],
                                  })
                                : n.jsx("small", {
                                    children:
                                      "Cohort dates pending. You can choose a term later.",
                                  }),
                              y.length > 0 &&
                                n.jsxs("div", {
                                  className: "pathway-setting",
                                  children: [
                                    n.jsxs("span", {
                                      className: "font-medium",
                                      children: [
                                        "BSN preference ",
                                        n.jsx("small", {
                                          children: "Optional",
                                        }),
                                      ],
                                    }),
                                    n.jsx(Ge, {
                                      className: "setup-term",
                                      ariaLabel:
                                        "BSN preference for " +
                                        d.name +
                                        " at " +
                                        a.name,
                                      value: g?.id ?? "",
                                      options: [
                                        { value: "", label: "No preference" },
                                        ...y.map((f) => ({
                                          value: f.id,
                                          label: [f.university, f.route]
                                            .filter(Boolean)
                                            .join(" \xB7 "),
                                        })),
                                      ],
                                      onValueChange: (f) => {
                                        const p = (s.bsnInterests ?? []).filter(
                                          (b) => b.program !== d.id,
                                        );
                                        t({
                                          bsnInterests: f
                                            ? [
                                                ...p,
                                                { program: d.id, option: f },
                                              ]
                                            : p,
                                        });
                                      },
                                    }),
                                  ],
                                }),
                            ],
                          }),
                      ],
                    },
                    d.id,
                  );
                }),
              }),
            ],
          },
          a.id,
        );
      }),
      e &&
        s.documentConsent &&
        n.jsxs("details", {
          className: "school-access",
          children: [
            n.jsxs("summary", {
              children: [
                n.jsx(G, { name: "InfoCircle", size: 15 }),
                "Who can access my record?",
              ],
            }),
            n.jsx("p", {
              children:
                "Saving adds read-only access for selected programs. Staff can see your term, courses, corrections, points and document details. Admissions can also see contact details and program PDFs. This includes future changes until you remove the pathway.",
            }),
          ],
        }),
      !s.documentConsent &&
        n.jsx("p", {
          className: "setup-hint",
          children:
            "Record sharing is off while document permission is withdrawn.",
        }),
    ],
  });
}
function Lr({ tasks: e, total: s = e.length, go: t }) {
  const [r, i] = u.useState(false),
    [o, a] = u.useState(0),
    l = 3,
    c = Math.ceil(e.length / l),
    d = Math.min(o, c - 1),
    m = u.useRef(null);
  if (!e.length) return null;
  const y = s - e.length;
  return n.jsxs(Le, {
    open: r,
    onOpenChange: (g) => {
      (g && a(0), i(g));
    },
    onAfterClose: () => {
      (m.current && t(m.current), (m.current = null));
    },
    icon: "FileBulk",
    className: "onboarding-card document-tasks",
    title: "Document tasks",
    description: "Complete these tasks before you apply.",
    footer:
      c > 1
        ? n.jsxs("div", {
            className: "task-turn",
            children: [
              n.jsxs("span", {
                "aria-live": "polite",
                children: [
                  d * l + 1,
                  "\u2013",
                  Math.min(e.length, (d + 1) * l),
                  " of ",
                  e.length,
                  " ",
                  "tasks",
                ],
              }),
              n.jsx(ze, {
                type: "button",
                size: "sm",
                icon: "ChevronLeft",
                label: "Previous tasks",
                disabled: d === 0,
                onClick: () => a(d - 1),
              }),
              n.jsx(ze, {
                type: "button",
                size: "sm",
                icon: "chevron-right",
                label: "Next tasks",
                disabled: d + 1 === c,
                onClick: () => a(d + 1),
              }),
            ],
          })
        : void 0,
    trigger: n.jsxs(B, {
      className: "tasks-trigger",
      variant: "secondary",
      type: "button",
      size: "sm",
      children: ["Tasks", " ", n.jsx(fe, { tone: "accent", children: s }, s)],
    }),
    children: [
      n.jsx(
        "ol",
        {
          start: d * l + 1,
          children: e
            .slice(d * l, d * l + l)
            .map(({ target: g, title: h, action: k, details: C }) =>
              n.jsx(
                "li",
                {
                  children: n.jsxs("button", {
                    type: "button",
                    onClick: () => {
                      ((m.current = g), i(false));
                    },
                    children: [
                      n.jsxs("span", {
                        children: [
                          n.jsx("strong", { children: h }),
                          n.jsx("span", { children: k }),
                          !!C?.length &&
                            n.jsxs("small", {
                              children: [
                                C[0],
                                C.length > 1
                                  ? " \xB7 +" + (C.length - 1) + " more"
                                  : "",
                              ],
                            }),
                        ],
                      }),
                      n.jsx(G, { name: "chevron-right", size: 17 }),
                    ],
                  }),
                },
                g + k,
              ),
            ),
        },
        d,
      ),
      y > 0 &&
        n.jsxs("p", {
          className: "tasks-next",
          children: [
            y,
            " more ",
            y === 1 ? "task" : "tasks",
            " in upcoming sections.",
          ],
        }),
    ],
  });
}
function Fr(e) {
  switch (e.status) {
    case "pending_grade":
      return "grade";
    case "award_review":
    case "review":
      return "college";
    case "found":
      return [
        "income",
        "first",
        "dependent",
        "calvet",
        "disability",
        "language",
        "hours",
        "repeat",
      ].includes(e.key)
        ? "college"
        : "matched";
    default:
      return "student";
  }
}
function qn(e, s = Ve) {
  const t = e.draft.responses?.find((o) => o.program === s),
    r = e.documents.flatMap((o) => {
      const { target: a, file: l } = o;
      return l?.checkedKind && l.reading
        ? [
            {
              reading: l.reading,
              name: l.name,
              target: a,
              nameMatch: l.nameMatch,
              externalCourses:
                a.kind === "supplemental"
                  ? e.checks.flatMap((c) =>
                      c.program === s &&
                      c.status === "found" &&
                      c.document === l.name &&
                      c.uploadedAt === l.uploadedAt &&
                      t?.sources?.some(
                        (d) => d.choice === c.key && d.via === "external",
                      )
                        ? [c.title]
                        : [],
                    )
                  : [],
              requirement: "requirement" in o ? o.requirement : void 0,
              uploadedAt: l.uploadedAt,
              confirmedAt: l.confirmedAt,
              label: a.kind === "supplemental" ? a.label : void 0,
            },
          ]
        : [];
    }),
    i = t?.choices ?? [];
  return { files: r, choices: i };
}
const Mc = u.lazy(() => (() => import("./Points.js"))()),
  zc = u.lazy(() => (() => import("./CollegeReview.js"))());
function Lc(e) {
  const s = e.target;
  return s.kind === "school"
    ? s.school
    : s.kind === "teas"
      ? "ATI TEAS"
      : s.label;
}
function Br({ profile: e, track: s }) {
  return He(e.draft, e.programRules).map((r) => {
    if (!r.guideSlug) return null;
    const { files: i, choices: o } = qn(e, r.id);
    return i.length
      ? n.jsx(
          u.Suspense,
          {
            fallback: n.jsx("small", { children: "Calculating points\u2026" }),
            children: n.jsx(Mc, {
              files: i,
              choices: o,
              program: r.id,
              slug: r.guideSlug,
              digest: r.digest,
              cohort: r.cohort,
              track: s,
            }),
          },
          r.id,
        )
      : null;
  });
}
const Fc = [
  ["student", "Tasks", "FileUpload"],
  ["college", "College review", "BuildingBankBulk"],
  ["matched", "Evidence found", "CircleCheckBulk"],
];
function _s(e) {
  switch (e.status) {
    case "award_other":
      return "This award is outside the criteria. Check your selection or provide another award.";
    case "not_found":
      return "No match in the linked file. Check your selection or choose another file.";
    case "missing":
      return "Choose a source or upload proof.";
    case "award_review":
      return "Award details need confirmation.";
    case "review":
      return;
    case "found":
      return Fr(e) === "college" ? "Supporting document found." : void 0;
  }
}
function Dr({
  profile: e,
  openDocuments: s,
  profileView: t = false,
  track: r,
}) {
  const i = Jt(e).map((a) => ({
    title: a.title,
    note: [a.action, ...(a.details ?? [])].join(" "),
  }));
  t &&
    !Co(qn(e).files) &&
    i.push({
      title: "Overlapping records",
      note: "Check duplicate reports or conflicting course details. Your points estimate is paused.",
    });
  const o = n.jsxs("section", {
    className: "evidence-review",
    children: [
      !t && n.jsx("h2", { children: "Evidence check" }),
      Fc.map(([a, l, c]) => {
        if (a === "student" && !t) return null;
        const d = e.checks.filter((h) => a !== "student" && Fr(h) === a);
        if (t && a === "college")
          return n.jsx(
            u.Suspense,
            {
              fallback: null,
              children: n.jsx(zc, { profile: e, checks: d, track: r }),
            },
            a,
          );
        const m = a === "student" ? i.length : d.length;
        if (!m && !(t && a === "student")) return null;
        if (t && a === "student" && !m)
          return n.jsxs(
            "div",
            {
              className: "profile-clear",
              children: [
                n.jsx(G, { name: "CircleCheckBulk", size: 18 }),
                " No document actions needed right now.",
              ],
            },
            a,
          );
        const y = n.jsxs("ul", {
            children: [
              a === "student" &&
                i.map(({ title: h, note: k }, C) =>
                  n.jsxs(
                    "li",
                    {
                      children: [
                        n.jsx("strong", { children: h }),
                        n.jsx("small", { children: k }),
                      ],
                    },
                    C,
                  ),
                ),
              d.map((h) =>
                n.jsxs(
                  "li",
                  {
                    children: [
                      n.jsx("strong", { children: h.title.split(" \xB7 ")[0] }),
                      h.document &&
                        n.jsx(Rn, {
                          label: h.title + " source",
                          text: [
                            h.detail,
                            h.document,
                            h.page && "Page " + h.page,
                          ]
                            .filter(Boolean)
                            .join(" \xB7 "),
                        }),
                      _s(h) && n.jsx("small", { children: _s(h) }),
                    ],
                  },
                  h.program + h.key,
                ),
              ),
            ],
          }),
          g = n.jsxs(n.Fragment, {
            children: [
              n.jsx(G, { name: c, size: 18 }),
              l,
              " ",
              n.jsx("span", { children: m }),
            ],
          });
        return t && a !== "student"
          ? n.jsxs(
              "details",
              {
                className: "evidence-set",
                "data-group": a,
                children: [
                  n.jsxs("summary", {
                    children: [
                      g,
                      n.jsx(G, { name: "chevron-right", size: 16 }),
                    ],
                  }),
                  y,
                ],
              },
              a,
            )
          : a === "matched"
            ? n.jsxs(
                "details",
                {
                  className: "evidence-set",
                  "data-group": a,
                  children: [
                    n.jsxs("summary", {
                      children: [
                        g,
                        n.jsx(G, { name: "chevron-right", size: 16 }),
                      ],
                    }),
                    y,
                  ],
                },
                a,
              )
            : n.jsxs(
                "section",
                {
                  className: "evidence-set",
                  "data-group": a,
                  children: [
                    n.jsx("h3", { children: g }),
                    a === "college" &&
                      n.jsx("p", {
                        children:
                          "No action needed for setup. Eligibility is checked when you apply.",
                      }),
                    y,
                    a === "student" &&
                      n.jsx(B, {
                        variant: "secondary",
                        type: "button",
                        size: "sm",
                        onClick: s,
                        children: "Check files",
                      }),
                  ],
                },
                a,
              );
      }),
    ],
  });
  return t
    ? n.jsx(Fe, { cls: "profile-actions", title: "Next steps", children: o })
    : o;
}
const Vt = 3;
function qr({ profile: e, full: s = false }) {
  const t = e.draft,
    r = [
      ["Legal name", t.firstName + " " + t.lastName],
      [
        "Date of birth",
        t.dateOfBirth &&
          new Date(t.dateOfBirth + "T00:00:00Z").toLocaleDateString("en-US", {
            year: "numeric",
            month: s ? "long" : "short",
            day: "numeric",
            timeZone: "UTC",
          }),
      ],
      ["Preferred first name", t.preferredFirstName],
      [
        "Other names used",
        t.otherNames?.map((i) => i.firstName + " " + i.lastName).join(", "),
      ],
      ["Verified email", e.email],
      ["Phone", Un(t.phone)],
      ["Mailing address", at(t.mailing, t).join(", ")],
      [
        "Physical address",
        t.physical || s
          ? at(t.physical ?? t.mailing, t).join(", ")
          : "Same as mailing address",
      ],
    ];
  return (
    s &&
      r.push(
        [
          "Contact permission",
          t.contactConsent ? "Email or phone" : "Not granted",
        ],
        ["Document processing", t.documentConsent ? "Allowed" : "Not granted"],
      ),
    n.jsx("dl", {
      className: "confirm-personal",
      children: r.map(([i, o]) =>
        s || o
          ? n.jsxs(
              "div",
              {
                children: [
                  n.jsx("dt", { children: i }),
                  n.jsx("dd", { children: o || "Not provided" }),
                ],
              },
              i,
            )
          : null,
      ),
    })
  );
}
function Dc({ plan: e, rows: s, update: t, view: r, partial }) {
  const [i, o] = u.useState(),
    [a, l] = u.useState(""),
    [c, d] = u.useState(""),
    m = s.filter(
      (x) =>
        x.collegeId &&
        x.file?.checkedKind === "school" &&
        x.file.nameMatch !== "different" &&
        x.file.reading?.record?.kind !== "schedule" &&
        x.file.reading?.record?.courses.length,
    ),
    y = (x, w) => x.program === w.program && x.key === w.key;
  function g(x, w) {
    (t([
      ...e.picks.filter((_) => !y(_, x)),
      { program: x.program, key: x.key, release: x.release, source: w },
    ]),
      o(void 0));
  }
  function h(x, w) {
    (o(x), d(""));
    const _ = Bt(m, w)?.row;
    l(_ ? String(m.indexOf(_)) : m.length === 1 ? "0" : "");
  }
  const k = a ? m[Number(a)] : void 0,
    C =
      k?.file?.reading?.record?.courses.flatMap((x, w) =>
        [x.code, x.title, x.term, Sn(x.campus)]
          .join(" ")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")
          .includes(c.toLowerCase().replace(/[^a-z0-9]/g, ""))
          ? [{ course: x, index: w }]
          : [],
      ) ?? [];
  return n.jsxs(n.Fragment, {
    children: [
      n.jsx("p", {
        className: "section-help",
        children:
          "Match each requirement to a course on your transcripts. The college confirms equivalency and lab format.",
      }),
      partial &&
        n.jsx("p", {
          className: "group-note",
          children:
            "* The projection assumes A grades in your remaining sciences. Your score can change as grades post.",
        }),
      e.science.map((x, w) => {
        const _ = e.picks.find((p) => y(p, x)),
          f = Bt(s, _?.source);
        return n.jsxs(
          "div",
          {
            className: "science-claim",
            "data-evidence": x.target,
            children: [
              e.science[w - 1]?.program !== x.program &&
                n.jsxs("small", {
                  children: [x.college, " \xB7 ", x.programName],
                }),
              n.jsxs("div", {
                className: "package-line",
                children: [
                  n.jsxs("div", {
                    children: [
                      n.jsx("strong", { children: x.title }),
                      f
                        ? n.jsxs(n.Fragment, {
                            children: [
                              n.jsx("span", {
                                children: [
                                  f.course.code,
                                  f.course.title,
                                  f.course.term,
                                  f.course.grade || "Awaiting grade",
                                ]
                                  .filter(Boolean)
                                  .join(" \xB7 "),
                              }),
                              n.jsxs("button", {
                                type: "button",
                                className: "source-jump",
                                onClick: () =>
                                  r(f.row, f.course.page, f.course.code),
                                children: [
                                  f.school,
                                  " \xB7 p. ",
                                  f.course.page,
                                  " ",
                                  n.jsx(G, { name: "Eye", size: 15 }),
                                ],
                              }),
                            ],
                          })
                        : n.jsx("span", {
                            children: _ ? "Add before applying" : x.codes,
                          }),
                    ],
                  }),
                  n.jsx(B, {
                    type: "button",
                    variant: "secondary",
                    size: "sm",
                    "aria-label": "Choose course for " + x.title,
                    onClick: () => h(x, _?.source),
                    children: f ? "Change" : "Choose course",
                  }),
                ],
              }),
            ],
          },
          x.target,
        );
      }),
      n.jsx(Le, {
        className: "onboarding-card science-search",
        icon: "BookBulk",
        title: i?.title ?? "Science coursework",
        description: i?.college,
        open: !!i,
        onOpenChange: (x) => {
          x || o(void 0);
        },
        footer: n.jsx(B, {
          type: "button",
          size: "sm",
          variant: "secondary",
          onClick: () => i && g(i),
          children: "Add this course later",
        }),
        children: m.length
          ? n.jsxs(n.Fragment, {
              children: [
                n.jsxs("div", {
                  className: "science-control",
                  children: [
                    n.jsx("span", { children: "Transcript" }),
                    n.jsx(Ge, {
                      ariaLabel: "Transcript",
                      value: a,
                      options: [
                        { value: "", label: "Choose a transcript" },
                        ...m.map((x, w) => ({
                          value: String(w),
                          label:
                            (x.target.kind === "school"
                              ? x.target.school
                              : "Transcript") +
                            (x.target.fileKey ? " \xB7 File " + (w + 1) : ""),
                        })),
                      ],
                      onValueChange: (x) => {
                        (l(x), d(""));
                      },
                    }),
                  ],
                }),
                k &&
                  n.jsxs(n.Fragment, {
                    children: [
                      n.jsx(Pi, {
                        shortcut: "",
                        "aria-label": "Search courses",
                        placeholder: "Course code, title, college or term",
                        value: c,
                        onChange: (x) => d(x.target.value),
                      }),
                      n.jsxs("div", {
                        className: "science-matches",
                        children: [
                          C.map(({ course: x, index: w }) => {
                            const _ = e.picks.some(
                              (f) =>
                                f.program === i?.program &&
                                f.key !== i.key &&
                                f.source?.index === w &&
                                Bt(s, f.source)?.row === k,
                            );
                            return n.jsxs(
                              "button",
                              {
                                type: "button",
                                disabled: _,
                                onClick: () =>
                                  i &&
                                  g(i, {
                                    collegeId: k.collegeId,
                                    fileKey: k.target.fileKey,
                                    uploadedAt: k.file.uploadedAt,
                                    index: w,
                                  }),
                                children: [
                                  n.jsxs("span", {
                                    children: [
                                      n.jsx("strong", {
                                        children: [x.code, x.title]
                                          .filter(Boolean)
                                          .join(" \xB7 "),
                                      }),
                                      n.jsx("small", {
                                        children: [
                                          Sn(x.campus),
                                          x.term,
                                          "p. " + x.page,
                                        ]
                                          .filter(Boolean)
                                          .join(" \xB7 "),
                                      }),
                                    ],
                                  }),
                                  n.jsx("span", {
                                    children: _
                                      ? "Already used"
                                      : x.grade || "Awaiting grade",
                                  }),
                                ],
                              },
                              w,
                            );
                          }),
                          !C.length &&
                            n.jsx("p", {
                              children:
                                "Try a different course code or transcript.",
                            }),
                        ],
                      }),
                    ],
                  }),
              ],
            })
          : n.jsx("p", {
              children:
                "No course rows were found. Check your college transcripts or add this course later.",
            }),
      }),
    ],
  });
}
const Wc = u.lazy(() => (() => import("./PdfReader.js"))());
function qc(e) {
  const s = e.target;
  return s.kind === "school"
    ? s.school
    : s.kind === "teas"
      ? "ATI TEAS score report"
      : s.label;
}
function Kc({ item: e, close: s }) {
  const t = ot(te.transcripts.preview),
    [r, i] = u.useState(() => matchMedia("(max-width: 959px)").matches);
  u.useEffect(() => {
    const m = matchMedia("(max-width: 959px)"),
      y = () => i(m.matches);
    return (
      m.addEventListener("change", y),
      () => m.removeEventListener("change", y)
    );
  }, []);
  const {
    row: o,
    page: a = e.marks?.[0]?.course.page,
    search: l = e.page == null ? e.marks?.[0]?.course.code : void 0,
  } = e;
  if (!o.file) return null;
  const c = qc(o),
    d = n.jsx("div", {
      className: "pt-reader",
      children: n.jsx(u.Suspense, {
        fallback: n.jsx("p", {
          role: "status",
          children: "Opening document\u2026",
        }),
        children: n.jsx(
          Wc,
          {
            fact: {
              page: a,
              search: l,
              label: c,
              detail: "",
              usage: "review",
              marks: e.marks,
            },
            showIntegrity: false,
            load: () => t({ target: o.target, uploadedAt: o.file.uploadedAt }),
          },
          JSON.stringify([o.target, o.file.uploadedAt]),
        ),
      }),
    });
  return r
    ? n.jsx(Le, {
        open: true,
        onOpenChange: (m) => {
          m || s();
        },
        title: c,
        className: "onboarding-card package-mobile",
        children: d,
      })
    : n.jsxs("div", {
        role: "complementary",
        className: "package-view",
        "aria-label": "Document viewer",
        children: [
          n.jsxs("div", {
            className: "package-line",
            children: [
              n.jsx("strong", { children: c }),
              n.jsx(ze, {
                type: "button",
                size: "sm",
                icon: "x",
                label: "Close document",
                onClick: s,
              }),
            ],
          }),
          d,
        ],
      });
}
function Kr(e) {
  const s = new Set(e.options.map((r) => r.factor)),
    t = {
      "points-courses": "Supplemental courses",
      "points-degree": "Degrees and certifications",
      "points-veteran": "Military service and dependents",
      "points-life": "Life experiences",
      "points-hours": "Volunteer experience",
      "points-language": "Language proficiency",
      "points-location": "Residential address",
      "points-repeat": "Prior applications",
    };
  return s.size === 1
    ? (t[e.options[0].factor] ?? e.title)
    : ["points-language", "points-location", "points-repeat"].every((r) =>
          s.has(r),
        ) && s.size === 3
      ? "Language, prior applications and residence"
      : e.title;
}
function $t(e, s, t) {
  const r = e.physical ?? e.mailing,
    i = s
      .find((l) => l.id === t)
      ?.criteria.find((l) => l.sourceKey === "points-location")?.policy,
    o = !!Gi(e),
    a = o && i?.kind === "zip" ? bo(i, r.zip) : null;
  return { usable: o, match: a, label: o ? at(r, {}).join(", ") : "" };
}
function vt(e, s, t) {
  return e.find(
    (r) =>
      r.target.kind === "supplemental" &&
      !r.target.fileKey &&
      r.requirement?.program === s &&
      r.requirement.key === t,
  );
}
function Me(e) {
  return (
    !!e?.file &&
    e.file.checkedKind === e.target.kind &&
    !!e.file.reading &&
    e.file.reading.method !== "unreadable" &&
    e.file.nameMatch !== "different"
  );
}
function lt(e) {
  return e.id === "location" ? e.label.split(" \xB7 ")[0] : e.label;
}
function Vc({
  data: e,
  rows: s,
  requests: t,
  coverage: r,
  rules: i,
  checks: o,
  visited: a,
}) {
  const l = He(e, i),
    c = mo(a, l, i),
    d = t.filter((A) => l.some((K) => K.id === A.program)),
    { ready: m } = It(s),
    y = s.filter((A) => A.target.kind === "school" && !A.target.fileKey),
    g = y.filter((A) => !m(A)),
    h = Hs(s).gaps.filter((A) => !Ys(s, A.name)),
    k = g.length + h.length,
    C = y.length > g.length,
    x = C && !k && r === "complete",
    w = C && !!k && r === "partial",
    _ = s.find((A) => A.target.kind === "teas" && !A.target.fileKey),
    f = l.some((A) => A.teas),
    p = Me(_) && !!_?.file?.reading?.record?.exams?.length,
    b = Fs(s),
    I = Bs(s),
    O = l.some((A) => A.required.includes(be) && A.degreeWaiver && b),
    H = [
      ...new Set([
        ...l.flatMap((A) =>
          A.required.filter((K) => !(K === be && A.degreeWaiver && b)),
        ),
        ...d.map((A) => A.label),
      ]),
    ],
    M = H.includes(be),
    U = Xe(l, s, be),
    T = !!U && Me(U) && kt(l, U, be) === "matched",
    F = [
      {
        key: "transcripts",
        title: "College transcripts",
        complete: x || w,
        hint: w ? "Saved for later" : void 0,
      },
      {
        key: "teas",
        title: "TEAS exam",
        optional: !f && !_?.file,
        complete: p || (!f && c.includes("teas") && !_?.file),
        skipped: !p && !f && c.includes("teas"),
      },
      {
        key: "school",
        title: "High school completion",
        optional: !M && !U?.file,
        complete: T || (!M && c.includes("school") && !U?.file),
        skipped: !T && !M && c.includes("school"),
      },
    ],
    W = new Map([
      ["transcripts", "transcripts"],
      ["coverage", "transcripts"],
      ["teas", "teas"],
      ["science", "science"],
      ["school", "school"],
      ["proof:" + be, "school"],
    ]),
    v = H.filter((A) => A !== be);
  if (v.length) {
    for (const A of v) W.set("proof:" + A, "required");
    F.push({
      key: "required",
      title: "Program requirements",
      labels: v,
      complete: v.every((A) => Me(Xe(l, s, A))),
    });
  }
  const S = new Map();
  function R(A, K, X, xe, he) {
    const le = S.get(A) ?? [];
    (le.some((P) => P.program === he && P.target === xe) ||
      le.push({ step: K, title: X, target: xe, program: he }),
      S.set(A, le),
      W.has("proof:" + A) || W.set("proof:" + A, K));
  }
  for (const A of l)
    for (const K of [
      ...A.required,
      ...d.filter((X) => X.program === A.id).map((X) => X.label),
    ])
      R(
        K,
        K === be ? "school" : "required",
        K === "Current LVN license" ? "LVN license" : K,
        "proof:" + K,
        A.id,
      );
  const E = Vi(l, i),
    D = $i(e.sciencePicks, E, s);
  if (E.length) {
    E.forEach((K) => W.set(K.target, "science"));
    const A = D.filter((K) => K.source).length;
    F.push({
      key: "science",
      title: "Science coursework",
      complete: D.length === E.length,
      hint: A + " of " + E.length + " identified",
    });
  }
  const N = fo(l, i);
  for (const { key: A, plan: K, group: X } of N) {
    const xe = e.responses?.find((P) => P.program === K.id),
      he = X.options.filter((P) => xe?.choices.includes(P.id));
    let le = true;
    for (const P of X.options) {
      const J = K.id + ":" + P.id;
      W.set(J, A);
      const V = xe?.sources?.find((Ce) => Ce.choice === P.id),
        $ = P.id.startsWith("course-"),
        se = vt(s, K.id, P.id),
        re = $ ? St(P.id, P.label) : P.proof;
      if (
        (re && R(re, A, lt(P), J, K.id),
        se?.target.kind === "supplemental" &&
          R(se.target.label, A, lt(P), J, K.id),
        !he.includes(P))
      )
        continue;
      const me = o.find((Ce) => Ce.program === K.id && Ce.key === P.id);
      ((($ && me?.status === "not_found") ||
        (P.credit === "hours" && On(K, xe, s)?.message)) &&
        (le = false),
        $ && V?.via !== "external"
          ? (!V?.collegeId ||
              !y.some((Ce) => Ce.collegeId === V.collegeId && m(Ce))) &&
            (le = false)
          : re && !(P.id === "certificate" && I)
            ? Me(Xe(l, s, re)) || (le = false)
            : ((P.id === "degree" &&
                !["found", "award_review"].includes(me?.status ?? "") &&
                !Me(se)) ||
                (P.id === "location" && !$t(e, i, K.id).usable && !Me(se))) &&
              (le = false));
    }
    F.push({
      key: A,
      group: X,
      plan: K,
      title: Kr(X),
      optional: !he.length,
      count: he.length,
      complete: le && c.includes(A),
      skipped: !he.length && c.includes(A),
      hint: le ? void 0 : "Add the missing evidence or clear your selection.",
    });
  }
  for (const A of s) {
    if (A.target.kind === "school") {
      W.set(Re(A.target), "transcripts");
      continue;
    }
    if (A.target.kind === "teas") {
      W.set(Re(A.target), "teas");
      continue;
    }
    const K = A.target.label,
      X = A.requirement,
      xe = X && W.get(X.program + ":" + X.key);
    xe && W.set("proof:" + K, xe);
    const he = W.get("proof:" + K);
    he && W.set(Re(A.target), he);
  }
  const z = F.findIndex((A) => !A.complete),
    Z = z === -1 ? F.length : z;
  F.push({ key: "package", title: "Document package", complete: false });
  function ee(A) {
    return A.startsWith("transfer:") ? "transcripts" : (W.get(A) ?? "package");
  }
  return {
    plans: l,
    science: E,
    picks: D,
    steps: F,
    frontier: Z,
    reviewed: c,
    sources: S,
    destination: ee,
    schools: y,
    outstanding: g,
    complete: x,
    partial: w,
    hasTranscript: C,
    unlisted: h,
    missingCount: k,
    examRequired: f,
    schoolRequired: M,
    waived: O,
    certificate: I,
    teas: _,
  };
}
function Es(e) {
  return e.kind === "school"
    ? e.school
    : e.kind === "teas"
      ? "ATI TEAS score report"
      : e.label;
}
function $c(e, s, t, r) {
  const i = s.programRules.find((v) => v.id === e.id),
    o = {
      ...s.draft,
      pathways: [e.id],
      responses: s.draft.responses?.filter((v) => v.program === e.id) ?? [],
    },
    a = o.responses[0],
    l = s.documents.filter(
      (v) =>
        !("requirement" in v) ||
        !v.requirement ||
        v.requirement.program === e.id,
    ),
    c = s.requests.filter((v) => v.program === e.id),
    d = s.checks.filter((v) => v.program === e.id),
    m = Jt({ ...s, draft: o, documents: l, checks: d, requests: c }),
    y = go([e], o.responses, c, Bs(l), Fs(l)),
    g = new Set([...y.labels, ...y.assigned, ...Ai(l, o.responses)]);
  for (const v of [...g]) {
    const S = Xe([e], l, v);
    S?.target.kind === "supplemental" && g.add(S.target.label);
  }
  const h = l.filter(
    (v) =>
      Me(v) &&
      (v.target.kind === "school" ||
        (v.target.kind === "teas" ? e.teas : g.has(v.target.label))),
  );
  function k(v) {
    const S = v.target;
    if (S.kind === "school") return "College transcripts";
    if (S.kind === "teas") return "TEAS exam";
    if (S.label === be) return "High school completion";
    if (v.requirement?.key === "location") return "Residence";
    const R = e.questions.find((E) =>
      E.options.some(
        (D) =>
          a?.choices.includes(D.id) &&
          (D.proof === S.label ||
            D.id === v.requirement?.key ||
            (D.id.startsWith("course-") && St(D.id, D.label) === S.label)),
      ),
    );
    return R ? Kr(R) : S.label;
  }
  const C = h.map((v, S) => ({
      row: v,
      title: Es(v.target),
      id: "E" + String(S + 1).padStart(2, "0"),
      folder: k(v),
    })),
    { files: x, choices: w } = qn(
      { ...s, draft: o, checks: d, documents: h },
      e.id,
    );
  let _ = null;
  if (r)
    try {
      _ = So(r.program.paths[0], x, w, r.catalog, void 0, e.id);
    } catch {
      _ = null;
    }
  const f = On(e, a, l),
    p = t.science.filter((v) => v.program === e.id),
    b = [],
    I = (v) => (v && h.includes(v) ? h.indexOf(v) : void 0),
    O = It(l),
    H = l.filter((v) => v.target.kind === "school" && !v.target.fileKey);
  H.length ||
    b.push({
      title: "College transcripts",
      status: "Missing",
      detail: "Add each college you attended.",
      target: "transcripts",
    });
  for (const v of H) {
    const S = O.coveredBy(v),
      R = I(S || v),
      E = Re(v.target),
      D = m.find((N) => N.target === E);
    b.push({
      title: Es(v.target),
      status: R === void 0 ? "Missing" : D ? "Needs attention" : "Satisfied",
      detail:
        D?.action ??
        (S
          ? "Included on district transcript"
          : R === void 0
            ? "Upload a readable transcript."
            : "College transcript"),
      source: R,
      target: E,
    });
  }
  if (e.teas) {
    const v = _?.exam,
      S = v?.fileIndex ?? I(h.find((E) => E.target.kind === "teas")),
      R = i?.requirements.find((E) => E.sourceKey === "teas")?.minimum;
    b.push({
      title: "ATI TEAS score report",
      status:
        S === void 0
          ? "Missing"
          : v
            ? v.score < (R ?? 0) ||
              v.date > new Date().toISOString().slice(0, 10)
              ? "Needs attention"
              : "Satisfied"
            : _
              ? "Needs attention"
              : "College review",
      detail: [
        v
          ? v.score + "% \xB7 " + v.date
          : S === void 0
            ? "Upload the report."
            : "Eligible score unconfirmed",
        R !== void 0 ? "Minimum " + R + "%" : "",
      ]
        .filter(Boolean)
        .join(" \xB7 "),
      source: S,
      page: v?.page,
      target: "teas",
    });
  }
  e.required.includes(be) &&
    !g.has(be) &&
    b.push({
      title: be,
      status: "Waived",
      detail: "Posted college degree on transcript",
      target: "school",
    });
  const M = e.questions
    .flatMap((v) => v.options)
    .filter((v) => w.includes(v.id));
  for (const v of [...new Set([...y.labels, ...y.assigned])]) {
    const S = Xe([e], l, v),
      R = I(S),
      E = M.find(
        (Z) =>
          Z.proof === v ||
          (Z.id.startsWith("course-") && St(Z.id, Z.label) === v),
      ),
      D = d.find((Z) => Z.key === E?.id),
      N = S && kt([e], S, v),
      z = E?.credit === "hours" ? f : void 0;
    b.push({
      title: E ? lt(E) : v,
      status:
        R === void 0
          ? "Missing"
          : N === "wrong" || D?.status === "not_found" || z?.message
            ? "Needs attention"
            : z || N !== "matched"
              ? "College review"
              : "Satisfied",
      detail: z
        ? [
            z.stated ? z.stated + " hours reported" : "Hours not reported",
            z.totals.length ? "Letter totals \xB7 " + z.totals.join(", ") : "",
            z.message ?? "Verify dates, letterhead and site eligibility.",
          ]
            .filter(Boolean)
            .join(" \xB7 ")
        : E
          ? v
          : R === void 0
            ? "Upload this document."
            : N === "matched"
              ? "Document matched"
              : "Confirm contents with the college.",
      target: E ? e.id + ":" + E.id : "proof:" + v,
      source: R,
      page: D?.page,
    });
  }
  for (const v of M) {
    if (
      (v.proof && g.has(v.proof)) ||
      a?.sources?.some((z) => z.choice === v.id && z.via === "external")
    )
      continue;
    const S = d.find((z) => z.key === v.id),
      R = h.find((z) => z.requirement?.key === v.id && !z.target.fileKey),
      E = I(
        R ??
          h.find(
            (z) =>
              z.file?.name === S?.document &&
              z.file?.uploadedAt === S?.uploadedAt,
          ),
      ),
      D = v.id === "location" ? $t(o, s.programRules, e.id) : null,
      N = D
        ? !D.usable && !R
        : !R &&
          (S?.status === "missing" ||
            S?.status === "not_found" ||
            S?.status === "award_other");
    b.push({
      title: lt(v),
      status: N
        ? "Missing"
        : S?.status === "found"
          ? "Satisfied"
          : S?.status === "pending_grade"
            ? "Needs attention"
            : "College review",
      detail: D
        ? R
          ? "Residence document supplied"
          : D.usable
            ? "Physical ZIP " +
              (o.physical ?? o.mailing).zip.slice(0, 5) +
              (D.match === true
                ? " \xB7 ZIP listed"
                : D.match === false
                  ? " \xB7 ZIP outside program list"
                  : " \xB7 Eligibility pending")
            : "Residential evidence needed"
        : (S?.detail ??
          (R
            ? "Additional evidence supplied"
            : S?.status === "found"
              ? "Matched to supporting evidence"
              : "Confirm eligibility with the college.")),
      source: E,
      target: e.id + ":" + v.id,
      page: R ? void 0 : S?.page,
    });
  }
  let U = false;
  for (const v of i?.requirements ?? []) {
    if (v.due !== "application" || v.sourceKey === "teas") continue;
    if (v.kind === "document") {
      (v.sourceKey === "id" || v.sourceKey === "sealed") &&
        b.push({
          title: v.title,
          status: "At application",
          detail: (v.conditional ? "If applicable \xB7 " : "") + v.evidence,
        });
      continue;
    }
    if (v.conditional) continue;
    const S = v.sourceKey;
    if (v.kind === "course") {
      const R = _?.matches.find((X) => X.row.key === S),
        E = p.find((X) => X.key === S || (!S && X.title === v.title)),
        D =
          E && t.picks.find((X) => X.program === E.program && X.key === E.key),
        N = Bt(l, D?.source),
        z = R?.attempt,
        Z =
          !!N &&
          !!z &&
          z.fileIndex === I(N.row) &&
          z.code === N.course.code &&
          z.page === N.course.page &&
          z.term === N.course.term &&
          z.grade === N.course.grade &&
          z.campus === N.course.campus &&
          z.units === N.course.units;
      E && z && (!Z || !N) && (U = true);
      const ee = N?.course ?? z,
        A = N ? I(N.row) : z?.fileIndex,
        K =
          E && !N
            ? "Needs attention"
            : ee
              ? !ee.grade || R?.lowGradeMatch || R?.status === "unmet"
                ? "Needs attention"
                : (!E || Z) && R?.status === "met"
                  ? "Satisfied"
                  : "College review"
              : _
                ? "Missing"
                : "College review";
      b.push({
        title: v.title,
        courseKey: S,
        status: K,
        source: A,
        page: ee?.page,
        target:
          E?.target ?? (A !== void 0 && h[A] ? Re(h[A].target) : "transcripts"),
        detail: [
          E && !N
            ? z
              ? "Suggested match. Select the course to confirm."
              : "Select the transcript course."
            : N
              ? "Student selection"
              : "",
          ee
            ? [
                ee.code,
                ee.title,
                Sn(ee.campus),
                ee.term,
                ee.grade || "Grade pending",
                ee.units + " units",
              ]
                .filter(Boolean)
                .join(" \xB7 ")
            : v.courses,
          v.grade ? "Minimum " + v.grade : "",
          v.inPersonLab ? "Confirm in-person lab" : "",
          N && !Z ? "Equivalency unconfirmed" : R?.reason,
        ]
          .filter(Boolean)
          .join(" \xB7 "),
      });
    } else if (v.kind === "gpa") {
      const R = S === "gpa-life",
        E = R
          ? _?.scienceGPA?.value
          : S === "gpa-cumulative"
            ? _?.overall?.value
            : void 0,
        D = E !== void 0 && (!R || (!U && _?.scienceReady));
      b.push({
        title: v.title,
        overviewOnly: true,
        status: D
          ? E < (v.minimum ?? 0)
            ? "Needs attention"
            : "Satisfied"
          : "College review",
        detail: [
          E === void 0
            ? _?.incomplete && !R
              ? "Check transcript coverage and credit totals"
              : "Calculation pending"
            : E.toFixed(2) + (D ? "" : " provisional"),
          v.minimum !== void 0 ? "Minimum " + v.minimum : "",
        ]
          .filter(Boolean)
          .join(" \xB7 "),
        target: R && p.length ? "science" : "transcripts",
      });
    } else
      b.push({
        title: v.title,
        status: "At application",
        detail: "Checked separately during application.",
      });
  }
  return packageModel({
    plan: e,
    files: C,
    items: b,
    tasks: m,
    student: [o.firstName, o.lastName].join(" "),
    revision: i?.revision,
    criteriaKnown: !!i?.requirements.length,
    requirements: p,
    picks: t.picks,
    rows: l,
    guide: r,
    answer: a,
    checks: d,
    assessment: _,
    options: M,
    volunteer: f,
    estimates: _ && _o(_, w),
    resolve: Bt,
    band: scoreBand,
    tally: scoreTally,
  });
}
function Gc(e, s, t, r) {
  const [i, o] = u.useState(""),
    a = r.plans.find((m) => m.id === i) ?? r.plans[0],
    { guide: l, error: c } = wo(
      a?.id ?? "",
      a?.guideSlug ?? "",
      a?.digest,
      a?.cohort,
    ),
    d = u.useMemo(
      () =>
        a
          ? $c(a, { ...e, draft: { ...e.draft, ...s }, checks: t }, r, l)
          : null,
      [e, s, a, l, t, r],
    );
  return {
    plans: r.plans,
    set: o,
    bundle: d,
    loading: !!a?.guideSlug && !l && !c,
  };
}
function Vr({ state: e }) {
  const s = e.bundle?.plan;
  if (!s) return null;
  const t = e.plans.map((r) => ({
    value: r.id,
    label: [r.college, r.name, r.cohort].filter(Boolean).join(" \xB7 "),
  }));
  return t.length === 1
    ? n.jsx("strong", { className: "package-program", children: t[0].label })
    : n.jsx(Ge, {
        ariaLabel: "Document package program",
        value: s.id,
        options: t,
        onValueChange: e.set,
      });
}
const { Meter: Hc, PackageRows: Gr } = components({
  React: u,
  Icon: G,
  Tooltip: $s,
  Badge: fe,
});
const {
  Review: Bc,
  ReviewTasks,
  useReview,
  useReviewRoute,
  StudentShell,
} = createReview({
  React: u,
  Icon: G,
  Button: B,
  Personal: qr,
  Tasks: Lr,
  SchoolMark: zn,
  Meter: Hc,
  schoolsFor: Et,
  partnerFor: Ks,
  usePackage: Gc,
  Brand: Os,
  arrivalFacts(profile) {
    const draft = profile.draft;
    return {
      name: draft.preferredFirstName?.trim() || draft.firstName?.trim(),
      programs: He(draft, profile.programRules),
      files: profile.documents.filter((row) => row.file).length,
      tasks: Jt(profile).length + (Co(qn(profile).files) ? 0 : 1),
    };
  },
  buildModel(profile) {
    const {
      draft: data,
      documents: rows,
      requests,
      coverage,
      programRules: rules,
      evidenceByProgram,
    } = profile;
    const checks = Ti(data, rows, rules, evidenceByProgram);
    const workflow = Vc({
      data,
      rows,
      requests,
      coverage,
      rules,
      checks,
      visited: data.documentSteps ?? [],
    });
    return { workflow, checks, tasks: Jt({ ...profile, checks }) };
  },
});
function Yc({ state: e, go: s, view: t, unsaved: r }) {
  const [i, o] = u.useState(""),
    [a, l] = u.useState(""),
    c = ot(te.transcripts.preview),
    d = e.bundle,
    m = u.useRef(""),
    y = u.useRef(0);
  if (
    (u.useEffect(
      () => () => {
        y.current++;
      },
      [],
    ),
    (m.current = JSON.stringify(
      d && [
        r,
        d.student,
        d.plan.id,
        d.plan.cohort,
        d.revision,
        d.score,
        d.scores,
        d.items,
        d.tasks,
        d.files.map((file) => file.marks),
        d.files.map((h) => [h.row.target, h.row.file?.uploadedAt]),
      ],
    )),
    !d)
  )
    return n.jsx("p", {
      children: "Select a program to prepare a document package.",
    });
  async function g(h) {
    if (i || r) return;
    const k = m.current,
      C = y.current,
      x = () => {
        if (C !== y.current || m.current !== k) throw Error("changed");
      };
    (o("Preparing report\u2026"), l(""));
    try {
      const { makePackage: w } = await (async () => {
          const { makePackage: I } = await import("./reportZip.js");
          return { makePackage: I };
        })(),
        { bytes: _, name: f } = await w(
          h,
          (I) => (x(), c({ target: I.target, uploadedAt: I.file.uploadedAt })),
          o,
        );
      x();
      const p = URL.createObjectURL(new Blob([_], { type: "application/zip" })),
        b = document.createElement("a");
      ((b.href = p),
        (b.download = f),
        b.click(),
        setTimeout(() => URL.revokeObjectURL(p), 6e4));
    } catch (w) {
      l(
        w instanceof Error && w.message === "changed"
          ? "Your package changed. Download the latest version."
          : w instanceof Error && w.message === "size"
            ? "This package is too large to assemble in this browser. Open individual files from the checklist."
            : "The download couldn\u2019t finish. Check your connection and reopen the source files before trying again.",
      );
    } finally {
      o("");
    }
  }
  return n.jsxs("div", {
    className: "by-program",
    children: [
      n.jsxs("div", {
        className: "evidence-bar",
        children: [
          n.jsx(Vr, { state: e }),
          n.jsx(B, {
            variant: "accent",
            type: "button",
            size: "sm",
            disabled: !!i || r || e.loading,
            onClick: () => g(d),
            children: i || "Download ZIP",
          }),
        ],
      }),
      n.jsx("span", { className: "sr-only", role: "status", children: i }),
      a && n.jsx("p", { role: "alert", children: a }),
      n.jsx(Gr, { bundle: d, go: s, view: t }),
    ],
  });
}
function Is(e, s) {
  return new Promise((t, r) => {
    const i = indexedDB.open("continua-onboarding", 1);
    ((i.onupgradeneeded = () => i.result.createObjectStore("empty-row-prompt")),
      (i.onerror = () => r(i.error)),
      (i.onsuccess = () => {
        const o = i.result,
          a = o.transaction(
            "empty-row-prompt",
            s === void 0 ? "readonly" : "readwrite",
          ),
          l = a.objectStore("empty-row-prompt");
        (s === true && l.put(true, e), s === false && l.delete(e));
        const c = l.get(e);
        ((a.oncomplete = () => t(c.result === true)),
          (a.onabort = () => r(a.error)),
          o.close());
      }));
  });
}
function Jc(e, s) {
  const t = De && e === void 0 ? s : void 0,
    [r, i] = u.useState(),
    [o, a] = u.useState(false);
  return (
    u.useEffect(() => {
      let l = true;
      return (
        t &&
          Is(t).then(
            (c) => {
              l && i({ key: t, skip: c });
            },
            () => {
              l && a(true);
            },
          ),
        () => {
          l = false;
        }
      );
    }, [t]),
    {
      skip: e ?? (!!t && r?.key === t && r.skip),
      available: e !== void 0 || (!!t && !o),
      device: !!t,
      async remember(l) {
        if (!t) return;
        const c = await Is(t, l);
        i({ key: t, skip: c });
      },
    }
  );
}
function Gt(e) {
  const s = document.querySelector(".setup-scroll") ?? document,
    t =
      e === "transcripts"
        ? document.getElementById("transcripts")
        : Array.from(s.querySelectorAll("[data-evidence]")).find(
            (a) => a.dataset.evidence === e && !a.closest("[hidden], [inert]"),
          );
  if (!t) return false;
  for (let a = t; a; a = a.parentElement)
    a instanceof HTMLDetailsElement && (a.open = true);
  const r =
      t.querySelector(
        "#add-transcript, .transcript-actions button[data-fu-button]",
      ) ??
      t.querySelector(
        '[role="combobox"], [role="checkbox"], .school-search input',
      ) ??
      t.querySelector("button:not([disabled]),input:not([hidden])"),
    i =
      t.id === "transcripts"
        ? (t.querySelector(".transcript-heading") ?? t)
        : t,
    o = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    requestAnimationFrame(() => {
      if (!i.isConnected) return;
      (r?.focus({ preventScroll: true }),
        i.scrollIntoView({
          block: "center",
          behavior: o ? "instant" : "smooth",
        }),
        s
          .querySelectorAll("[data-located]")
          .forEach((l) => l.removeAttribute("data-located")));
      const a = String(performance.now());
      ((i.dataset.located = a),
        window.setTimeout(() => {
          i.dataset.located === a && delete i.dataset.located;
        }, 2500));
    }),
    true
  );
}
const xt = 3;
function Ns({
  schools: e,
  run: s,
  legacy: t,
  onSelect: r,
  onAdded: i,
  cancel: o,
  alreadyCovered: a,
  batchEnabled: l,
  onSaving: c,
  initialSearch: d = "",
}) {
  const [m, y] = u.useState(d),
    [g, h] = u.useState(false),
    [k, C] = u.useState([]),
    [x, w] = u.useState(0),
    [_, f] = u.useState(""),
    p = u.useRef(false),
    b = u.useRef(-1 / 0),
    I = Se(te.transcripts.addSchool),
    O = Se(te.transcripts.addSchools),
    H = Ue(te.collegeDirectory.search, { text: m }),
    M = e.flatMap((E) =>
      E.target.kind === "school" && E.target.school !== t
        ? [{ id: E.collegeId ?? "", name: E.target.school }]
        : [],
    ),
    U = k.length,
    T = Math.ceil(U / xt),
    F = Math.max(0, Math.min(x, T - 1)),
    W = F * xt,
    v = k.slice(W, W + xt);
  function S(E) {
    if (!(g || k.some((D) => D.id === E.id))) {
      if (a?.(E.name)) {
        f(E.name + " is already covered by your LACCD transcript.");
        return;
      }
      if (!t && M.length + U >= 40) {
        f("You can list up to 40 colleges. Remove a selection to add another.");
        return;
      }
      ((b.current = performance.now()),
        f(""),
        C(t ? [E] : [...k, E]),
        w(t ? 0 : Math.floor(U / xt)));
    }
  }
  function R() {
    !U ||
      p.current ||
      s(async () => {
        if (p.current) return;
        ((p.current = true), h(true), c?.(true), f(""));
        const E = k.map((N) => N.id);
        let D = 0;
        try {
          if (l && !t && E.length > 1)
            (await O({ collegeIds: E }), (D = E.length));
          else
            for (const N of E)
              (await I({ collegeId: N, legacySchool: t }), D++);
          (r?.(E), i?.());
        } catch (N) {
          (D && r?.(E.slice(0, D)), C(k.slice(D)), w(0));
          const z =
            N instanceof Pt && typeof N.data == "string"
              ? N.data
              : "Check your connection and try again.";
          f((D ? D + " added. " : "") + z);
        } finally {
          (h(false), c?.(false), (p.current = false));
        }
      });
  }
  return n.jsxs("fieldset", {
    disabled: g,
    "aria-busy": g,
    className: "directory-content",
    children: [
      n.jsxs("div", {
        className: "directory-results",
        children: [
          n.jsx(co, {
            inline: true,
            remote: true,
            label: t
              ? "Match " + t
              : U
                ? "Search for another college"
                : "Search by college or district",
            items: H,
            chosen: t ? M : [...M, ...k],
            query: m,
            setQuery: y,
            onSelect: S,
          }),
          n.jsxs("div", {
            className: "directory-preview",
            children: [
              n.jsxs("div", {
                "aria-live": "polite",
                className: "sr-only",
                children: [U, " selected. ", U ? k.at(-1)?.name : ""],
              }),
              _ &&
                n.jsx("p", {
                  className: "directory-notice",
                  role: "status",
                  children: _,
                }),
              U > 0
                ? n.jsxs(n.Fragment, {
                    children: [
                      n.jsxs("div", {
                        className: "selection-heading",
                        children: [
                          n.jsxs("span", {
                            children: [
                              "Selected ",
                              n.jsx(fe, { tone: "accent", children: U }),
                            ],
                          }),
                          T > 1 &&
                            n.jsxs("nav", {
                              "aria-label": "Selected colleges",
                              children: [
                                n.jsxs("span", {
                                  children: [F + 1, " of ", T],
                                }),
                                n.jsx(ze, {
                                  size: "sm",
                                  type: "button",
                                  icon: "chevron-left",
                                  label: "Previous selected colleges",
                                  disabled: F === 0,
                                  onClick: () => w(F - 1),
                                }),
                                n.jsx(ze, {
                                  size: "sm",
                                  type: "button",
                                  icon: "chevron-right",
                                  label: "Next selected colleges",
                                  disabled: F + 1 >= T,
                                  onClick: () => w(F + 1),
                                }),
                              ],
                            }),
                        ],
                      }),
                      n.jsx(
                        "ul",
                        {
                          className: "selection-list",
                          "aria-label": "Colleges to add",
                          children: v.map((E) =>
                            n.jsxs(
                              "li",
                              {
                                className: "selection-item",
                                children: [
                                  n.jsx(G, {
                                    name: "CircleCheckBulk",
                                    size: 18,
                                  }),
                                  n.jsx("span", {
                                    title: E.name,
                                    children: E.name,
                                  }),
                                  n.jsx(ze, {
                                    type: "button",
                                    size: "sm",
                                    icon: "x",
                                    label: "Deselect " + E.name,
                                    onClick: (D) => {
                                      (D.detail &&
                                        (D.detail > 1 ||
                                          performance.now() - b.current <
                                            280)) ||
                                        (f(""),
                                        C(k.filter((N) => N.id !== E.id)),
                                        w(
                                          Math.min(
                                            F,
                                            Math.max(
                                              0,
                                              Math.ceil((U - 1) / xt) - 1,
                                            ),
                                          ),
                                        ));
                                    },
                                  }),
                                ],
                              },
                              E.id,
                            ),
                          ),
                        },
                        F,
                      ),
                    ],
                  })
                : !t &&
                  !_ &&
                  n.jsxs("div", {
                    className: "directory-empty",
                    children: [
                      n.jsx(G, { name: "FileTypePdfBulk", size: 24 }),
                      n.jsx("strong", {
                        children: "Select one or more colleges",
                      }),
                      n.jsx("p", {
                        children:
                          "For LACCD, choose the district once. We\u2019ll identify the colleges on your transcript.",
                      }),
                    ],
                  }),
            ],
          }),
        ],
      }),
      n.jsxs("div", {
        className: "directory-buttons",
        children: [
          o &&
            n.jsx(B, {
              type: "button",
              variant: "secondary",
              onClick: o,
              children: "Cancel",
            }),
          n.jsx(B, {
            type: "button",
            variant: "accent",
            onClick: R,
            disabled: !U || g,
            children: g
              ? "Adding\u2026"
              : t
                ? "Match college"
                : U > 1
                  ? "Add " + U + " colleges"
                  : "Add college",
          }),
        ],
      }),
    ],
  });
}
function Zc({
  schools: e,
  rows: s,
  skipConfirmation: t,
  batchEnabled: r,
  account: i,
  run: o,
  upload: a,
}) {
  const { coveredBy: l, sourceFor: c } = It(s),
    [d, m] = u.useState(""),
    { gaps: y, excluded: g } = Hs(s),
    h = Se(te.transcripts.reviewTransfer),
    [k, C] = u.useState();
  function x(S) {
    return {
      name: S,
      versions: s.flatMap((R) =>
        R.target.kind === "school" &&
        R.file?.reading?.record?.transfers?.some((E) => Xn(E.campus) === Xn(S))
          ? [R.file.uploadedAt]
          : [],
      ),
    };
  }
  const w = Jc(t, i),
    _ = Se(te.transcripts.restoreRemovalPrompt),
    [f, p] = u.useState(false),
    [b, I] = u.useState([]),
    [O, H] = u.useState(false),
    M = Se(te.transcripts.setAwardExpected),
    U = i ? "continua.transcript-order." + i : "",
    [T, F] = u.useState(() => {
      const S = Tn(U);
      return Array.isArray(S)
        ? S.filter((R) => typeof R == "string").slice(0, 40)
        : [];
    });
  function W(S) {
    I(S);
    const R = [
      ...S.slice().reverse(),
      ...T.filter((E) => !S.includes(E) && e.some((D) => D.collegeId === E)),
    ];
    (F(R), Mn(U, R));
  }
  function v(S) {
    if (S.addedAt !== void 0) return S.addedAt;
    const R = T.indexOf(S.collegeId ?? "");
    return R < 0 ? 0 : T.length - R;
  }
  return n.jsxs("div", {
    className: "transcript-list",
    children: [
      n.jsxs("div", {
        className: "transcript-heading",
        children: [
          n.jsxs("h2", {
            children: ["Colleges attended ", n.jsx(fe, { children: e.length })],
          }),
          n.jsx(Le, {
            open: f,
            onOpenChange: (S) => {
              O || (S && m(""), p(S));
            },
            title: "Find the school that issued your transcript.",
            icon: "BuildingBankBulk",
            className: "onboarding-card college-directory",
            trigger: n.jsx(B, {
              id: "add-transcript",
              type: "button",
              size: "sm",
              variant: "accent",
              leading: n.jsx(G, { name: "plus", size: 16 }),
              children: "Add college",
            }),
            children: n.jsx(Ns, {
              schools: e,
              run: o,
              initialSearch: d,
              batchEnabled: r,
              onSaving: H,
              cancel: () => p(false),
              alreadyCovered: (S) => !!c(S),
              onSelect: W,
              onAdded: () => p(false),
            }),
          }),
        ],
      }),
      e.length > 0
        ? n.jsxs(n.Fragment, {
            children: [
              n.jsxs("div", {
                className: "transcript-columns transcript-labels",
                children: [
                  n.jsx("span", { children: "College" }),
                  n.jsxs("span", {
                    children: [
                      "Award expected",
                      " ",
                      n.jsx(Rn, {
                        label: "Award expected",
                        text: "Check this if you expect to see a degree or certificate on this transcript. We\u2019ll flag it if we can\u2019t find one.",
                      }),
                    ],
                  }),
                  n.jsx("span", { children: "Status" }),
                  n.jsx("span", { className: "sr-only", children: "Actions" }),
                ],
              }),
              n.jsx("ul", {
                "aria-label": "College transcripts",
                children: e
                  .slice()
                  .sort((S, R) => v(R) - v(S))
                  .map((S) => {
                    if (S.target.kind !== "school") return null;
                    const R = S.target.school;
                    return n.jsx(
                      "li",
                      {
                        className: "transcript-entry",
                        "data-entered": b.includes(S.collegeId ?? ""),
                        children: n.jsxs("div", {
                          className: "transcript-body",
                          children: [
                            a(S, {
                              preference: w,
                              covered: !!l(S),
                              award: l(S)
                                ? n.jsx("span", {
                                    "aria-label":
                                      "Included in district transcript",
                                    children: "\u2014",
                                  })
                                : S.collegeId
                                  ? n.jsx(it, {
                                      label: n.jsxs("span", {
                                        className: "award-label",
                                        children: [
                                          n.jsxs("span", {
                                            className: "sr-only",
                                            children: [R, " \xB7 "],
                                          }),
                                          "Degree or certificate expected",
                                        ],
                                      }),
                                      checked: !!S.awardExpected,
                                      onCheckedChange: (E) =>
                                        o(async () => {
                                          await M({
                                            target: S.target,
                                            uploadedAt:
                                              S.file?.uploadedAt ?? null,
                                            expected: E,
                                          });
                                        }),
                                    })
                                  : "\u2014",
                              missingAward: !!(
                                S.file?.reading &&
                                S.awardExpected &&
                                !S.file.reading.record?.awards?.length
                              ),
                            }),
                            !S.collegeId &&
                              n.jsx(Ns, { schools: e, run: o, legacy: R }),
                          ],
                        }),
                      },
                      R,
                    );
                  }),
              }),
            ],
          })
        : n.jsx("p", {
            className: "transcript-empty",
            children:
              "Add each college you attended, including colleges you aren\u2019t applying to.",
          }),
      n.jsx(Po, {
        gaps: y,
        dismiss: (S) => C(x(S)),
        action: (S) => {
          const R = Ys(e, S);
          if (R?.target.kind === "school") {
            const E = R.target.school;
            return {
              label: "Show entry",
              run: () => {
                Gt("school:" + E);
              },
            };
          }
          return {
            label: "Find college",
            run: () => {
              (m(S.replace(/[,–-]/g, " ").replace(/\s+/g, " ")), p(true));
            },
          };
        },
      }),
      n.jsx(Le, {
        open: !!k,
        onOpenChange: (S) => {
          S || C(void 0);
        },
        icon: "BuildingBankBulk",
        className: "onboarding-card",
        title: "Did you attend this college?",
        description: k?.name,
        footer: n.jsxs(n.Fragment, {
          children: [
            n.jsx(B, {
              type: "button",
              variant: "secondary",
              onClick: () => C(void 0),
              children: "Go back",
            }),
            n.jsx(B, {
              type: "button",
              variant: "accent",
              onClick: () => {
                if (!k) return;
                const S = k;
                (C(void 0),
                  o(async () => {
                    await h({ ...S, attended: false });
                  }));
              },
              children: "I didn\u2019t attend",
            }),
          ],
        }),
        children:
          "Only dismiss this reminder if you never attended this college. The transfer credit will stay on your transcript.",
      }),
      !!g.length &&
        n.jsxs("details", {
          className: "transfer-excluded",
          children: [
            n.jsxs("summary", {
              children: ["Marked as not attended (", g.length, ")"],
            }),
            g.map((S) =>
              n.jsxs(
                "div",
                {
                  children: [
                    S.name,
                    n.jsx(B, {
                      type: "button",
                      size: "sm",
                      variant: "ghost",
                      onClick: () =>
                        o(async () => {
                          await h({ ...x(S.name), attended: true });
                        }),
                      children: "Undo",
                    }),
                  ],
                },
                S.name,
              ),
            ),
          ],
        }),
      w.skip &&
        n.jsx("button", {
          className: "restore-prompt",
          type: "button",
          onClick: () =>
            o(async () => {
              w.device ? await w.remember(false) : await _({});
            }),
          children: "Restore removal confirmations",
        }),
    ],
  });
}
function Xc({
  controls: e,
  title: s,
  file: t,
  progress: r,
  error: i,
  additional: o,
  choose: a,
  show: l,
  remove: c,
  children: d,
}) {
  const [m, y] = u.useState(false),
    [g, h] = u.useState(false),
    k = u.useRef(null);
  function C(W = false) {
    const v = k.current?.closest(".transcript-entry");
    if (v && !t && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const S = v.animate(
        [
          { height: v.offsetHeight + "px", opacity: 1, overflow: "hidden" },
          { height: "0px", opacity: 0, overflow: "hidden" },
        ],
        { duration: 175, easing: "ease-out", fill: "forwards" },
      );
      c(W, S);
    } else c(W);
  }
  const x = e.preference,
    w = Gs(t?.reading),
    _ = !t && e.covered;
  function f() {
    (h(false), !t && !o && x?.skip ? C() : y(true));
  }
  const p = xo.find((W) => W.name === s),
    b = e.pending,
    I = t && (!t.checkedKind || !t.reading),
    O = e.missingAward,
    H = t?.nameMatch === "different",
    M = !!t && !I,
    U = o ? "additional transcript for " + s : s,
    T = O
      ? "We couldn\u2019t find the degree or certificate you expected. Open Details to check the awards."
      : H
        ? "The name on this transcript differs from your profile."
        : "",
    F = t ? "Delete transcript" : "Remove college";
  return n.jsxs("div", {
    ref: k,
    className: "transcript-columns transcript-file",
    "data-evidence": e.target ?? "school:" + s,
    "data-covered": !!_,
    "data-checking": !!r,
    children: [
      d,
      n.jsxs("div", {
        className: "transcript-name",
        children: [
          !o && p
            ? n.jsx(zn, { school: p })
            : n.jsx("span", {
                className: "transcript-mark",
                children: n.jsx(G, {
                  name: o ? "FileTypePdfBulk" : "BuildingBankBulk",
                  size: 18,
                }),
              }),
          n.jsxs("div", {
            children: [
              n.jsx("strong", { children: o ? "Additional transcript" : s }),
              _ &&
                n.jsx("small", {
                  className: "transcript-via",
                  children: "On your LACCD transcript",
                }),
              t?.reading?.holder &&
                n.jsx("div", {
                  className: "transcript-filename",
                  children: n.jsx("span", { children: t.reading.holder }),
                }),
            ],
          }),
        ],
      }),
      n.jsx("div", { className: "transcript-award", children: e.award }),
      n.jsx("div", {
        className: "transcript-status",
        "aria-live": "polite",
        "aria-atomic": "true",
        children: r
          ? n.jsx(Js, { progress: r })
          : i
            ? n.jsx(fe, { tone: "negative", children: "Upload issue" })
            : _
              ? n.jsx(fe, { tone: "accent", children: "Covered" })
              : I
                ? n.jsx(fe, { tone: "warning", children: "Replace PDF" })
                : t
                  ? T
                    ? n.jsxs(n.Fragment, {
                        children: [
                          n.jsx(fe, {
                            tone: "warning",
                            children: O ? "Check award" : "Check name",
                          }),
                          n.jsx(Rn, {
                            brief: true,
                            label: O ? "Award not found" : "Name differs",
                            text: T,
                          }),
                        ],
                      })
                    : b
                      ? n.jsx(fe, {
                          tone: "warning",
                          children: "Awaiting grade",
                        })
                      : n.jsx(fe, { tone: "positive", children: "Uploaded" })
                  : n.jsx(fe, { children: o ? "Optional" : "Not uploaded" }),
      }),
      n.jsxs("div", {
        className: "transcript-actions",
        children: [
          _
            ? null
            : M
              ? n.jsx(Ds, { file: t, title: s })
              : n.jsx(B, {
                  type: "button",
                  size: "sm",
                  variant: "secondary",
                  "aria-label":
                    (t ? "Replace PDF for " : "Upload PDF for ") + U,
                  onClick: a,
                  children: t ? "Replace" : "Upload PDF",
                }),
          e.cancel
            ? n.jsx(ze, {
                label: "Cancel additional transcript",
                type: "button",
                icon: "x",
                size: "sm",
                onClick: e.cancel,
              })
            : n.jsx(Ls, {
                trigger: n.jsx(ze, {
                  type: "button",
                  className: "transcript-menu",
                  label: "Actions for " + U,
                  icon: "more-horizontal",
                  size: "sm",
                }),
                items: [
                  ...(M
                    ? [
                        { label: "Show document", onSelect: l },
                        { label: "Replace transcript", onSelect: a },
                      ]
                    : []),
                  ...(e.additional
                    ? [{ label: "Add transcript", onSelect: e.additional }]
                    : []),
                  { label: F, danger: true, onSelect: f },
                ],
              }),
        ],
      }),
      w.length > 0 &&
        n.jsxs("div", {
          className: "district-campuses",
          children: [
            n.jsxs("strong", {
              children: [
                n.jsx(G, { name: "CircleCheckBulk", size: 16 }),
                " ",
                w.length,
                " ",
                w.length === 1 ? "college" : "colleges",
                " covered by this transcript",
              ],
            }),
            n.jsx("ul", {
              children: w.map(({ code: W, name: v }) =>
                n.jsx("li", { children: v }, W),
              ),
            }),
          ],
        }),
      n.jsxs(Le, {
        open: m,
        onOpenChange: y,
        className: "onboarding-card remove-transcript",
        icon: t ? "FileTypePdfBulk" : "BuildingBankBulk",
        title: t
          ? "Delete this transcript?"
          : _
            ? "Remove this entry?"
            : "Didn\u2019t attend this college?",
        description: t
          ? "You\u2019ll need to upload the PDF again to restore it."
          : void 0,
        footer: n.jsxs(n.Fragment, {
          children: [
            n.jsx(B, {
              type: "button",
              variant: "secondary",
              onClick: () => y(false),
              children: "Cancel",
            }),
            n.jsx(B, {
              type: "button",
              variant: "danger",
              onClick: () => {
                (y(false), C(g));
              },
              children: F,
            }),
          ],
        }),
        children: [
          n.jsx("div", { className: "removal-item", children: t ? t.name : s }),
          t &&
            w.length > 0 &&
            n.jsxs("p", {
              children: [
                "Removing this file also removes its coverage for",
                " ",
                w.map((W) => W.name).join(", "),
                ".",
              ],
            }),
          !t &&
            !o &&
            x?.available &&
            n.jsx(it, {
              checked: g,
              onCheckedChange: h,
              label: "Don\u2019t ask again",
            }),
        ],
      }),
      i &&
        n.jsx("small", {
          className: "setup-error",
          role: "alert",
          children: i,
        }),
    ],
  });
}
function Qc({
  plan: e,
  controls: s,
  acknowledge: t,
  tasks: r,
  children: i,
  notice: o,
}) {
  const { steps: a, frontier: l, destination: c } = e,
    [d, m] = u.useState(() => a[l].key),
    y = u.useRef(null),
    g = (N) => a.findIndex((z) => z.key === N),
    h = d ? g(d) : -1,
    k = h < 0 ? l : Math.min(h, l),
    C = a[k],
    x = k === a.length - 1,
    [w, _] = u.useState(false);
  u.useEffect(() => {
    x && _(false);
  }, [x]);
  const { footer: f, editing: p, canFinish: b, busy: I } = s,
    O = r.filter((N) => g(c(N.target)) <= l),
    [H, M] = u.useState(),
    U = u.useRef(""),
    T = C.group,
    F = u.useRef(false),
    W = !!C.optional,
    v = x ? b : T ? !C.hint : C.complete || W,
    S = x
      ? s.returning
        ? "Return to review"
        : p
          ? "Save changes"
          : "Continue"
      : W
        ? T
          ? "Skip group"
          : "Skip"
        : T
          ? "Next group"
          : "Next";
  function R(N) {
    const z = c(N),
      Z = g(z);
    Z < 0 || Z > l || (x && _(true), m(z), M({ target: N }));
  }
  const E = u.useRef({ key: C.key, done: C.complete });
  (u.useEffect(() => {
    if (I) return;
    const N = E.current;
    if (
      ((E.current = { key: C.key, done: C.complete }),
      N.key === C.key &&
        !N.done &&
        C.complete &&
        C.key !== "science" &&
        !T &&
        !x)
    ) {
      const z = setTimeout(() => m(a[k + 1].key), 220);
      return () => clearTimeout(z);
    }
  }, [C.key, C.complete, I, T !== void 0, x, k]),
    u.useEffect(() => {
      if (s.taskTarget.current) {
        const N = s.taskTarget.current;
        ((s.taskTarget.current = void 0), R(N));
      }
    }, [s.taskTarget]),
    u.useLayoutEffect(() => {
      const N = U.current !== C.key && (U.current !== "" || k !== 0);
      ((U.current = C.key), (h < 0 || h > l) && m(C.key));
      const z = y.current?.querySelector('[data-active="true"] .step-toggle');
      if (!z) return;
      const Z = z.closest(".setup-scroll"),
        ee = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (N) {
        const A = z.parentElement?.nextElementSibling;
        if (A && !ee && A.animate && A.scrollHeight) {
          const K = A.scrollHeight;
          A.animate(
            [
              { height: Math.max(0, K - 120) + "px", overflow: "clip" },
              { height: K + "px", overflow: "clip" },
            ],
            { duration: 280, easing: "cubic-bezier(.2,.75,.2,1)" },
          );
        }
        if ((z.focus({ preventScroll: true }), Z)) {
          const K =
            z.getBoundingClientRect().top -
            Z.getBoundingClientRect().top +
            Z.scrollTop;
          Z.scrollTo({
            top: Math.max(0, K - 58),
            behavior: ee ? "instant" : "smooth",
          });
        }
      }
      if (H) {
        const A = setTimeout(
          () => {
            (Gt(H.target) || z.focus({ preventScroll: true }), M(void 0));
          },
          N && !ee ? 240 : 0,
        );
        return () => clearTimeout(A);
      }
    }, [C.key, H, l, h]));
  function D() {
    if (!(!v || I || F.current)) {
      if (x) {
        s.finish();
        return;
      }
      ((F.current = true),
        setTimeout(() => {
          F.current = false;
        }, 260),
        (T || W) && t(C.key),
        m(a[k + 1].key));
    }
  }
  return n.jsxs("div", {
    className: "document-flow",
    ref: y,
    children: [
      n.jsxs("div", {
        className: "flow-overview",
        children: [
          n.jsxs("span", {
            "aria-live": "polite",
            children: ["Section ", k + 1, " of ", a.length],
          }),
          n.jsxs("div", {
            className: "flow-tools",
            children: [
              w &&
                !x &&
                l === a.length - 1 &&
                n.jsx(B, {
                  type: "button",
                  variant: "ghost",
                  size: "sm",
                  className: "package-return",
                  onClick: () => m("package"),
                  leading: n.jsx(G, { name: "ChevronLeft", size: 15 }),
                  children: "To package",
                }),
              n.jsx(Lr, { tasks: O, total: r.length, go: R }),
            ],
          }),
        ],
      }),
      o,
      a.map((N, z) => {
        const Z = z === k,
          ee = z > l,
          A = !ee && N.complete,
          K = "doc-step-" + z;
        return n.jsxs(
          "div",
          {
            className: "flow-block",
            children: [
              N.plan &&
                N.plan.id !== a[z - 1]?.plan?.id &&
                n.jsxs("div", {
                  className: "criteria-caption",
                  children: [
                    n.jsx("strong", { children: "Supplemental criteria" }),
                    n.jsxs("span", {
                      children: [
                        N.plan.college,
                        " \xB7 ",
                        N.plan.name,
                        N.plan.cohort ? " \xB7 " + N.plan.cohort : "",
                      ],
                    }),
                  ],
                }),
              n.jsxs("section", {
                className: "flow-section",
                "data-active": Z,
                "data-locked": ee,
                "data-complete": A,
                children: [
                  n.jsx("h2", {
                    children: n.jsxs("button", {
                      type: "button",
                      id: K,
                      className: "step-toggle",
                      disabled: ee,
                      "aria-expanded": Z,
                      "aria-controls": K + "-body",
                      "aria-current": Z ? "step" : void 0,
                      onClick: () => {
                        !Z && !ee && m(N.key);
                      },
                      children: [
                        n.jsx("span", {
                          className: "step-counter",
                          "aria-hidden": "true",
                          children:
                            A && !Z && !N.skipped
                              ? n.jsx(G, { name: "check", size: 14 })
                              : z + 1,
                        }),
                        n.jsx("span", {
                          className: "step-caption",
                          children: N.title,
                        }),
                        ee
                          ? n.jsxs(n.Fragment, {
                              children: [
                                n.jsx("span", {
                                  className: "sr-only",
                                  children: "Locked",
                                }),
                                n.jsx(G, { name: "LockBulk", size: 17 }),
                              ],
                            })
                          : n.jsxs(n.Fragment, {
                              children: [
                                n.jsx("small", {
                                  children:
                                    A && N.skipped
                                      ? "Skipped"
                                      : (A || N.key === "science") && N.hint
                                        ? N.hint
                                        : N.count
                                          ? N.count + " selected"
                                          : A
                                            ? "Complete"
                                            : N.optional
                                              ? "Optional"
                                              : z === l && !Z
                                                ? "Up next"
                                                : "",
                                }),
                                n.jsx(G, { name: "chevron-down", size: 16 }),
                              ],
                            }),
                      ],
                    }),
                  }),
                  n.jsx("div", {
                    className: "step-content",
                    role: "region",
                    "aria-labelledby": K,
                    id: K + "-body",
                    hidden: !Z,
                    inert: !Z,
                    children: i(N, R),
                  }),
                ],
              }),
            ],
          },
          N.key,
        );
      }),
      f &&
        Wt.createPortal(
          n.jsxs(n.Fragment, {
            children: [
              n.jsx(B, {
                type: "button",
                variant: "secondary",
                size: "sm",
                onClick: () => (k ? m(a[k - 1].key) : s.back()),
                leading: n.jsx(G, { name: "ChevronLeft", size: 16 }),
                children: !k && p ? "Cancel" : "Back",
                style: !k && s.returning ? { display: "none" } : void 0,
              }),
              (p || s.returning) &&
                !x &&
                n.jsx(B, {
                  disabled: s.returning && (!b || I),
                  variant: "ghost",
                  type: "button",
                  size: "sm",
                  onClick: s.finish,
                  children: s.returning ? "Return to review" : "Save changes",
                }),
              n.jsx(B, {
                type: "button",
                variant: "accent",
                size: "sm",
                className: "flow-next",
                onClick: D,
                disabled: !v || I,
                trailing:
                  !p || !x
                    ? n.jsx(G, { name: "chevron-right", size: 16 })
                    : void 0,
                children: S,
              }),
            ],
          }),
          f,
        ),
    ],
  });
}
function Hr(e, s = () => {}, t = () => {}) {
  return {
    rows: e,
    show: s,
    uploaded: t,
    pending: Oi(e),
    attempts: Ui(
      e.flatMap((r) =>
        r.target.kind === "teas" && r.file?.checkedKind === "teas"
          ? [r.file.reading?.record?.exams ?? []]
          : [],
      ),
    ),
  };
}
const Kn = u.createContext(Hr([]));
function yt(e) {
  const { rows: s, pending: t } = u.useContext(Kn),
    [r, i] = u.useState(""),
    { target: o, file: a } = e.row,
    l = s.filter(
      ({ target: g }) =>
        g.fileKey &&
        (o.kind === "school"
          ? g.kind === "school" && g.school === o.school
          : o.kind === "teas"
            ? g.kind === "teas"
            : g.kind === "supplemental" && g.label === o.label),
    ),
    c = r && !l.some((g) => g.target.fileKey === r);
  function d() {
    i(crypto.randomUUID());
  }
  const m = a && !c && l.length < 7 ? d : void 0;
  function y(g, h = false) {
    if (!e.transcript) return;
    const k = Re(g.target);
    return {
      ...(h ? e.transcript : {}),
      target: k,
      pending: t.get(k)?.length,
      additional: h ? m : void 0,
    };
  }
  return n.jsxs("div", {
    className: e.transcript ? "setup-files" : "setup-files supporting-files",
    children: [
      n.jsx(bn, { ...e, transcript: y(e.row, true), additional: m }),
      (l.length > 0 || c) &&
        n.jsxs("div", {
          className: "nested-files",
          role: "group",
          "aria-label":
            "Additional files for " +
            (o.kind === "school"
              ? o.school
              : o.kind === "teas"
                ? "ATI TEAS"
                : o.label),
          children: [
            l.map((g, h) =>
              n.jsx(
                bn,
                {
                  transcript: y(g),
                  run: e.run,
                  row: g,
                  position: h + 2,
                  requirement: "requirement" in g ? g.requirement : void 0,
                },
                g.target.fileKey,
              ),
            ),
            a &&
              c &&
              n.jsx(
                bn,
                {
                  transcript: e.transcript
                    ? { cancel: () => i(""), target: Re({ ...o, fileKey: r }) }
                    : void 0,
                  cancelExtra: () => i(""),
                  position: l.length + 2,
                  run: e.run,
                  row: { target: { ...o, fileKey: r }, file: null },
                  requirement: e.requirement,
                  added: () => i(""),
                },
                r,
              ),
          ],
        }),
    ],
  });
}
function bn({
  additional: e,
  cancelExtra: s,
  position: t,
  transcript: r,
  uploadOnly: i = false,
  replaceAt: o,
  row: a,
  run: l,
  added: c,
  status: d,
  optional: m,
  displayName: y,
  requirement: g,
}) {
  const h = u.useContext(Kn),
    [k, C] = u.useState(""),
    [x, w] = u.useState(),
    _ = ot(te.transcripts.upload),
    [f, p] = u.useState(""),
    b = Se(te.transcripts.cancelName),
    I = Se(te.transcripts.remove),
    O = u.useRef(null),
    [H, M] = u.useState(false),
    { target: U, file: T } = a,
    F =
      U.kind === "school"
        ? U.school
        : U.kind === "teas"
          ? "ATI TEAS score report"
          : U.label,
    W = Re(U),
    v = f
      ? "checking"
      : k || d === "wrong" || (T && !T.checkedKind)
        ? "issue"
        : T
          ? d === "review" ||
            (U.kind === "supplemental" &&
              (/Certificate of completion$/i.test(F) ||
                T.reading?.certificates?.length ||
                T.reading?.completion))
            ? "review"
            : "saved"
          : "needed",
    S = { target: U, uploadedAt: T?.uploadedAt ?? o ?? null },
    [R, E] = u.useState(null);
  function D() {
    if (!R) return;
    const { key: P } = R;
    (E(null),
      l(async () => {
        await b({ key: P });
      }));
  }
  function N(P, J) {
    (E(null),
      l(async () => {
        (C(""), w(void 0));
        try {
          p(J ? "Saving" : "Checking");
          const V = await _({
            alternateKey: J,
            requirement: g,
            ...S,
            name: P.name,
            bytes: await P.arrayBuffer(),
          });
          V ? E({ pdf: P, ...V }) : (h.uploaded(U), c?.());
        } catch (V) {
          const $ = V instanceof Pt && typeof V.data == "string" ? V.data : "",
            se =
              /Reducto couldn[’']t process this PDF|We couldn[’']t check this PDF/.test(
                $,
              ),
            re =
              se ||
              $.startsWith("The document check timed out") ||
              $.startsWith("Document checks are busy");
          re || $.startsWith("Document checks are unavailable")
            ? (re && w({ pdf: P, version: S.uploadedAt }),
              C(
                (se ? "The document check didn\u2019t finish." : $) +
                  " " +
                  (T || o
                    ? "Your previous file is still saved."
                    : "This file wasn\u2019t saved."),
              ))
            : C(
                $ ||
                  "We couldn\u2019t confirm the upload. Check your connection and refresh your file list before retrying.",
              );
        } finally {
          p("");
        }
      }));
  }
  const z =
      k &&
      n.jsxs("span", {
        className: "upload-issue",
        children: [
          n.jsx("span", { children: k }),
          x &&
            x.version === S.uploadedAt &&
            n.jsx($s, {
              content: "Retry upload",
              children: n.jsx(ze, {
                icon: "reload",
                label: "Retry upload for " + F,
                type: "button",
                size: "sm",
                className: "upload-retry",
                onClick: () => N(x.pdf),
              }),
            }),
        ],
      }),
    Z = n.jsxs(n.Fragment, {
      children: [
        n.jsxs(Le, {
          open: !!R,
          onOpenChange: (P) => {
            P || D();
          },
          title: "Is this your name?",
          description:
            "This name doesn\u2019t match any name on your profile. Only continue if this is your own document.",
          footer: n.jsxs(n.Fragment, {
            children: [
              n.jsx(B, {
                type: "button",
                variant: "secondary",
                onClick: D,
                children: "Cancel",
              }),
              n.jsx(B, {
                type: "button",
                variant: "accent",
                onClick: () => R && N(R.pdf, R.key),
                children: "Yes, this is my name",
              }),
            ],
          }),
          children: [
            n.jsx("strong", { children: R?.holder }),
            n.jsx("p", {
              className: "mt-2 text-sm",
              children:
                "This file will be flagged for review. To use this name across documents, add it under Other names used in Personal information.",
            }),
          ],
        }),
        n.jsx("input", {
          ref: O,
          hidden: true,
          type: "file",
          "aria-label": "PDF for " + F,
          accept: ".pdf,application/pdf",
          onChange: (P) => {
            const J = P.target.files?.[0];
            if (((P.target.value = ""), !!J)) {
              if (
                (w(void 0),
                !J.size ||
                  J.size > Hi ||
                  !J.name.toLowerCase().endsWith(".pdf"))
              ) {
                C("Choose a PDF up to 5 MB.");
                return;
              }
              N(J);
            }
          },
        }),
      ],
    });
  if (r && U.kind === "school")
    return n.jsx(Xc, {
      controls: r,
      show: () => h.show(a),
      title: F,
      file: T,
      error: z,
      additional: !!U.fileKey,
      progress: f,
      choose: () => O.current?.click(),
      remove: (P, J) =>
        l(async () => {
          try {
            (await J?.finished.catch(() => {}),
              await I({
                ...S,
                ...(P && !r.preference?.device
                  ? { skipConfirmation: true }
                  : {}),
              }),
              P && r.preference?.device && (await r.preference.remember(true)),
              C(""));
          } catch (V) {
            throw (J?.cancel(), V);
          }
        }),
      children: Z,
    });
  const ee = U.kind === "teas",
    A = ee ? Ri(T?.reading?.record?.exams ?? [], h.attempts) : [],
    K = t
      ? (ee ? "TEAS report " : shortTitle(F) + " \xB7 File ") + t
      : shortTitle(y ?? F),
    X = !!T?.checkedKind && !!T.reading && T.reading.method !== "unreadable",
    xe = T?.nameMatch === "different",
    he = () => O.current?.click(),
    le =
      T?.reading?.completion?.provider ??
      T?.reading?.clues.find((P) => P.hours !== void 0)?.hours;
  return n.jsxs("div", {
    className: "document-row",
    "data-state": v,
    "data-evidence": W,
    children: [
      Z,
      n.jsxs("div", {
        className: "transcript-name",
        children: [
          n.jsx("span", {
            className: "transcript-mark",
            children: n.jsx(G, {
              name: T ? "FileBulk" : "FileUpload",
              size: 18,
            }),
          }),
          n.jsxs("div", {
            children: [
              n.jsx("strong", { children: K }),
              A.length
                ? n.jsx("div", {
                    className: "attempt-summary",
                    children: A.map((P) =>
                      n.jsxs(
                        "small",
                        {
                          children: [
                            "Attempt ",
                            P.attempt,
                            " \xB7 ",
                            wn(P.date),
                            " \xB7 ",
                            n.jsxs("b", { children: [P.score, "%"] }),
                          ],
                        },
                        P.attempt,
                      ),
                    ),
                  })
                : T &&
                  n.jsx("small", {
                    children:
                      typeof le == "number"
                        ? le + " volunteer hours"
                        : (le ??
                          "Uploaded " +
                            wn(
                              new Date(T.uploadedAt).toISOString().slice(0, 10),
                            )),
                  }),
            ],
          }),
        ],
      }),
      n.jsx("div", {
        className: "transcript-status",
        "aria-live": "polite",
        "aria-atomic": "true",
        children: f
          ? n.jsx(Js, { progress: f })
          : k
            ? n.jsx(fe, { tone: "negative", children: "Upload issue" })
            : T
              ? xe
                ? n.jsx(fe, { tone: "warning", children: "Check name" })
                : !X || v === "issue"
                  ? n.jsx(fe, { tone: "warning", children: "Replace file" })
                  : v === "review"
                    ? n.jsx(fe, { children: "College review" })
                    : n.jsx(fe, {
                        tone: "positive",
                        children: d === "matched" ? "Matched" : "Uploaded",
                      })
              : n.jsx(fe, { children: t || m ? "Optional" : "Not uploaded" }),
      }),
      n.jsxs("div", {
        className: "transcript-actions",
        children: [
          X
            ? n.jsx(Ds, { file: T, title: K, attempts: A })
            : n.jsx(B, {
                type: "button",
                size: "sm",
                variant: "secondary",
                "aria-label": (T ? "Replace PDF for " : "Upload PDF for ") + K,
                onClick: he,
                children: T ? "Replace" : "Upload PDF",
              }),
          s
            ? n.jsx(ze, {
                size: "sm",
                icon: "x",
                type: "button",
                label: "Cancel " + K,
                onClick: s,
              })
            : !i && T
              ? n.jsx(Ls, {
                  trigger: n.jsx(ze, {
                    className: "transcript-menu",
                    size: "sm",
                    icon: "more-horizontal",
                    type: "button",
                    label: "Actions for " + K,
                  }),
                  items: [
                    ...(X
                      ? [
                          { label: "Show document", onSelect: () => h.show(a) },
                          {
                            label: ee ? "Replace report" : "Replace document",
                            onSelect: he,
                          },
                        ]
                      : []),
                    ...(e
                      ? [
                          {
                            label: ee
                              ? "Add TEAS report"
                              : "Add supporting document",
                            onSelect: e,
                          },
                        ]
                      : []),
                    {
                      label: ee ? "Delete report" : "Delete document",
                      danger: true,
                      onSelect: () => M(true),
                    },
                  ],
                })
              : null,
        ],
      }),
      n.jsx(Le, {
        open: H,
        onOpenChange: M,
        className: "onboarding-card remove-transcript",
        icon: "FileBulk",
        title: ee ? "Delete this report?" : "Delete this document?",
        description: K,
        footer: n.jsxs(n.Fragment, {
          children: [
            n.jsx(B, {
              type: "button",
              variant: "secondary",
              onClick: () => M(false),
              children: "Cancel",
            }),
            n.jsx(B, {
              type: "button",
              variant: "danger",
              onClick: () =>
                l(async () => {
                  (M(false), await I(S));
                }),
              children: "Delete",
            }),
          ],
        }),
      }),
      k &&
        n.jsx("small", {
          className: "setup-error",
          role: "alert",
          children: z,
        }),
    ],
  });
}
function ed({
  controls: e,
  account: s,
  profile: t,
  run: r,
  data: i,
  change: o,
}) {
  const { requests: a } = t,
    l = Se(te.transcripts.setCoverage),
    c = t.documents,
    [d, m] = u.useState(),
    y = u.useMemo(
      () =>
        Hr(
          c,
          (P, J, V) => m({ id: Re(P.target), page: J, search: V }),
          (P) => m({ id: Re(P) }),
        ),
      [c],
    ),
    g = c.find((P) => P.file && Re(P.target) === d?.id),
    [h, k] = u.useState(false),
    C = i.responses ?? [],
    x = Ti(i, c, t.programRules, t.evidenceByProgram),
    w = s ? "continua.sections." + s : "",
    [_, f] = u.useState(() => {
      const P = Tn(w);
      return Array.isArray(P) ? P.filter((J) => typeof J == "string") : [];
    }),
    p = Vc({
      data: i,
      rows: c,
      requests: a,
      coverage: t.coverage,
      rules: t.programRules,
      checks: x,
      visited: i.documentSteps ?? _,
    }),
    {
      schools: b,
      outstanding: I,
      unlisted: O,
      missingCount: H,
      hasTranscript: M,
      complete: U,
      partial: T,
      plans: F,
      certificate: W,
      teas: v,
    } = p,
    { ready: S } = It(c);
  function R(P) {
    if (p.reviewed.includes(P)) return;
    const J = [...p.reviewed, P];
    i.documentSteps !== void 0 ? o({ documentSteps: J }) : (f(J), Mn(w, J));
  }
  const E = Jt({ ...t, draft: i, checks: x }),
    D = Gc(t, i, x, p),
    N = e.unsaved;
  function z(P) {
    (k(false),
      r(async () => {
        await l({ answer: P });
      }));
  }
  const Z = I[0]?.target,
    ee =
      Z?.kind === "school"
        ? "school:" + Z.school
        : O.length
          ? "transfer:" + O[0].name
          : "transcripts";
  function A(P) {
    if (P && (!M || H)) {
      (k(true), Gt(ee));
      return;
    }
    z(P ? "complete" : null);
  }
  const K = b.flatMap((P) =>
    P.target.kind === "school" && P.collegeId
      ? [{ value: P.collegeId, label: P.target.school }]
      : [],
  );
  function X(P, J = false, V = false) {
    const $ = Xe(F, c, P),
      se = $?.file
        ? $.file.reading?.completion
          ? x.some(
              (re) =>
                re.key.startsWith("course-") &&
                re.status === "found" &&
                re.document === $.file?.name &&
                re.uploadedAt === $.file?.uploadedAt,
            )
            ? "matched"
            : "review"
          : kt(F, $, P)
        : void 0;
    return n.jsx(
      yt,
      {
        optional: J,
        run: r,
        status: V && $?.file ? "review" : se,
        requirement: $?.requirement,
        displayName: P,
        row: $ ?? { target: { kind: "supplemental", label: P }, file: null },
      },
      P,
    );
  }
  function xe(P, J, V) {
    const $ = vt(c, P.id, J),
      se =
        J === "degree"
          ? "Diploma or degree verification"
          : "Proof of residence",
      re = (se + " \xB7 " + P.college + " \xB7 " + P.name).slice(0, 160);
    return n.jsx(yt, {
      run: r,
      optional: V,
      displayName: se,
      status: $?.file ? "review" : void 0,
      requirement: { program: P.id, key: J },
      row: $ ?? { target: { kind: "supplemental", label: re }, file: null },
    });
  }
  function he(P, J, V) {
    const $ = C.find((q) => q.program === P.id),
      se = $?.choices ?? [],
      re = $?.sources ?? [];
    function me(q, ne, oe = $?.hours) {
      o({
        responses: [
          ...C.filter((de) => de.program !== P.id),
          {
            program: P.id,
            choices: q,
            sources: ne,
            hours:
              (P.questions.some((de) =>
                de.options.some(
                  (ve) => ve.credit === "hours" && q.includes(ve.id),
                ),
              ) &&
                oe) ||
              void 0,
          },
        ],
      });
    }
    function Ce(q) {
      const ne = P.questions.flatMap((Q) => Q.options).find((Q) => Q.id === q),
        oe = x.find((Q) => Q.key === q && Q.program === P.id),
        de = re.find((Q) => Q.choice === q),
        ve = (Q) =>
          me(se, [...re.filter((Ke) => Ke.choice !== q), ...(Q ? [Q] : [])]),
        ae = q.startsWith("course-"),
        _e = q === "certificate" && W,
        Ne =
          de?.via === "college"
            ? K.find((Q) => Q.value === de.collegeId)
            : void 0,
        Oe = $t(i, t.programRules, P.id),
        ue = q === "location" && Me(vt(c, P.id, q)),
        Pe =
          ne.proof &&
          J.options.find((Q) => Q.proof === ne.proof && se.includes(Q.id))
            ?.id !== q;
      return n.jsxs("div", {
        className: "choice-evidence",
        children: [
          ae
            ? n.jsxs(n.Fragment, {
                children: [
                  n.jsxs("div", {
                    className: "source-select",
                    children: [
                      n.jsx("small", {
                        children: "Where did you take this course?",
                      }),
                      n.jsx(Ge, {
                        ariaLabel: "Source for " + ne.label,
                        className: "source-control",
                        value: de?.via ?? "",
                        options: [
                          { value: "", label: "Choose a source" },
                          { value: "college", label: "College transcript" },
                          { value: "external", label: "External provider" },
                        ],
                        onValueChange: (Q) =>
                          ve(
                            Q === "college"
                              ? { choice: q, via: "college" }
                              : Q === "external"
                                ? { choice: q, via: "external" }
                                : void 0,
                          ),
                      }),
                    ],
                  }),
                  de?.via === "college" &&
                    n.jsxs("div", {
                      className: "source-select",
                      children: [
                        n.jsx("small", {
                          children: "Which transcript should we check?",
                        }),
                        K.length
                          ? n.jsx(Ge, {
                              ariaLabel: "Transcript for " + ne.label,
                              className: "source-control",
                              value: Ne?.value ?? "",
                              options: [
                                { value: "", label: "Choose a transcript" },
                                ...K,
                              ],
                              onValueChange: (Q) =>
                                ve({
                                  choice: q,
                                  via: "college",
                                  collegeId: Q || void 0,
                                }),
                            })
                          : n.jsx("button", {
                              type: "button",
                              onClick: () => V("transcripts"),
                              children: "Add your college first",
                            }),
                        Ne &&
                          !c.some((Q) => Q.collegeId === Ne.value && S(Q)) &&
                          n.jsxs("button", {
                            type: "button",
                            className: "shared-proof",
                            onClick: () => V("school:" + Ne.label),
                            children: [
                              n.jsx(G, { name: "FileUpload", size: 16 }),
                              "Go to transcript upload",
                            ],
                          }),
                      ],
                    }),
                  de?.via === "external" && X(St(q, ne.label)),
                ],
              })
            : q === "degree"
              ? n.jsxs(n.Fragment, {
                  children: [
                    oe?.detail &&
                      n.jsxs("small", {
                        className: "evidence-fact",
                        children: [
                          oe.status === "found"
                            ? "Degree on transcript"
                            : "Award on transcript",
                          " ",
                          "\xB7 ",
                          oe.detail,
                        ],
                      }),
                    xe(
                      P,
                      "degree",
                      oe?.status === "found" || oe?.status === "award_review",
                    ),
                  ],
                })
              : q === "location"
                ? n.jsxs(n.Fragment, {
                    children: [
                      Oe.usable &&
                        !ue &&
                        n.jsxs("div", {
                          className: "residence-summary",
                          children: [
                            n.jsx("span", {
                              children:
                                "Using your physical address from Personal",
                            }),
                            n.jsx("strong", { children: Oe.label }),
                            n.jsx("small", {
                              children:
                                Oe.match === true
                                  ? "ZIP listed by this program. The college confirms eligibility."
                                  : Oe.match === false
                                    ? "This ZIP is outside the program\u2019s approved list."
                                    : "The college will check this ZIP for eligibility.",
                            }),
                          ],
                        }),
                      Oe.usable &&
                        n.jsx("small", {
                          className: "evidence-fact",
                          children: ue
                            ? "Using this document for residence review."
                            : "To use a different address, upload proof of residence.",
                        }),
                      xe(P, "location", Oe.usable),
                    ],
                  })
                : ne.credit === "hours" && ne.proof
                  ? n.jsxs("div", {
                      className: "hours-field",
                      children: [
                        n.jsx(Te, {
                          type: "number",
                          label: "Completed volunteer hours",
                          min: "0",
                          step: "any",
                          placeholder: "Enter hours on the letter",
                          value: $?.hours ?? "",
                          onChange: (Q) =>
                            me(
                              se,
                              re,
                              Math.max(0, Number(Q.currentTarget.value) || 0),
                            ),
                        }),
                        n.jsx("small", {
                          children:
                            "Enter the total across your signed site letters. Count each hour once.",
                        }),
                        X(ne.proof, false, true),
                      ],
                    })
                  : _e
                    ? n.jsx("small", {
                        children:
                          "Healthcare certification on your transcript.",
                      })
                    : Pe
                      ? n.jsxs("small", {
                          children: ["Uses the same ", ne.proof, "."],
                        })
                      : ne.proof
                        ? X(ne.proof)
                        : n.jsx("small", { children: "For college review" }),
          ae &&
            oe?.status === "found" &&
            n.jsxs("small", {
              className: "evidence-fact",
              children: ["Course found", oe.detail ? " \xB7 " + oe.detail : ""],
            }),
        ],
      });
    }
    const ce = new Set(),
      ke = new Set();
    for (const q of J.options.filter((ne) => se.includes(ne.id))) {
      const ne = x.find((ae) => ae.program === P.id && ae.key === q.id)?.status,
        de =
          re.find((ae) => ae.choice === q.id)?.via === "external"
            ? St(q.id, q.label)
            : q.proof,
        ve = lt(q);
      if (q.credit === "hours") {
        const ae = On(P, $, c);
        ae?.message
          ? ce.add(ae.message)
          : ae?.totals.length &&
            ae.totals.length > 1 &&
            ce.add(
              "The college will check whether the service periods overlap.",
            );
      } else if (q.id === "degree") {
        if (Me(vt(c, P.id, q.id)) && ne !== "found") continue;
        ne === "award_review"
          ? ce.add(
              "The college will confirm whether the posted degree qualifies.",
            )
          : ne !== "found" &&
            ce.add(
              ne === "award_other"
                ? "The award on file falls outside this program\u2019s criteria. Upload evidence of a qualifying degree or clear the selection."
                : "We couldn\u2019t confirm a qualifying degree on your transcripts. Upload proof or clear the selection.",
            );
      } else
        q.id === "location" &&
        !$t(i, t.programRules, P.id).usable &&
        !Me(vt(c, P.id, q.id))
          ? ce.add(
              "A residential address is missing. Upload proof of where you live or update Personal.",
            )
          : q.id.startsWith("course-") && ne === "not_found"
            ? ce.add(
                ve +
                  " wasn\u2019t found on this transcript. Choose another source or deselect this course.",
              )
            : q.id.startsWith("course-") && ne === "pending_grade"
              ? ce.add("Upload an updated transcript once final grades post.")
              : de &&
                !(q.id === "certificate" && W) &&
                !Me(Xe(F, c, de)) &&
                ke.add(de);
    }
    return (
      ke.size &&
        ce.add(
          "Upload the missing evidence for your selections or clear them.",
        ),
      n.jsxs("div", {
        className: "question-group",
        children: [
          J.note && n.jsx("p", { className: "section-help", children: J.note }),
          n.jsx("div", {
            className: "intake-options",
            children: J.options.map((q) =>
              n.jsxs(
                "div",
                {
                  className: "question",
                  "data-evidence": P.id + ":" + q.id,
                  children: [
                    n.jsx(it, {
                      label:
                        lt(q) +
                        (q.points === void 0
                          ? ""
                          : " \xB7 " +
                            q.points +
                            (q.points === 1 ? " pt" : " pts")),
                      checked: se.includes(q.id),
                      onCheckedChange: (ne) => {
                        (me(
                          ne ? [...se, q.id] : se.filter((oe) => oe !== q.id),
                          re.filter((oe) => oe.choice !== q.id),
                        ),
                          ne &&
                            requestAnimationFrame(() => {
                              const oe = document.querySelector(
                                  ".step-content:not([hidden]) [data-evidence=" +
                                    CSS.escape(P.id + ":" + q.id) +
                                    "]",
                                ),
                                de = oe?.closest(".setup-scroll");
                              if (!oe || !de) return;
                              const ve = oe.getBoundingClientRect(),
                                ae = de.getBoundingClientRect(),
                                _e = Math.min(
                                  ve.bottom - ae.bottom + 16,
                                  ve.top - ae.top - 60,
                                );
                              _e > 0 &&
                                de.scrollBy({
                                  top: _e,
                                  behavior: matchMedia(
                                    "(prefers-reduced-motion: reduce)",
                                  ).matches
                                    ? "instant"
                                    : "smooth",
                                });
                            }));
                      },
                    }),
                    se.includes(q.id) && Ce(q.id),
                  ],
                },
                q.id,
              ),
            ),
          }),
          !!ce.size &&
            n.jsxs("div", {
              className: "group-note action-warning",
              role: "status",
              children: [
                n.jsx(G, { name: "InfoCircle", size: 17 }),
                n.jsx("div", {
                  children: [...ce].map((q) => n.jsx("p", { children: q }, q)),
                }),
              ],
            }),
        ],
      })
    );
  }
  function le(P) {
    return n.jsx(Yc, {
      state: D,
      go: P,
      unsaved: N,
      view: (row, page, search) =>
        m({ id: Re(row.target), page, search, program: D.bundle?.plan.id }),
    });
  }
  return n.jsxs(Kn.Provider, {
    value: y,
    children: [
      e.viewer &&
        g &&
        Wt.createPortal(
          n.jsx(Kc, {
            item: {
              row: g,
              page: d?.page,
              search: d?.search,
              marks: marksFor(
                g,
                d?.program
                  ? p.science.filter((req) => req.program === d.program)
                  : p.science,
                p.picks,
                c,
                Bt,
              ),
            },
            close: () => m(void 0),
          }),
          e.viewer,
        ),
      e.meter && Wt.createPortal(n.jsx(Hc, { state: D }), e.meter),
      n.jsx(Qc, {
        plan: p,
        controls: e,
        acknowledge: R,
        tasks: E,
        notice:
          De &&
          import.meta.env.VITE_CONVEX_URL.endsWith(".convex.cloud") &&
          n.jsxs("div", {
            className: "private-reading",
            children: [
              n.jsx(G, { name: "LockBulk", size: 15 }),
              n.jsx("span", {
                children:
                  "Uploads save to your development account. Reducto processes each PDF and may retain a copy.",
              }),
            ],
          }),
        children: (P, J) =>
          P.key === "transcripts"
            ? n.jsxs("section", {
                className: "setup-part transcript-section",
                id: "transcripts",
                children: [
                  n.jsx(Zc, {
                    schools: b,
                    account: s,
                    run: r,
                    rows: c,
                    skipConfirmation: t.skipEmptyTranscriptConfirmation,
                    batchEnabled: t.transcriptBatchEnabled,
                    upload: (V, $) =>
                      n.jsx(yt, { row: V, run: r, transcript: $ }),
                  }),
                  n.jsxs("div", {
                    className: "coverage-prompt",
                    "data-evidence": "coverage",
                    children: [
                      n.jsx(it, {
                        checked: U,
                        onCheckedChange: A,
                        label:
                          "I\u2019ve uploaded transcripts from every college I attended.",
                      }),
                      (!M || H > 0) &&
                        n.jsxs("div", {
                          className: "coverage-missing",
                          role: "status",
                          children: [
                            n.jsxs("button", {
                              type: "button",
                              onClick: () => Gt(ee),
                              children: [
                                h ? "Before confirming, " : "",
                                M
                                  ? Z?.kind === "school"
                                    ? (h ? "upload" : "Upload") +
                                      " the transcript for " +
                                      Z.school
                                    : (h ? "check" : "Check") +
                                      " the transfer from " +
                                      O[0]?.name
                                  : h
                                    ? "add your first transcript."
                                    : "Add your first transcript",
                              ],
                            }),
                            M &&
                              (T
                                ? n.jsx(fe, { children: "Saved for later" })
                                : n.jsx(B, {
                                    type: "button",
                                    variant: "secondary",
                                    size: "sm",
                                    disabled: b.some((V) => !V.collegeId),
                                    onClick: () => z("partial"),
                                    children: "Finish later",
                                  })),
                          ],
                        }),
                      n.jsxs("div", {
                        className: "coverage-warning",
                        children: [
                          n.jsx(G, { name: "AlertTriangleBulk", size: 16 }),
                          n.jsx("span", {
                            children: F.some((V) => V.id === Ve)
                              ? "LBCC will disqualify your Generic ADN application if any required transcript is missing."
                              : "Missing a required transcript can disqualify your application.",
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              })
            : P.key === "science"
              ? n.jsx(Dc, {
                  rows: c,
                  plan: p,
                  update: (V) => o({ sciencePicks: V }),
                  view: y.show,
                  partial: D.bundle?.score?.partial,
                })
              : P.key === "teas"
                ? n.jsxs(n.Fragment, {
                    children: [
                      n.jsx("p", {
                        className: "section-help",
                        children: p.examRequired
                          ? "Your report must show the test date and scores."
                          : "Optional for your selected programs. You can skip this section.",
                      }),
                      n.jsx(yt, {
                        row: v ?? { target: { kind: "teas" }, file: null },
                        run: r,
                        optional: !p.examRequired,
                      }),
                    ],
                  })
                : P.key === "school"
                  ? n.jsxs(n.Fragment, {
                      children: [
                        n.jsx("p", {
                          className: "section-help",
                          children: p.schoolRequired
                            ? "Required by " +
                              F.filter(
                                (V) =>
                                  (V.required.includes(be) &&
                                    (!V.degreeWaiver || !p.waived)) ||
                                  a.some(
                                    ($) => $.program === V.id && $.label === be,
                                  ),
                              )
                                .map((V) => V.college + " \xB7 " + V.name)
                                .join(", ") +
                              "."
                            : p.waived
                              ? "Your college degree meets this requirement. You can skip this section."
                              : "Optional for your selected programs. You can skip this section.",
                        }),
                        X(be, !p.schoolRequired),
                      ],
                    })
                  : P.key === "required"
                    ? P.labels?.map((V) =>
                        n.jsxs(
                          "div",
                          {
                            children: [
                              n.jsx("p", {
                                className: "section-help",
                                children: F.filter(
                                  ($) =>
                                    $.required.includes(V) ||
                                    a.some(
                                      (se) =>
                                        se.label === V && se.program === $.id,
                                    ),
                                )
                                  .map(($) => $.college + " \xB7 " + $.name)
                                  .join(", "),
                              }),
                              X(V),
                            ],
                          },
                          V,
                        ),
                      )
                    : P.plan && P.group
                      ? he(P.plan, P.group, J)
                      : le(J),
      }),
    ],
  });
}
function Yr({ items: e, current: s }) {
  return n.jsx("nav", {
    className: "setup-progress",
    "aria-label": "Student setup",
    children: n.jsx("ol", {
      children: e.map(({ label: t, short: r }, i) =>
        n.jsxs(
          "li",
          {
            "aria-label": i < s ? t + ", completed" : t,
            "aria-current": i === s ? "step" : void 0,
            "data-saved": i < s,
            children: [
              n.jsx("span", {
                "aria-hidden": "true",
                children: i < s ? n.jsx(G, { name: "check", size: 14 }) : i + 1,
              }),
              n.jsx("span", { className: "setup-long", children: t }),
              n.jsx("span", { className: "setup-short", children: r }),
            ],
          },
          t,
        ),
      ),
    }),
  });
}
function td({
  draft: e,
  email: s,
  step: t,
  rules: r,
  fileCount: i,
  active: o,
  permissionsLocked: a,
  close: l,
}) {
  const c = u.useRef(null);
  u.useLayoutEffect(() => {
    const w = c.current,
      _ = w?.querySelector('[data-active="true"]');
    if (!w || !_ || w.scrollHeight <= w.clientHeight) return;
    const f = w.getBoundingClientRect(),
      p = _.getBoundingClientRect();
    p.bottom > f.bottom
      ? (w.scrollTop += p.bottom - f.bottom + 10)
      : p.top < f.top && (w.scrollTop -= f.top - p.top + 10);
  }, [o, e]);
  const d = t === "personal-information",
    m = e.preferredFirstName.trim() || e.firstName.trim(),
    y = e.lastName.trim(),
    g = ln({ firstName: m, lastName: y }),
    h = (Array.from(m)[0] ?? "") + (Array.from(y)[0] ?? ""),
    k = e.otherNames?.map(ln).filter(Boolean).join(", "),
    C = d ? [] : He(e, r);
  function x(w, _, f, p, b = p === o) {
    const I = n.jsxs(n.Fragment, {
      children: [
        n.jsx("span", {
          className: "preview-symbol",
          children: n.jsx(G, { name: w, size: 17 }),
        }),
        n.jsxs("span", {
          children: [
            n.jsx("small", { children: _ }),
            n.jsx("span", {
              className: f ? "" : "preview-empty",
              children: f || "Not added yet",
            }),
          ],
        }),
      ],
    });
    return p
      ? n.jsxs("button", {
          type: "button",
          className: "preview-entry",
          "data-active": b,
          onClick: () => l(p),
          "aria-label": "Edit " + _ + (f ? ", " + f : ""),
          children: [
            I,
            n.jsx(G, { name: "Pencil", size: 15, className: "preview-edit" }),
          ],
        })
      : n.jsx("div", { className: "preview-entry", children: I });
  }
  return n.jsxs("section", {
    ref: c,
    className: "setup-preview",
    id: "setup-preview",
    "aria-labelledby": "preview-heading",
    tabIndex: -1,
    children: [
      n.jsxs("div", {
        className: "preview-top",
        children: [
          n.jsx("h2", { id: "preview-heading", children: "Profile preview" }),
          n.jsx(B, {
            type: "button",
            variant: "secondary",
            className: "preview-toggle",
            size: "sm",
            onClick: () => l(),
            children: "Back to form",
          }),
        ],
      }),
      n.jsxs("div", {
        className: "preview-person",
        children: [
          n.jsx(Wn, { initials: h }),
          n.jsxs("div", {
            children: [
              n.jsx("strong", { children: g || "Your name" }),
              s &&
                n.jsxs("small", {
                  className: "preview-email",
                  children: [
                    n.jsx("span", {
                      className: "sr-only",
                      children: "Verified email ",
                    }),
                    s,
                    n.jsx(G, { name: "CircleCheck", size: 14 }),
                  ],
                }),
            ],
          }),
        ],
      }),
      d
        ? n.jsxs(n.Fragment, {
            children: [
              x(
                "user-check",
                "Legal name",
                ln(e),
                "firstName",
                o === "firstName" || o === "lastName",
              ),
              e.preferredFirstName.trim() &&
                x(
                  "user",
                  "Preferred first name",
                  e.preferredFirstName.trim(),
                  "preferredFirstName",
                ),
              e.otherNames?.length
                ? x(
                    "Users",
                    "Other names used",
                    k,
                    "other-first-0",
                    o.startsWith("other-"),
                  )
                : null,
              x("Phone", "Phone number", Un(e.phone), "phone"),
              x(
                "calendar",
                "Date of birth",
                e.dateOfBirth && wn(e.dateOfBirth),
                "dateOfBirth",
              ),
              x(
                "mail",
                "Mailing address",
                at(e.mailing, e).join(`
`),
                "mailing-street",
                o.startsWith("mailing-"),
              ),
              x(
                "home",
                "Physical address",
                e.physical
                  ? at(e.physical, e).join(`
`)
                  : "Same as mailing",
                e.physical ? "physical-street" : "physical-same",
                o.startsWith("physical-"),
              ),
              x(
                "ShieldBulk",
                "Permissions",
                e.contactConsent && e.documentConsent
                  ? "Both granted"
                  : e.contactConsent
                    ? "Document permission needed"
                    : e.documentConsent
                      ? "Contact permission needed"
                      : "Not granted yet",
                a
                  ? void 0
                  : e.contactConsent && !e.documentConsent
                    ? "documentConsent"
                    : "contactConsent",
                o.endsWith("Consent"),
              ),
            ],
          })
        : n.jsxs(n.Fragment, {
            children: [
              n.jsxs("div", {
                className: "preview-entry preview-schools",
                "data-paths": t !== "colleges",
                children: [
                  n.jsx("span", {
                    className: "preview-symbol",
                    children: n.jsx(G, { name: "BuildingBankBulk", size: 17 }),
                  }),
                  n.jsxs("div", {
                    children: [
                      n.jsx("small", {
                        children:
                          t === "colleges"
                            ? "Colleges of interest"
                            : "Colleges & pathways",
                      }),
                      !e.schools.length &&
                        n.jsx("span", {
                          className: "preview-empty",
                          children: "Not added yet",
                        }),
                      Et(e.schools).map((w) => {
                        const _ = C.filter((f) => f.id.startsWith(w.id + ":"));
                        return n.jsxs(
                          "div",
                          {
                            className: "preview-school",
                            children: [
                              t !== "colleges" && n.jsx(zn, { school: w }),
                              n.jsxs("div", {
                                className: "preview-course",
                                children: [
                                  n.jsx("span", { children: w.name }),
                                  t !== "colleges" &&
                                    (_.length === 1
                                      ? _.map((f) => {
                                          const p = Ks(f.id, e.bsnInterests),
                                            b = e.cohorts?.find(
                                              (I) => I.program === f.id,
                                            )?.name;
                                          return n.jsxs(
                                            "div",
                                            {
                                              className: "preview-track",
                                              children: [
                                                n.jsxs("div", {
                                                  className: "preview-program",
                                                  children: [
                                                    f.name,
                                                    b &&
                                                      n.jsx("span", {
                                                        children: b,
                                                      }),
                                                  ],
                                                }),
                                                p &&
                                                  n.jsxs("div", {
                                                    className:
                                                      "preview-partner",
                                                    children: [
                                                      n.jsx("small", {
                                                        children:
                                                          p.route.endsWith(
                                                            "BSN",
                                                          )
                                                            ? p.route
                                                            : p.route + " BSN",
                                                      }),
                                                      p.university &&
                                                        n.jsx("small", {
                                                          children:
                                                            p.university,
                                                        }),
                                                    ],
                                                  }),
                                              ],
                                            },
                                            f.id,
                                          );
                                        })
                                      : n.jsx("small", {
                                          className: "preview-empty",
                                          children: "Choose a pathway",
                                        })),
                                ],
                              }),
                            ],
                          },
                          w.id,
                        );
                      }),
                    ],
                  }),
                ],
              }),
              t === "documents" &&
                x(
                  "FileBulk",
                  "Documents",
                  i + (i === 1 ? " file saved" : " files saved"),
                ),
            ],
          }),
    ],
  });
}
const nd = u.lazy(() =>
    (() => import("./Editors.js").then((e) => e.a))().then((e) => ({
      default: e.Sharing,
    })),
  ),
  sd = u.lazy(() => (() => import("./Applications.js"))()),
  rd = u.lazy(() => (() => import("./ProfileDocuments.js"))()),
  id = u.lazy(() => (() => import("./PointTracker.js"))()),
  od = u.lazy(() => (() => import("./StudentRecord.js"))()),
  sn = {
    points: "Point tracker",
    record: "Student record",
    "personal-information": "Personal information",
    colleges: "Colleges",
    pathways: "Pathways",
    documents: "Documents",
    review: "Review",
    home: "Student profile",
  },
  In = (e) =>
    e === "review"
      ? "Review and finish"
      : e === "colleges"
        ? "Where would you like to apply?"
        : e === "pathways"
          ? "Choose your pathway"
          : e === "documents"
            ? "Upload documents"
            : sn[e],
  ad = {
    "personal-information": "Personal",
    colleges: "Colleges",
    pathways: "Pathways",
    documents: "Docs",
    review: "Review",
  },
  Ae = portal === "student" ? "" : "/student",
  Ze = {
    points: Ae + "/points",
    record: Ae + "/record",
    home: Ae + "/home",
    "personal-information": Ae + "/profile",
    colleges: Ae + "/interests#colleges",
    pathways: Ae + "/interests#pathways",
    documents: Ae + "/documents",
    review: Ae + "/onboarding/review",
  },
  Je = () => location.pathname.replace(/\/$/, "") + location.hash;
function ld(e) {
  return De && Je() === Ze.record
    ? "record"
    : e.step !== "home"
      ? Yi(e.step)
      : Je() === Ze.points
        ? "points"
        : Je() === Ze.record
          ? "record"
          : Je() === Ae + "/interests" || Je() === Ae + "/interests#schools"
            ? "colleges"
            : (Qe.find((s) => s !== "review" && Ze[s] === Je()) ?? "home");
}
function As(e) {
  return e instanceof Pt && typeof e.data == "string"
    ? e.data
    : e instanceof RangeError
      ? e.message
      : "We couldn\u2019t finish that request. Check your connection and try again.";
}
function cd({ onClick: e }) {
  return n.jsx(B, {
    type: "button",
    className: "sm:ml-auto",
    leading: n.jsx(G, { name: "BookBulk", size: 18 }),
    onClick: e,
    children: "Student record",
  });
}
function dd({ profile: e, open: s, welcome: t }) {
  const r = e.draft,
    i = Ue(te.records.sharing, {}),
    [o, a] = u.useState(false),
    l = i?.some((y) => y.needsNotice),
    c = i?.some((y) => y.shared && y.needsContact),
    d = r.preferredFirstName.trim() || r.firstName.trim(),
    m = (y, g = "Edit") =>
      n.jsx(B, {
        variant: "ghost",
        size: "sm",
        "aria-label": g + " \xB7 " + sn[y],
        onClick: () => s(y),
        children: g,
      });
  return n.jsxs("div", {
    className: "setup-summary student-portal",
    tabIndex: -1,
    "aria-label": "Student portal",
    children: [
      n.jsx(u.Suspense, {
        fallback: n.jsx(We, { rows: 3 }),
        children: n.jsx(sd, {
          profile: e,
          open: s,
          greeting: n.jsxs(n.Fragment, {
            children: [
              n.jsx(Wn, {
                initials: d.slice(0, 1) + r.lastName.trim().slice(0, 1),
              }),
              n.jsxs("h1", {
                children: [t ? "Welcome" : "Welcome back", ", ", d],
              }),
            ],
          }),
        }),
      }),
      l &&
        n.jsx(Fe, {
          title: "Program access",
          action: n.jsx(B, {
            size: "sm",
            onClick: () => a(true),
            children: "Review updated file access",
          }),
          children: n.jsx("p", {
            className: "setup-hint",
            children:
              "Your earlier permissions limit what admissions staff can review. Confirm access once for each listed program to share your contact information and supporting PDFs.",
          }),
        }),
      o &&
        n.jsx(u.Suspense, {
          fallback: n.jsx(We, { rows: 2 }),
          children: n.jsx(nd, { close: () => a(false) }),
        }),
      c &&
        n.jsx(Fe, {
          title: "Contact permission",
          action: m("personal-information", "Review contact permission"),
          children: n.jsx("p", {
            className: "setup-hint",
            children:
              "Review your contact permission and save your profile to share contact details with admissions staff.",
          }),
        }),
      n.jsx(Dr, {
        profile: e,
        openDocuments: () => s("documents"),
        track: (y, g) => s("points", y, g),
        profileView: true,
      }),
      n.jsx(Fe, {
        title: "Personal information",
        action: m("personal-information", "Edit profile"),
        children: n.jsx(qr, { profile: e, full: true }),
      }),
      n.jsxs("div", {
        className: "setup-pair",
        children: [
          n.jsx(Fe, {
            title: "Colleges",
            action: m("colleges"),
            children: r.schools.length
              ? Et(r.schools).map((y) =>
                  n.jsx(
                    "div",
                    {
                      className: "flex items-center gap-3 mt-3",
                      children: n.jsx(uo, { school: y, rules: e.programRules }),
                    },
                    y.id,
                  ),
                )
              : n.jsx("small", { children: "No schools selected yet." }),
          }),
          n.jsx(Fe, {
            title: "Pathways",
            action: m("pathways"),
            children: n.jsx("div", {
              className: "flex gap-2 flex-wrap profile-pathways",
              children: r.pathways.length
                ? He(r, e.programRules).map((y) =>
                    n.jsxs(
                      fe,
                      {
                        tone: "accent",
                        children: [y.college, " \xB7 ", Ln(y)],
                      },
                      y.id,
                    ),
                  )
                : n.jsx("small", { children: "No pathways selected yet." }),
            }),
          }),
        ],
      }),
      n.jsx(Fe, {
        title: "Documents",
        action: m("documents", "Manage files"),
        children: n.jsx(u.Suspense, {
          fallback: n.jsx(We, { rows: 3 }),
          children: n.jsx(rd, { show: (y) => s("record", y) }),
        }),
      }),
      n.jsx(Br, { profile: e, track: (y) => s("points", y) }),
    ],
  });
}
const Jr = Qe.map((e) => ({
  label: e === "personal-information" ? "Personal" : sn[e],
  short: ad[e],
}));
function ud(e, s, t) {
  if (e.startsWith("other-")) {
    const r = t.otherNames?.[Number(e.split("-").at(-1))];
    return r?.firstName.trim()
      ? r.lastName.trim()
        ? "Name already listed"
        : "Add last name"
      : "Add first name";
  }
  return e === "phone" && t.phone.trim()
    ? "Use 10 digits or a country code"
    : e === "dateOfBirth" && t.dateOfBirth
      ? "Use a date before today"
      : e.endsWith("-zip")
        ? "Use a 5-digit ZIP or ZIP+4"
        : e.endsWith("-state")
          ? "Use a two-letter state code"
          : e.endsWith("-boxStreet")
            ? "Enter the post office street"
            : e.endsWith("-boxName")
              ? "Select a name on your profile"
              : e.endsWith("-street")
                ? (e.startsWith("physical-")
                    ? t.physical
                    : t.mailing
                  )?.street.trim()
                  ? "Enter your PO Box number"
                  : "Enter your address"
                : s;
}
function hd({
  route,
  taskTarget: e,
  account: s,
  saveLocal: t,
  profile: r,
  step: i,
  home: o,
  choosePathways: a,
  record: l,
}) {
  const c = r.step === "home",
    d = Ue(te.records.sharing, c && i === "personal-information" ? {} : "skip"),
    [m, y] = u.useState(null),
    [g, h] = u.useState(null),
    [k, C] = u.useState(null),
    [x, w] = u.useState(null),
    review = useReview(i === "review" ? r : null, s),
    _ = review.count,
    p = i === "review" && !c && _ < Vt,
    { signOut: b } = et(),
    I = Se(te.onboarding.save),
    [O, H] = u.useState(() => {
      const L = r.draft;
      if (i !== "pathways") return L;
      const Y = yo(L.pathways, L.cohorts ?? [], r.programRules);
      return Y.length ? { ...L, cohorts: Y } : L;
    }),
    [M, U] = u.useState(""),
    [T, F] = u.useState(null),
    W = T !== null,
    [v, S] = u.useState(""),
    [R, E] = u.useState(null),
    D = u.useRef(void 0),
    N = u.useRef(r.revision),
    z = u.useRef(O),
    Z = u.useRef(Promise.resolve()),
    ee = u.useRef(false),
    A = u.useRef(false),
    K = Qe.indexOf(i);
  (u.useEffect(() => () => window.clearTimeout(D.current), []),
    u.useEffect(() => {
      if (!W && !v) return;
      function L(Y) {
        A.current || (Y.preventDefault(), (Y.returnValue = true));
      }
      return (
        window.addEventListener("beforeunload", L),
        () => window.removeEventListener("beforeunload", L)
      );
    }, [W, v]));
  function X(L, Y, pe) {
    const ft = Z.current.then(async () => {
      const { bsnInterests: ii, ...oi } = L;
      ((N.current = await I({
        collegeNotice: 1,
        ...(Y === "finish" || (Y === "edit" && i === "pathways")
          ? { recordNotice: 2 }
          : {}),
        draft: t ? oi : L,
        revision: N.current,
        intent: Y,
        revisit: pe,
      })),
        t?.(ii ?? []),
        L === z.current && (S(""), U("")));
    });
    return ((Z.current = ft.catch(() => {})), ft);
  }
  function xe(L) {
    me("");
    const Y = { ...z.current, ...L };
    if (
      ((L.schools || L.pathways) &&
        ((Y.pathways = He(Y, r.programRules).map((pe) => pe.id)),
        Y.bsnInterests && (Y.bsnInterests = qs(Y.pathways, Y.bsnInterests)),
        (Y.cohorts = Y.cohorts?.filter((pe) =>
          Y.pathways.includes(pe.program),
        )),
        (Y.responses = (Y.responses ?? []).filter((pe) =>
          Y.pathways.includes(pe.program),
        ))),
      H(Y),
      (z.current = Y),
      U(""),
      c)
    ) {
      S("Unsaved changes");
      return;
    }
    (S("Pending"),
      window.clearTimeout(D.current),
      (D.current = window.setTimeout(() => {
        (S("Saving\u2026"),
          X(Y, "draft").catch((pe) => {
            Y === z.current && (S("Not saved"), U(As(pe)));
          }));
      }, 480)));
  }
  async function he(L, Y = "other") {
    if (!ee.current) {
      ((ee.current = true), F(Y), U(""));
      try {
        await L();
      } catch (pe) {
        (U(As(pe)), S((ft) => ft && "Not saved"));
      } finally {
        (F(null), (ee.current = false));
      }
    }
  }
  const le = i === "personal-information",
    [P, J] = u.useState(false),
    [V, $] = u.useState("");
  function se(L, Y) {
    (J(L),
      requestAnimationFrame(() => {
        const pe = document.getElementById(
          Y ?? (L ? "setup-preview" : "show-preview"),
        );
        (pe?.focus({ preventScroll: true }),
          Y && pe?.scrollIntoView({ block: "center" }));
      }));
  }
  const [re, me] = u.useState(""),
    Ce = le ? Ji(O, new Date().toISOString().slice(0, 10), !c) : {},
    ce = Object.keys(Ce),
    ke = Ce[re];
  function q(L) {
    const Y = L.find((pe) => Ce[pe]);
    Y && me(Y);
  }
  const ne =
      !c &&
      ce.length > 0 &&
      ce.every((L) => L === "contactConsent" || L === "documentConsent"),
    oe =
      ce.length > 0 &&
      (c || ke || (O.contactConsent && O.documentConsent) || ne);
  function de() {
    const L = ke ? re : ce[0];
    (ne || me(L),
      requestAnimationFrame(() => {
        const Y = document.getElementById(L);
        if (!Y) return;
        const pe = Y.closest("details");
        (pe && (pe.open = true),
          Y.focus({ preventScroll: true }),
          Y.scrollIntoView({ block: "center" }));
      }));
  }
  const ve =
    c &&
    i === "colleges" &&
    O.schools.some((L) => !r.draft.schools.includes(L));
  function openReviewStep(to2, target) {
    he(async () => {
      e.current = target;
      try {
        await route.open(to2, () => X(z.current, "back", to2));
      } catch (error) {
        e.current = void 0;
        throw error;
      }
    });
  }
  const needPathway =
    i === "colleges" &&
    (ko(O.schools, O.pathways) || vo(O.schools, O.pathways).length > 0);
  function ae(L) {
    if (L === "finish" && (Pe || !review.ready)) return;
    if (L === "back" && i === "review") return openReviewStep("documents");
    if (L === "back" && route.editing) L = "next";
    if (L !== "exit" && L !== "draft" && L !== "back") {
      if (ce.length) return de();
      const Y = Zi(
        i === "pathways" || i === "colleges"
          ? { ...z.current, responses: [] }
          : z.current,
        true,
        new Date().toISOString().slice(0, 10),
        !c,
        r.programRules,
      );
      if (Y) {
        U(Y);
        return;
      }
    }
    (window.clearTimeout(D.current),
      he(
        async () => {
          if (L === "next" && route.editing) {
            if (Pe) return;
            return route.resume(needPathway, (intent) => X(z.current, intent));
          }
          if (L === "finish") return route.finish(() => X(z.current, "finish"));
          if (
            (L !== "exit"
              ? await X(z.current, L)
              : !c && v && (await X(z.current, "draft")),
            L === "exit")
          ) {
            A.current = true;
            try {
              await b({ redirectUrl: _t + "/sign-in" });
            } catch {
              throw (
                (A.current = false),
                new Pt("Couldn\u2019t sign out. Please try again.")
              );
            }
          }
          L === "edit" && (ve ? a : o)();
        },
        L === zt ? "advance" : "other",
      ));
  }
  const _e =
      !c && (i === "documents" || i === "review")
        ? Mi(O, r.documents, r.requests, r.coverage, r.programRules)
        : [],
    Ne =
      !r.draft.documentConsent &&
      (c ? i === "documents" : i !== "personal-information"),
    Oe =
      i === "pathways" &&
      r.programRules.some(
        (L) =>
          O.pathways.includes(L.id) &&
          L.cohorts?.length &&
          !O.cohorts?.some((Y) => Y.program === L.id),
      ),
    ue =
      !c &&
      (i === "documents" || i === "review") &&
      vo(O.schools, O.pathways).length > 0,
    Pe =
      Oe ||
      ue ||
      (i === "pathways" && ko(O.schools, O.pathways)) ||
      (!c &&
        ((i === "colleges" && !O.schools.length) || p || Ne || _e.length > 0)),
    Q = i === "documents" && !ue && !Ne,
    Ke = i !== "review" && (!c || le || Q),
    zt = c ? "edit" : i === "review" ? "finish" : "next",
    ri = {
      edit: ve ? "Save & choose pathways" : "Save changes",
      finish: "Finish onboarding",
      next: route.editing
        ? needPathway
          ? "Choose pathways"
          : "Save & return to review"
        : "Continue",
    }[zt];
  return n.jsxs(n.Fragment, {
    children: [
      n.jsx(Ht, {
        status: W
          ? "Working\u2026"
          : v || (!c && r.revision && !M ? "Saved" : ""),
        disabled: W,
        exit: () => (c && v ? E("signOut") : ae("exit")),
      }),
      n.jsx(Le, {
        open: R !== null,
        onOpenChange: (L) => {
          L || E(null);
        },
        title:
          R === "record"
            ? "Open student record without saving?"
            : "Sign out without saving?",
        description: "Your unsaved profile changes will be discarded.",
        footer: n.jsxs("div", {
          className: "flex flex-wrap justify-end gap-2",
          children: [
            n.jsx(B, {
              variant: "secondary",
              onClick: () => E(null),
              children: "Keep editing",
            }),
            n.jsx(B, {
              variant: "danger",
              onClick: () => {
                (E(null), R === "record" ? l() : ae("exit"));
              },
              children:
                R === "record"
                  ? "Discard and open record"
                  : "Discard and sign out",
            }),
          ],
        }),
      }),
      n.jsxs("div", {
        "data-preview": P,
        className:
          (c ? "setup-edit" : "setup-workspace") +
          (!c || le || Q ? " setup-bounded" : "") +
          (Ke ? " setup-split" : ""),
        children: [
          !c && n.jsx(Yr, { items: Jr, current: K }),
          n.jsx(Fe, {
            children: n.jsx("form", {
              noValidate: le,
              onSubmit: (L) => {
                (L.preventDefault(), !Q && !Pe && ae(zt));
              },
              children: n.jsxs("fieldset", {
                disabled: W,
                children: [
                  n.jsxs("div", {
                    className: "setup-title",
                    children: [
                      c && i === "personal-information"
                        ? n.jsxs("div", {
                            className: "flex flex-wrap items-center gap-3",
                            children: [
                              n.jsx("h1", { tabIndex: -1, children: In(i) }),
                              n.jsx(cd, {
                                onClick: () => (v ? E("record") : l()),
                              }),
                            ],
                          })
                        : n.jsx("h1", { tabIndex: -1, children: In(i) }),
                      i === "review" &&
                        n.jsx(ReviewTasks, { review, open: openReviewStep }),
                      Q && n.jsx("div", { className: "package-meter", ref: h }),
                      Ke &&
                        n.jsx(B, {
                          variant: "secondary",
                          size: "sm",
                          type: "button",
                          id: "show-preview",
                          "aria-controls": "setup-preview",
                          "aria-label": "Preview",
                          className: "preview-toggle",
                          leading: n.jsx(G, { name: "Eye", size: 16 }),
                          onClick: () => se(true),
                          children: n.jsx("span", { children: "Preview" }),
                        }),
                    ],
                  }),
                  n.jsxs("div", {
                    className: "setup-scroll",
                    onFocusCapture: le
                      ? ({ target: L }) => {
                          const Y = L.closest("label")?.querySelector(
                            'input[type="checkbox"]',
                          );
                          $(Y?.id ?? L.id);
                        }
                      : void 0,
                    onBlurCapture: le ? () => $("") : void 0,
                    children: [
                      ue
                        ? n.jsxs("div", {
                            className: "setup-part",
                            children: [
                              n.jsx("p", {
                                className: "setup-hint",
                                children:
                                  "You have two pathways at the same college. Choose one to continue.",
                              }),
                              n.jsx(B, {
                                type: "button",
                                variant: "secondary",
                                onClick: () => {
                                  i === "review"
                                    ? openReviewStep("pathways")
                                    : he(() => X(z.current, "back"));
                                },
                                children: "Go to Pathways",
                              }),
                            ],
                          })
                        : Ne
                          ? n.jsxs("section", {
                              className: "setup-part",
                              children: [
                                n.jsx("h2", {
                                  children: "Document permission needed",
                                }),
                                n.jsx("p", {
                                  children:
                                    "Review how your files are processed in Personal information. Your saved records will stay in place.",
                                }),
                                n.jsx(B, {
                                  variant: "accent",
                                  type: "button",
                                  onClick: () =>
                                    c
                                      ? location.assign(
                                          Ze["personal-information"],
                                        )
                                      : i === "review"
                                        ? openReviewStep("personal-information")
                                        : void he(() =>
                                            X(
                                              z.current,
                                              "back",
                                              "personal-information",
                                            ),
                                          ),
                                  children: "Review document permission",
                                }),
                              ],
                            })
                          : i === "review"
                            ? n.jsx(Bc, {
                                profile: r,
                                review,
                                blocked: _e.length > 0,
                                open: openReviewStep,
                              })
                            : i === "personal-information"
                              ? n.jsx(Oc, {
                                  problem: ke ? re : void 0,
                                  report: q,
                                  email: r.email,
                                  editing: c,
                                  locked: d?.some(
                                    (L) => L.shared && !L.needsNotice,
                                  )
                                    ? r.draft
                                    : void 0,
                                  data: O,
                                  change: xe,
                                })
                              : i === "documents"
                                ? n.jsx(ed, {
                                    controls: {
                                      footer: k,
                                      viewer: m,
                                      meter: g,
                                      unsaved: !!v || W,
                                      taskTarget: e,
                                      returning: route.editing,
                                      editing: c,
                                      busy: W,
                                      back: c ? o : () => ae("back"),
                                      finish: () => ae(zt),
                                      canFinish: !Pe,
                                    },
                                    account: s,
                                    profile: r,
                                    run: he,
                                    data: O,
                                    change: xe,
                                  })
                                : i === "colleges"
                                  ? n.jsx(ho, {
                                      undoSlot: x,
                                      account: s,
                                      data: O,
                                      rules: r.programRules,
                                      onChange: xe,
                                    })
                                  : n.jsx(Tc, {
                                      editing: c,
                                      data: O,
                                      change: xe,
                                      rules: r.programRules,
                                    }),
                    ],
                  }),
                  i === "colleges" &&
                    n.jsx("div", { className: "school-feedback", ref: w }),
                  M &&
                    n.jsxs("div", {
                      className: "setup-error",
                      role: "alert",
                      children: [
                        M,
                        M.includes("Reload")
                          ? n.jsx(B, {
                              size: "sm",
                              variant: "secondary",
                              type: "button",
                              onClick: () => location.reload(),
                              children: "Reload",
                            })
                          : v === "Not saved" &&
                            !c &&
                            n.jsx(B, {
                              type: "button",
                              variant: "secondary",
                              size: "sm",
                              onClick: () => ae("draft"),
                              children: "Retry save",
                            }),
                      ],
                    }),
                  Q
                    ? n.jsx("div", {
                        className: "setup-footer flow-actions",
                        ref: C,
                      })
                    : n.jsxs("div", {
                        className: "setup-footer",
                        children: [
                          c
                            ? n.jsx(B, {
                                type: "button",
                                variant: "ghost",
                                onClick: o,
                                children: "Cancel",
                              })
                            : route.editing
                              ? null
                              : K === 0
                                ? oe
                                  ? null
                                  : n.jsxs("small", {
                                      children: ["Step 1 of ", Qe.length],
                                    })
                                : n.jsx(B, {
                                    type: "button",
                                    variant: "secondary",
                                    leading: n.jsx(G, {
                                      name: "ChevronLeft",
                                      size: 16,
                                    }),
                                    onClick: () => ae("back"),
                                    children: "Back",
                                  }),
                          oe &&
                            n.jsx("button", {
                              type: "button",
                              className: "setup-fix",
                              id: "setup-feedback",
                              "aria-live": ke ? "polite" : "off",
                              "data-problem": !!ke,
                              onClick: ne ? () => se(false, ce[0]) : de,
                              children: ke
                                ? n.jsx("span", { children: ud(re, ke, O) })
                                : ne
                                  ? n.jsxs(n.Fragment, {
                                      children: [
                                        n.jsx(G, {
                                          name: "ShieldBulk",
                                          size: 16,
                                        }),
                                        "Review permissions",
                                      ],
                                    })
                                  : n.jsxs(n.Fragment, {
                                      children: [
                                        n.jsx(G, { name: "Eye", size: 16 }),
                                        "Check ",
                                        ce.length,
                                        " ",
                                        ce.length === 1 ? "field" : "fields",
                                      ],
                                    }),
                            }),
                          p
                            ? n.jsxs("small", {
                                role: "status",
                                children: [
                                  _,
                                  " of ",
                                  Vt,
                                  " sections confirmed",
                                ],
                              })
                            : n.jsx(B, {
                                type: "submit",
                                disabled: Pe || ce.length > 0,
                                variant: "accent",
                                className: "ml-auto setup-next",
                                "aria-busy": T === "advance",
                                trailing:
                                  !c &&
                                  i !== "review" &&
                                  n.jsx(G, { name: "chevron-right", size: 16 }),
                                children: ri,
                              }),
                        ],
                      }),
                ],
              }),
            }),
          }),
          Q && n.jsx("div", { ref: y, className: "document-side" }),
          Ke &&
            n.jsx(td, {
              draft: O,
              email: r.email,
              step: i,
              rules: r.programRules,
              fileCount: r.documents.filter((L) => L.file).length,
              active: V,
              permissionsLocked: !!d?.some((L) => L.shared && !L.needsNotice),
              close: (L) => se(false, L),
            }),
        ],
      }),
    ],
  });
}
function Ht({ status: e, disabled: s, exit: t }) {
  return n.jsxs("header", {
    className: "setup-header",
    children: [
      n.jsxs("div", {
        className:
          "continua-wordmark flex items-center gap-2 text-xl text-fu-ink",
        children: [n.jsx(Os, { size: 26 }), "Continua"],
      }),
      n.jsxs("div", {
        className: "setup-session",
        children: [
          n.jsx("span", {
            className: "text-sm text-fu-muted setup-sync",
            role: "status",
            title: e === "Pending" ? void 0 : e,
            children:
              e === "Pending"
                ? null
                : e === "Saved" || e === "Saving\u2026" || e === "Working\u2026"
                  ? n.jsxs(n.Fragment, {
                      children: [
                        n.jsx("span", { className: "sr-only", children: e }),
                        e === "Saved"
                          ? n.jsx("span", {
                              className: "sync-done",
                              "aria-hidden": "true",
                              children: n.jsx(G, { name: "check", size: 14 }),
                            })
                          : n.jsx("span", {
                              className: "sync-busy",
                              "aria-hidden": "true",
                            }),
                      ],
                    })
                  : e,
          }),
          t &&
            n.jsx(B, {
              type: "button",
              variant: "ghost",
              disabled: s,
              onClick: t,
              children: "Sign out",
            }),
        ],
      }),
    ],
  });
}
function StudentLoading() {
  const e = location.pathname.slice(Ae.length).replace(/\/$/, ""),
    s = Qe.find(
      (r) =>
        e === "/onboarding/" + r ||
        (r === "personal-information" && e === "/onboarding/personal") ||
        (r === "colleges" && e === "/onboarding/schools"),
    ),
    t = e === "/profile" || e === "/interests" || e === "/documents";
  if (s || t || !e) {
    const r = t ? e === "/profile" || e === "/documents" : s !== "review";
    return n.jsxs("main", {
      "aria-label": "Loading student account",
      "aria-busy": "true",
      className: "student-setup setup-loading",
      "data-system": "auton",
      children: [
        n.jsx(Ht, { disabled: true, exit: () => {} }),
        n.jsxs("div", {
          className:
            (t ? "setup-edit" : "setup-workspace") +
            " setup-bounded" +
            (r ? " setup-split" : ""),
          "data-preview": "false",
          "aria-hidden": "true",
          children: [
            !t && n.jsx(Yr, { items: Jr, current: s ? Qe.indexOf(s) : -1 }),
            n.jsxs(Fe, {
              children: [
                n.jsxs("div", {
                  className: "setup-title",
                  children: [
                    s
                      ? n.jsx("h1", { children: In(s) })
                      : n.jsx("span", { className: "setup-placeholder" }),
                    r && n.jsx("span", { className: "preview-toggle" }),
                  ],
                }),
                n.jsx("div", {
                  className: "setup-placeholder-body",
                  children: n.jsx(We, { rows: 4 }),
                }),
                n.jsx("div", {
                  className: "setup-footer",
                  children: n.jsx("span", { className: "setup-placeholder" }),
                }),
              ],
            }),
            r &&
              n.jsxs("section", {
                className: "setup-preview",
                children: [
                  n.jsx("div", {
                    className: "preview-top",
                    children: n.jsx("h2", { children: "Profile preview" }),
                  }),
                  n.jsx(We, { rows: 2 }),
                ],
              }),
          ],
        }),
      ],
    });
  }
  return n.jsxs("main", {
    "aria-label": "Loading student account",
    className: "student-setup",
    children: [
      n.jsx(Ht, { disabled: true, exit: () => {} }),
      n.jsx("div", {
        className: "setup-summary",
        children: n.jsx(We, { rows: 3 }),
      }),
    ],
  });
}
function StudentPortal() {
  const e = Ue(te.onboarding.get, { version: 2 }),
    s = Ue(te.guides.get, Pn(e) ? { slug: zs } : "skip"),
    t = u.useMemo(() => jc(e, s), [e, s]),
    { account: r, profile: i, saveLocal: o } = kc(t),
    { signOut: a } = et(),
    [l, c] = u.useState(false),
    [, d] = u.useState(0),
    [m, y] = u.useState(),
    g = u.useRef(void 0),
    h = u.useRef(void 0),
    route = useReviewRoute(r, i ? ld(i) : void 0),
    k = route.step,
    C =
      i && k
        ? i.step === "home" || k === "record"
          ? Ze[k]
          : Ae + "/onboarding/" + k
        : null;
  (u.useEffect(() => {
    function w() {
      d((_) => _ + 1);
    }
    return (
      window.addEventListener("popstate", w),
      () => window.removeEventListener("popstate", w)
    );
  }, []),
    u.useEffect(() => {
      !k ||
        !C ||
        (h.current &&
          i?.step !== "home" &&
          document
            .querySelector(".setup-title h1")
            ?.focus({ preventScroll: true }),
        (h.current ??= k),
        Je() !== C && history.replaceState(null, "", C),
        (document.title = sn[k] + " | Continua"),
        window.scrollTo(0, 0));
    }, [C, k]));
  function x(w, _, f) {
    (y(w === "record" ? _ : void 0),
      history.pushState(
        w === "points" && _ ? { program: _, criterion: f } : null,
        "",
        Ze[w],
      ),
      d((p) => p + 1));
  }
  return !i || !k
    ? n.jsx(StudentLoading, {})
    : n.jsx(StudentShell, {
        route,
        profile: i,
        portal: k === "home",
        "aria-label": "Student",
        className: "student-setup",
        "data-system":
          k === "home" || Qe.some((w) => w === k) ? "auton" : void 0,
        children:
          k === "home" || k === "points" || k === "record"
            ? n.jsxs(n.Fragment, {
                children: [
                  n.jsx(Ht, {
                    exit: () => {
                      a({ redirectUrl: _t + "/sign-in" }).catch(() => c(true));
                    },
                  }),
                  l &&
                    n.jsx("p", {
                      role: "alert",
                      className: "setup-error",
                      children: "Couldn\u2019t sign out. Try again.",
                    }),
                  k === "points"
                    ? n.jsx(u.Suspense, {
                        fallback: n.jsx("p", {
                          className: "setup-summary",
                          role: "status",
                          children: "Loading program points\u2026",
                        }),
                        children: n.jsx(id, {
                          initialPlan: history.state?.program,
                          initialCriterion: history.state?.criterion,
                          profile: i,
                          home: () => x("home"),
                          documents: () => x("documents"),
                        }),
                      })
                    : k === "record"
                      ? n.jsx(u.Suspense, {
                          fallback: n.jsx("p", {
                            className: "setup-summary",
                            role: "status",
                            children: "Loading student record\u2026",
                          }),
                          children: n.jsx(od, {
                            home: () => x("home"),
                            initialFile: m,
                          }),
                        })
                      : n.jsx(dd, {
                          profile: i,
                          open: x,
                          welcome:
                            h.current !== void 0 &&
                            h.current !== "home" &&
                            h.current !== "points" &&
                            h.current !== "record",
                        }),
                ],
              })
            : n.jsx(
                hd,
                {
                  route,
                  taskTarget: g,
                  account: r,
                  saveLocal: o,
                  profile: i,
                  step: k,
                  home: () => x("home"),
                  choosePathways: () => x("pathways"),
                  record: () => x("record"),
                },
                k === "review"
                  ? JSON.stringify([
                      i.revision,
                      i.documents.map((w) => w.file?.uploadedAt),
                      i.checks.map((w) => [w.key, w.status]),
                    ])
                  : r + "-" + k,
              ),
      });
}
export { StudentPortal, StudentLoading, qn as d, bn as e, No as f, et as u };
