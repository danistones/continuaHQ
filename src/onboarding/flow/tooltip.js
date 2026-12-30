import { r as c, j as b } from "./BrandMark.js";
import {
  l as j,
  m as Y,
  o as ie,
  q as ae,
  s as L,
  g as K,
  d as k,
  B as Ce,
  t as Se,
  v as Oe,
  w as we,
  x as V,
  y as R,
  z as Ie,
  A as ce,
  E as Me,
  G as De,
  H as ke,
  u as D,
  J as Ae,
  K as He,
  L as Fe,
  M as Le,
  N as Be,
  O as je,
  T as ue,
  P as le,
  Q as Ne,
  R as Ue,
  U as Ye,
  V as B,
  W as _e,
  X as ee,
  Y as te,
  Z as ne,
  _,
  $ as Ge,
  a0 as Xe,
  a1 as Ve,
  a2 as Ke,
  a3 as We,
  a4 as $e,
  a5 as qe,
  a6 as ze,
  a7 as Je,
  c as pe,
  a8 as Qe,
  a9 as Ze,
  aa as et,
  ab as G,
  ac as tt,
  b as nt,
  ad as st,
  p as ot,
  e as rt,
  ae as it,
  af as at,
} from "./grading.js";
import { n as ct, u as ut, o as lt, p as pt, q as dt } from "./pool.js";
const de = c.createContext(void 0);
function N(e) {
  const t = c.useContext(de);
  if (t === void 0 && !e) throw new Error(j(72));
  return t;
}
function ft(e, t) {
  let n = null,
    a = null,
    i = !1;
  return {
    contextElement: e || void 0,
    getBoundingClientRect() {
      const r = e?.getBoundingClientRect() || {
          width: 0,
          height: 0,
          x: 0,
          y: 0,
        },
        l = t.axis === "x" || t.axis === "both",
        s = t.axis === "y" || t.axis === "both",
        d =
          ["mouseenter", "mousemove"].includes(
            t.storeContext.openEvent?.type || "",
          ) && t.pointerType !== "touch",
        f = t.axis === "y" ? r.width : 0,
        g = t.axis === "x" ? r.height : 0;
      let p = r.x,
        u = r.y;
      return (
        n == null && t.x && l && (n = r.x - t.x),
        a == null && t.y && s && (a = r.y - t.y),
        (p -= n || 0),
        (u -= a || 0),
        (!i || d) &&
          ((p = l && t.x != null ? t.x : p), (u = s && t.y != null ? t.y : u)),
        (i = !0),
        {
          width: f,
          height: g,
          x: p,
          y: u,
          top: u,
          right: p + f,
          bottom: u + g,
          left: p,
        }
      );
    },
  };
}
function se(e) {
  return e != null && e.clientX != null;
}
function gt(e, t = {}) {
  const { enabled: n = !0, axis: a = "both" } = t,
    i = e.useState("open"),
    r = e.useState("positionerElement"),
    l = e.useState("anchorElement"),
    s = e.context,
    d = c.useRef(!1),
    f = c.useRef(null),
    [g, p] = c.useState(),
    [u, T] = c.useState([]),
    v = Y((h) => {
      e.set("anchorOverride", h);
    }),
    P = Y((h, x, S) => {
      d.current ||
        (s.openEvent && !se(s.openEvent)) ||
        e.set(
          "anchorOverride",
          ft(S ?? l, { x: h, y: x, axis: a, storeContext: s, pointerType: g }),
        );
    }),
    o = Y((h) => {
      i
        ? f.current || (P(h.clientX, h.clientY, h.currentTarget), T([]))
        : P(h.clientX, h.clientY, h.currentTarget);
    }),
    m = ie(g) ? r : i;
  (c.useEffect(() => {
    if (!n) {
      v(l);
      return;
    }
    if (!m) return;
    function h() {
      (f.current?.(), (f.current = null));
    }
    const x = ae(r);
    function S(O) {
      const C = K(O);
      k(r, C) ? h() : P(O.clientX, O.clientY);
    }
    return (
      !s.openEvent || se(s.openEvent)
        ? (f.current = L(x, "mousemove", S))
        : v(l),
      h
    );
  }, [m, n, r, s, l, e, P, v, u]),
    c.useEffect(
      () => () => {
        e.set("anchorOverride", null);
      },
      [e],
    ),
    c.useEffect(() => {
      n && !r && (d.current = !1);
    }, [n, r]),
    c.useEffect(() => {
      !n && i && (d.current = !0);
    }, [n, i]));
  const E = c.useMemo(() => {
    function h(x) {
      p(x.pointerType);
    }
    return {
      onPointerDown: h,
      onPointerEnter: h,
      onMouseMove: o,
      onMouseEnter: o,
    };
  }, [o]);
  return c.useMemo(() => (n ? { reference: E } : {}), [n, E]);
}
const Tt = {
  ...Oe,
  disabled: (e) => e.disabled,
  instantType: (e) => e.instantType,
  isInstantPhase: (e) => e.isInstantPhase,
  trackCursorAxis: (e) => e.trackCursorAxis,
  disableHoverablePopup: (e) => e.disableHoverablePopup,
  lastOpenChangeReason: (e) => e.openChangeReason,
  closeOnClick: (e) => e.closeOnClick,
  appliedTriggerProps: (e, t) => (t ? e.activeTriggerProps : void 0),
  closeDelay: (e) => e.closeDelay,
  adaptiveOrigin: (e) => e.adaptiveOrigin,
};
class mt extends Ce {
  constructor(t, n) {
    super(ht(t, n), Se(), Tt);
  }
  prepareOpenChange(t, n) {
    return we(t, n.reason);
  }
  closeForSibling = () => {
    (!this.select("open") &&
      this.state.mounted &&
      this.set("openChangeReason", V),
      this.setOpen(!1, R(V)));
  };
  cancelPendingOpen(t) {
    Ie(this.context, this.select("open"), !1, R(ce, t));
  }
}
function ht(e, t) {
  return {
    ...Me(t),
    disabled: !1,
    instantType: void 0,
    isInstantPhase: !1,
    trackCursorAxis: "none",
    disableHoverablePopup: !1,
    openChangeReason: null,
    closeOnClick: !0,
    closeDelay: 0,
    adaptiveOrigin: void 0,
    ...e,
  };
}
const vt = De(function (t) {
  const {
      disabled: n = !1,
      disableHoverablePopup: a = !1,
      trackCursorAxis: i = "none",
      handle: r,
      children: l,
    } = t,
    {
      store: s,
      open: d,
      mounted: f,
      payload: g,
      transitionStatus: p,
    } = ke(t, (h, x) => new mt(h, x), {
      closeOnActiveTriggerUnmount: !0,
      disabled: n,
    }),
    u = s.useState("open"),
    T = s.useState("activeTriggerId");
  s.useSyncedValues({
    trackCursorAxis: i,
    disableHoverablePopup: a,
    disabled: n,
  });
  const v = s.useState("isInstantPhase"),
    P = s.useState("instantType"),
    o = s.useState("lastOpenChangeReason"),
    m = c.useRef(null);
  (D(() => {
    u && n && s.setOpen(!1, R(Ae));
  }, [u, n, s]),
    D(() => {
      (p === "ending" && o === V) || (p !== "ending" && v)
        ? (P !== "delay" && (m.current = P), s.set("instantType", "delay"))
        : m.current !== null &&
          (s.set("instantType", m.current), (m.current = null));
    }, [p, v, o, P, s]),
    D(() => {
      d && T == null && s.set("payload", void 0);
    }, [s, T, d]));
  const E = d || f || (!n && i !== "none");
  return b.jsx(de.Provider, {
    value: s,
    children: He({
      store: s,
      handle: r,
      interactions:
        E && b.jsx(Pt, { store: s, disabled: n, trackCursorAxis: i }),
      children: l,
      payload: g,
    }),
  });
});
function Pt({ store: e, disabled: t, trackCursorAxis: n }) {
  const a = Fe(e, {
      enabled: !t,
      referencePress: () => e.select("closeOnClick"),
    }),
    i = gt(e, { enabled: !t && n !== "none", axis: n === "none" ? void 0 : n }),
    r = c.useMemo(
      () => Le(i.reference, a.reference),
      [i.reference, a.reference],
    );
  return (
    Be(e, {
      activeTriggerProps: r,
      inactiveTriggerProps: r,
      popupProps: a.floating ?? je,
    }),
    null
  );
}
const fe = {
    delay: void 0,
    closeDelay: void 0,
    timeout: 0,
    timer: new ue(),
    current: null,
  },
  ge = c.createContext(fe);
