import { r as a, j as c } from "./BrandMark.js";
import {
  l as F,
  B as W,
  v as b,
  ab as M,
  bm as ee,
  aX as te,
  aZ as oe,
  T as ne,
  t as se,
  A as K,
  E as re,
  b_ as ae,
  G as ie,
  H as ue,
  b$ as ce,
  K as pe,
  L as le,
  N as de,
  a3 as ge,
  a4 as fe,
  a5 as Pe,
  a6 as me,
  m as q,
  bj as Te,
  c0 as he,
  aq as ve,
  c as Y,
  bk as Se,
  a8 as Ce,
  c1 as xe,
  bl as U,
  aJ as Re,
  c2 as Ie,
  aQ as Oe,
  aS as ye,
  aT as Ee,
  aU as be,
  aF as Fe,
  b as Me,
  c3 as ke,
  ad as je,
  p as we,
  aH as Be,
  e as He,
  F as Ge,
  a1 as De,
} from "./grading.js";
import {
  u as Ne,
  o as Ae,
  y as _e,
  p as Le,
  z as Ke,
  q as Ue,
} from "./pool.js";
const z = a.createContext(void 0);
function x(e) {
  const o = a.useContext(z);
  if (o === void 0 && !e) throw new Error(F(47));
  return o;
}
const Ve = {
  ...b,
  disabled: (e) => e.disabled,
  instantType: (e) =>
    e.instantType === "trigger-change" && !b.open(e) ? void 0 : e.instantType,
  openMethod: (e) => e.openMethod,
  openChangeReason: (e) => e.openChangeReason,
  isPressOpenedByTrigger: (e, o) =>
    e.openChangeReason === K && b.isOpenedByTrigger(e, o),
  isTouchPressOpen: (e, o) =>
    o && e.openMethod === "touch" && e.openChangeReason === K,
  hasTriggerFocusGuards: (e, o) =>
    b.isOpenedByTrigger(e, o) &&
    !e.focusManagerModal &&
    e.openChangeReason !== M,
  modal: (e) => e.modal,
  titleElementId: (e) => e.titleElementId,
  descriptionElementId: (e) => e.descriptionElementId,
  openOnHover: (e) => e.openOnHover,
  closeDelay: (e) => e.closeDelay,
  adaptiveOrigin: (e) => e.adaptiveOrigin,
};
class qe extends W {
  constructor(o, s) {
    super(Ye(o, s), ze(), Ve);
  }
  prepareOpenChange(o, s) {
    const n = s.reason;
    return (
      n === M &&
        ((this.context.stickIfOpen = !0),
        this.context.stickIfOpenTimeout.start(ee, () => {
          this.context.stickIfOpen = !1;
        })),
      { instantType: n === te ? "focus" : oe(o, n, s.event) }
    );
  }
  prepareOpenPropChange() {
    return { instantType: void 0 };
  }
  prepareUnmount() {
    return ((this.context.stickIfOpen = !0), { openChangeReason: null });
  }
}
function Ye(e, o) {
  const s = {
    ...re(o),
    disabled: !1,
    modal: !1,
    focusManagerModal: !1,
    instantType: void 0,
    openMethod: null,
    openChangeReason: null,
    titleElementId: void 0,
    descriptionElementId: void 0,
    openOnHover: !1,
    closeDelay: 0,
    adaptiveOrigin: void 0,
    ...e,
  };
  return (s.open && e?.mounted === void 0 && (s.mounted = !0), s);
}
function ze() {
  return {
    ...se(),
    triggerFocusTargetRef: a.createRef(),
    beforeTriggerFocusGuardRef: a.createRef(),
    beforeContentFocusGuardRef: a.createRef(),
    stickIfOpenTimeout: new ne(),
    stickIfOpen: !0,
  };
}
const V = ie(function ({ props: o }) {
  const { children: s, modal: n = !1, handle: p } = o,
    {
      store: i,
      open: u,
      mounted: f,
      payload: d,
    } = ue(o, (t, g) => new qe({ ...t, modal: n }, g), { ownsTreeNode: !0 });
  (a.useEffect(() => i.context.stickIfOpenTimeout.disposeEffect(), [i]),
    ce(i, u),
    i.useSyncedValues({ modal: n }),
    a.useEffect(() => {
      u || i.context.stickIfOpenTimeout.clear();
    }, [i, u]));
  const P = u || f || p != null;
  return c.jsx(z.Provider, {
    value: i,
    children: pe({
      store: i,
      handle: p,
      interactions: P && c.jsx(Je, { store: i, modal: n }),
      children: s,
      payload: d,
    }),
  });
});
function st(e) {
  return x(!0)
    ? c.jsx(V, { props: e })
    : c.jsx(ae, { children: c.jsx(V, { props: e }) });
}
function Je({ store: e, modal: o }) {
  const s = le(e, {
      outsidePressEvent: {
        mouse: o === "trap-focus" ? "sloppy" : "intentional",
        touch: "sloppy",
      },
    }),
    n = s.reference,
    p = s.floating;
  return (
    de(e, { activeTriggerProps: n, inactiveTriggerProps: n, popupProps: p }),
    null
  );
}
const Qe = 300,
  rt = ge(function (o, s) {
    const {
        render: n,
        className: p,
        style: i,
        disabled: u = !1,
        nativeButton: f = !0,
        handle: d,
        payload: P,
        openOnHover: t = !1,
        delay: g = Qe,
        closeDelay: T = 0,
        id: S,
        ...h
      } = o,
      m = x(!0),
      r = fe(d) ?? m;
    if (!r) throw new Error(F(74));
    const l = Pe(S),
      k = r.useState("isTriggerActive", l),
      R = r.useState("isOpenedByTrigger", l),
      j = r.useState("triggerPopupId", l),
      v = a.useRef(null),
      { registerTrigger: w, isMountedByThisTrigger: B } = me(l, v, r, {
        payload: P,
        disabled: u,
        openOnHover: t,
        closeDelay: T,
      }),
      I = r.useState("isPressOpenedByTrigger", l),
      H = r.useState("isTouchPressOpen", t),
      O = r.useState("hasTriggerFocusGuards", l),
      G = Ne(r, {
        enabled: !u && t && !H,
        mouseOnly: !0,
        move: !1,
        handleClose: Ae(),
        restMs: g,
        delay: { close: T },
        triggerElementRef: v,
        isActiveTrigger: k,
      }),
      D = q(() => r.context.stickIfOpen),
      N = Te(r, { stickIfOpen: D }),
      y = he(
        () => r.select("open"),
        ($) => {
          r.set("openMethod", $);
        },
      ),
      A = r.useState("triggerProps", B),
      { getButtonProps: _, buttonRef: L } = ve({ disabled: u, native: f }),
      { handlePreFocusGuardFocus: E, handleFocusTargetFocus: X } = _e(r, v),
      Z = Y("button", o, {
        state: { disabled: u, open: R },
        ref: [L, s, w, v],
        props: [
          N.reference,
          G,
          A,
          y,
          {
            [xe]: "",
            id: l,
            "aria-haspopup": "dialog",
            "aria-expanded": R,
            "aria-controls": j,
          },
          h,
          _,
        ],
        stateAttributesMapping: I ? Se : Ce,
      });
    return c.jsxs(a.Fragment, {
      children: [
        O &&
          c.jsx(U, { ref: r.context.beforeTriggerFocusGuardRef, onFocus: E }),
        Z,
        O && c.jsx(U, { ref: r.context.triggerFocusTargetRef, onFocus: X }),
      ],
    });
  }),
  J = a.createContext(void 0);
