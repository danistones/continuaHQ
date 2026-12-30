import { r as a, j } from "./BrandMark.js";
import {
  bv as Be,
  a1 as je,
  c4 as ce,
  l as Se,
  an as ze,
  u as X,
  m as _,
  c5 as le,
  c6 as ue,
  c as J,
  aV as Pe,
  y as He,
  J as _e,
  be as Le,
  aC as we,
  ak as Ae,
  c7 as Oe,
  a5 as De,
  c8 as We,
  d as ke,
  X as ie,
  Y as te,
  aq as Ue,
  c9 as ae,
  x as Ye,
  ca as $e,
  cb as qe,
  cc as Xe,
  q as Ve,
  cd as Ge,
  ce as Je,
  bX as Qe,
  b as Ze,
  aT as et,
  bY as tt,
  cf as de,
  cg as ee,
  ch as nt,
  ci as fe,
  bq as he,
  cj as ge,
  ck as be,
  aH as st,
  g as pe,
  cl as ve,
  cm as ot,
  cn as it,
  co as me,
  cp as xe,
  cq as Re,
  cr as ye,
  cs as at,
  aN as ne,
  ct as rt,
  b2 as ct,
  cu as lt,
} from "./grading.js";
function Ie(e) {
  const o = Be(e);
  let n = parseFloat(o.width) || 0,
    d = parseFloat(o.height) || 0;
  const s = je(e),
    i = s ? e.offsetWidth : n,
    r = s ? e.offsetHeight : d;
  return (
    (ce(n) !== i || ce(d) !== r) && ((n = i), (d = r)),
    { width: n, height: d }
  );
}
const Fe = a.createContext(void 0);
function se() {
  const e = a.useContext(Fe);
  if (e === void 0) throw new Error(Se(64));
  return e;
}
const ut = "data-activation-direction",
  Q = { tabActivationDirection: (e) => ({ [ut]: e }) },
  dt = a.forwardRef(function (o, n) {
    const {
        className: d,
        defaultValue: s = 0,
        onValueChange: i,
        orientation: r = "horizontal",
        render: g,
        value: H,
        style: D,
        ...L
      } = o,
      m = o.defaultValue !== void 0,
      I = a.useRef([]),
      [F, T] = a.useState(() => new Map()),
      [c, E] = ze({ controlled: H, default: s, name: "Tabs", state: "value" }),
      l = H !== void 0,
      [f, V] = a.useState(() => new Map()),
      p = a.useRef(void 0),
      v = a.useCallback((y) => q(f, y)?.[0] ?? null, [f]),
      [k, N] = a.useState(() => ({
        previousValue: c,
        tabActivationDirection: "none",
      })),
      { previousValue: b, tabActivationDirection: A } = k;
    let M = A,
      S = c;
    b !== c &&
      ((M = Te(b, c, r, f)),
      b != null && c != null && q(f, c) == null && (S = b));
    const t = b !== S || A !== M;
    X(() => {
      t && N({ previousValue: S, tabActivationDirection: M });
    }, [S, t, M]);
    const h = _((y, x) => {
        const C = Te(c, y, r, f);
        ((x.activationDirection = C), i?.(y, x), !x.isCanceled && E(() => y));
      }),
      u = _((y, x) => {
        i?.(y, He(x, void 0, void 0, { activationDirection: "none" }));
      }),
      R = _(
        (y, x) => (
          T((C) => {
            const B = new Map(C);
            return (B.set(y, x), B);
          }),
          () => {
            T((C) => {
              if (C.get(y) !== x) return C;
              const B = new Map(C);
              return (B.delete(y), B);
            });
          }
        ),
      ),
      P = a.useCallback((y) => F.get(y), [F]),
      w = a.useCallback((y) => q(f, y)?.[1].id, [f]),
      W = a.useMemo(
        () => ({
          getTabElementBySelectedValue: v,
          getTabIdByPanelValue: w,
          getTabPanelIdByValue: P,
          onValueChange: h,
          orientation: r,
          registerMountedTabPanel: R,
          setTabMap: V,
          tabActivationDirection: M,
          value: c,
        }),
        [v, w, P, h, r, R, V, M, c],
      ),
      z = a.useRef(!m),
      K = a.useRef(s),
      O = a.useRef(m);
    X(() => {
      if (l) return;
      function y($, G) {
        (E(() => $),
          N({ previousValue: $, tabActivationDirection: "none" }),
          u($, G),
          (z.current = !1));
      }
      if (f.size === 0) {
        c !== null && p.current?.isConnected === !1 && y(null, ue);
        return;
      }
      p.current = f.keys().next().value;
      const x = q(f, c)?.[1],
        C = x?.disabled,
        B = x == null && c !== null;
      if (
        (!C && c === K.current && (O.current = !1),
        O.current && C && c === K.current)
      )
        return;
      const Z = z.current;
      if (C || B) {
        let $ = null;
        for (const re of f.values())
          if (!re.disabled) {
            $ = re.value ?? null;
            break;
          }
        if (c === $) {
          z.current = !1;
          return;
        }
        let G = ue;
        (Z ? (G = le) : C && (G = _e), y($, G));
        return;
      }
      Z && x != null && (u(c, le), (z.current = !1));
    }, [l, u, E, f, c]);
    const Y = J("div", o, {
      state: { orientation: r, tabActivationDirection: M },
      ref: n,
      props: L,
      stateAttributesMapping: Q,
    });
    return j.jsx(Fe.Provider, {
      value: W,
      children: j.jsx(Pe, { elementsRef: I, children: Y }),
    });
  });