function Te(e) {
  const t = () => {
    e.current = null;
  };
  e.timeout ? e.timer.start(e.timeout, t) : (e.timer.clear(), t());
}
function yt(e, t) {
  const n = c.useContext(ge);
  return (
    D(() => {
      if (!t) return;
      const a = { store: e },
        i = n.current?.store,
        r = n.timer.isStarted() && i?.select("open");
      (n.timer.clear(), (n.current = a));
      const l = i != null && i !== e;
      return (
        e.set("isInstantPhase", l),
        l && !r && (i.set("isInstantPhase", !0), i.closeForSibling()),
        () => {
          n.current === a &&
            (e.select("open")
              ? (n.current = null)
              : (e.set("isInstantPhase", !1), Te(n)));
        }
      );
    }, [n, e, t]),
    n
  );
}
const X = Ue && Ye;
function xt(e, t = {}) {
  const { enabled: n = !0, delay: a } = t,
    i = e.context,
    { events: r } = i,
    l = c.useRef(!1),
    s = c.useRef(null),
    d = c.useRef(!0),
    f = le();
  (c.useEffect(() => {
    const p = e.select("anchorElement");
    if (!n) return;
    const u = ae(p);
    function T() {
      const o = e.select("anchorElement");
      !e.select("open") &&
        Ve(o) &&
        o === ee(te(o)) &&
        ((l.current = !0), (s.current = o));
    }
    function v() {
      d.current = !0;
    }
    function P() {
      d.current = !1;
    }
    return Ne(
      L(u, "blur", T),
      X && L(u, "keydown", v, !0),
      X && L(u, "pointerdown", P, !0),
    );
  }, [e, n]),
    c.useEffect(() => {
      if (!n) return;
      function p(u) {
        if (u.reason === ce || u.reason === Ke) {
          const T = e.select("anchorElement");
          B(T) && ((s.current = T), (l.current = !0));
        }
      }
      return (
        r.on("openChange", p),
        () => {
          r.off("openChange", p);
        }
      );
    }, [r, n, e]));
  const g = c.useMemo(() => {
    function p() {
      ((l.current = !1), (s.current = null));
    }
    return {
      onMouseLeave() {
        p();
      },
      onFocus(u) {
        const T = u.currentTarget;
        if (l.current) {
          if (s.current === T) return;
          p();
        }
        const v = K(u.nativeEvent);
        if (B(v)) {
          if (X && !u.relatedTarget) {
            if (!d.current && !Ge(v)) return;
          } else if (!Xe(v)) return;
        }
        const P = ne(u.relatedTarget, e.context.triggerElements),
          { nativeEvent: o, currentTarget: m } = u;
        if ((e.select("open") && P) || !a) {
          e.setOpen(!0, R(_, o, m));
          return;
        }
        f.start(a, () => {
          l.current || e.setOpen(!0, R(_, o, m));
        });
      },
      onBlur(u) {
        p();
        const T = u.relatedTarget,
          v = u.nativeEvent,
          P =
            B(T) &&
            T.hasAttribute(_e("focus-guard")) &&
            T.getAttribute("data-type") === "outside";
        f.start(0, () => {
          const o = e.select("anchorElement"),
            m = ee(te(o));
          (!T && m === o) ||
            k(i.positioning?.refs.floating.current, m) ||
            k(o, m) ||
            P ||
            ne(T ?? m, e.context.triggerElements) ||
            e.setOpen(!1, R(_, v));
        });
      },
    };
  }, [i, a, e, f]);
  return c.useMemo(() => (n ? { reference: g } : {}), [n, g]);
}
const bt = 600,
  oe = "data-base-ui-tooltip-trigger";