function Xe() {
  const e = a.useContext(J);
  if (e === void 0) throw new Error(F(45));
  return e;
}
const at = a.forwardRef(function (o, s) {
    const { keepMounted: n = !1, ...p } = o;
    return !x().useState("mounted") && !n
      ? null
      : c.jsx(J.Provider, { value: n, children: c.jsx(Re, { ref: s, ...p }) });
  }),
  Q = a.createContext(void 0);
function Ze() {
  const e = a.useContext(Q);
  if (!e) throw new Error(F(46));
  return e;
}
const it = a.forwardRef(function (o, s) {
    const n = x(),
      p = Xe(),
      i = n.useState("popupNodeId");
    Ie(i);
    const {
        element: u,
        positioning: f,
        open: d,
        mounted: P,
      } = Le(n, o, { forwardedRef: s, keepMounted: p }),
      t = n.useState("openChangeReason"),
      g = n.useState("activeTriggerElement"),
      T = n.useState("modal"),
      S = n.useState("openMethod"),
      h = n.useState("positionerElement"),
      m = n.useState("anchorElement");
    Ke({ store: n, domReference: m, positionerElement: h, open: d });
    const C = T === !0 && t !== M;
    return (
      Oe(d && C, S === "touch", h, g),
      c.jsxs(Q.Provider, {
        value: f,
        children: [
          P && C && c.jsx(ye, { inert: Ee(!d), cutout: g }),
          c.jsx(be, { id: i, children: u }),
        ],
      })
    );
  }),
  $e = a.createContext(void 0);