function q(e, o) {
  for (const n of e) if (o === n[1].value) return n;
}
function Te(e, o, n, d) {
  if (e == null || o == null) return "none";
  const [s, i, r] =
      n === "horizontal" ? ["left", "left", "right"] : ["top", "up", "down"],
    g = q(d, e)?.[0],
    H = q(d, o)?.[0];
  if (g == null || H == null)
    return g !== H &&
      (typeof e == "number" || typeof e == "string") &&
      typeof e == typeof o
      ? o > e
        ? r
        : i
      : "none";
  const D = g.getBoundingClientRect()[s],
    L = H.getBoundingClientRect()[s];
  return L < D ? i : L > D ? r : "none";
}
function ft(e = {}) {
  const {
      highlightItemOnHover: o,
      highlightedIndex: n,
      onHighlightedIndexChange: d,
    } = Le(),
    { ref: s, index: i } = we(e),
    r = n === i,
    g = a.useRef(null),
    H = Ae(s, g);
  return {
    compositeProps: {
      tabIndex: r ? 0 : -1,
      onFocus() {
        d(i);
      },
      onMouseMove() {
        const L = g.current;
        !o || !L || (!r && !Oe(L) && L.focus());
      },
    },
    compositeRef: H,
    index: i,
  };
}
const Ne = a.createContext(void 0);
function Ke() {
  const e = a.useContext(Ne);
  if (e === void 0) throw new Error(Se(65));
  return e;
}
const ht = a.forwardRef(function (o, n) {
    const {
        className: d,
        disabled: s = !1,
        render: i,
        value: r,
        id: g,
        nativeButton: H = !0,
        style: D,
        ...L
      } = o,
      {
        value: m,
        getTabPanelIdByValue: I,
        onValueChange: F,
        orientation: T,
        tabActivationDirection: c,
      } = se(),
      {
        activateOnFocus: E,
        registerTabResizeObserverElement: l,
        tabsListElement: f,
      } = Ke(),
      { highlightedIndex: V, onHighlightedIndexChange: p } = Le(),
      v = De(g),
      k = We(o, v) || void 0,
      N = a.useMemo(() => ({ disabled: s, id: k, value: r }), [s, k, r]),
      { compositeProps: b, compositeRef: A, index: M } = ft({ metadata: N }),
      S = r === m,
      t = a.useRef(!1),
      h = a.useRef(null),
      u = _((x) => {
        (h.current?.(), (h.current = x ? l(x) : null));
      });
    X(() => {
      if (t.current) {
        t.current = !1;
        return;
      }
      S && M > -1 && V !== M && ((f != null && ke(f, ie(te(f)))) || s || p(M));
    }, [S, M, V, p, s, f]);
    const { getButtonProps: R, buttonRef: P } = Ue({
        disabled: s,
        native: H,
        focusableWhenDisabled: !0,
      }),
      w = I(r),
      W = a.useRef(!1);
    function z(x) {
      F(r, He(Ye, x.nativeEvent, void 0, { activationDirection: "none" }));
    }
    function K(x) {
      S || s || z(x);
    }
    function O(x) {
      S || s || (E && !W.current && z(x));
    }
    function U(x) {
      if (S || s) return;
      W.current = x.button !== 0;
      const C = te(x.currentTarget);
      function B() {
        ((W.current = !1),
          C.removeEventListener("pointerup", B),
          C.removeEventListener("pointercancel", B));
      }
      (C.addEventListener("pointerup", B),
        C.addEventListener("pointercancel", B));
    }
    return J("button", o, {
      state: {
        disabled: s,
        active: S,
        orientation: T,
        tabActivationDirection: c,
      },
      ref: [n, P, A, u],
      props: [
        b,
        {
          role: "tab",
          "aria-controls": w,
          "aria-selected": S,
          id: k,
          onClick: K,
          onFocus: O,
          onPointerDown: U,
          [ae]: S ? "" : void 0,
          onKeyDownCapture() {
            t.current = !0;
          },
        },
        L,
        R,
      ],
      stateAttributesMapping: Q,
    });
  }),
  gt = "",
  bt = () => () => {},
  pt = () => !0,
  vt = () => !1;
