import { j as c, r as p } from "./BrandMark.js";
import { I as Ne, c as he } from "./ui.js";
import {
  az as kt,
  l as De,
  ak as it,
  aA as Nt,
  R as Ft,
  aw as jt,
  aB as at,
  aC as Lt,
  a5 as Fe,
  aq as lt,
  M as ke,
  c as Ae,
  o as Ue,
  T as je,
  Y as ye,
  g as Le,
  V as ue,
  d as Z,
  Z as qe,
  r as ut,
  aa as Ze,
  aD as Dt,
  y as ae,
  ab as ce,
  P as Pe,
  u as te,
  Q as ct,
  s as pe,
  aE as At,
  aF as Ht,
  aG as Bt,
  b as Ut,
  p as _t,
  aH as Wt,
  e as Vt,
  aI as Kt,
  F as zt,
  aJ as Gt,
  aK as dt,
  aL as qt,
  aM as pt,
  aN as ft,
  aO as Zt,
  aP as Yt,
  aQ as Qt,
  aR as $t,
  aS as Jt,
  aT as Xt,
  aU as en,
  aV as tn,
  aW as xe,
  B as nn,
  v as Ie,
  _ as Ye,
  aX as gt,
  aY as on,
  aZ as sn,
  a_ as rn,
  O as de,
  a$ as an,
  E as ln,
  t as un,
  U as cn,
  G as dn,
  ae as Qe,
  b0 as pn,
  b1 as fn,
  m as Ee,
  L as gn,
  b2 as mn,
  b3 as hn,
  b4 as vn,
  b5 as bn,
  b6 as xn,
  b7 as yn,
  x as En,
  b8 as Pn,
  ad as Tn,
  N as Cn,
  K as On,
  b9 as In,
  a7 as be,
  a1 as Rn,
  ba as Mn,
  bb as Sn,
  bc as wn,
  bd as kn,
  a3 as Nn,
  a4 as Fn,
  be as jn,
  bf as Ln,
  bg as Dn,
  a6 as An,
  bh as Hn,
  bi as Bn,
  bj as Un,
  bk as _n,
  bl as $e,
  bm as Wn,
} from "./grading.js";
import {
  h as Vn,
  d as Kn,
  p as zn,
  i as Gn,
  v as Re,
} from "./programPolicy.js";
import { a as x } from "./errors.js";
function Zo({
  shortcut: e = "\u2318K",
  className: t,
  placeholder: n = "Search",
  ...o
}) {
  return c.jsxs("label", {
    className: he(
      "flex h-9 w-full max-w-72 items-center gap-2 rounded-fu-sm border border-fu-line-strong bg-fu-surface pl-2.5 pr-1.5 text-sm transition-[border-color] focus-within:border-fu-accent",
      t,
    ),
    children: [
      c.jsx(Ne, {
        name: "search",
        size: 16,
        className: "shrink-0 text-fu-muted",
      }),
      c.jsx("input", {
        type: "search",
        placeholder: n,
        className:
          "w-full min-w-0 bg-transparent text-fu-ink outline-none placeholder:text-fu-faint",
        ...o,
      }),
      e &&
        c.jsx("kbd", {
          className:
            "rounded-fu-xs border border-fu-line bg-fu-sunken px-1.5 py-0.5 font-fu-mono text-[11px] text-fu-muted",
          children: e,
        }),
    ],
  });
}
function qn(e, t, n) {
  const o = kt(e.render),
    s = p.isValidElement(o) ? o.props : void 0,
    r = e["aria-label"] ?? s?.["aria-label"];
  let i = e["aria-labelledby"] ?? s?.["aria-labelledby"];
  return (i == null && !r && (i = t ? t.id || void 0 : n || void 0), i);
}
const _e = p.createContext(void 0);
const mt = p.createContext(false);
function fe(e) {
  const t = p.useContext(_e);
  if (t === void 0 && !e) throw new Error(De(36));
  return t;
}
const Zn = p.createContext(void 0);
function We(e = true) {
  const t = p.useContext(Zn);
  if (t === void 0 && !e) throw new Error(De(25));
  return t;
}
const ht = p.createContext(null);
function vt(e = "root") {
  const t = p.useContext(ht),
    n = p.useContext(_e);
  return t === null || n === void 0
    ? null
    : (
          e === "submenu-trigger"
            ? n.virtualFocus || n.parentVirtualFocus
            : n.virtualFocus
        )
      ? t
      : null;
}
const Yn = { visible: true, ref: null };
function Qn() {
  return Yn;
}
function $n(e, t, n = "root") {
  const o = vt(n),
    r = ((n === "submenu-trigger" ? o?.useSubmenuTrigger : o?.useItem) ?? Qn)({
      label: e.label,
      children: e.children,
      render: e.render,
    }),
    i = it(t, r.ref);
  return { visible: r.visible, ref: i, props: r.props };
}
const Je = /* @__PURE__ */ new WeakMap();
function He(e) {
  let t = Je.get(e);
  return (t || ((t = Nt()), Je.set(e, t)), t);
}
function Jn(e) {
  e.preventDefault();
}
function Xn(e) {
  const {
      closeOnClick: t,
      highlighted: n,
      id: o,
      itemRef: s,
      isSubmenuTrigger: r,
    } = e,
    i = fe(),
    l = We(true),
    { store: a } = i,
    g = r ? i.parentVirtualFocus : i.virtualFocus,
    u = r && i.parent.type === "menu" ? i.parent.store : a,
    m = u.useState("webkitAriaSelected", n),
    E = u.useState("popupNodeId"),
    C = u.context.typingRef,
    h = He(a.useState("popupTree")),
    N = a.useState("highlightedWhileOpen", n);
  return {
    id: o,
    role: "menuitem",
    tabIndex: !g && N ? 0 : -1,
    "aria-selected": m,
    onMouseDown: g ? Jn : void 0,
    onKeyDown(f) {
      f.key === " " && C.current && f.preventDefault();
    },
    onMouseMove(f) {
      E && h.emit("nodeItemHover", { nodeId: E, target: f.currentTarget });
    },
    onClick(f) {
      t && h.emit("treeClose", { domEvent: f.nativeEvent, reason: at });
    },
    onMouseUp(f) {
      if (l) {
        const v = l.initialCursorPointRef.current;
        if (
          ((l.initialCursorPointRef.current = null),
          (v &&
            Math.abs(f.clientX - v.x) <= 1 &&
            Math.abs(f.clientY - v.y) <= 1) ||
            (!Ft && f.button === 2))
        )
          return;
      }
      s.current &&
        !r &&
        a.context.allowMouseUpTriggerRef.current &&
        (!l || f.button === 2) &&
        (g || s.current.focus({ preventScroll: true }),
        jt(s.current, f, { detail: 1, pointerType: "mouse" }));
    },
  };
}
function eo(e) {
  const {
      closeOnClick: t,
      disabled: n,
      highlighted: o,
      id: s,
      nativeButton: r,
      isSubmenuTrigger: i,
    } = e,
    l = p.useRef(null),
    { getButtonProps: a, buttonRef: g } = lt({
      disabled: n,
      focusableWhenDisabled: true,
      native: r,
      composite: true,
    }),
    u = Xn({
      closeOnClick: t,
      highlighted: o,
      id: s,
      itemRef: l,
      isSubmenuTrigger: i,
    });
  function m(E) {
    return ke(u, E, a);
  }
  return { getItemProps: m, itemRef: it(l, g) };
}
function to(e, t) {
  const { store: n } = fe(),
    o = Lt({ guess: true, label: e.label }),
    s = Fe(e.id),
    r = n.useState("disabled"),
    i = n.useState("isActive", o.index),
    l = n.useState("itemProps"),
    a = e.disabled || r,
    { getItemProps: g, itemRef: u } = eo({
      closeOnClick: e.closeOnClick,
      disabled: a,
      highlighted: i,
      id: s,
      nativeButton: e.nativeButton,
    });
  return {
    disabled: a,
    highlighted: i,
    itemProps: l,
    getItemProps: g,
    ref: [u, t, o.ref],
  };
}
const no = p.forwardRef(function (t, n) {
  const {
      render: o,
      className: s,
      id: r,
      label: i,
      nativeButton: l = false,
      disabled: a = false,
      closeOnClick: g = true,
      style: u,
      ...m
    } = t,
    {
      disabled: E,
      highlighted: C,
      itemProps: h,
      getItemProps: N,
      ref: k,
    } = to(
      { label: i, id: r, disabled: a, closeOnClick: g, nativeButton: l },
      n,
    );
  return Ae("div", t, {
    state: { disabled: E, highlighted: C },
    props: [h, m, N],
    ref: k,
  });
});
const oo = p.forwardRef(function (t, n) {
  const o = $n(t, n);
  return o.visible ? c.jsx(no, { ...t, ref: o.ref }) : null;
});
function so(e, t) {
  return t != null && !Ue(t) ? 0 : typeof e == "function" ? e() : e;
}
function Xe(e, t, n) {
  const o = so(e, n);
  return typeof o == "number" ? o : o?.[t];
}
function et(e) {
  return typeof e == "function" ? e() : e;
}
function ro(e, t) {
  return t || e === "click" || e === "mousedown";
}
function tt(e) {
  return e?.includes("mouse") && e !== "mousedown";
}
const Me = /* @__PURE__ */ new WeakMap();
class io {
  pointerType = void 0;
  interactedInside = false;
  safePolygonHandler = void 0;
  blockMouseMove = true;
  blockedPointerEvents = null;
  restTimeoutPending = false;
  openChangeTimeout = new je();
  restTimeout = new je();
  handleCloseOptions = void 0;
  constructor(t) {
    ((this.store = t),
      t.context.events.on("droppedClose", () => this.cancel()));
  }
  isClickLikeOpen() {
    return ro(this.store.context.openEvent?.type, this.interactedInside);
  }
  cancelPendingOpen() {
    (this.openChangeTimeout.clear(),
      this.restTimeout.clear(),
      (this.restTimeoutPending = false));
  }
  cancel() {
    (this.stopSafePolygon(),
      this.cancelPendingOpen(),
      (this.blockMouseMove = true));
  }
  reset() {
    ((this.pointerType = void 0),
      (this.restTimeoutPending = false),
      (this.interactedInside = false),
      this.restoreOutsidePointerEvents());
  }
  stopSafePolygon = () => {
    if (!this.safePolygonHandler) return;
    (ye(this.store.select("anchorElement")).removeEventListener(
      "mousemove",
      this.safePolygonHandler,
    ),
      (this.safePolygonHandler = void 0));
  };
  blockOutsidePointerEvents(t) {
    const { scopeElement: n, triggerElement: o, positionerElement: s } = t,
      r = Me.get(n);
    (r && r !== this && r.restoreOutsidePointerEvents(),
      this.restoreOutsidePointerEvents(),
      (this.blockedPointerEvents = t),
      Me.set(n, this),
      (n.style.pointerEvents = "none"),
      (o.style.pointerEvents = "auto"),
      (s.style.pointerEvents = "auto"));
  }
  restoreOutsidePointerEvents = () => {
    const t = this.blockedPointerEvents;
    if (!t) return;
    const { scopeElement: n, triggerElement: o, positionerElement: s } = t;
    (Me.get(n) === this &&
      (n.style.removeProperty("pointer-events"),
      o.style.removeProperty("pointer-events"),
      s.style.removeProperty("pointer-events"),
      Me.delete(n)),
      (this.blockedPointerEvents = null));
  };
  onTriggerMouseEnter(t, n) {
    const { store: o } = this;
    if (
      (this.openChangeTimeout.clear(),
      (this.blockMouseMove = false),
      n.mouseOnly && !Ue(this.pointerType))
    )
      return;
    const s = et(n.restMs.current),
      r = Xe(n.delay.current, "open", this.pointerType),
      i = Le(t),
      l = t.currentTarget ?? null,
      a = o.select("anchorElement");
    let g = l;
    if (ue(i) && !o.context.triggerElements.hasElement(i)) {
      for (const y of o.context.triggerElements.elements())
        if (Z(y, i)) {
          g = y;
          break;
        }
    }
    ue(l) &&
      ue(a) &&
      !o.context.triggerElements.hasElement(l) &&
      Z(l, a) &&
      (g = a);
    const u = g == null ? false : this.isOverInactiveTrigger(a, g, i),
      m = o.select("open"),
      E = o.select("transitionStatus") === "ending",
      C = !m && E && n.isHoverCloseActive.current,
      h = !u && ue(g) && ue(a) && Z(a, g) && C,
      N = s > 0 && !r,
      k = (u && (m || C)) || h,
      f = !m || u,
      v = () => {
        n.shouldOpen() && o.setOpen(true, ae(ce, t, g));
      };
    if (k) {
      (this.cancelPendingOpen(), v());
      return;
    }
    N || !f || (r ? this.openChangeTimeout.start(r, v) : v());
  }
  onTriggerMouseLeave(t, n) {
    const { store: o } = this;
    if (this.isClickLikeOpen()) {
      this.restoreOutsidePointerEvents();
      return;
    }
    this.stopSafePolygon();
    const s = o.select("anchorElement"),
      r = ye(s);
    (this.restTimeout.clear(), (this.restTimeoutPending = false));
    const i = this.store.context.positioning ?? n.getHandleCloseContext?.();
    if (qe(t.relatedTarget, o.context.triggerElements)) return;
    const l = n.handleClose.current;
    if (l && i) {
      o.select("open") || this.openChangeTimeout.clear();
      const a = n.triggerElementRef.current,
        g = o.select("popupTree");
      ((this.safePolygonHandler = l({
        ...i,
        tree: g,
        nodeId: o.select("popupNodeId"),
        x: t.clientX,
        y: t.clientY,
        onClose: () => {
          (this.restoreOutsidePointerEvents(),
            this.stopSafePolygon(),
            n.enabled.current &&
              !this.isClickLikeOpen() &&
              a === o.select("anchorElement") &&
              this.closeWithDelay(t, n.delay.current));
        },
      })),
        r.addEventListener("mousemove", this.safePolygonHandler),
        this.safePolygonHandler(t));
      return;
    }
    (this.pointerType !== "touch" ||
      !Z(o.select("positionerElement"), t.relatedTarget)) &&
      this.closeWithDelay(t, n.delay.current);
  }
  onTriggerMouseMove(t, n) {
    const { store: o } = this,
      { nativeEvent: s } = t,
      r = t.currentTarget,
      i = o.select("anchorElement"),
      l = o.select("open"),
      a = this.isOverInactiveTrigger(i, r, t.target);
    if (n.mouseOnly && !Ue(this.pointerType)) return;
    if (l && a && this.handleCloseOptions?.blockPointerEvents) {
      const m = o.select("positionerElement");
      if (m) {
        const E = this.handleCloseOptions?.getScope?.() ?? r.ownerDocument.body;
        this.blockOutsidePointerEvents({
          scopeElement: E,
          triggerElement: r,
          positionerElement: m,
        });
      }
    }
    const g = et(n.restMs.current);
    if (
      (l && !a) ||
      g === 0 ||
      (!a && this.restTimeoutPending && t.movementX ** 2 + t.movementY ** 2 < 2)
    )
      return;
    this.restTimeout.clear();
    const u = () => {
      if (((this.restTimeoutPending = false), this.isClickLikeOpen())) return;
      const m = o.select("open");
      !this.blockMouseMove &&
        (!m || a) &&
        n.shouldOpen() &&
        o.setOpen(true, ae(ce, s, r));
    };
    this.pointerType === "touch"
      ? ut.flushSync(u)
      : a && l
        ? u()
        : ((this.restTimeoutPending = true), this.restTimeout.start(g, u));
  }
  blockOutsidePointerEventsForPopup(t, n, o, s) {
    if (
      !this.handleCloseOptions?.blockPointerEvents ||
      !tt(this.store.context.openEvent?.type)
    )
      return false;
    const r = ye(n),
      i = o?.getNode(s)?.context?.elements.floating;
    i && (i.style.pointerEvents = "");
    const l = this.blockedPointerEvents?.scopeElement ?? null,
      a = l !== n ? l : null,
      g = i !== n ? i : null,
      u =
        this.handleCloseOptions?.getScope?.() ??
        a ??
        g ??
        Ze(t, "[data-rootownerid]") ??
        r.body;
    return (
      this.blockOutsidePointerEvents({
        scopeElement: u,
        triggerElement: t,
        positionerElement: n,
      }),
      true
    );
  }
  onPopupMouseEnter() {
    (this.openChangeTimeout.clear(), this.restoreOutsidePointerEvents());
  }
  onPopupMouseLeave(t, n) {
    const { store: o } = this;
    if (
      !qe(t.relatedTarget, o.context.triggerElements) &&
      !o
        .select("popupTree")
        ?.descendantContains(o.select("popupNodeId"), t.relatedTarget, true)
    ) {
      if (this.safePolygonHandler) {
        this.safePolygonHandler(t);
        return;
      }
      (this.restoreOutsidePointerEvents(),
        tt(this.store.context.openEvent?.type) &&
          !this.isClickLikeOpen() &&
          this.closeWithDelay(t, n));
    }
  }
  onPopupPointerDown(t) {
    const n = Le(t),
      o = t.currentTarget;
    if (!Dt(n, o)) {
      this.interactedInside = false;
      return;
    }
    const s = Ze(n, "[aria-haspopup]");
    this.interactedInside = s !== o && Z(o, s);
  }
  closeWithDelay(t, n) {
    const o = () => {
        (this.store.setOpen(false, ae(ce, t)),
          this.store.select("popupTree")?.events.emit("nodeHoverClose", t));
      },
      s = Xe(n, "close", this.pointerType);
    s
      ? this.openChangeTimeout.start(s, o)
      : (this.openChangeTimeout.clear(), o());
  }
  isOverInactiveTrigger(t, n, o) {
    const s = this.store.context.triggerElements;
    if (s.hasElement(n)) return !t || !Z(t, n);
    if (!ue(o)) return false;
    const r = o;
    return s.hasMatchingElement((i) => Z(i, r)) && (!t || !Z(t, r));
  }
}
const nt = /* @__PURE__ */ new WeakMap();
function bt(e) {
  let t = nt.get(e.context);
  return (t || ((t = new io(e)), nt.set(e.context, t)), t);
}
function ao(e, t = {}) {
  const { enabled: n = true, closeDelay: o = 0 } = t,
    s = e.useState("open"),
    r = e.useState("positionerElement"),
    i = e.useState("anchorElement"),
    l = e.useState("popupTree"),
    a = e.useState("popupNodeId"),
    g = e.useState("popupParentNodeId"),
    u = a ?? g,
    m = bt(e),
    E = Pe();
  (te(() => {
    s || m.reset();
  }, [s, m]),
    p.useEffect(
      () => () => {
        (m.cancelPendingOpen(), m.restoreOutsidePointerEvents());
      },
      [m],
    ),
    te(() => {
      if (
        n &&
        s &&
        ue(i) &&
        r &&
        m.blockOutsidePointerEventsForPopup(i, r, l, u)
      )
        return m.restoreOutsidePointerEvents;
    }, [n, s, i, r, m, l, u]),
    p.useEffect(() => {
      if (!n) return;
      function C() {
        return !!(u && l?.descendants(u).length);
      }
      function h() {
        (m.onPopupMouseEnter(), E.clear(), l?.events.off("nodeHoverClose", f));
      }
      function N(y) {
        if (C() && l) {
          l.events.on("nodeHoverClose", f);
          return;
        }
        m.onPopupMouseLeave(y, o);
      }
      function k(y) {
        m.onPopupPointerDown(y);
      }
      function f(y) {
        !l ||
          !u ||
          C() ||
          E.start(0, () => {
            (l.events.off("nodeHoverClose", f),
              e.setOpen(false, ae(ce, y)),
              l.events.emit("nodeHoverClose", y));
          });
      }
      const v = r;
      return ct(
        v && pe(v, "mouseenter", h),
        v && pe(v, "mouseleave", N),
        v && pe(v, "pointerdown", k, true),
        () => {
          l?.events.off("nodeHoverClose", f);
        },
      );
    }, [n, r, e, o, m, l, u, E]));
}
const lo = p.createContext(void 0);
function uo() {
  return p.useContext(lo);
}
const co = p.forwardRef(function (t, n) {
  const {
      render: o,
      className: s,
      style: r,
      finalFocus: i,
      id: l,
      initialFocus: a,
      ...g
    } = t,
    {
      store: u,
      generatedPopupId: m,
      setRenderedPopupId: E,
      virtualFocus: C,
      orientation: h,
    } = fe(),
    N = uo(),
    { side: k, align: f } = At(),
    v = Ht() != null,
    y = u.useState("open"),
    O = u.useState("transitionStatus"),
    M = u.useState("popupProps"),
    b = u.useState("mounted"),
    I = u.useState("instantType"),
    S = u.useState("activeTriggerElement"),
    P = u.useState("parent"),
    z = u.useState("lastOpenChangeReason"),
    L = u.useState("rootId"),
    B = u.useState("popupTree"),
    T = u.useState("closeDelay"),
    R = u.useState("hoverEnabled"),
    U = u.useState("disabled"),
    d = u.useState("openMethod"),
    D = u.useState("activeTriggerId"),
    F = u.useState("listElement"),
    [A, Y] = Bt(t, m, E),
    le = qn(t, S, D),
    Q = P.type === "menu" ? N : void 0,
    V = P.type === "context-menu";
  let K = a ?? P.type !== "menu";
  (a === void 0 &&
    F &&
    P.type !== "menu" &&
    (K = () => (u.state.activeIndex !== null ? false : F)),
    Ut({
      open: y,
      ref: u.context.popupRef,
      onComplete() {
        y && u.context.onOpenChangeComplete?.(true);
      },
    }),
    p.useEffect(() => {
      function _(ie) {
        u.setOpen(false, ae(ie.reason, ie.domEvent));
      }
      const re = He(B);
      return (
        re.on("treeClose", _),
        () => {
          re.off("treeClose", _);
        }
      );
    }, [B, u]),
    ao(u, { enabled: R && !U && !V && P.type !== "menubar", closeDelay: T }));
  const j = u.useStateSetter("popupElement"),
    G = p.useContext(ht)?.useParentHandoff ?? fo,
    { parentVirtualFocusRef: ne, handleFocus: $ } = G(u, P, y, C),
    oe = {
      transitionStatus: O,
      side: k,
      align: f,
      open: y,
      nested: P.type === "menu",
      instant: I,
    },
    se = Ae("div", t, {
      state: oe,
      ref: [n, u.context.popupRef, j, Y],
      stateAttributesMapping: _t,
      props: [
        M,
        {
          id: A,
          ...(F
            ? { role: "presentation" }
            : {
                role: "menu",
                "aria-orientation": h === "horizontal" ? "horizontal" : void 0,
                "aria-labelledby": le,
              }),
          onKeyDown(_) {
            (Q?.onPopupKeyDown?.(_), v && Wt.has(_.key) && _.stopPropagation());
          },
          onFocus: $,
        },
        Vt(O),
        g,
        { "data-rootownerid": L },
      ],
    }),
    ee =
      P.type === void 0 || V || S != null || (P.type === "menubar" && z !== Kt),
    J = Q?.getReturnElement ?? ne;
  return c.jsx(zt, {
    store: u,
    openInteractionType: d,
    modal: V,
    disabled: !b,
    returnFocus: i ?? J ?? ee,
    explicitReturnFocus: i === void 0 && J ? false : void 0,
    initialFocus: K,
    restoreFocus: true,
    getInsideElements:
      P.type === void 0
        ? () => [u.context.beforeTriggerFocusGuardRef.current]
        : void 0,
    previousFocusableElement: S,
    nextFocusableElement:
      P.type === void 0 ? u.context.triggerFocusTargetRef : void 0,
    beforeContentFocusGuardRef: u.context.beforeContentFocusGuardRef,
    children: se,
  });
});
const po = { parentVirtualFocusRef: void 0, handleFocus: void 0 };
function fo() {
  return po;
}
const go = p.forwardRef(function (t, n) {
  const o = vt()?.Popup ?? co;
  return c.jsx(o, { ...t, ref: n });
});
const xt = p.createContext(void 0);
function mo() {
  const e = p.useContext(xt);
  if (e === void 0) throw new Error(De(32));
  return e;
}
const ho = p.forwardRef(function (t, n) {
  const { keepMounted: o = false, ...s } = t,
    { store: r, parent: i } = fe();
  if (!(r.useState("mounted") || o)) return null;
  const g = i.type === "menu" || i.type === "menubar" ? "group" : void 0;
  return c.jsx(xt.Provider, {
    value: o,
    children: c.jsx(Gt, { ref: n, ...s, portalOwnerRole: g }),
  });
});
function vo(e) {
  const { store: t, domReference: n, positionerElement: o, open: s } = e,
    r = p.useRef(null),
    i = p.useRef(null),
    l = dt(o);
  (te(() => {
    s ||
      (i.current?.abort(),
      (i.current = null),
      t.state.instantType === "trigger-change" && t.set("instantType", void 0));
  }, [s, t]),
    te(() => {
      const a = n,
        g = r.current;
      if ((a && (r.current = a), !g || !a || a === g || !t.select("open")))
        return;
      t.set("instantType", void 0);
      const u = new AbortController();
      return (
        (i.current = u),
        l(() => {
          t.select("open") && t.set("instantType", "trigger-change");
        }, u.signal),
        () => {
          u.abort();
        }
      );
    }, [n, l, t]));
}
function bo(e, t, n) {
  const {
      render: o,
      className: s,
      style: r,
      anchor: i,
      positionMethod: l,
      side: a,
      align: g,
      sideOffset: u,
      alignOffset: m,
      collisionBoundary: E,
      collisionPadding: C,
      arrowPadding: h,
      sticky: N,
      disableAnchorTracking: k,
      collisionAvoidance: f,
      ...v
    } = t,
    { forwardedRef: y, keepMounted: O, positioning: M } = n,
    b = e.useState("open"),
    I = e.useState("mounted"),
    S = e.useState("transitionStatus"),
    P = e.useState("instantType"),
    z = e.useState("adaptiveOrigin"),
    L = qt({
      anchor: i,
      interactionStore: e,
      positionMethod: l,
      mounted: I,
      side: a,
      sideOffset: u,
      align: g,
      alignOffset: m,
      arrowPadding: h,
      collisionBoundary: E,
      collisionPadding: C,
      sticky: N,
      disableAnchorTracking: k,
      keepMounted: O,
      collisionAvoidance: f ?? pt,
      adaptiveOrigin: z,
      ...M,
    }),
    B = n.state,
    T = B ? Object.values(B) : ft,
    R = p.useMemo(
      () => ({
        open: b,
        side: L.side,
        align: L.align,
        anchorHidden: L.anchorHidden,
        instant: P,
        ...B,
      }),
      [b, L.side, L.align, L.anchorHidden, P, ...T],
    );
  return {
    element: Zt(t, R, {
      styles: L.positionerStyles,
      transitionStatus: S,
      props: v,
      refs: [y, e.useStateSetter("positionerElement")],
      hidden: !I,
      inert: n.inert ?? !b,
    }),
    positioning: L,
    open: b,
    mounted: I,
  };
}
const xo = p.forwardRef(function (t, n) {
  const { store: o, virtualFocus: s, syncHighlightedItem: r } = fe(),
    i = mo(),
    l = We(true),
    a = o.useState("parent"),
    g = o.useState("popupTree"),
    u = He(g),
    m = o.useState("modal"),
    E = o.useState("openMethod"),
    C = o.useState("activeTriggerElement"),
    h = o.useState("positionerElement"),
    N = o.useState("lastOpenChangeReason"),
    k = o.useState("popupNodeId"),
    f = o.useState("popupParentNodeId"),
    v = o.useState("anchorElement");
  let { anchor: y, side: O, sideOffset: M, align: b, alignOffset: I } = t;
  (a.type !== void 0 && (b ??= "start"),
    a.type === "context-menu"
      ? ((y ??= a.context?.anchor),
        !O && b !== "center" && ((I ??= 2), (M ??= -5)))
      : a.type === "menu"
        ? (O ??= "inline-end")
        : a.type === "menubar" &&
          (O ??=
            a.context.orientation === "vertical" ? "inline-end" : "bottom"));
  const S = a.type === "menu" ? pt : Yt,
    P = t.collisionAvoidance ?? S,
    z = a.type === "context-menu",
    {
      element: L,
      positioning: B,
      open: T,
      mounted: R,
    } = bo(o, t, {
      forwardedRef: n,
      keepMounted: i,
      positioning: {
        anchor: y,
        collisionAvoidance: P,
        positionMethod: l ? "fixed" : t.positionMethod,
        side: O,
        sideOffset: M,
        align: b,
        alignOffset: I,
        arrowPadding: z ? 0 : t.arrowPadding,
        shift: z
          ? {
              crossAxis: !("side" in P && P.side === "flip"),
              rootBoundary: "layoutViewport",
            }
          : void 0,
        lazyFlip: s ? "placement" : false,
      },
      state: { nested: a.type === "menu" },
    });
  (p.useEffect(() => {
    function F(A) {
      A.open &&
        (A.parentNodeId === k && o.set("hoverEnabled", false),
        A.nodeId !== k &&
          A.parentNodeId === o.select("popupParentNodeId") &&
          (o.state.open || o.state.openProp) &&
          o.setOpen(false, ae(xe)));
    }
    return (
      u.on("nodeOpenChange", F),
      () => {
        u.off("nodeOpenChange", F);
      }
    );
  }, [o, u, k]),
    p.useEffect(() => {
      if (o.select("popupParentNodeId") == null) return;
      function F(A) {
        if (A.open || A.nodeId !== o.select("popupParentNodeId")) return;
        const Y = A.reason ?? xe;
        o.setOpen(false, ae(Y));
      }
      return (
        u.on("nodeOpenChange", F),
        () => {
          u.off("nodeOpenChange", F);
        }
      );
    }, [u, o]));
  const U = Pe();
  (p.useEffect(() => {
    T || U.clear();
  }, [T, U]),
    p.useEffect(() => {
      function F(A) {
        if (!(!T || A.nodeId !== o.select("popupParentNodeId")))
          if (A.target && C && C !== A.target) {
            const Y = o.select("closeDelay");
            Y > 0
              ? U.isStarted() ||
                U.start(Y, () => {
                  o.setOpen(false, ae(xe));
                })
              : o.setOpen(false, ae(xe));
          } else U.clear();
      }
      return (
        u.on("nodeItemHover", F),
        () => {
          u.off("nodeItemHover", F);
        }
      );
    }, [u, T, C, o, U]),
    p.useEffect(() => {
      const F = {
        open: T,
        nodeId: k,
        parentNodeId: f,
        reason: o.select("lastOpenChangeReason"),
      };
      u.emit("nodeOpenChange", F);
    }, [u, T, o, k, f]),
    vo({ store: o, domReference: v, positionerElement: h, open: T }));
  const d = (a.type === "menubar" && a.context.modal) || (m && N !== ce);
  Qt(T && d, E === "touch", h, C);
  let D = null;
  return (
    a.type === "menubar"
      ? (D = a.context.contentElement)
      : a.type === void 0 && (D = C),
    c.jsxs($t.Provider, {
      value: B,
      children: [
        R &&
          d &&
          c.jsx(Jt, {
            ref:
              a.type === "context-menu" ? a.context.internalBackdropRef : null,
            inert: Xt(!T),
            cutout: D,
          }),
        c.jsx(en, {
          id: k,
          children: c.jsx(tn, {
            elementsRef: o.context.itemDomElements,
            labelsRef: o.context.itemLabels,
            onMapChange: r,
            children: L,
          }),
        }),
      ],
    })
  );
});
const yt = p.createContext(null);
const yo = {
  ...Ie,
  disabled: (e) =>
    (e.parent.type === "menubar" && e.parent.context.disabled) || e.disabled,
  modal: (e) =>
    (e.parent.type === void 0 || e.parent.type === "context-menu") &&
    (e.modal ?? true),
  openMethod: (e) => e.openMethod,
  keyboardOpen: (e) => e.keyboardOpen,
  allowMouseEnter: (e) => e.allowMouseEnter,
  highlightItemOnHover: (e) => e.highlightItemOnHover,
  parent: (e) => e.parent,
  rootId: (e) =>
    e.parent.type === "menu"
      ? e.parent.store.select("rootId")
      : e.parent.type !== void 0
        ? e.parent.context.rootId
        : e.rootId,
  activeIndex: (e) => e.activeIndex,
  listElement: (e) => e.listElement,
  triggerControlsId: (e, t) => {
    const n = Ie.triggerPopupId(e, t);
    return n ? e.listElement?.id || n : void 0;
  },
  filterTriggerProps: (e) => e.filterTriggerProps,
  inputProps: (e) => e.inputProps,
  webkitAriaSelected: (e, t) => (cn && e.inputFocused && t ? true : void 0),
  highlightedItemId: (e) => e.highlightedItem?.id || void 0,
  isActive: (e, t) => e.activeIndex === t,
  highlightedWhileOpen: (e, t) => t && Ie.open(e),
  hoverEnabled: (e) => e.hoverEnabled,
  instantType: (e) =>
    e.instantType === "trigger-change" && !Ie.open(e) ? void 0 : e.instantType,
  lastOpenChangeReason: (e) => e.openChangeReason,
  popupTree: (e) =>
    e.parent.type === "menu"
      ? e.parent.store.select("popupTree")
      : (e.activeTriggerElement && e.triggerTree) || e.ownTree,
  popupParentNodeId: (e) =>
    e.activeTriggerElement && e.triggerParentNodeId !== void 0
      ? e.triggerParentNodeId
      : e.popupParentNodeId,
  itemProps: (e) => e.itemProps,
  closeDelay: (e) => e.closeDelay,
  adaptiveOrigin: (e) => e.adaptiveOrigin,
  keyboardEventRelay: (e) => {
    if (e.keyboardEventRelay) return e.keyboardEventRelay;
    if (e.parent.type === "menu")
      return e.parent.store.select("keyboardEventRelay");
  },
};
class Eo extends nn {
  constructor(t, n) {
    const o = To(n, t);
    (super(o, Po(), yo),
      this.observe("parent", (s) => {
        s.type === "menu"
          ? (this.context.allowMouseUpTriggerRef =
              s.store.context.allowMouseUpTriggerRef)
          : s.type !== void 0 &&
            (this.context.allowMouseUpTriggerRef =
              s.context.allowMouseUpTriggerRef);
      }));
  }
  registerTreeNode(t) {
    const n = { id: t, parentId: null };
    let o = null;
    const s = () => {
      n.parentId = this.select("popupParentNodeId");
      const i = this.select("popupTree");
      i !== o && (o?.removeNode(n), i.addNode(n), (o = i));
    };
    s();
    const r = this.subscribe(s);
    return () => {
      (r(), o?.removeNode(n));
    };
  }
  subscribeToParentMenu() {
    const t = this.state.parent;
    if (t.type !== "menu") return;
    let n = t.store.select("rootId"),
      o = t.store.select("popupTree"),
      s = t.store.select("keyboardEventRelay");
    return t.store.subscribe(() => {
      const r = t.store.select("rootId"),
        i = t.store.select("popupTree"),
        l = t.store.select("keyboardEventRelay");
      (n === r && o === i && s === l) ||
        ((n = r), (o = i), (s = l), this.notifyAll());
    });
  }
  isOpenChangeIgnored(t, n) {
    const o = this.context.getCommittedOpenState;
    if (!o) return true;
    const s = n.event;
    if (
      !t &&
      n.reason !== at &&
      s?.type === "click" &&
      s.pointerType === "touch" &&
      !this.context.allowTouchToClose
    )
      return true;
    const r = o();
    return (
      r.open === t &&
      n.trigger === r.activeTriggerElement &&
      r.openChangeReason === n.reason
    );
  }
  getCloseTrigger() {
    return this.context.getCommittedOpenState().activeTriggerElement;
  }
  isCommittedSynchronously() {
    return false;
  }
  prepareOpenChange(t, n) {
    const o = n.reason,
      s = n.event;
    (t && o === Ye
      ? ((this.context.allowTouchToClose = false),
        this.context.allowTouchToCloseTimeout.start(300, () => {
          this.context.allowTouchToClose = true;
        }))
      : ((this.context.allowTouchToClose = true),
        this.context.allowTouchToCloseTimeout.clear()),
      (this.context.lastOpenChangeEvent = n.event));
    let r;
    return (
      this.state.parent.type === "menubar" &&
      (o === Ye || o === gt || o === ce || o === on || o === xe)
        ? (r = "group")
        : (r = sn(t, o, s)),
      { keyboardOpen: t && rn(o, s), instantType: r }
    );
  }
  prepareOpenPropChange() {
    return { instantType: void 0 };
  }
  prepareUnmount() {
    return { allowMouseEnter: false };
  }
  setActiveIndex(t, n, o) {
    if (this.state.activeIndex !== t) {
      const r =
        (t === null ? void 0 : this.context.itemDomElements.current[t]) ===
        this.context.reportedItem;
      ((this.context.highlightReason = r ? "none" : n),
        (this.context.highlightEvent = r ? void 0 : o));
    }
    this.set("activeIndex", t);
  }
  highlightItem(t, n, o) {
    const s = this.context.itemDomElements.current.indexOf(t);
    s > -1 && this.setActiveIndex(s, n, o);
  }
}
function Po() {
  return {
    ...un(),
    positionerRef: p.createRef(),
    typingRef: { current: false },
    itemDomElements: { current: [] },
    itemLabels: { current: [] },
    highlightReason: "none",
    highlightEvent: void 0,
    reportedItem: void 0,
    allowMouseUpTriggerRef: { current: false },
    virtualFocusRef: void 0,
    triggerFocusTargetRef: p.createRef(),
    beforeTriggerFocusGuardRef: p.createRef(),
    beforeContentFocusGuardRef: p.createRef(),
    lastOpenChangeEvent: void 0,
    allowTouchToClose: true,
    allowTouchToCloseTimeout: new je(),
    getCommittedOpenState: void 0,
  };
}
function To(e, t) {
  return {
    ...ln(e),
    disabled: false,
    modal: true,
    openMethod: null,
    keyboardOpen: false,
    allowMouseEnter: false,
    highlightItemOnHover: true,
    parent: { type: void 0 },
    rootId: void 0,
    activeIndex: null,
    listElement: null,
    filterTriggerProps: de,
    inputProps: de,
    inputFocused: false,
    highlightedItem: void 0,
    hoverEnabled: true,
    instantType: void 0,
    openChangeReason: null,
    ownTree: new an(),
    triggerTree: void 0,
    triggerParentNodeId: void 0,
    itemProps: de,
    keyboardEventRelay: void 0,
    closeDelay: 0,
    adaptiveOrigin: void 0,
    ...t,
  };
}
const ot = p.createContext(null);
const Co = dn(function (t) {
  const {
      children: n,
      open: o,
      onItemHighlighted: s,
      defaultOpen: r = false,
      disabled: i = false,
      modal: l,
      loopFocus: a = true,
      orientation: g = "vertical",
      closeParentOnEsc: u = false,
      handle: m,
      highlightItemOnHover: E = true,
      isSubmenu: C = false,
      virtualFocus: h = false,
      virtualFocusRef: N,
      allowEscape: k = true,
      resetOnPointerLeave: f = true,
    } = t,
    v = We(true),
    y = fe(true),
    O = p.useContext(yt),
    M = y?.store,
    b = y?.virtualFocus ?? false,
    I = p.useMemo(
      () =>
        C && M
          ? { type: "menu", store: M }
          : O
            ? O.parent
            : v && !M
              ? { type: "context-menu", context: v }
              : { type: void 0 },
      [v, M, O, C],
    ),
    S = Fe(),
    P = Fe(),
    [z, L] = p.useState(void 0),
    B = (z ?? P) || void 0,
    T = I.type === "menu" ? I.store : void 0,
    R = (o ?? r) && T?.state.transitionStatus === "starting",
    U = Qe(() => (R ? T?.state.instantType : void 0)).current,
    {
      store: d,
      open: D,
      payload: F,
      transitionStatus: A,
    } = pn(
      t,
      (w, H) => {
        const ge = new Eo(
          {
            ...w,
            parent: I,
            disabled: i,
            highlightItemOnHover: E,
            modal: I.type === void 0 ? l : void 0,
            rootId: S,
            instantType: U,
          },
          H,
        );
        return ((ge.context.virtualFocusRef = N), ge);
      },
      B,
      { animateInitialOpen: R, ownsTreeNode: true },
    ),
    Y = d.useState("popupTree"),
    le = d.useState("activeTriggerElement"),
    Q = d.useState("positionerElement"),
    V = d.useState("hoverEnabled"),
    K = d.useState("disabled"),
    j = d.useState("parent"),
    G = d.useState("activeIndex"),
    ne = d.useState("keyboardOpen"),
    $ = p.useRef(j.type !== "context-menu"),
    oe = Pe(),
    { openMethod: se, triggerProps: ee } = fn(D);
  d.useSyncedValues({
    disabled: i,
    highlightItemOnHover: E,
    modal: j.type === void 0 ? l : void 0,
    openMethod: se,
    rootId: S,
  });
  const J = d.useState("popupNodeId");
  te(() => {
    if (J) return d.registerTreeNode(J);
  }, [d, J]);
  const _ = dt(d.context.popupRef);
  (p.useEffect(() => {
    if (U === void 0) return;
    const w = () => {
      d.state.instantType === U && d.set("instantType", void 0);
    };
    if (!D) {
      w();
      return;
    }
    if (A !== void 0) return;
    if (d.context.popupRef.current == null) {
      w();
      return;
    }
    const H = new AbortController();
    return (
      _(w, H.signal),
      () => {
        H.abort();
      }
    );
  }, [U, D, A, _, d]),
    te(() => {
      v && !y && d.set("parent", { type: "context-menu", context: v });
    }, [v, y, d]),
    p.useEffect(() => {
      if (
        (D || (d.context.lastOpenChangeEvent = void 0),
        j.type === "context-menu")
      ) {
        if (!D) {
          (oe.clear(), ($.current = false));
          return;
        }
        oe.start(500, () => {
          $.current = true;
        });
      }
    }, [oe, D, j.type, d]),
    p.useEffect(() => d.context.allowTouchToCloseTimeout.disposeEffect(), [d]),
    te(() => {
      !D && !V && d.set("hoverEnabled", true);
    }, [D, V, d]),
    te(() => d.subscribeToParentMenu(), [d]));
  const re = d.useState("lastOpenChangeReason"),
    ie = Ee(() => ({
      open: D,
      activeTriggerElement: le,
      openChangeReason: re,
    }));
  te(
    () => (
      (d.context.getCommittedOpenState = ie),
      () => {
        d.context.getCommittedOpenState = void 0;
      }
    ),
    [d, ie],
  );
  const q = j.type === "context-menu" ? j.context : void 0;
  (p.useImperativeHandle(q?.positionerRef, () => Q, [Q]),
    p.useImperativeHandle(q?.actionsRef, () => ({ setOpen: d.setOpen }), [d]));
  const W = gn(d, {
      enabled: !K,
      bubbles: { escapeKey: u && j.type === "menu" },
      outsidePress() {
        return j.type !== "context-menu" ||
          d.context.lastOpenChangeEvent?.type === "contextmenu"
          ? true
          : $.current;
      },
    }),
    ve = mn(),
    Te = j.type === "menubar" || (!h && j.type === "menu"),
    X = hn(d, {
      enabled: !K,
      listRef: d.context.itemDomElements,
      activeIndex: G,
      virtual: h,
      nested: Te,
      parentOrientation: j.type === "menubar" ? j.context.orientation : void 0,
      loopFocus: a,
      focusItemOnOpen: h ? ne : void 0,
      allowEscape: h && a && k,
      orientation: g,
      triggerOrientation: h ? "vertical" : g,
      rtl: ve === "rtl",
      disabledIndices: ft,
      onNavigate(w, H) {
        d.setActiveIndex(w, vn(H), H?.nativeEvent);
      },
      openOnArrowKeyDown: j.type !== "context-menu" && !(h && C),
      closeOnTab: j.type === "context-menu",
      nestedReturnFocusRef: T?.context.virtualFocusRef,
      focusItemOnHover: E,
      resetOnPointerLeave: f,
    }),
    Tt = p.useCallback(
      (w) => {
        d.context.typingRef.current = w;
      },
      [d],
    ),
    Ce = bn(d, {
      enabled: !K && !h,
      listRef: d.context.itemLabels,
      elementsRef: d.context.itemDomElements,
      activeIndex: G,
      resetMs: yn,
      onMatch: (w, H) => {
        D && w !== G && d.setActiveIndex(w, xn, H.nativeEvent);
      },
      onTyping: Tt,
    }),
    Ct = Ee(s),
    Ke = p.useRef(-1),
    Oe = Ee(() => {
      const w = d.state.activeIndex,
        H =
          w === null
            ? void 0
            : (d.context.itemDomElements.current[w] ?? void 0);
      if (H?.isConnected === false) return;
      const ge = H === void 0 ? -1 : w;
      if (Ke.current === ge && d.context.reportedItem === H) return;
      ((Ke.current = ge),
        (d.context.reportedItem = H),
        h && d.set("highlightedItem", H));
      const { highlightReason: St, highlightEvent: wt } = d.context;
      ((d.context.highlightReason = En),
        (d.context.highlightEvent = void 0),
        s &&
          Ct(
            H,
            Pn(St, wt, {
              label:
                H === void 0
                  ? void 0
                  : (d.context.itemLabels.current[ge] ?? void 0),
            }),
          ));
    });
  te(() => {
    Oe();
  }, [G, Oe]);
  const ze = p.useMemo(() => {
    if (!h) return X.reference;
    if (!X.trigger) return de;
    const { onFocus: w, ...H } = X.trigger;
    return H;
  }, [h, X.reference, X.trigger]);
  d.useSyncedValue("inputProps", h ? (X.reference ?? de) : de);
  const Ot = p.useMemo(() => {
      const w = ke(
        Ce.reference,
        ze,
        W.reference,
        {
          onMouseMove() {
            d.set("allowMouseEnter", true);
          },
        },
        ee,
      );
      return ((w["aria-haspopup"] = "menu"), (w["aria-expanded"] = D), w);
    }, [d, Ce.reference, ze, W.reference, ee, D]),
    Ge = p.useMemo(() => {
      const w = ke(X.trigger, W.trigger, ee);
      return ((w["aria-haspopup"] = "menu"), (w["aria-expanded"] = false), w);
    }, [X.trigger, W.trigger, ee]);
  Qe(() => (d.update({ inactiveTriggerProps: Ge }), null));
  const It = p.useMemo(
      () =>
        ke(
          Tn,
          {
            onMouseMove() {
              (d.set("allowMouseEnter", true),
                j.type === "menu" && d.set("hoverEnabled", false));
            },
            onClick() {
              d.select("hoverEnabled") && d.set("hoverEnabled", false);
            },
            onKeyDown(w) {
              const H = d.select("keyboardEventRelay");
              H && !w.isPropagationStopped() && H(w);
            },
          },
          Ce.floating,
          X.floating,
          W.floating,
        ),
      [j.type, d, Ce.floating, X.floating, W.floating],
    ),
    Rt = X.item ?? de;
  Cn(d, {
    activeTriggerProps: Ot,
    inactiveTriggerProps: Ge,
    popupProps: It,
    itemProps: Rt,
  });
  const Mt = p.useMemo(
    () => ({
      store: d,
      parent: I,
      orientation: g,
      loopFocus: a,
      allowEscape: k,
      generatedPopupId: P,
      setRenderedPopupId: L,
      virtualFocus: h,
      parentVirtualFocus: b,
      syncHighlightedItem: Oe,
    }),
    [d, I, g, a, k, P, h, b, Oe],
  );
  let Be = c.jsx(_e.Provider, {
    value: Mt,
    children: c.jsx(mt.Provider, {
      value: i,
      children: On({ store: d, handle: m, children: n, payload: F }),
    }),
  });
  return (
    (j.type === void 0 || j.type === "context-menu") &&
      (Be = c.jsx(In.Provider, { value: Y, children: Be })),
    Be
  );
});
function Oo(e) {
  const t = p.useContext(ot);
  if (t === null) return c.jsx(Co, { ...e });
  const n = t.Root;
  return c.jsx(ot.Provider, {
    value: null,
    children: c.jsx(n, { ...t.options, ...e }),
  });
}
const st = 0.1;
const Io = st * st;
const me = 0.5;
function Se(e, t, n, o, s, r) {
  return o >= t != r >= t && e <= ((s - n) * (t - o)) / (r - o) + n;
}
function rt(e, t, n, o, s, r, i, l, a, g) {
  return (
    ((Se(e, t, n, o, s, r) !== Se(e, t, s, r, i, l)) !==
      Se(e, t, i, l, a, g)) !==
    Se(e, t, a, g, n, o)
  );
}
function Ro(e, t, n) {
  return e >= n.x && e <= n.x + n.width && t >= n.y && t <= n.y + n.height;
}
function we(e, t, n, o, s, r) {
  const i = Math.min(n, s),
    l = Math.max(n, s),
    a = Math.min(o, r),
    g = Math.max(o, r);
  return e >= i && e <= l && t >= a && t <= g;
}
function Mo(e = {}) {
  const { blockPointerEvents: t = false } = e,
    n = new je(),
    o = ({
      x: s,
      y: r,
      placement: i,
      elements: l,
      onClose: a,
      nodeId: g,
      tree: u,
    }) => {
      const m = i?.split("-")[0];
      let E = false,
        C = null,
        h = null,
        N = typeof performance < "u" ? performance.now() : 0;
      function k(f, v) {
        const y = performance.now(),
          O = y - N;
        if (C === null || h === null || O === 0)
          return ((C = f), (h = v), (N = y), false);
        const M = f - C,
          b = v - h,
          I = M * M + b * b,
          S = O * O * Io;
        return ((C = f), (h = v), (N = y), I < S);
      }
      return function (v) {
        n.clear();
        const y = l.domReference,
          O = l.floating;
        if (!y || !O || m == null || s == null || r == null) return;
        const { clientX: M, clientY: b } = v,
          I = Le(v),
          S = v.type === "mouseleave",
          P = Z(O, I),
          z = Z(y, I);
        if (P && ((E = true), !S)) return;
        if (z && ((E = false), !S)) {
          E = true;
          return;
        }
        if (S && ue(v.relatedTarget) && Z(O, v.relatedTarget)) return;
        function L() {
          return !!u?.descendants(g).length;
        }
        function B() {
          L() || (n.clear(), a());
        }
        if (L()) return;
        const T = y.getBoundingClientRect(),
          R = O.getBoundingClientRect(),
          U = s > R.right - R.width / 2,
          d = r > R.bottom - R.height / 2,
          D = R.width > T.width,
          F = R.height > T.height,
          A = (D ? T : R).left,
          Y = (D ? T : R).right,
          le = (F ? T : R).top,
          Q = (F ? T : R).bottom;
        if (
          (m === "top" && r >= T.bottom - 1) ||
          (m === "bottom" && r <= T.top + 1) ||
          (m === "left" && s >= T.right - 1) ||
          (m === "right" && s <= T.left + 1)
        ) {
          B();
          return;
        }
        let V = false;
        switch (m) {
          case "top":
            V = we(M, b, A, T.top + 1, Y, R.bottom - 1);
            break;
          case "bottom":
            V = we(M, b, A, R.top + 1, Y, T.bottom - 1);
            break;
          case "left":
            V = we(M, b, R.right - 1, Q, T.left + 1, le);
            break;
          case "right":
            V = we(M, b, T.right - 1, Q, R.left + 1, le);
            break;
        }
        if (V) return;
        if (E && !Ro(M, b, T)) {
          B();
          return;
        }
        if (!S && k(M, b)) {
          B();
          return;
        }
        const K = m === "top" || m === "bottom",
          j = m === "top" || m === "left",
          G = K ? D : F,
          ne = K ? U : d,
          $ = K ? s : r,
          oe = K ? r : s,
          se = G ? me / 2 : me * 4,
          ee = G || ne ? $ + se : $ - se,
          J = !G && ne ? $ + se : $ - se,
          _ = j ? oe + me + 1 : oe - me,
          re = K ? R.top : R.left,
          ie = K ? R.bottom : R.right,
          q = j ? ie - me : re + me,
          W = j ? re : ie,
          ve = ne || G ? q : W,
          Te = ne && !G ? W : q;
        (
          K
            ? rt(M, b, ee, _, J, _, R.left, ve, R.right, Te)
            : rt(M, b, _, ee, _, J, ve, R.top, Te, R.bottom)
        )
          ? E || n.start(40, B)
          : B();
      };
    };
  return ((o.__options = { ...e, blockPointerEvents: t }), o);
}
const So = { current: null };
function wo(e, t = {}) {
  const {
      enabled: n = true,
      delay: o = 0,
      handleClose: s = null,
      mouseOnly: r = false,
      restMs: i = 0,
      move: l = true,
      triggerElementRef: a = So,
      isActiveTrigger: g = true,
      getHandleCloseContext: u,
      shouldOpen: m,
      guardStaleOpen: E = false,
    } = t,
    { events: C } = e.context,
    h = bt(e),
    N = p.useRef(false),
    k = be(s),
    f = be(o),
    v = be(i),
    y = be(n),
    O = be(m),
    M = Ee(() => O.current?.() !== false);
  return (
    g && (h.handleCloseOptions = s?.__options),
    p.useEffect(
      () => () => {
        (h.cancelPendingOpen(), h.stopSafePolygon());
      },
      [h],
    ),
    p.useEffect(() => {
      if (!n) return;
      function b(I) {
        I.open
          ? (N.current = false)
          : ((N.current = I.reason === ce), h.cancel());
      }
      return (
        C.on("openChange", b),
        () => {
          C.off("openChange", b);
        }
      );
    }, [n, C, h]),
    p.useEffect(() => {
      if (!n) return;
      const b = a.current ?? (g ? e.select("anchorElement") : null);
      if (!ue(b)) return;
      const I = {
        delay: f,
        restMs: v,
        handleClose: k,
        enabled: y,
        isHoverCloseActive: N,
        triggerElementRef: a,
        mouseOnly: r,
        shouldOpen: M,
        getHandleCloseContext: u,
      };
      function S(L) {
        h.onTriggerMouseEnter(L, I);
      }
      function P(L) {
        h.onTriggerMouseLeave(L, I);
      }
      function z(L) {
        Z(b, L.relatedTarget) || h.cancelPendingOpen();
      }
      return ct(
        l && pe(b, "mousemove", S, { once: true }),
        pe(b, "mouseenter", S),
        pe(b, "mouseleave", P),
        E && pe(b, "mouseout", z),
      );
    }, [f, e, n, k, h, g, r, l, v, a, y, u, M, E]),
    p.useMemo(() => {
      if (!n) return;
      function b(I) {
        h.pointerType = I.pointerType;
      }
      return {
        onPointerDown: b,
        onPointerEnter: b,
        onMouseMove(I) {
          h.onTriggerMouseMove(I, { restMs: v, mouseOnly: r, shouldOpen: M });
        },
      };
    }, [n, h, r, v, M])
  );
}
function Et(e) {
  if (Rn(e) && e.hasAttribute("data-rootownerid"))
    return e.getAttribute("data-rootownerid");
  if (!Mn(e)) return Et(Sn(e));
}
function ko(e, t) {
  function n(r, i, l) {
    const a = r.currentTarget;
    (ut.flushSync(() => {
      e.setOpen(false, ae(gt, r.nativeEvent, a));
    }),
      kn(a.isConnected ? a : t.current, i, l)?.focus());
  }
  function o(r) {
    n(r, -1, e.select("positionerElement"));
  }
  function s(r) {
    const i = e.select("positionerElement");
    i && wn(r, i)
      ? e.context.beforeContentFocusGuardRef.current?.focus()
      : n(r, 1, i);
  }
  return { handlePreFocusGuardFocus: o, handleFocusTargetFocus: s };
}
const No = { type: void 0 };
const Fo = Nn(function (t, n) {
  const {
      render: o,
      className: s,
      style: r,
      disabled: i = false,
      nativeButton: l = true,
      id: a,
      openOnHover: g,
      delay: u = 100,
      closeDelay: m = 0,
      handle: E,
      payload: C,
      ...h
    } = t,
    N = fe(true),
    f = Fn(E) ?? N?.store;
  if (!f) throw new Error(De(85));
  const v = Fe(a),
    y = f.useState("isTriggerActive", v),
    O = f.useState("isOpenedByTrigger", v),
    M = f.useState("triggerControlsId", v),
    b = p.useRef(null),
    I = p.useContext(yt),
    S = I?.parent ?? No,
    P = S.type === "menubar",
    z = jn(true),
    L = Ln(),
    B = Dn(),
    { registerTrigger: T, isMountedByThisTrigger: R } = An(v, b, f, {
      payload: C,
      closeDelay: m,
      parent: S,
      triggerTree: L,
      triggerParentNodeId: B,
      keyboardEventRelay: P ? z?.relayKeyboardEvent : void 0,
    }),
    U = f.useState("disabled"),
    d = p.useContext(mt),
    D = N?.store === f ? d : U,
    F = i || D || (P && S.context.disabled),
    { getButtonProps: A, buttonRef: Y } = lt({ disabled: F, native: l });
  p.useEffect(() => {
    !O &&
      S.type === void 0 &&
      (f.context.allowMouseUpTriggerRef.current = false);
  }, [f, O, S.type]);
  const le = Pe(),
    Q = Ee((q) => {
      if (!b.current) return;
      (le.clear(), (f.context.allowMouseUpTriggerRef.current = false));
      const W = Le(q);
      Z(b.current, W) ||
        Z(f.select("positionerElement"), W) ||
        W === b.current ||
        (W != null && Et(W) === f.select("rootId")) ||
        Hn(q, b.current) ||
        He(f.select("popupTree")).emit("treeClose", {
          domEvent: q,
          reason: Bn,
        });
    });
  p.useEffect(() => {
    const q = ye(b.current);
    if (O && f.select("lastOpenChangeReason") === ce)
      return (
        q.addEventListener("mouseup", Q, { once: true }),
        () => {
          q.removeEventListener("mouseup", Q);
        }
      );
  }, [O, Q, f]);
  const V = P && S.context.hasSubmenuOpen,
    j = wo(f, {
      enabled: (g ?? V) && !F && (!P || (V && !R)),
      handleClose: Mo({ blockPointerEvents: !P }),
      mouseOnly: true,
      move: false,
      restMs: S.type === void 0 ? u : void 0,
      delay: { close: m },
      triggerElementRef: b,
      isActiveTrigger: y,
    }),
    G = jo(O, f.select("lastOpenChangeReason")),
    ne = Un(f, {
      enabled: !F,
      event: O && P ? "click" : "mousedown",
      toggle: true,
      ignoreMouse: false,
      stickIfOpen: S.type === void 0 ? G : false,
    }),
    $ = f.useState("triggerProps", R),
    oe = f.useState("filterTriggerProps"),
    { handlePreFocusGuardFocus: se, handleFocusTargetFocus: ee } = ko(f, b),
    J = { disabled: F, open: O },
    _ = [n, Y, T, b],
    re = (q) => [
      ne.reference,
      j ?? de,
      $,
      {
        "aria-haspopup": "menu",
        "aria-controls": M,
        id: v,
        onMouseDown: (W) => {
          if (f.select("open")) return;
          (le.start(200, () => {
            f.context.allowMouseUpTriggerRef.current = true;
          }),
            ye(W.currentTarget).addEventListener("mouseup", Q, { once: true }));
        },
      },
      oe,
      q,
      h,
      A,
    ],
    ie = Ae("button", t, {
      enabled: !P,
      stateAttributesMapping: _n,
      state: J,
      ref: _,
      props: P ? void 0 : re(),
    });
  return I
    ? c.jsx(I.Trigger, {
        store: f,
        focusEnabled: !F && V,
        render: o,
        className: s,
        style: r,
        state: J,
        refs: _,
        getProps: re,
      })
    : c.jsxs(p.Fragment, {
        children: [
          O &&
            c.jsx($e, {
              ref: f.context.beforeTriggerFocusGuardRef,
              onFocus: se,
            }),
          ie,
          O && c.jsx($e, { ref: f.context.triggerFocusTargetRef, onFocus: ee }),
        ],
      });
});
function jo(e, t) {
  const n = Pe(),
    [o, s] = p.useState(false);
  return (
    te(() => {
      e && t === ce
        ? (s(true),
          n.start(Wn, () => {
            s(false);
          }))
        : e || (n.clear(), s(false));
    }, [e, t, n]),
    o
  );
}
const Lo = p.forwardRef(function (t, n) {
  const {
    className: o,
    render: s,
    orientation: r = "horizontal",
    style: i,
    ...l
  } = t;
  return Ae("div", t, {
    state: { orientation: r },
    ref: n,
    props: [{ role: "separator", "aria-orientation": r }, l],
  });
});
function Yo({ trigger: e, items: t, align: n = "end" }) {
  return c.jsxs(Oo, {
    children: [
      c.jsx(Fo, { render: e }),
      c.jsx(ho, {
        children: c.jsx(xo, {
          align: n,
          sideOffset: 6,
          className: "z-50",
          children: c.jsx(go, {
            className:
              "min-w-48 origin-[var(--transform-origin)] rounded-fu-md border border-fu-line bg-fu-surface p-1 shadow-fu-overlay outline-none transition-[opacity,transform] duration-150 data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0",
            children: t.map((o, s) =>
              o === "separator"
                ? c.jsx(Lo, { className: "mx-1 my-1 h-px bg-fu-line" }, s)
                : c.jsxs(
                    oo,
                    {
                      disabled: o.disabled,
                      onClick: o.onSelect,
                      className: he(
                        "flex cursor-pointer select-none items-center gap-2 rounded-fu-xs px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-fu-hover data-[disabled]:opacity-50 data-[disabled]:pointer-events-none",
                        o.danger
                          ? "text-fu-negative-text"
                          : "text-fu-body data-[highlighted]:text-fu-ink",
                      ),
                      children: [
                        o.icon &&
                          c.jsx(Ne, {
                            name: o.icon,
                            size: 16,
                            className: o.danger ? "" : "text-fu-muted",
                          }),
                        c.jsx("span", {
                          className: "flex-1",
                          children: o.label,
                        }),
                        o.shortcut &&
                          c.jsx("kbd", {
                            className: "font-fu-mono text-[11px] text-fu-faint",
                            children: o.shortcut,
                          }),
                      ],
                    },
                    o.label,
                  ),
            ),
          }),
        }),
      }),
    ],
  });
}
function Qo({ options: e, defaultValue: t, onChange: n, className: o }) {
  const [s, r] = p.useState(t ?? e[0]),
    i = Math.max(0, e.indexOf(s));
  return c.jsxs("div", {
    role: "radiogroup",
    className: he(
      "relative inline-grid h-8 rounded-fu-sm bg-fu-hover p-0.5",
      o,
    ),
    style: { gridTemplateColumns: `repeat(${e.length}, minmax(0, 1fr))` },
    children: [
      c.jsx("span", {
        "aria-hidden": "true",
        className:
          "absolute inset-y-0.5 left-0.5 rounded-[calc(var(--fu-radius-sm)-2px)] border border-fu-line bg-fu-surface shadow-fu-card transition-transform duration-200 ease-out",
        style: {
          width: `calc((100% - 4px) / ${e.length})`,
          transform: `translateX(${i * 100}%)`,
        },
      }),
      e.map((l) =>
        c.jsx(
          "button",
          {
            role: "radio",
            "aria-checked": l === s,
            onClick: () => {
              (r(l), n?.(l));
            },
            className: he(
              "relative z-10 px-3 text-[13px] font-medium transition-colors",
              l === s ? "text-fu-ink" : "text-fu-muted hover:text-fu-body",
            ),
            children: l,
          },
          l,
        ),
      ),
    ],
  });
}
const Do = [
  {
    group: "Workspace",
    items: [
      { label: "Overview", icon: "home" },
      { label: "Analytics", icon: "chart-capsule" },
      { label: "Invoices", icon: "invoice", badge: 4 },
      { label: "Customers", icon: "user" },
    ],
  },
  {
    group: "Finance",
    items: [
      { label: "Wallet", icon: "wallet" },
      { label: "Cards", icon: "credit-card" },
      { label: "Schedule", icon: "calendar" },
    ],
  },
];
function $o({
  groups: e = Do,
  brand: t,
  ariaLabel: n = "Main",
  current: o,
  onNavigate: s,
}) {
  const [r, i] = p.useState("Overview");
  return c.jsxs("nav", {
    className:
      "flex w-60 flex-col gap-5 rounded-fu-lg border border-fu-line bg-fu-page p-3",
    "aria-label": n,
    children: [
      t &&
        c.jsxs("div", {
          className: "flex items-center gap-2 px-2 pt-1",
          children: [
            c.jsx("span", {
              className:
                "flex size-7 items-center justify-center rounded-fu-sm text-white shadow-fu-button [background:var(--fu-accent-grad)]",
              children: c.jsx(Ne, { name: "layers", size: 15 }),
            }),
            c.jsx("span", {
              className:
                "text-[15px] font-medium tracking-[-0.02em] text-fu-ink",
              children: t,
            }),
          ],
        }),
      e.map((l) =>
        c.jsxs(
          "div",
          {
            className: "flex flex-col gap-0.5",
            children: [
              l.group &&
                c.jsx("p", {
                  className:
                    "px-2.5 pb-1 text-[11px] font-medium uppercase tracking-[0.05em] text-fu-faint",
                  children: l.group,
                }),
              l.items.map((a) => {
                const g = a.label === (o ?? r);
                return c.jsxs(
                  "button",
                  {
                    onClick: () => {
                      (i(a.label), s?.(a.label));
                    },
                    "aria-current": g ? "page" : void 0,
                    className: he(
                      "flex h-9 items-center gap-2.5 rounded-fu-md border px-2.5 text-[13px] font-medium transition-colors",
                      g
                        ? "border-fu-line-strong bg-fu-selected text-fu-ink"
                        : "border-transparent text-fu-muted hover:bg-fu-hover hover:text-fu-body",
                    ),
                    children: [
                      c.jsx(Ne, { name: a.icon, size: 21 }),
                      c.jsx("span", {
                        className: "flex-1 text-left",
                        children: a.label,
                      }),
                      a.badge !== void 0 &&
                        c.jsx("span", {
                          className:
                            "rounded-full bg-fu-surface px-1.5 text-[11px] tabular-nums text-fu-muted ring-1 ring-fu-line",
                          children: a.badge,
                        }),
                    ],
                  },
                  a.label,
                );
              }),
            ],
          },
          l.group,
        ),
      ),
    ],
  });
}
const Jo = [
  "Onboarding",
  "Onboarding complete",
  "Application started",
  "Application in progress",
  "Submitted",
];
const Xo = [
  "Program questions",
  "Coursework",
  "Supporting documents",
  "Review and sign",
];
x.union(
  x.literal("Draft"),
  x.literal("Submitted"),
  x.literal("Needs information"),
  x.literal("In review"),
  x.literal("Reviewed"),
  x.literal("Waitlisted"),
  x.literal("Rejected"),
  x.literal("Accepted"),
  x.literal("Seat confirmed"),
  x.literal("Session attended"),
  x.literal("Offer declined"),
);
function Ve(e) {
  switch (e) {
    case "Needs information":
    case "Reviewed":
      return "In review";
    case "Seat confirmed":
    case "Session attended":
      return "Accepted";
    default:
      return e;
  }
}
function es(e) {
  if (e === "Prospect" || e === "Ready to apply") return e;
  const t = Ve(e);
  return t === "Accepted" ? "Admitted" : t === "Rejected" ? "Not admitted" : t;
}
x.object({
  sourceKey: x.optional(x.string()),
  title: x.string(),
  proof: x.string(),
  maximum: x.number(),
  mode: x.union(x.literal("add"), x.literal("chooseOne"), x.literal("range")),
  policy: x.optional(Vn),
  bands: x.array(
    x.object({
      label: x.string(),
      points: x.number(),
      low: x.optional(x.number()),
      high: x.optional(x.number()),
      excludeLow: x.optional(x.boolean()),
      aliases: x.optional(x.string()),
      evidence: x.optional(x.string()),
    }),
  ),
});
function ts(e) {
  if (!e.length || e.length > 40) return "Include between 1 and 40 criteria.";
  const t = /* @__PURE__ */ new Set();
  for (const n of e) {
    const o = n.title.trim().toLowerCase();
    if (!o || o.length > 110 || t.has(o))
      return "Use a different name for every criterion.";
    if ((t.add(o), !n.proof.trim() || n.proof.length > 600))
      return "Describe the evidence needed for every criterion.";
    if (!Number.isFinite(n.maximum) || n.maximum <= 0 || n.maximum > 1e3)
      return "Each maximum must be above 0 and at most 1,000.";
    if (!n.bands.length || n.bands.length > 40)
      return "Add between 1 and 40 scoring options per criterion.";
    const s = zn(n.policy);
    if (s) return n.title + " \xB7 " + s;
    if (
      (n.policy?.kind === "gpa" || n.policy?.kind === "exam") &&
      n.mode !== "range"
    )
      return "Use numeric ranges for GPAs and exams.";
    if (n.policy?.kind === "zip" && n.bands.length !== 1)
      return "Use a single option for a ZIP match.";
    const r = /* @__PURE__ */ new Set();
    for (const i of n.bands) {
      const l = i.label.trim().toLowerCase();
      if (!l || l.length > 180 || r.has(l))
        return "Name each scoring option once per criterion.";
      if (
        (r.add(l),
        (i.evidence?.length ?? 0) > 500 || (i.aliases?.length ?? 0) > 800)
      )
        return "Shorten the option evidence or equivalents.";
      if (
        n.mode === "range" &&
        (n.policy || i.low !== void 0 || i.high !== void 0)
      ) {
        const a =
          n.policy?.kind === "gpa" ? 4 : n.policy?.kind === "exam" ? 100 : 1e7;
        if (
          i.low === void 0 ||
          !Number.isFinite(i.low) ||
          i.low < 0 ||
          i.low > a ||
          (i.high !== void 0 &&
            (!Number.isFinite(i.high) ||
              i.high < i.low ||
              i.high > a ||
              (i.excludeLow && i.high === i.low)))
        )
          return "Check the numeric bounds for " + n.title + ".";
      }
      if (!Number.isFinite(i.points) || i.points < 0 || i.points > n.maximum)
        return "Option points must be between zero and the criterion maximum.";
    }
  }
  return "";
}
function ns(e) {
  return e.flatMap(({ key: t, title: n, value: o }) =>
    o.kind !== "factor" ||
    !o.bands ||
    o.max === void 0 ||
    !o.proof ||
    !(
      o.calculation === "add" ||
      o.calculation === "range" ||
      o.calculation === "chooseOne"
    )
      ? []
      : [
          {
            ...(t ? { sourceKey: t } : {}),
            title: n,
            proof: o.proof,
            maximum: o.max,
            mode: o.calculation,
            policy: Kn(Gn[t ?? ""] ?? "document", t === "points-science"),
            bands: o.bands.map(
              ({ label: s, points: r, low: i, high: l, excludeLow: a }) => ({
                label: s,
                points: r,
                ...(i != null ? { low: i } : {}),
                ...(l != null ? { high: l } : {}),
                ...(a ? { excludeLow: a } : {}),
              }),
            ),
          },
        ],
  );
}
function Ao(e) {
  return c.jsx("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true",
    ...e,
    children: c.jsxs("g", {
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.57",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        c.jsx("path", { d: "M12 6l0 -3" }),
        c.jsx("path", { d: "M16.25 7.75l2.15 -2.15" }),
        c.jsx("path", { d: "M18 12l3 0" }),
        c.jsx("path", { d: "M16.25 16.25l2.15 2.15" }),
        c.jsx("path", { d: "M12 18l0 3" }),
        c.jsx("path", { d: "M7.75 16.25l-2.15 2.15" }),
        c.jsx("path", { d: "M6 12l-3 0" }),
        c.jsx("path", { d: "M7.75 7.75l-2.15 -2.15" }),
      ],
    }),
  });
}
function os(e) {
  return c.jsx("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": "true",
    ...e,
    children: c.jsxs("g", {
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.51",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        c.jsx("path", { d: "M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" }),
        c.jsx("path", { d: "M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" }),
        c.jsx("path", { d: "M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" }),
      ],
    }),
  });
}
const Ho =
  "M10 5 C10 7.76142 7.76142 10 5 10 C2.23858 10 0 7.76142 0 5 C0 2.23858 2.23858 0 5 0 C7.76142 0 10 2.23858 10 5 Z";