function re(e) {
  const t = K(e);
  return B(t) ? t : null;
}
const Et = We(function (t, n) {
    const {
        render: a,
        className: i,
        style: r,
        handle: l,
        payload: s,
        disabled: d,
        delay: f,
        closeOnClick: g = !0,
        closeDelay: p,
        id: u,
        ...T
      } = t,
      v = N(!0),
      o = $e(l) ?? v;
    if (!o) throw new Error(j(82));
    const m = qe(u),
      E = o.useState("isTriggerActive", m),
      h = o.useState("isOpenedByTrigger", m),
      x = c.useRef(null),
      { registerTrigger: S, isMountedByThisTrigger: O } = ze(m, x, o, {
        payload: s,
        closeOnClick: g,
        closeDelay: p ?? 0,
      }),
      C = yt(o, h),
      ve = ct(o),
      Pe = o.useState("disabled"),
      w = d || Pe,
      W = Je(w),
      $ = o.useState("trackCursorAxis"),
      ye = o.useState("disableHoverablePopup"),
      I = c.useRef(!1),
      A = le(),
      H = c.useRef(void 0);
    function q() {
      return C !== fe && C.current ? 0 : (f ?? C.delay ?? bt);
    }
    function z(y) {
      const F = x.current,
        M = et(y, `[${oe}]`);
      return M !== F && k(F, M);
    }
    const xe = ut(o, {
        enabled: !w,
        mouseOnly: !0,
        move: !1,
        handleClose: !ye && $ !== "both" ? lt() : null,
        restMs: q,
        delay: () => ({ close: p ?? C.closeDelay }),
        triggerElementRef: x,
        isActiveTrigger: E,
        shouldOpen() {
          return !I.current;
        },
      }),
      be = xt(o, { enabled: !w }).reference,
      Ee = (y) => {
        const F = I.current,
          M = re(y),
          J = z(M),
          U = x.current;
        if (((I.current = J), J)) {
          (ve.cancelPendingOpen(),
            A.clear(),
            o.select("open") &&
              o.select("lastOpenChangeReason") === G &&
              o.setOpen(!1, R(G, y)));
          return;
        }
        if (
          F &&
          U &&
          k(U, M) &&
          !W.current &&
          !o.select("open") &&
          ie(H.current)
        ) {
          const Q = () => {
              !I.current &&
                !W.current &&
                !o.select("open") &&
                o.setOpen(!0, R(G, y, U));
            },
            Z = q();
          Z === 0 ? (A.clear(), Q()) : A.start(Z, Q);
        }
      },
      Re = o.useState("appliedTriggerProps", O || $ !== "none");
    return pe("button", t, {
      state: { open: h },
      ref: [n, S, x],
      props: [
        xe,
        be,
        Re,
        {
          onMouseOver(y) {
            Ee(y.nativeEvent);
          },
          onFocus(y) {
            z(re(y.nativeEvent)) && y.preventBaseUIHandler();
          },
          onMouseLeave() {
            ((I.current = !1), A.clear(), (H.current = void 0));
          },
          onPointerEnter(y) {
            H.current = y.pointerType;
          },
          onPointerDown(y) {
            ((H.current = y.pointerType),
              o.set("closeOnClick", g),
              g && !o.select("open") && o.cancelPendingOpen(y.nativeEvent));
          },
          onClick(y) {
            g && !o.select("open") && o.cancelPendingOpen(y.nativeEvent);
          },
          id: m,
          [Ze]: w ? "" : void 0,
          [oe]: w ? void 0 : "",
        },
        T,
      ],
      stateAttributesMapping: Qe,
    });
  }),
  me = c.createContext(void 0);