function mt() {
  return qe.useSyncExternalStore(bt, pt, vt);
}
function xt() {
  const [e, o] = a.useState(!1);
  return (
    a.useEffect(() => {
      o(!0);
    }, []),
    e
  );
}
const Rt = $e(18) ? mt : xt;
function yt() {
  return !Rt();
}
function It(e) {
  const { script: o } = e,
    { nonce: n } = Xe();
  return yt()
    ? j.jsx("script", {
        nonce: n,
        dangerouslySetInnerHTML: { __html: o },
        suppressHydrationWarning: !0,
      })
    : null;
}
function Tt(e, o) {
  const n = (o ?? Ve(e).getComputedStyle(e)).transform;
  let d = 0,
    s = 0,
    i = 1;
  if (n && n !== "none") {
    const r = n.match(/matrix(?:3d)?\(([^)]+)\)/);
    if (r) {
      const g = r[1].split(", ").map(parseFloat);
      g.length === 6
        ? ((d = g[4]), (s = g[5]), (i = Math.sqrt(g[0] * g[0] + g[1] * g[1])))
        : g.length === 16 && ((d = g[12]), (s = g[13]), (i = g[0]));
    }
  }
  return { x: d, y: s, scale: i };
}
const Ct = "--active-tab-left",
  Et = "--active-tab-right",
  Mt = "--active-tab-top",
  St = "--active-tab-bottom",
  Pt = "--active-tab-width",
  Ht = "--active-tab-height";
var Ce;
const Lt = { ...Q, activeTabPosition: () => null, activeTabSize: () => null },
  Ee = 2,
  wt = a.forwardRef(function (o, n) {
    const {
        className: d,
        render: s,
        renderBeforeHydration: i = !1,
        style: r,
        ...g
      } = o,
      {
        getTabElementBySelectedValue: H,
        orientation: D,
        tabActivationDirection: L,
        value: m,
      } = se(),
      { tabsListElement: I, registerIndicatorUpdateListener: F } = Ke(),
      T = Ge();
    a.useEffect(() => F(T), [F, T]);
    let c = null,
      E = null,
      l;
    if (m != null && I != null) {
      const v = H(m);
      if (v != null) {
        const { width: k, height: N } = Ie(v),
          { width: b, height: A } = Ie(I),
          M = v.getBoundingClientRect(),
          S = I.getBoundingClientRect(),
          t = b > 0 ? S.width / b : 1,
          h = A > 0 ? S.height / A : 1;
        let { left: u, top: R } = Je(v, I);
        const P = (M.left - S.left) / t + I.scrollLeft - I.clientLeft,
          w = (M.top - S.top) / h + I.scrollTop - I.clientTop,
          W = At(v);
        Math.abs(P - W.x - u) <= Ee &&
          Math.abs(w - W.y - R) <= Ee &&
          ((u = P), (R = w));
        const z = I.scrollWidth - u - k,
          K = I.scrollHeight - R - N;
        ((c = { left: u, right: z, top: R, bottom: K }),
          (E = { width: k, height: N }),
          (l = {
            [Ct]: `${u}px`,
            [Et]: `${z}px`,
            [Mt]: `${R}px`,
            [St]: `${K}px`,
            [Pt]: `${k}px`,
            [Ht]: `${N}px`,
          }));
      }
    }
    const f = E != null && E.width > 0 && E.height > 0,
      p = J("span", o, {
        state: {
          orientation: D,
          activeTabPosition: c,
          activeTabSize: E,
          tabActivationDirection: L,
        },
        ref: n,
        props: [
          { role: "presentation", style: l, hidden: !f },
          g,
          { suppressHydrationWarning: !0 },
        ],
        stateAttributesMapping: Lt,
      });
    return m == null
      ? null
      : j.jsxs(a.Fragment, {
          children: [p, i && (Ce || (Ce = j.jsx(It, { script: gt })))],
        });
  });