const Bo =
  "M0 1 C0 0.447715 0.447715 0 1 0 L25 0 C25.5523 0 26 0.447715 26 1 L26 1 C26 1.55228 25.5523 2 25 2 L1 2 C0.447716 2 0 1.55228 0 1 L0 1 Z";
const Uo =
  "M10 5 L7.5 5 C7.5 6.38071 6.38071 7.5 5 7.5 L5 10 L5 12.5 C9.14214 12.5 12.5 9.14214 12.5 5 L10 5 Z M5 10 L5 7.5 C3.61929 7.5 2.5 6.38071 2.5 5 L0 5 L-2.5 5 C-2.5 9.14214 0.857864 12.5 5 12.5 L5 10 Z M0 5 L2.5 5 C2.5 3.61929 3.61929 2.5 5 2.5 L5 0 L5 -2.5 C0.857864 -2.5 -2.5 0.857864 -2.5 5 L0 5 Z M5 0 L5 2.5 C6.38071 2.5 7.5 3.61929 7.5 5 L10 5 L12.5 5 C12.5 0.857864 9.14214 -2.5 5 -2.5 L5 0 Z";
function ss({ value: e, label: t }) {
  return c.jsxs("div", {
    className: "flex flex-col items-start shrink-0 gap-1.5",
    children: [
      c.jsx("svg", {
        "aria-hidden": "true",
        className: "shrink-0 w-[142px] h-[10px]",
        viewBox: "0 0 142 10",
        fill: "none",
        overflow: "visible",
        children: [1, 2, 3, 4, 5].map((n) =>
          c.jsxs(
            "g",
            {
              transform: "translate(" + (n - 1) * 33 + " 0)",
              children: [
                c.jsx("path", {
                  d: Ho,
                  fill:
                    n < e || e === 5
                      ? "var(--fu-emerald-500-2)"
                      : n === e
                        ? "var(--fu-surface)"
                        : "var(--fu-neutral-200-2)",
                }),
                n === e &&
                  e < 5 &&
                  c.jsx("path", {
                    d: Uo,
                    fill: n <= 2 ? "var(--fu-yellow-300)" : "var(--fu-accent)",
                  }),
                n < 5 &&
                  c.jsx("path", {
                    d: Bo,
                    transform: "translate(14 4) scale(.577 1)",
                    fill:
                      n < e
                        ? "var(--fu-emerald-500-2)"
                        : "var(--fu-neutral-200-2)",
                    fillOpacity: n < e ? 0.5 : 1,
                  }),
              ],
            },
            n,
          ),
        ),
      }),
      c.jsxs("span", {
        className: "text-xs leading-4 text-fu-muted",
        children: [e, "/5 \xB7 ", t],
      }),
    ],
  });
}
function rs({ tone: e, children: t }) {
  return c.jsxs("span", {
    className:
      "rq-status inline-flex items-center shrink-0 gap-1 pl-2 pr-3 h-[26px] rounded-full",
    "data-tone": e,
    children: [
      c.jsx(Ao, { className: "shrink-0 size-[14px]" }),
      c.jsx("span", {
        className: "text-xs font-medium leading-4 whitespace-nowrap",
        children: t,
      }),
    ],
  });
}
function is({ label: e, sub: t, href: n }) {
  return c.jsxs("a", {
    className: "rq-identity flex items-center gap-2.5",
    href: n,
    children: [
      c.jsx("span", {
        className:
          "flex justify-center items-center shrink-0 p-px w-8 h-8 rounded-[8px] bg-fu-surface ring-1 ring-inset ring-fu-neutral-200-2",
        "aria-hidden": "true",
        children: e
          .split(" ")
          .map((o) => o[0])
          .slice(0, 2)
          .join("")
          .toUpperCase(),
      }),
      c.jsxs("span", {
        className: "flex flex-col items-start gap-0.5",
        children: [
          c.jsx("span", {
            className: "text-[13px] font-medium leading-[17px] text-fu-ink",
            children: e,
          }),
          c.jsx("span", {
            className: "text-xs font-normal leading-4 text-fu-muted",
            children: t,
          }),
        ],
      }),
    ],
  });
}
function as({ children: e, className: t, ...n }) {
  return c.jsx("table", {
    "data-system": "spendix",
    "data-slot": "request-table",
    className: he("w-full border-collapse", t),
    ...n,
    children: e,
  });
}
x.object({
  name: x.string(),
  opens: x.string(),
  closes: x.string(),
  seats: x.number(),
  confirmBy: x.string(),
  session: x.boolean(),
  sessionDate: x.string(),
  location: x.string(),
});
const Pt = (e) => e.trim().replace(/\s+/g, " ").toLowerCase();
function ls(e) {
  return !Pt(e.name) || e.name.length > 80
    ? "Enter a cohort name of up to 80 characters."
    : !Re(e.opens) || !Re(e.closes) || e.closes < e.opens
      ? "Enter valid dates with closing on or after opening."
      : !Number.isSafeInteger(e.seats) || e.seats < 1 || e.seats > 1e5
        ? "Enter a whole number of seats between 1 and 100,000."
        : e.confirmBy && (!Re(e.confirmBy) || e.confirmBy <= e.closes)
          ? "The seat confirmation deadline must follow the application window."
          : e.session &&
              (!Re(e.sessionDate) ||
                e.sessionDate <= (e.confirmBy || e.closes) ||
                !e.location.trim() ||
                e.location.length > 250)
            ? "Enter a session location and a date after applications and confirmations close."
            : !e.session && (e.sessionDate || e.location)
              ? "Clear the session details."
              : "";
}
function us(e) {
  if (!e.criteria.length || !e.requirements.length)
    throw Error(
      "Save program requirements and scoring rules before creating a cohort.",
    );
  if (JSON.stringify(e).length > 12e4)
    throw Error(
      "The program configuration is too large. Shorten the evidence lists.",
    );
  return structuredClone(e);
}
function cs(e, t) {
  const n = /* @__PURE__ */ new Map();
  for (const o of [...t, ...e]) {
    const s = Pt(o.title);
    n.has(s) || n.set(s, o);
  }
  return Array.from(n.values()).slice(0, 80);
}
const _o = {
  Draft: ["Submitted"],
  Submitted: ["In review"],
  "In review": ["Accepted", "Waitlisted", "Rejected"],
  Waitlisted: ["Accepted", "Rejected"],
  Rejected: [],
  Accepted: ["Offer declined"],
  "Offer declined": [],
};
const ds = (e) =>
  e !== "Ready to apply" && e !== "Prospect" && Ve(e) === "Accepted";
function Wo(e, t) {
  return _o[Ve(e)].filter((n) => n !== "Accepted" || !!t);
}
function ps(e, t, n, o) {
  return Wo(e, n).some((s) => s === t)
    ? t === "Accepted" && n && o >= n.seats
      ? "All seats are held. Use the waitlist or increase capacity."
      : ""
    : "Invalid status transition for this cohort.";
}
export {
  Yo as D,
  as as R,
  Zo as S,
  $o as a,
  Qo as b,
  rs as c,
  ps as d,
  is as e,
  Jo as f,
  ns as g,
  ss as h,
  os as i,
  ls as j,
  Pt as k,
  cs as l,
  ts as m,
  bt as n,
  Mo as o,
  bo as p,
  ao as q,
  Ve as r,
  es as s,
  Wo as t,
  wo as u,
  Xo as v,
  us as w,
  ds as x,
  ko as y,
  vo as z,
};