function Rt() {
  const e = c.useContext(me);
  if (e === void 0) throw new Error(j(70));
  return e;
}
const Ct = c.forwardRef(function (t, n) {
    const {
        children: a,
        container: i,
        className: r,
        render: l,
        style: s,
        ...d
      } = t,
      { subtree: f } = tt({
        container: i,
        ref: n,
        componentProps: t,
        elementProps: d,
        children: a,
      });
    return f;
  }),
  St = c.forwardRef(function (t, n) {
    const { keepMounted: a = !1, ...i } = t;
    return N().useState("mounted") || a
      ? b.jsx(me.Provider, { value: a, children: b.jsx(Ct, { ref: n, ...i }) })
      : null;
  }),
  he = c.createContext(void 0);
function Ot() {
  const e = c.useContext(he);
  if (e === void 0) throw new Error(j(71));
  return e;
}
const wt = c.forwardRef(function (t, n) {
    const a = N(),
      i = Rt(),
      r = a.useState("open"),
      l = a.useState("trackCursorAxis"),
      s = a.useState("disableHoverablePopup"),
      d = a.useState("instantType"),
      { element: f, positioning: g } = pt(a, t, {
        forwardedRef: n,
        keepMounted: i,
        positioning: { side: t.side ?? "top" },
        state: { instant: l !== "none" ? "tracking-cursor" : d },
        inert: !r || l === "both" || s,
      });
    return b.jsx(he.Provider, { value: g, children: f });
  }),
  It = c.forwardRef(function (t, n) {
    const { render: a, className: i, style: r, ...l } = t,
      s = N(),
      { side: d, align: f } = Ot(),
      g = s.useState("open"),
      p = s.useState("instantType"),
      u = s.useState("transitionStatus"),
      T = s.useState("popupProps"),
      v = s.useState("disabled"),
      P = s.useState("closeDelay");
    (nt({
      open: g,
      ref: s.context.popupRef,
      onComplete() {
        g && s.context.onOpenChangeComplete?.(!0);
      },
    }),
      dt(s, { enabled: !v, closeDelay: P }));
    const o = s.useStateSetter("popupElement");
    return pe("div", t, {
      state: { open: g, side: d, align: f, instant: p, transitionStatus: u },
      ref: [n, s.context.popupRef, o],
      props: [st, T, rt(u), l],
      stateAttributesMapping: ot,
    });
  }),
  Mt = function (t) {
    const { delay: n, closeDelay: a, timeout: i = 400 } = t,
      r = it(() => ({
        delay: n,
        closeDelay: a,
        timeout: i,
        timer: new ue(),
        current: null,
      })).current;
    return (
      at(() => () => {
        (r.timer.clear(), (r.current = null));
      }),
      D(() => {
        ((r.delay = n),
          (r.closeDelay = a),
          r.timeout !== i && ((r.timeout = i), r.timer.isStarted() && Te(r)));
      }, [r, n, a, i]),
      b.jsx(ge.Provider, { value: r, children: t.children })
    );
  };
function Lt({ content: e, children: t, side: n = "top" }) {
  return b.jsx(Mt, {
    delay: 250,
    children: b.jsxs(vt, {
      children: [
        b.jsx(Et, { render: t }),
        b.jsx(St, {
          children: b.jsx(wt, {
            side: n,
            sideOffset: 8,
            className: "z-50",
            children: b.jsx(It, {
              className:
                "origin-[var(--transform-origin)] rounded-fu-sm border border-fu-line bg-fu-surface px-2.5 py-1.5 text-xs font-medium text-fu-ink shadow-fu-overlay transition-[opacity,transform] duration-150 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
              children: e,
            }),
          }),
        }),
      ],
    }),
  });
}
export { Lt as T };