function At(e) {
  const o = Ve(e).getComputedStyle(e);
  let { x: n, y: d } = Tt(e, o);
  const { translate: s } = o;
  if (s && s !== "none") {
    const i = s.split(" ");
    ((n += Me(i[0], e.offsetWidth)), (d += Me(i[1], e.offsetHeight)));
  }
  return { x: n, y: d };
}
function Me(e, o) {
  if (!e) return 0;
  const n = parseFloat(e);
  return Number.isFinite(n) ? (e.endsWith("%") ? (n / 100) * o : n) : 0;
}
const Ot = "data-index",
  Dt = { ...Q, ...tt },
  kt = a.forwardRef(function (o, n) {
    const {
        className: d,
        value: s,
        render: i,
        keepMounted: r = !1,
        style: g,
        ...H
      } = o,
      {
        value: D,
        getTabIdByPanelValue: L,
        orientation: m,
        tabActivationDirection: I,
        registerMountedTabPanel: F,
      } = se(),
      T = De(),
      { ref: c, index: E } = we(),
      l = s === D,
      { mounted: f, transitionStatus: V, setMounted: p } = Qe(l),
      v = !f,
      k = L(s),
      N = {
        hidden: v,
        orientation: m,
        tabActivationDirection: I,
        transitionStatus: V,
      },
      b = a.useRef(null),
      A = J("div", o, {
        state: N,
        ref: [n, c, b],
        props: [
          {
            "aria-labelledby": k,
            hidden: v,
            id: T,
            role: "tabpanel",
            tabIndex: l ? 0 : -1,
            inert: et(!l),
            [Ot]: E,
          },
          H,
        ],
        stateAttributesMapping: Dt,
      });
    return (
      Ze({
        open: l,
        ref: b,
        onComplete() {
          l || p(!1);
        },
      }),
      X(() => {
        if (!(T == null || (v && !r))) return F(s, T);
      }, [v, r, s, T, F]),
      !r && !f ? null : A
    );
  });