function We() {
  const [e, o] = a.useState(0);
  return {
    register: q(() => (o((n) => n + 1), () => o((n) => n - 1))),
    hasClosePart: e > 0,
  };
}
const ut = a.forwardRef(function (o, s) {
  const {
      render: n,
      className: p,
      style: i,
      initialFocus: u,
      finalFocus: f,
      id: d,
      ...P
    } = o,
    t = x(),
    g = Ze(),
    T = Fe() != null,
    { register: S, hasClosePart: h } = We(),
    m = t.useState("open"),
    C = t.useState("openMethod"),
    r = t.useState("instantType"),
    l = t.useState("transitionStatus"),
    k = t.useState("popupProps"),
    R = t.useState("titleElementId"),
    j = t.useState("descriptionElementId"),
    v = t.useState("modal"),
    w = t.useState("mounted"),
    B = t.useState("openChangeReason"),
    I = t.useState("activeTriggerElement"),
    H = t.useState("defaultPopupId"),
    O = t.useState("disabled"),
    G = t.useState("openOnHover"),
    D = t.useState("closeDelay");
  (Me({
    open: m,
    ref: t.context.popupRef,
    onComplete() {
      m && t.context.onOpenChangeComplete?.(!0);
    },
  }),
    Ue(t, { enabled: G && !O, closeDelay: D }));
  const N = u === void 0 ? ke(t.context.popupRef) : u,
    y = v !== !1 && h;
  t.useSyncedValue("focusManagerModal", y);
  const A = t.useStateSetter("popupElement"),
    _ = {
      open: m,
      side: g.side,
      align: g.align,
      instant: r,
      transitionStatus: l,
    },
    L = Y("div", o, {
      state: _,
      ref: [s, t.context.popupRef, A],
      props: [
        k,
        {
          id: d ?? H,
          role: "dialog",
          ...je,
          "aria-labelledby": R,
          "aria-describedby": j,
          onKeyDown(E) {
            T && Be.has(E.key) && E.stopPropagation();
          },
        },
        He(l),
        P,
      ],
      stateAttributesMapping: we,
    });
  return c.jsx(Ge, {
    store: t,
    openInteractionType: C,
    modal: y,
    disabled: !w || B === M,
    initialFocus: N,
    returnFocus: f,
    restoreFocus: "popup",
    getInsideElements: () => [t.context.beforeTriggerFocusGuardRef.current],
    previousFocusableElement: De(I) ? I : void 0,
    nextFocusableElement: t.context.triggerFocusTargetRef,
    beforeContentFocusGuardRef: t.context.beforeContentFocusGuardRef,
    children: c.jsx($e.Provider, { value: S, children: L }),
  });
});
export { st as P, rt as a, at as b, it as c, ut as d, x as u };