function Vt(e) {
  const {
      loopFocus: o = !0,
      orientation: n = "both",
      grid: d,
      onLoop: s,
      direction: i,
      highlightedIndex: r,
      onHighlightedIndexChange: g,
      rootRef: H,
      enableHomeAndEndKeys: D,
      stopEventPropagation: L,
      disabledIndices: m,
      modifierKeys: I = ne,
    } = e,
    [F, T] = a.useState(0),
    c = a.useRef(null),
    E = Ae(c, H),
    l = a.useRef([]),
    f = a.useRef(!1),
    V = a.useRef(null),
    p = r ?? F,
    v = _((t, h) => {
      if (((V.current = l.current[t] ?? null), (g ?? T)(t), h)) {
        const u = l.current[t];
        de(c.current, u, i, n);
      }
    }),
    k = _(() => {
      const t = l.current;
      if (t[p]?.isConnected === !1) return null;
      const h = ie(te(c.current)),
        u =
          t.find((w) => w === h) ?? t.find((w) => w?.hasAttribute(ae)) ?? null,
        R = u ? t.indexOf(u) : -1;
      let P = R;
      return (
        (!u || u !== h) &&
          ee(t, R === -1 ? p : R, m) &&
          ((P = oe(t, m, -1)),
          P === -1 && (P = nt(c.current) ? R : oe(t, m, R, !0))),
        P !== -1 && v(P),
        u
      );
    }),
    N = _((t) => {
      if (t.size === 0) return;
      const h = ie(te(c.current));
      if (f.current) {
        const u = l.current,
          R = u.indexOf(V.current),
          P = h ? u.indexOf(h) : -1;
        if (R === -1 && P !== -1) v(P);
        else if (R === -1) {
          const w = u[p];
          !w || ee(u, p, m) ? v(oe(u, m)) : (V.current = w);
        } else R !== p && v(R);
        return;
      }
      ((f.current = !0), de(c.current, k(), i, n));
    });
  X(() => {
    if (m == null || r != null || !f.current) return;
    const t = l.current;
    if (ee(t, p, m)) {
      const h = fe(t, { disabledIndices: m });
      he(t, h) || v(h);
    }
  }, [m, r, p, l, v]);
  const b = _((t, h, u) => (s ? s(t, h, u, l) : u)),
    A = _((t) => {
      const h = t.key === ge || t.key === be;
      if (!st.has(t.key) || (!D && h) || Ft(t, I) || !c.current) return;
      const R = i === "rtl",
        P = R ? Re : ye,
        w = R ? ye : Re,
        W = n === "vertical" ? me : P,
        z = n === "vertical" ? xe : w,
        K = pe(t.nativeEvent);
      if (K != null && ve(K) && !Oe(K)) {
        const C = K.selectionStart,
          B = K.selectionEnd,
          Z = K.value;
        if (
          C == null ||
          t.shiftKey ||
          C !== B ||
          (t.key !== z && C < Z.length) ||
          (t.key !== W && C > 0)
        )
          return;
      }
      let O = p;
      const U = ot(l, m),
        Y = it(l, m);
      d &&
        (O = d({
          disabledIndices: m,
          elementsRef: l,
          event: t,
          highlightedIndex: p,
          loopFocus: o,
          maxIndex: Y,
          minIndex: U,
          onLoop: b,
          orientation: n,
          rtl: R,
        }));
      const y =
          (n !== "vertical" && t.key === P) ||
          (n !== "horizontal" && t.key === me),
        x =
          (n !== "vertical" && t.key === w) ||
          (n !== "horizontal" && t.key === xe);
      (D && (t.key === ge ? (O = U) : t.key === be && (O = Y)),
        O === p &&
          (y || x) &&
          (o && O === (y ? Y : U)
            ? ((O = y ? U : Y), s && (O = s(t, p, O, l)))
            : (O = fe(l.current, {
                startingIndex: O,
                decrement: x,
                disabledIndices: m,
              }))),
        O !== p &&
          !he(l.current, O) &&
          (L && t.stopPropagation(),
          (d || h || y || x) && t.preventDefault(),
          v(O, !0),
          queueMicrotask(() => {
            l.current[O]?.focus();
          })));
    });
  function M(t) {
    return !ke(c.current, t.target);
  }
  return {
    props: {
      [rt]: "",
      ref: E,
      onFocus(t) {
        if (M(t)) return;
        const h = pe(t.nativeEvent),
          u = l.current.indexOf(h);
        (u !== -1 && v(u),
          !(h == null || !ve(h)) && h.setSelectionRange(0, h.value.length));
      },
      onKeyDown(t) {
        M(t) || A(t);
      },
    },
    highlightedIndex: p,
    onHighlightedIndexChange: v,
    elementsRef: l,
    onMapChange: N,
    relayKeyboardEvent: A,
    syncTabStop: k,
  };
}
function oe(e, o, n = 0, d = !1) {
  let s = -1;
  for (let i = 0; i < e.length; i += 1) {
    const r = e[i];
    if (!(!r || ee(e, i, o, d))) {
      if (r.hasAttribute(ae)) return i;
      s === -1 && (s = i);
    }
  }
  return s === -1 ? n : s;
}
function Ft(e, o) {
  for (const n of at) if (!o.includes(n) && e.getModifierState(n)) return !0;
  return !1;
}
function Nt(e) {
  const {
      render: o,
      className: n,
      style: d,
      refs: s = ne,
      props: i = ne,
      state: r,
      stateAttributesMapping: g,
      highlightedIndex: H,
      onHighlightedIndexChange: D,
      orientation: L,
      grid: m,
      loopFocus: I,
      onLoop: F,
      enableHomeAndEndKeys: T,
      onMapChange: c,
      stopEventPropagation: E = !0,
      rootRef: l,
      disabledIndices: f,
      modifierKeys: V,
      highlightItemOnHover: p = !1,
      tag: v = "div",
      ...k
    } = e,
    N = ct(),
    {
      props: b,
      highlightedIndex: A,
      onHighlightedIndexChange: M,
      elementsRef: S,
      onMapChange: t,
      relayKeyboardEvent: h,
      syncTabStop: u,
    } = Vt({
      grid: m,
      loopFocus: I,
      onLoop: F,
      orientation: L,
      highlightedIndex: H,
      onHighlightedIndexChange: D,
      rootRef: l,
      stopEventPropagation: E,
      enableHomeAndEndKeys: T,
      direction: N,
      disabledIndices: f,
      modifierKeys: V,
    }),
    R = J(v, e, {
      state: r,
      ref: s,
      props: [b, ...i, k],
      stateAttributesMapping: g,
    }),
    P = a.useMemo(
      () => ({
        highlightedIndex: A,
        onHighlightedIndexChange: M,
        highlightItemOnHover: p,
        relayKeyboardEvent: h,
        syncTabStop: u,
      }),
      [A, M, p, h, u],
    );
  return j.jsx(lt.Provider, {
    value: P,
    children: j.jsx(Pe, {
      elementsRef: S,
      onMapChange: (w) => {
        (c?.(w), t(w));
      },
      children: R,
    }),
  });
}
const Kt = a.forwardRef(function (o, n) {
  const {
      activateOnFocus: d = !1,
      className: s,
      loopFocus: i = !0,
      render: r,
      style: g,
      ...H
    } = o,
    { orientation: D, setTabMap: L, tabActivationDirection: m } = se(),
    [I, F] = a.useState(0),
    [T, c] = a.useState(null),
    E = a.useRef(new Set()),
    l = a.useRef(new Set()),
    f = a.useRef(null);
  X(() => {
    if (typeof ResizeObserver > "u") return;
    const b = new ResizeObserver(() => {
      E.current.forEach((A) => {
        A();
      });
    });
    return (
      (f.current = b),
      T && b.observe(T),
      l.current.forEach((A) => {
        b.observe(A);
      }),
      () => {
        (b.disconnect(), (f.current = null));
      }
    );
  }, [T]);
  const V = _(
      (b) => (
        E.current.add(b),
        () => {
          E.current.delete(b);
        }
      ),
    ),
    p = _(
      (b) => (
        l.current.add(b),
        f.current?.observe(b),
        () => {
          (l.current.delete(b), f.current?.unobserve(b));
        }
      ),
    ),
    v = { orientation: D, tabActivationDirection: m },
    k = {
      "aria-orientation": D === "vertical" ? "vertical" : void 0,
      role: "tablist",
    },
    N = a.useMemo(
      () => ({
        activateOnFocus: d,
        registerIndicatorUpdateListener: V,
        registerTabResizeObserverElement: p,
        tabsListElement: T,
      }),
      [d, V, p, T],
    );
  return j.jsx(Ne.Provider, {
    value: N,
    children: j.jsx(Nt, {
      render: r,
      className: s,
      style: g,
      state: v,
      refs: [n, c],
      props: [k, H],
      stateAttributesMapping: Q,
      highlightedIndex: I,
      enableHomeAndEndKeys: !0,
      loopFocus: i,
      orientation: D,
      onHighlightedIndexChange: F,
      onMapChange: L,
      disabledIndices: ne,
    }),
  });
});
function zt({
  items: e,
  defaultValue: o,
  ariaLabel: n,
  value: d,
  onValueChange: s,
}) {
  return j.jsxs(dt, {
    value: d,
    onValueChange: (i) => s?.(i),
    defaultValue: d === void 0 ? (o ?? e[0]?.value) : void 0,
    children: [
      j.jsxs(Kt, {
        "aria-label": n,
        className: "relative flex gap-5 border-b border-fu-line",
        children: [
          e.map((i) =>
            j.jsx(
              ht,
              {
                value: i.value,
                className:
                  "h-10 text-sm font-medium text-fu-muted outline-none transition-colors hover:text-fu-body data-[active]:text-fu-ink focus-visible:text-fu-ink",
                children: i.label,
              },
              i.value,
            ),
          ),
          j.jsx(wt, {
            className:
              "absolute bottom-[-1px] left-[var(--active-tab-left)] h-0.5 w-[var(--active-tab-width)] rounded-full bg-fu-ink transition-[left,width] duration-200 ease-out",
          }),
        ],
      }),
      e.map((i) =>
        j.jsx(
          kt,
          {
            value: i.value,
            className: "pt-4 text-sm text-fu-body outline-none",
            children: i.content,
          },
          i.value,
        ),
      ),
    ],
  });
}
export { zt as T };
