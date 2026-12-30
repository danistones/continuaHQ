import {
  j as F,
  r as u,
  d as as,
  e as sc,
  g as ic,
  f as ls,
} from "./BrandMark.js";
import { I as jt, c as Gt } from "./ui.js";
function cc(e, t) {
  for (var n = 0; n < t.length; n++) {
    const r = t[n];
    if (typeof r != "string" && !Array.isArray(r)) {
      for (const o in r)
        if (o !== "default" && !(o in e)) {
          const s = Object.getOwnPropertyDescriptor(r, o);
          s &&
            Object.defineProperty(
              e,
              o,
              s.get ? s : { enumerable: true, get: () => r[o] },
            );
        }
    }
  }
  return Object.freeze(
    Object.defineProperty(e, Symbol.toStringTag, { value: "Module" }),
  );
}
function gp({
  fieldSize: e = "md",
  label: t,
  hint: n,
  error: r,
  leadingIcon: o,
  trailing: s,
  className: i,
  id: l,
  ...f
}) {
  const c = l ?? (t ? `in-${t.toLowerCase().replace(/\s+/g, "-")}` : void 0);
  return F.jsxs("div", {
    className: Gt("flex flex-col gap-1.5", i),
    children: [
      t &&
        F.jsx("label", {
          htmlFor: c,
          className: "text-sm font-medium text-fu-ink",
          children: t,
        }),
      F.jsxs("div", {
        "data-fu-input": "",
        className: Gt(
          e === "lg"
            ? "h-12 gap-2.5 rounded-fu-md px-3.5"
            : "h-10 gap-2 rounded-fu-sm px-2.5",
          "flex items-center border bg-fu-surface transition-[border-color,box-shadow] duration-150 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--fu-accent)_14%,transparent)]",
          r
            ? "border-fu-negative"
            : "border-fu-line-strong focus-within:border-fu-accent",
        ),
        children: [
          o &&
            F.jsx(jt, {
              name: o,
              size: e === "lg" ? 20 : 16,
              className: "shrink-0 text-fu-muted",
            }),
          F.jsx("input", {
            id: c,
            className: Gt(
              "h-full w-full min-w-0 bg-transparent text-fu-ink outline-none placeholder:text-fu-faint",
              e === "lg" ? "text-base" : "text-sm",
            ),
            "aria-describedby": c && (r || n) ? c + "-help" : void 0,
            "aria-invalid": r ? true : void 0,
            ...f,
          }),
          s,
        ],
      }),
      (r || n) &&
        F.jsx("p", {
          role: r ? "alert" : void 0,
          id: c ? c + "-help" : void 0,
          className: Gt(
            e === "lg" ? "text-sm" : "text-xs",
            r ? "text-fu-negative-text" : "text-fu-muted",
          ),
          children: r ?? n,
        }),
    ],
  });
}
function we() {}
const Ue = Object.freeze([]);
const Fe = Object.freeze({});
function us({ controlled: e, default: t, name: n, state: r = "value" }) {
  const { current: o } = u.useRef(e !== void 0),
    [s, i] = u.useState(() => t),
    l = o && e !== void 0 ? e : s,
    f = u.useCallback((c) => {
      o || i(c);
    }, []);
  return [l, f];
}
const ac = () => {};
const $ = typeof document < "u" ? u.useLayoutEffect : ac;
const mo = {};
function qe(e, t) {
  const n = u.useRef(mo);
  return (n.current === mo && (n.current = e(t)), n);
}
function Wt(e, t, n, r) {
  const o = qe(fs).current;
  return (uc(o, e, t, n, r) && ds(o, [e, t, n, r]), o.callback);
}
function lc(e) {
  const t = qe(fs).current;
  return (fc(t, e) && ds(t, e), t.callback);
}
function fs() {
  return { callback: null, cleanup: null, refs: [] };
}
function uc(e, t, n, r, o) {
  return (
    e.refs[0] !== t || e.refs[1] !== n || e.refs[2] !== r || e.refs[3] !== o
  );
}
function fc(e, t) {
  return e.refs.length !== t.length || e.refs.some((n, r) => n !== t[r]);
}
function ds(e, t) {
  if (((e.refs = t), t.every((n) => n == null))) {
    e.callback = null;
    return;
  }
  e.callback = (n) => {
    if ((e.cleanup && (e.cleanup(), (e.cleanup = null)), n != null)) {
      const r = Array(t.length).fill(null);
      for (let o = 0; o < t.length; o += 1) {
        const s = t[o];
        if (typeof s == "function") {
          const i = s(n);
          typeof i == "function" && (r[o] = i);
        } else s != null && typeof s == "object" && (s.current = n);
      }
      e.cleanup = () => {
        for (let o = 0; o < t.length; o += 1) {
          const s = t[o];
          if (typeof s == "function") {
            const i = r[o];
            typeof i == "function" ? i() : s(null);
          } else s != null && typeof s == "object" && (s.current = null);
        }
      };
    }
  };
}
const ps = {
  clipPath: "inset(50%)",
  overflow: "hidden",
  whiteSpace: "nowrap",
  border: 0,
  padding: 0,
  width: 1,
  height: 1,
  margin: -1,
};
const gs = { ...ps, position: "fixed", margin: 0, top: -1, left: 0 };
const hs = { ...ps, position: "absolute" };
const ms = { ...gs, width: 0, height: 0, top: 0 };
function Kn() {
  return typeof window < "u";
}
function We(e) {
  return Dn(e) ? (e.nodeName || "").toLowerCase() : "#document";
}
function Ee(e) {
  var t;
  return (
    (e == null || (t = e.ownerDocument) == null ? void 0 : t.defaultView) ||
    window
  );
}
function at(e) {
  var t;
  return (t = (Dn(e) ? e.ownerDocument : e.document) || window.document) == null
    ? void 0
    : t.documentElement;
}
function Dn(e) {
  return Kn() ? e instanceof Node || e instanceof Ee(e).Node : false;
}
function De(e) {
  return Kn() ? e instanceof Element || e instanceof Ee(e).Element : false;
}
function Re(e) {
  return Kn()
    ? e instanceof HTMLElement || e instanceof Ee(e).HTMLElement
    : false;
}
function vt(e) {
  return !Kn() || typeof ShadowRoot > "u"
    ? false
    : e instanceof ShadowRoot || e instanceof Ee(e).ShadowRoot;
}
function pn(e) {
  const { overflow: t, overflowX: n, overflowY: r, display: o } = _e(e);
  return (
    /auto|scroll|overlay|hidden|clip/.test(t + r + n) &&
    o !== "inline" &&
    o !== "contents"
  );
}
function dc(e) {
  return /^(table|td|th)$/.test(We(e));
}
const lr = [":popover-open", ":modal"];
function zn(e) {
  if (typeof e.matches != "function") return false;
  for (let t = 0; t < lr.length;)
    try {
      if (e.matches(lr[t])) return true;
      t++;
    } catch {
      lr.splice(t, 1);
    }
  return false;
}
const pc = /transform|translate|scale|rotate|perspective|filter/;
const gc = /paint|layout|strict|content/;
const Ot = (e) => !!e && e !== "none";
let ur;
function Hr(e) {
  const t = De(e) ? _e(e) : e;
  return (
    Ot(t.transform) ||
    Ot(t.translate) ||
    Ot(t.scale) ||
    Ot(t.rotate) ||
    Ot(t.perspective) ||
    (!jr() && (Ot(t.backdropFilter) || Ot(t.filter))) ||
    pc.test(t.willChange || "") ||
    gc.test(t.contain || "")
  );
}
function hc(e) {
  let t = ct(e);
  for (; Re(t) && !st(t);) {
    if (Hr(t)) return t;
    if (zn(t)) return null;
    t = ct(t);
  }
  return null;
}
function jr() {
  return (
    ur == null &&
      (ur =
        typeof CSS < "u" &&
        CSS.supports &&
        CSS.supports("-webkit-backdrop-filter", "none")),
    ur
  );
}
function st(e) {
  return /^(html|body|#document)$/.test(We(e));
}
function _e(e) {
  return Ee(e).getComputedStyle(e);
}
function Wr(e) {
  return De(e)
    ? { scrollLeft: e.scrollLeft, scrollTop: e.scrollTop }
    : { scrollLeft: e.scrollX, scrollTop: e.scrollY };
}
function ct(e) {
  if (We(e) === "html") return e;
  const t = e.assignedSlot || e.parentNode || (vt(e) && e.host) || at(e);
  return vt(t) ? t.host : t;
}
function bs(e) {
  const t = ct(e);
  return st(t)
    ? (e.ownerDocument || e).body || at(e)
    : Re(t) && pn(t)
      ? t
      : bs(t);
}
function _t(e, t, n) {
  var r;
  (t === void 0 && (t = []), n === void 0 && (n = true));
  const o = bs(e),
    s = o === ((r = e.ownerDocument) == null ? void 0 : r.body) || o === at(e),
    i = Ee(o);
  if (s) {
    const l = Tr(i);
    return t.concat(
      i,
      i.visualViewport || [],
      o && pn(o) ? o : [],
      l && n ? _t(l) : [],
    );
  } else return t.concat(o, _t(o, [], n));
}
function Tr(e) {
  return e.parent && Object.getPrototypeOf(e.parent) ? e.frameElement : null;
}
function Pe(e) {
  return e?.ownerDocument || document;
}
function mc(e) {
  if (!e) return null;
  for (const t of e.elements) {
    const n = t.tagName;
    if (n === "BUTTON" || n === "INPUT") {
      const r = t;
      if (r.type === "submit") return r;
    }
  }
  return null;
}
const bc = "data-valid";
const yc = "data-invalid";
const xc = {
  badInput: false,
  customError: false,
  patternMismatch: false,
  rangeOverflow: false,
  rangeUnderflow: false,
  stepMismatch: false,
  tooLong: false,
  tooShort: false,
  typeMismatch: false,
  valid: null,
  valueMissing: false,
};
const Sc = {
  valid: null,
  touched: false,
  dirty: false,
  filled: false,
  focused: false,
};
const vc = { disabled: false, ...Sc };
const ys = {
  valid(e) {
    return e === null ? null : e ? { [bc]: "" } : { [yc]: "" };
  },
};
const wc = "data-checked";
const Cc = "data-unchecked";
function xs(e) {
  return {
    checked(t) {
      return e.indeterminate ? {} : t ? { [wc]: "" } : { [Cc]: "" };
    },
    ...ys,
  };
}
function en(e, t, { detail: n = 0, pointerType: r = "" } = {}) {
  e.dispatchEvent(
    new (Ee(e).PointerEvent)("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      detail: n,
      pointerType: r,
      shiftKey: t.shiftKey,
      ctrlKey: t.ctrlKey,
      altKey: t.altKey,
      metaKey: t.metaKey,
    }),
  );
}
const Rc = parseInt(u.version, 10);
function _r(e) {
  return Rc >= e;
}
function bo(e) {
  if (!u.isValidElement(e)) return null;
  const t = e,
    n = t.props;
  return (_r(19) ? n?.ref : t.ref) ?? null;
}
function Ss(e, t) {
  if (e && !t) return e;
  if (!e && t) return t;
  if (e || t) return { ...e, ...t };
}
function Ec(e, t) {
  const n = {};
  for (const r in e) {
    const o = e[r];
    if (t?.hasOwnProperty(r)) {
      const s = t[r](o);
      s != null && Object.assign(n, s);
      continue;
    }
    o && (n[`data-${r.toLowerCase()}`] = o === true ? "" : o.toString());
  }
  return n;
}
function Tc(e, t) {
  return typeof e == "function" ? e(t) : e;
}
function Ic(e, t) {
  return typeof e == "function" ? e(t) : e;
}
const vs = {};
function Ft(e, t, n, r, o) {
  if (!n && !r && !o && !e) return Nn(t);
  let s = Nn(e);
  return (
    t && (s = Xt(s, t)),
    n && (s = Xt(s, n)),
    r && (s = Xt(s, r)),
    o && (s = Xt(s, o)),
    s
  );
}
function Pc(e) {
  if (e.length === 0) return vs;
  if (e.length === 1) return Nn(e[0]);
  let t = Nn(e[0]);
  for (let n = 1; n < e.length; n += 1) t = Xt(t, e[n]);
  return t;
}
function Nn(e) {
  if (Cs(e)) return { ...e(vs) };
  const t = { ...e };
  for (const n in t) {
    const r = t[n];
    ws(n, r) && (t[n] = Rs(r));
  }
  return t;
}
function Xt(e, t) {
  return Cs(t) ? t(e) : Oc(e, t);
}
function Oc(e, t) {
  if (!t) return e;
  for (const n in t) {
    const r = t[n];
    switch (n) {
      case "style": {
        e[n] = Ss(e.style, r);
        break;
      }
      case "className": {
        e[n] = Es(e.className, r);
        break;
      }
      default:
        ws(n, r) ? (e[n] = Rs(r, e[n])) : (e[n] = r);
    }
  }
  return e;
}
function ws(e, t) {
  if (!e.startsWith("on")) return false;
  const n = e.charCodeAt(2);
  return n >= 65 && n <= 90 && (typeof t == "function" || typeof t > "u");
}
function Cs(e) {
  return typeof e == "function";
}
function Rs(e, t) {
  return e
    ? (...n) => {
        const r = n[0],
          o = Ac(r) ? Ir(r) : null,
          s = e(...n);
        return (t && !o?.baseUIHandlerPrevented && t(...n), s);
      }
    : t;
}
function Ir(e) {
  return (
    (e.preventBaseUIHandler = () => {
      e.baseUIHandlerPrevented = true;
    }),
    e
  );
}
function Es(e, t) {
  return t ? (e ? t + " " + e : t) : e;
}
function Ac(e) {
  return e != null && typeof e == "object" && "nativeEvent" in e;
}
function Be(e, t, n = {}) {
  const { ref: r, props: o } = n,
    s = n.state ?? Fe,
    i = typeof document < "u";
  if (n.enabled === false) return (i && Wt(null, null), null);
  const l = Ur(t.render),
    f = Tc(t.className, s),
    c = Ic(t.style, s),
    a = Ec(s, n.stateAttributesMapping),
    p = o ? { ...a, ...kc(o) } : a;
  return (
    i &&
      (p.ref = Array.isArray(r)
        ? lc([p.ref, bo(l), ...r])
        : Wt(p.ref, bo(l), r)),
    f !== void 0 && (p.className = Es(p.className, f)),
    c !== void 0 && (p.style = Ss(p.style, c)),
    Dc(e, l, p, s)
  );
}
function kc(e) {
  return Array.isArray(e) ? Pc(e) : Ft(void 0, e);
}
const Mc = /* @__PURE__ */ Symbol.for("react.lazy");
function Ur(e) {
  if (e?.$$typeof !== Mc) return e;
  let t;
  return (
    u.Children.forEach(e, (n) => {
      t ??= n;
    }),
    u.isValidElement(t) ? t : e
  );
}
function Dc(e, t, n, r) {
  if (t) {
    if (typeof t == "function") return t(n, r);
    const o = Ft(n, t.props);
    return ((o.ref = n.ref), u.cloneElement(t, o));
  }
  return Nc(e, n);
}
function Nc(e, t) {
  return e === "button"
    ? u.createElement("button", { type: "button", ...t, key: t.key })
    : e === "img"
      ? u.createElement("img", { alt: "", ...t, key: t.key })
      : u.createElement(e, t);
}
const $r = { ...as };
function Ts() {
  return u.useReducer(Lc, 0)[1];
}
function Lc(e) {
  return e + 1;
}
let yo = 0;
function Fc(e, t = "base-ui") {
  const n = u.useRef(void 0),
    r = Ts(),
    o = e ?? n.current;
  return (
    u.useEffect(() => {
      n.current == null &&
        ((yo += 1), (n.current = `${t}-${yo}`), e == null && r());
    }, [e, t, r]),
    o
  );
}
const xo = $r.useId;
function gn(e, t) {
  if (xo !== void 0) {
    const n = xo();
    return e ?? (t ? `${t}-${n}` : n);
  }
  return Fc(e, t);
}
function hn(e) {
  return gn(e, "base-ui");
}
const fr = $r.useInsertionEffect;
const Vc = fr && fr !== $r.useLayoutEffect ? fr : (e) => e();
function ae(e) {
  const t = qe(Bc).current;
  return ((t.next = e), Vc(t.effect), t.trampoline);
}
function Bc() {
  const e = {
    next: void 0,
    callback: Hc,
    trampoline: (...t) => e.callback?.(...t),
    effect: () => {
      e.callback = e.next;
    },
  };
  return e;
}
function Hc() {}
function jc(e, t) {
  return function (r, ...o) {
    const s = new URL(e);
    return (
      s.searchParams.set("code", r.toString()),
      o.forEach((i) => s.searchParams.append("args[]", i)),
      `${t} error #${r}; visit ${s} for the full message.`
    );
  };
}
const nt = jc("https://base-ui.com/production-error", "Base UI");
const Wc = u.createContext(void 0);
function _c(e) {
  const t = u.useContext(Wc);
  if (t === void 0 && !e) throw new Error(nt(16));
  return t;
}
function Uc() {
  return typeof navigator > "u"
    ? { userAgent: "", platform: "", maxTouchPoints: 0 }
    : {
        userAgent: navigator.userAgent,
        platform: navigator.platform ?? "",
        maxTouchPoints: navigator.maxTouchPoints ?? 0,
      };
}
const { userAgent: $c, platform: qc, maxTouchPoints: Kc } = Uc();
const Yn = $c.toLowerCase();
const nn = qc.toLowerCase();
const Gn = /^i(os$|p)/.test(nn) || (nn === "macintel" && Kc > 1);
const So = "android";
const Pr = nn === So || Yn.includes(So);
const zc = !Gn && nn.startsWith("mac");
nn.startsWith("win");
const Yc = zc || Gn;
const Et = typeof CSS < "u" && !!CSS.supports?.("-webkit-backdrop-filter:none");
const hp = !Et && Yn.includes("firefox");
!Et && Yn.includes("chrom");
const Gc = Yc;
const qr = /jsdom|happydom/.test(Yn);
function $e(e) {
  let t;
  if (De(e)) {
    const r = e.getRootNode();
    t = vt(r) ? r : Pe(e);
  } else t = e;
  let n = t.activeElement;
  for (; n?.shadowRoot?.activeElement != null;) n = n.shadowRoot.activeElement;
  return n;
}
function fe(e, t) {
  if (!e || !t) return false;
  const n = t.getRootNode?.();
  if (e.contains(t)) return true;
  if (n && vt(n)) {
    let r = t;
    for (; r;) {
      if (e === r) return true;
      r = r.parentNode || r.host;
    }
  }
  return false;
}
function bt(e, t) {
  let n = e;
  for (; n;) {
    if (De(n) && n.matches(t)) return n;
    n = n.assignedSlot ?? n.parentNode ?? (vt(n) ? n.host : null);
  }
  return null;
}
function et(e) {
  return "composedPath" in e ? (e.composedPath()[0] ?? e.target) : e.target;
}
const Or = "data-base-ui-focusable";
const Is =
  "input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";
const Mt = "ArrowLeft";
const Dt = "ArrowRight";
const Kr = "ArrowUp";
const Xn = "ArrowDown";
const Ps = "data-starting-style";
const Xc = "data-ending-style";
const Zc = { [Ps]: "" };
const Jc = { [Xc]: "" };
const zr = {
  transitionStatus(e) {
    return e === "starting" ? Zc : e === "ending" ? Jc : null;
  },
};
const Qc = "data-open";
const ea = "data-closed";
const ta = "data-anchor-hidden";
const Os = "data-popup-open";
const na = "data-pressed";
const ra = { [Os]: "" };
const oa = { [Os]: "", [na]: "" };
const sa = { [Qc]: "" };
const ia = { [ea]: "" };
const ca = { [ta]: "" };
const As = {
  open(e) {
    return e ? ra : null;
  },
};
const aa = {
  open(e) {
    return e ? oa : null;
  },
};
const ks = {
  open(e) {
    return e ? sa : ia;
  },
  anchorHidden(e) {
    return e ? ca : null;
  },
};
const Yr = { ...ks, ...zr };
const vo = "data-trigger-disabled";
function mp(e, t) {
  if (!De(e)) return false;
  const n = e;
  if (t.hasElement(n)) return !n.hasAttribute(vo);
  for (const [, r] of t.entries()) if (fe(r, n)) return !r.hasAttribute(vo);
  return false;
}
function Zt(e, t) {
  if (t == null) return false;
  if ("composedPath" in e) return e.composedPath().includes(t);
  const n = e;
  return n.target != null && fe(t, n.target);
}
function Ar(e) {
  return e.target === e.currentTarget || Zt(e.nativeEvent, e.currentTarget);
}
function la(e) {
  return e.matches("html,body");
}
function Zn(e) {
  return Re(e) && e.matches(Is);
}
function bp(e, t) {
  const n = bt(
    e,
    `button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),${Is}`,
  );
  return n ? (t ? n !== t && fe(t, n) : true) : false;
}
function kr(e) {
  return e ? e.getAttribute("role") === "combobox" && Zn(e) : false;
}
function yp(e) {
  if (!e || qr) return true;
  try {
    return e.matches(":focus-visible");
  } catch {
    return true;
  }
}
function Ln(e) {
  return e ? (e.hasAttribute(Or) ? e : e.querySelector(`[${Or}]`) || e) : null;
}
function ua(e) {
  const {
      focusableWhenDisabled: t,
      disabled: n,
      composite: r = false,
      disabledKeys: o = "all",
      tabIndex: s = 0,
      isNativeButton: i,
    } = e,
    l = r && t !== false,
    f = r && t === false;
  return {
    props: u.useMemo(() => {
      const a = {
        onKeyDown(p) {
          n &&
            t &&
            p.key !== "Tab" &&
            (o === "all" || p.key === " " || p.key === "Enter") &&
            Ar(p) &&
            p.preventDefault();
        },
      };
      return (
        r || ((a.tabIndex = s), !i && n && (a.tabIndex = t ? s : -1)),
        ((i && (t || l)) || (!i && n)) && (a["aria-disabled"] = n),
        i && (!t || f) && (a.disabled = n),
        a
      );
    }, [r, n, o, t, l, f, i, s]),
  };
}
function mn(e = {}) {
  const {
      disabled: t = false,
      focusableWhenDisabled: n,
      tabIndex: r = 0,
      native: o = true,
      composite: s,
    } = e,
    i = u.useRef(null),
    l = _c(true),
    f = s ?? l !== void 0,
    { props: c } = ua({
      focusableWhenDisabled: n,
      disabledKeys: e.disabledKeys,
      disabled: t,
      composite: f,
      tabIndex: r,
      isNativeButton: o,
    }),
    a = u.useCallback(() => {
      const h = i.current;
      dr(h) &&
        f &&
        t &&
        c.disabled === void 0 &&
        h.disabled &&
        (h.disabled = false);
    }, [t, c.disabled, f]);
  $(a, [a]);
  const p = u.useCallback(
      (h = {}) => {
        const {
          onClick: m,
          onMouseDown: b,
          onKeyUp: y,
          onKeyDown: x,
          onPointerDown: w,
          ...S
        } = h;
        return Ft(
          {
            onClick(g) {
              if (t) {
                Ar(g) && g.preventDefault();
                return;
              }
              m?.(g);
            },
            onMouseDown(g) {
              t || b?.(g);
            },
            onKeyDown(g) {
              if (t || (Ir(g), x?.(g), g.baseUIHandlerPrevented)) return;
              const v = g.target === g.currentTarget,
                C = g.currentTarget,
                R = dr(C),
                M = !o && fa(C),
                D = g.key === "Enter",
                O = g.key === " ",
                B = C.getAttribute("role"),
                N =
                  B?.startsWith("menuitem") ||
                  B === "option" ||
                  B === "gridcell";
              if (v && f && O) {
                if (g.defaultPrevented && N) return;
                (g.preventDefault(),
                  (!o || R) && (g.preventBaseUIHandler(), en(C, g)));
                return;
              }
              if (o || !v || M || (!O && !D)) {
                v && M && O && g.preventDefault();
                return;
              }
              g.defaultPrevented ||
                (g.preventDefault(), D && (g.preventBaseUIHandler(), en(C, g)));
            },
            onKeyUp(g) {
              if (!t) {
                if (
                  (Ir(g),
                  y?.(g),
                  g.target === g.currentTarget &&
                    o &&
                    f &&
                    dr(g.currentTarget) &&
                    g.key === " ")
                ) {
                  g.preventDefault();
                  return;
                }
                g.baseUIHandlerPrevented ||
                  (g.target === g.currentTarget &&
                    !o &&
                    !f &&
                    !g.defaultPrevented &&
                    g.key === " " &&
                    (g.preventBaseUIHandler(), en(g.currentTarget, g)));
              }
            },
            onPointerDown(g) {
              if (t) {
                Ar(g) && g.preventDefault();
                return;
              }
              w?.(g);
            },
          },
          o ? { type: "button" } : { role: "button" },
          c,
          S,
        );
      },
      [t, c, f, o],
    ),
    d = ae((h) => {
      ((i.current = h), a());
    });
  return { getButtonProps: p, buttonRef: d };
}
function dr(e) {
  return Re(e) && e.tagName === "BUTTON";
}
function fa(e) {
  return Re(e) && e.tagName === "A" && !!e.href;
}
const da = {
  invalid: void 0,
  name: void 0,
  validityData: {
    state: xc,
    errors: [],
    error: "",
    value: "",
    initialValue: null,
  },
  setValidityData: we,
  disabled: void 0,
  setTouched: we,
  setDirty: we,
  setFilled: we,
  setFocused: we,
  focusOwnerRef: { current: void 0 },
  validationMode: "onSubmit",
  shouldValidateOnChange: () => false,
  state: vc,
  registerFieldControl: we,
  validation: {
    getValidationProps: (e, t = Fe) => t,
    inputRef: { current: null },
    registeredInputs: /* @__PURE__ */ new Map(),
    registerInput: we,
    getInputControl: () => null,
    commit: async () => {},
    change: we,
  },
};
const pa = u.createContext(da);
function bn(e = true) {
  const t = u.useContext(pa);
  if (t.setValidityData === we && !e) throw new Error(nt(28));
  return t;
}
function Ms(e, t, n) {
  const { setFocused: r, focusOwnerRef: o } = bn(),
    s = ae((i) => {
      (i ? !e : o.current === s) && ((o.current = i && s), r(i));
    });
  return (
    $(() => {
      const i = t.current;
      return (i?.getRootNode()?.activeElement === i && s(true), () => s(false));
    }, [e, t, s]),
    s
  );
}
function Ds(e, t, n, r, o = true, s) {
  const { registerFieldControl: i } = bn(),
    l = qe(() => /* @__PURE__ */ Symbol());
  ($(() => {
    const f = l.current;
    if (!o) {
      i(f, void 0);
      return;
    }
    i(f, { controlRef: e, getValue: r, id: t, name: s, value: n });
  }, [e, o, r, t, s, i, l, n]),
    $(() => {
      const f = l.current;
      return () => {
        i(f, void 0);
      };
    }, [i, l]));
}
const ga = u.createContext({ disabled: false });
function ha() {
  return u.useContext(ga);
}
const ma = u.createContext({
  elementRef: { current: null },
  formRef: { current: { fields: /* @__PURE__ */ new Map() } },
  errors: {},
  clearErrors: we,
  validationMode: "onSubmit",
  submitCountRef: { current: 0 },
});
function Ns() {
  return u.useContext(ma);
}
const ba = u.createContext({
  controlId: void 0,
  registerControlId: we,
  resetControlId: we,
  labelId: void 0,
  setLabelId: we,
  messageIds: [],
  setMessageIds: we,
  getDescriptionProps: (e) => e,
});
function Gr() {
  return u.useContext(ba);
}
function ya(e, t, n, r = true, o, s) {
  const [i, l] = u.useState(),
    f = hn(o ? `${o}-label` : void 0),
    c = !!s?.trim(),
    p = e ?? (c ? void 0 : t) ?? i;
  return (
    $(() => {
      const d = e || t || c || !r ? void 0 : xa(n.current, f);
      i !== d && l(d);
    }),
    p
  );
}
function xa(e, t) {
  const n = Sa(e);
  if (n) return (!n.id && t && (n.id = t), n.id || void 0);
}
function Sa(e) {
  if (!e) return;
  const t = e.parentElement;
  if (t && t.tagName === "LABEL") return t;
  const n = e.id;
  if (n) {
    const o = e.nextElementSibling;
    if (o && o.htmlFor === n) return o;
  }
  const r = e.labels;
  return r && r[0];
}
function va(e) {
  const t = Ur(e.render);
  if (u.isValidElement(t)) {
    const n = t.props;
    if (Object.hasOwn(n, "aria-label")) return n["aria-label"];
  }
  return e["aria-label"];
}
function Xr(e = {}) {
  const { id: t, enabled: n = true } = e,
    { controlId: r, registerControlId: o, resetControlId: s } = Gr(),
    i = hn(),
    l = qe(() => /* @__PURE__ */ Symbol()),
    f = u.useRef(false),
    c = u.useRef(false),
    a = ae(() => {
      !f.current || o === we || ((f.current = false), o(l.current, void 0));
    });
  return (
    $(() => {
      if (!n || o === we) {
        a();
        return;
      }
      let p;
      if (t !== void 0) ((c.current = true), (p = t));
      else if (c.current) p = i;
      else {
        s();
        return;
      }
      if (p === void 0) {
        a();
        return;
      }
      ((f.current = true), o(l.current, p));
    }, [t, n, o, s, i, l, a]),
    $(() => a, [a]),
    (n ? r : void 0) ?? t ?? i
  );
}
const wa = u.createContext(void 0);
function Ca() {
  return u.useContext(wa);
}
const Ls = u.createContext(void 0);
function Ra() {
  const e = u.useContext(Ls);
  if (e === void 0) throw new Error(nt(14));
  return e;
}
function Ne(e, t, n, r) {
  let o = false,
    s = false;
  const i = r ?? Fe;
  return {
    reason: e,
    event: t ?? new Event("base-ui"),
    cancel() {
      o = true;
    },
    allowPropagation() {
      s = true;
    },
    get isCanceled() {
      return o;
    },
    get isPropagationAllowed() {
      return s;
    },
    trigger: n,
    ...i,
  };
}
function Ea(e, t, n) {
  const r = n ?? Fe;
  return { reason: e, event: t ?? new Event("base-ui"), ...r };
}
const wt = "none";
const Jn = "trigger-press";
const Zr = "trigger-hover";
const Ta = "trigger-focus";
const Jr = "outside-press";
const kn = "item-press";
const Ia = "close-press";
const xp = "clear-press";
const Sp = "input-change";
const vp = "input-clear";
const wp = "input-press";
const rn = "focus-out";
const Qr = "escape-key";
const on = "list-navigation";
const Pa = "keyboard";
const Oa = "pointer";
const Aa = "cancel-open";
const Cp = "sibling-open";
const Rp = "disabled";
const Ep = "missing";
const Tp = "initial";
const ka = "imperative-action";
const Ma = "window-resize";
function eo(e, t) {
  const n = u.useRef(e),
    r = ae(t);
  $(() => {
    (n.current !== e && r(n.current), (n.current = e));
  }, [e, r]);
}
function Fs(e) {
  const { style: t } = e.currentTarget;
  ((t.width = "1px"), (t.height = "1px"));
}
const Da = "data-parent";
const Na = u.forwardRef(function (t, n) {
  const {
      checked: r,
      className: o,
      defaultChecked: s = false,
      "aria-labelledby": i,
      disabled: l = false,
      form: f,
      id: c,
      indeterminate: a = false,
      inputRef: p,
      name: d,
      onCheckedChange: h,
      parent: m = false,
      readOnly: b = false,
      render: y,
      required: x = false,
      uncheckedValue: w,
      value: S,
      nativeButton: g = false,
      style: v,
      ...C
    } = t,
    { clearErrors: R } = Ns(),
    {
      disabled: M,
      name: D,
      setDirty: O,
      setFilled: B,
      setTouched: N,
      state: j,
      validationMode: P,
      validityData: re,
      validation: K,
    } = bn(),
    q = ha(),
    { labelId: k, registerControlId: te, getDescriptionProps: ne } = Gr(),
    I = Ca(),
    Z = I?.allValues === void 0 ? void 0 : I.parent,
    Se = Z !== void 0,
    H = M || q.disabled || I?.disabled || l,
    J = D ?? d,
    L = S ?? J,
    ie = hn(),
    de = I?.registerControlId !== te,
    me = Xr({ id: c || void 0, enabled: de }),
    Ce = g ? me : ie;
  let _ = {};
  Se &&
    (m ? (_ = Z.getParentProps(a)) : L !== void 0 && (_ = Z.getChildProps(L)));
  const {
      checked: oe = r,
      indeterminate: pe = a,
      onCheckedChange: le,
      ...Y
    } = _,
    W = I?.value,
    Q = u.useRef(null),
    se = Ms(H, Q),
    { getButtonProps: ee, buttonRef: ue } = mn({ disabled: H, native: g }),
    ge = I?.validation ?? K,
    [T, E] = us({
      controlled: L !== void 0 && W !== void 0 && !m ? W.includes(L) : oe,
      default: s,
      name: "Checkbox",
      state: "checked",
    }),
    V = Se ? !!oe : T,
    U = (Se && pe) || a;
  Ds(Q, ie, T, void 0, !I && !H, d);
  const G = Z?.registerChildId,
    A = u.useRef(null),
    z = ge.registerInput,
    ye = I ? L : void 0,
    ve = u.useCallback((X) => z(X, { controlRef: Q, value: ye }), [z, ye]),
    Te = Wt(p, A, m ? void 0 : ve),
    Ke = ya(i, k, A, !g, me, va(t));
  ($(() => {
    (A.current && (A.current.indeterminate = U), I || B(T));
  }, [T, U, I, B]),
    eo(T, () => {
      I || (R(J), O(T !== re.initialValue), ge.change(T));
    }));
  const He = Ft(
    {
      checked: T,
      disabled: H,
      form: f,
      name: m ? void 0 : J,
      id: g ? void 0 : me,
      required: x,
      ref: Te,
      style: J ? hs : ms,
      onInvalid: Fs,
      tabIndex: -1,
      type: "checkbox",
      "aria-hidden": true,
      onChange(X) {
        if (X.nativeEvent.defaultPrevented) return;
        if (b) {
          X.preventDefault();
          return;
        }
        const be = X.currentTarget.checked,
          Oe = Ne(wt, X.nativeEvent);
        if (
          (h?.(be, Oe),
          !Oe.isCanceled &&
            (le?.(be, Oe),
            !Oe.isCanceled &&
              (E(be), L !== void 0 && I !== void 0 && !m && !Se)))
        ) {
          const Le = be ? [...I.value, L] : I.value.filter((Ae) => Ae !== L);
          I.setValue(Le, Oe);
        }
      },
      onClick(X) {
        X.stopPropagation();
      },
      onFocus() {
        Q.current?.focus();
      },
    },
    S !== void 0 ? { value: (I ? T && S : S) || "" } : Fe,
    ne,
    (X) => ge.getValidationProps(H, X),
  );
  u.useEffect(() => {
    if (!Z || L === void 0) return;
    const X = Z.disabledStatesRef.current;
    return (
      X.set(L, H),
      () => {
        X.delete(L);
      }
    );
  }, [Z, H, L]);
  const Me = u.useMemo(
      () => ({
        ...j,
        checked: V,
        disabled: H,
        readOnly: b,
        required: x,
        indeterminate: U,
      }),
      [j, V, H, b, x, U],
    ),
    Qe = xs(Me),
    ze = Be("span", t, {
      state: Me,
      ref: [ue, Q, n],
      props: [
        {
          id: Ce,
          role: "checkbox",
          "aria-checked": U ? "mixed" : V,
          "aria-readonly": b || void 0,
          "aria-required": x || void 0,
          "aria-labelledby": Ke,
          [Da]: m ? "" : void 0,
          onFocus() {
            se(true);
          },
          onBlur() {
            const X = A.current;
            X &&
              (N(true),
              se(false),
              P === "onBlur" && ge.commit(I ? W : X.checked));
          },
          onKeyDown(X) {
            if (
              X.key !== "Enter" ||
              (X.preventBaseUIHandler(), X.defaultPrevented)
            )
              return;
            const be = A.current?.form ?? null,
              Oe = X.currentTarget,
              Le = X.nativeEvent,
              Ae = X.preventDefault,
              ke = Le.preventDefault;
            let Ve = false;
            ((X.preventDefault = () => {
              ((Ve = true), Ae.call(X));
            }),
              (Le.preventDefault = () => {
                ((Ve = true), ke.call(Le));
              }),
              ke.call(Le),
              Ee(Oe).queueMicrotask(() => {
                ((X.preventDefault = Ae),
                  (Le.preventDefault = ke),
                  Ve || mc(be)?.click());
              }));
          },
          onClick(X) {
            if (b || H) return;
            X.preventDefault();
            const be = A.current;
            be && en(be, X);
          },
        },
        C,
        Y,
        ee,
        ne,
        (X) => ge.getValidationProps(H, X),
      ],
      stateAttributesMapping: Qe,
    }),
    ce = ze.props.id;
  return (
    $(() => {
      if (!(!G || m || L === void 0 || ce === void 0)) return G(L, ce);
    }, [G, m, L, ce]),
    F.jsxs(Ls.Provider, {
      value: Me,
      children: [
        ze,
        !T &&
          !I &&
          J &&
          !m &&
          w !== void 0 &&
          F.jsx("input", {
            type: "hidden",
            form: f,
            name: J,
            value: w,
            disabled: H,
          }),
        F.jsx("input", { ...He, suppressHydrationWarning: true }),
      ],
    })
  );
});
var gt = sc();
const La = ic(gt);
const Ip = cc({ __proto__: null, default: La }, [gt]);
function Vs(e) {
  u.useEffect(e, Ue);
}
const wn = null;
class Fa {
  callbacks = [];
  callbacksCount = 0;
  nextId = 1;
  startId = 1;
  isScheduled = false;
  tick = (t) => {
    this.isScheduled = false;
    const n = this.callbacks,
      r = this.callbacksCount;
    if (
      ((this.callbacks = []),
      (this.callbacksCount = 0),
      (this.startId = this.nextId),
      r > 0)
    )
      for (let o = 0; o < n.length; o += 1) n[o]?.(t);
  };
  request(t) {
    const n = this.nextId;
    return (
      (this.nextId += 1),
      this.callbacks.push(t),
      (this.callbacksCount += 1),
      !this.isScheduled &&
        (requestAnimationFrame(this.tick), (this.isScheduled = true)),
      n
    );
  }
  cancel(t) {
    const n = t - this.startId;
    n < 0 ||
      n >= this.callbacks.length ||
      (this.callbacks[n] !== null &&
        ((this.callbacks[n] = null), (this.callbacksCount -= 1)));
  }
}
let Cn = new Fa();
class ot {
  static create() {
    return new ot();
  }
  static request(t) {
    return Cn.request(t);
  }
  static cancel(t) {
    return Cn.cancel(t);
  }
  currentId = wn;
  request(t) {
    (this.cancel(),
      (this.currentId = Cn.request(() => {
        ((this.currentId = wn), t());
      })));
  }
  cancel = () => {
    this.currentId !== wn && (Cn.cancel(this.currentId), (this.currentId = wn));
  };
  disposeEffect = () => this.cancel;
}
function Ut() {
  const e = qe(ot.create).current;
  return (Vs(e.disposeEffect), e);
}
function ft(e) {
  return e == null ? e : "current" in e ? e.current : e;
}
function Va(e) {
  const t = e.effect?.getTiming();
  return t?.duration !== 1 / 0 && t?.iterations !== 1 / 0;
}
function Bs() {
  let e = null;
  return function (n) {
    if (!e) {
      const r = [];
      ((e = r),
        queueMicrotask(() => {
          ((e = null),
            gt.flushSync(() => {
              for (const o of r) o();
            }));
        }));
    }
    e.push(n);
  };
}
function Ba(e) {
  let t = [];
  return (n) => {
    (t.length ||
      queueMicrotask(() => {
        const r = t;
        ((t = []), e(r));
      }),
      t.push(n));
  };
}
const Ha = Ba((e) => {
  const t = /* @__PURE__ */ new Map();
  for (const [s] of e) t.set(s, void 0);
  let n = t.size,
    r,
    o;
  for (const [s, i] of e) {
    let l = t.get(s);
    if (!l) {
      n -= 1;
      const f = s.getRootNode();
      if (f === r && !o) {
        o = /* @__PURE__ */ new Map();
        for (const c of f.getAnimations()) {
          const a = c.effect;
          a.pseudoElement || o.set(a.target, [...(o.get(a.target) ?? []), c]);
        }
      }
      ((l = f === r ? (o.get(s) ?? []) : s.getAnimations()),
        n > 1 && l.length && s.isConnected && f.getAnimations && (r ??= f),
        t.set(s, l));
    }
    i(l);
  }
});
const ja = Bs();
function Wa(e, t, n) {
  const r = Ut();
  return ae((o, s) => {
    r.cancel();
    const i = ft(e);
    if (i == null) return;
    const l = i,
      f = () => {
        if (!n) {
          gt.flushSync(o);
          return;
        }
        ja(() => {
          s?.aborted || o();
        });
      };
    if (
      typeof l.getAnimations != "function" ||
      globalThis.BASE_UI_ANIMATIONS_DISABLED
    ) {
      o();
      return;
    }
    function c() {
      Ha([l, a]);
    }
    function a(p) {
      Promise.all(p.filter(Va).map((d) => d.finished.then(we))).then(
        () => {
          s?.aborted || f();
        },
        () => {
          s?.aborted || c();
        },
      );
    }
    if (t) {
      const p = Ps;
      if (!l.hasAttribute(p)) {
        r.request(c);
        return;
      }
      const d = new MutationObserver(() => {
        l.hasAttribute(p) || (d.disconnect(), c());
      });
      (d.observe(l, { attributes: true, attributeFilter: [p] }),
        s?.addEventListener("abort", () => d.disconnect(), { once: true }));
      return;
    }
    r.request(c);
  });
}
function yn(e) {
  const {
      enabled: t = true,
      open: n,
      ref: r,
      batch: o,
      restartKey: s,
      onComplete: i,
    } = e,
    l = ae(i),
    f = Wa(r, n, o);
  u.useEffect(() => {
    if (!t) return;
    const c = new AbortController();
    return (
      f(l, c.signal),
      () => {
        c.abort();
      }
    );
  }, [t, n, l, f, s]);
}
function to(e, t = false, n = false, r) {
  const [o, s] = u.useState(e && t ? "idle" : void 0),
    [i, l] = u.useState(e && !r);
  return (
    e && !i && (l(true), s("starting")),
    !e && i && o !== "ending" && !n && s("ending"),
    !e && !i && o === "ending" && s(void 0),
    $(() => {
      if (!e && i && o !== "ending" && n) {
        const f = ot.request(() => {
          s("ending");
        });
        return () => {
          ot.cancel(f);
        };
      }
    }, [e, i, o, n]),
    $(() => {
      if (!e || t || o === void 0) return;
      const f = ot.request(() => {
        s(void 0);
      });
      return () => {
        ot.cancel(f);
      };
    }, [t, e, o]),
    $(() => {
      if (!e || !t) return;
      i && o !== "idle" && s("starting");
      const f = ot.request(() => {
        s("idle");
      });
      return () => {
        ot.cancel(f);
      };
    }, [t, e, i, o]),
    { mounted: i, setMounted: l, transitionStatus: o }
  );
}
const _a = u.forwardRef(function (t, n) {
  const { render: r, className: o, style: s, keepMounted: i = false, ...l } = t,
    f = Ra(),
    c = f.checked || f.indeterminate,
    { mounted: a, transitionStatus: p, setMounted: d } = to(c),
    h = u.useRef(null),
    m = { ...f, transitionStatus: p };
  yn({
    batch: true,
    enabled: !c,
    open: c,
    ref: h,
    onComplete() {
      c || d(false);
    },
  });
  const b = { ...xs(f), ...zr };
  return Be("span", t, {
    enabled: i || a,
    ref: [n, h],
    state: m,
    stateAttributesMapping: b,
    props: l,
  });
});
function Pp({
  id: e,
  error: t,
  label: n,
  checked: r,
  disabled: o,
  defaultChecked: s,
  onCheckedChange: i,
}) {
  return F.jsxs(F.Fragment, {
    children: [
      F.jsxs("label", {
        className:
          "inline-flex cursor-pointer items-center gap-2.5 text-sm text-fu-body",
        children: [
          F.jsx(Na, {
            id: e,
            "aria-invalid": t ? true : void 0,
            "aria-describedby": e && t ? e + "-help" : void 0,
            checked: r,
            disabled: o,
            defaultChecked: s,
            onCheckedChange: (l) => i?.(l),
            className:
              "flex size-[18px] items-center justify-center rounded-[5px] border border-fu-line-strong bg-fu-surface transition-colors data-[checked]:border-fu-ink data-[checked]:bg-fu-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fu-accent",
            children: F.jsx(_a, {
              className: "text-fu-surface data-[unchecked]:hidden",
              children: F.jsx(jt, { name: "check", size: 13, strokeWidth: 2 }),
            }),
          }),
          n,
        ],
      }),
      t &&
        F.jsx("p", {
          role: "alert",
          id: e ? e + "-help" : void 0,
          className: "text-xs text-fu-negative-text",
          children: t,
        }),
    ],
  });
}
const Hs = u.createContext(void 0);
function Tt(e) {
  const t = u.useContext(Hs);
  if (!e && t === void 0) throw new Error(nt(27));
  return t;
}
const Ua = u.forwardRef(function (t, n) {
  const { render: r, className: o, style: s, forceRender: i = false, ...l } = t,
    f = Tt(),
    c = f.useState("open"),
    a = f.useState("nested"),
    p = f.useState("mounted"),
    d = f.useState("transitionStatus");
  return Be("div", t, {
    state: { open: c, transitionStatus: d },
    ref: [f.context.backdropRef, n],
    stateAttributesMapping: Yr,
    props: [
      {
        role: "presentation",
        hidden: !p,
        style: { userSelect: "none", WebkitUserSelect: "none" },
      },
      l,
    ],
    enabled: i || !a,
  });
});
const $a = u.forwardRef(function (t, n) {
  const {
      render: r,
      className: o,
      style: s,
      disabled: i = false,
      nativeButton: l = true,
      ...f
    } = t,
    c = Tt(),
    a = c.useState("open"),
    { getButtonProps: p, buttonRef: d } = mn({ disabled: i, native: l }),
    h = { disabled: i };
  function m(b) {
    a && c.setOpen(false, Ne(Ia, b.nativeEvent));
  }
  return Be("button", t, {
    state: h,
    ref: [n, d],
    props: [{ onClick: m }, f, p],
  });
});
function js(e, t) {
  const n = Ur(e.render);
  if (u.isValidElement(n)) {
    const r = n.props;
    if (Object.hasOwn(r, "id")) return r.id ?? "";
  }
  return e.id ?? t;
}
function Op(e, t, n) {
  const r = js(e, t),
    o = r === t ? void 0 : r,
    s = u.useCallback((i) => n?.(i ? o : void 0), [o, n]);
  return [r, s];
}
function Ws(e, t) {
  const n = hn(e.id),
    r = js(e, n) || void 0;
  return (
    $(() => {
      if (r !== void 0)
        return (
          t(r),
          () => {
            t((o) => (o === r ? void 0 : o));
          }
        );
    }, [r, t]),
    r
  );
}
function _s(e, t) {
  return ae((n) => {
    const r = typeof n == "function" ? n(e.state[t]) : n;
    e.set(t, r);
  });
}
const qa = u.forwardRef(function (t, n) {
  const { render: r, className: o, style: s, id: i, ...l } = t,
    f = Tt(),
    c = _s(f, "descriptionElementId"),
    a = Ws(t, c);
  return Be("p", t, { ref: n, props: [{ id: a }, l] });
});
function xe(e, t, n, r) {
  return (
    e.addEventListener(t, n, r),
    () => {
      e.removeEventListener(t, n, r);
    }
  );
}
function sn(...e) {
  return () => {
    for (let t = 0; t < e.length; t += 1) {
      const n = e[t];
      n && n();
    }
  };
}
function Ge(e) {
  const t = qe(Ka, e).current;
  return ((t.next = e), $(t.effect), t);
}
function Ka(e) {
  const t = {
    current: e,
    next: e,
    effect: () => {
      t.current = t.next;
    },
  };
  return t;
}
const Kt = 0;
class $t {
  static create() {
    return new $t();
  }
  currentId = Kt;
  start(t, n) {
    (this.clear(),
      (this.currentId = setTimeout(() => {
        ((this.currentId = Kt), n());
      }, t)));
  }
  isStarted() {
    return this.currentId !== Kt;
  }
  clear = () => {
    this.currentId !== Kt &&
      (clearTimeout(this.currentId), (this.currentId = Kt));
  };
  disposeEffect = () => this.clear;
}
function pt() {
  const e = qe($t.create).current;
  return (Vs(e.disposeEffect), e);
}
const Fn = u.forwardRef(function (t, n) {
  const [r, o] = u.useState();
  $(() => {
    Gc && Et && o("button");
  }, []);
  const s = { tabIndex: 0, role: r };
  return F.jsx("span", {
    ...t,
    ref: n,
    style: gs,
    "aria-hidden": r ? void 0 : true,
    ...s,
    "data-base-ui-focus-guard": "",
  });
});
function Ye(e) {
  (e.preventDefault(), e.stopPropagation());
}
function za(e) {
  return "nativeEvent" in e;
}
function qt(e) {
  return e.pointerType === "" && e.isTrusted
    ? true
    : Pr && e.pointerType
      ? e.type === "click" && e.buttons === 1
      : e.detail === 0 && !e.pointerType;
}
function no(e) {
  return qr
    ? false
    : (!Pr && e.width === 0 && e.height === 0) ||
        (e.type === "pointerdown" &&
          e.width === 1 &&
          e.height === 1 &&
          e.pressure === 0 &&
          e.detail === 0 &&
          e.pointerType === "mouse" &&
          (Pr || e.buttons === 0)) ||
        (e.width < 1 &&
          e.height < 1 &&
          e.pressure === 0 &&
          e.detail === 0 &&
          e.pointerType === "touch");
}
function pr(e, t) {
  const n = ["mouse", "pen"];
  return (t || n.push("", void 0), n.includes(e));
}
function Ya(e) {
  const t = e.type;
  return t === "click" || t === "mousedown" || t === "keydown" || t === "keyup";
}
function wo(e) {
  return Et && e.movementX === 0 && e.movementY === 0;
}
const cn = Math.min;
const xt = Math.max;
const Vn = Math.round;
const kt = Math.floor;
const St = (e) => ({ x: e, y: e });
const Ga = { left: "right", right: "left", bottom: "top", top: "bottom" };
function ro(e, t, n) {
  return xt(e, cn(t, n));
}
function ht(e, t) {
  return typeof e == "function" ? e(t) : e;
}
function tt(e) {
  return e.split("-")[0];
}
function it(e) {
  return e.split("-")[1];
}
function oo(e) {
  return e === "x" ? "y" : "x";
}
function Bn(e) {
  return e === "y" ? "height" : "width";
}
function Je(e) {
  const t = e[0];
  return t === "t" || t === "b" ? "y" : "x";
}
function Qn(e) {
  return oo(Je(e));
}
function Xa(e, t, n) {
  n === void 0 && (n = false);
  const r = it(e),
    o = Qn(e),
    s = Bn(o);
  let i =
    o === "x"
      ? r === (n ? "end" : "start")
        ? "right"
        : "left"
      : r === "start"
        ? "bottom"
        : "top";
  return (t.reference[s] > t.floating[s] && (i = Hn(i)), [i, Hn(i)]);
}
function Za(e) {
  const t = Hn(e);
  return [Mr(e), t, Mr(t)];
}
function Mr(e) {
  return e.includes("start")
    ? e.replace("start", "end")
    : e.replace("end", "start");
}
function Ja(e, t, n) {
  return Je(e) === "y"
    ? t !== !!n
      ? ["left", "right"]
      : ["right", "left"]
    : t
      ? ["top", "bottom"]
      : ["bottom", "top"];
}
function Qa(e, t, n, r) {
  const o = it(e);
  let s = Ja(e, n === "start", r);
  return (
    o && ((s = s.map((i) => i + "-" + o)), t && (s = s.concat(s.map(Mr)))),
    s
  );
}
function Hn(e) {
  const t = tt(e);
  return Ga[t] + e.slice(t.length);
}
function el(e) {
  var t, n, r, o;
  return {
    top: (t = e.top) != null ? t : 0,
    right: (n = e.right) != null ? n : 0,
    bottom: (r = e.bottom) != null ? r : 0,
    left: (o = e.left) != null ? o : 0,
  };
}
function Dr(e) {
  return typeof e != "number"
    ? el(e)
    : { top: e, right: e, bottom: e, left: e };
}
function an(e) {
  const { x: t, y: n, width: r, height: o } = e;
  return {
    width: r,
    height: o,
    top: n,
    left: t,
    right: t + r,
    bottom: n + o,
    x: t,
    y: n,
  };
}
function Us(e) {
  return (
    e == null ||
    e.hasAttribute("disabled") ||
    e.getAttribute("aria-disabled") === "true"
  );
}
function Rn(e, t, n) {
  return Math.floor(e / t) !== n;
}
function ln(e, t) {
  return t < 0 || t >= e.length;
}
function gr(e, t) {
  return Ze(e.current, { disabledIndices: t });
}
function Co(e, t) {
  return Ze(e.current, {
    decrement: true,
    startingIndex: e.current.length,
    disabledIndices: t,
  });
}
function tl(e, t, n) {
  const {
      decrement: r,
      loopFocus: o,
      allowEscape: s,
      disabledIndices: i,
      minIndex: l,
      maxIndex: f,
    } = n,
    c = () => Ze(e, { startingIndex: t, decrement: r, disabledIndices: i });
  let a,
    p = false;
  if (!o) a = r ? Math.max(l, c()) : Math.min(f, c());
  else if (r ? t <= l : t >= f) {
    const d = r ? -1 : e.length;
    s && t !== d ? (a = -1) : ((a = r ? f : l), (p = true));
  } else a = c();
  return { index: ln(e, a) ? -1 : a, wrapped: p };
}
function Ze(
  e,
  {
    startingIndex: t = -1,
    decrement: n,
    disabledIndices: r,
    amount: o = 1,
  } = {},
) {
  let s = t;
  do s += n ? -o : o;
  while (s >= 0 && s <= e.length - 1 && jn(e, s, r));
  return s;
}
function Ap(
  e,
  {
    event: t,
    orientation: n,
    loopFocus: r,
    onLoop: o,
    rtl: s,
    cols: i,
    disabledIndices: l,
    minIndex: f,
    maxIndex: c,
    prevIndex: a,
    stopEvent: p,
  },
) {
  let d = a,
    h;
  if ((t.key === Kr ? (h = "up") : t.key === Xn && (h = "down"), h)) {
    const m = [],
      b = [];
    let y = false,
      x = 0;
    {
      let D = null,
        O = -1;
      e.forEach((B, N) => {
        if (B == null) return;
        x += 1;
        const j = bt(B, '[role="row"]');
        (j && (y = true),
          (j !== D || O === -1) && ((D = j), (O += 1), (m[O] = [])),
          m[O].push(N),
          (b[N] = O));
      });
    }
    let w = false,
      S = 0;
    if (y)
      for (const D of m) {
        const O = D.length;
        (O > S && (S = O), O !== i && (w = true));
      }
    const g = w && x < e.length,
      v = S || i,
      C = (D) => {
        if (!w || a === -1) return;
        const O = b[a];
        if (O == null) return;
        const B = m[O].indexOf(a),
          N = D === "up" ? -1 : 1;
        for (let j = O + N, P = 0; P < m.length; P += 1, j += N) {
          if (j < 0 || j >= m.length) {
            if (!r || g) return;
            if (((j = j < 0 ? m.length - 1 : 0), o)) {
              const K = Math.min(B, m[j].length - 1),
                q = m[j][K] ?? m[j][0],
                k = o(t, a, q);
              j = b[k] ?? j;
            }
          }
          const re = m[j];
          for (let K = Math.min(B, re.length - 1); K >= 0; K -= 1) {
            const q = re[K];
            if (!jn(e, q, l)) return q;
          }
        }
      },
      R = (D) => {
        if (!g || a === -1) return;
        const O = a % v,
          B = D === "up" ? -v : v,
          N = c - (c % v),
          j = kt(c / v) + 1;
        for (let P = a - O + B, re = 0; re < j; re += 1, P += B) {
          if (P < 0 || P > c) {
            if (!r) return;
            P = P < 0 ? N : 0;
          }
          const K = Math.min(P + v - 1, c);
          for (let q = Math.min(P + O, K); q >= P; q -= 1)
            if (!jn(e, q, l)) return q;
        }
      };
    Ye(t);
    const M = C(h) ?? R(h);
    if (M !== void 0) d = M;
    else if (a === -1) d = h === "up" ? c : f;
    else if (
      ((d = Ze(e, {
        startingIndex: a,
        amount: v,
        decrement: h === "up",
        disabledIndices: l,
      })),
      r)
    ) {
      if (h === "up" && (a - v < f || d < 0)) {
        const D = a % v,
          O = c % v,
          B = c - (O - D);
        (O === D ? (d = c) : (d = O > D ? B : B - v), o && (d = o(t, a, d)));
      }
      h === "down" &&
        a + v > c &&
        ((d = Ze(e, {
          startingIndex: (a % v) - v,
          amount: v,
          disabledIndices: l,
        })),
        o && (d = o(t, a, d)));
    }
    ln(e, d) && (d = a);
  }
  if (n === "both") {
    const m = kt(a / i);
    (t.key === (s ? Mt : Dt) &&
      (Ye(t),
      a % i !== i - 1
        ? ((d = Ze(e, { startingIndex: a, disabledIndices: l })),
          r &&
            Rn(d, i, m) &&
            ((d = Ze(e, {
              startingIndex: a - (a % i) - 1,
              disabledIndices: l,
            })),
            o && (d = o(t, a, d))))
        : r &&
          ((d = Ze(e, { startingIndex: a - (a % i) - 1, disabledIndices: l })),
          o && (d = o(t, a, d))),
      Rn(d, i, m) && (d = a)),
      t.key === (s ? Dt : Mt) &&
        (Ye(t),
        a % i !== 0
          ? ((d = Ze(e, {
              startingIndex: a,
              decrement: true,
              disabledIndices: l,
            })),
            r &&
              Rn(d, i, m) &&
              ((d = Ze(e, {
                startingIndex: a + (i - (a % i)),
                decrement: true,
                disabledIndices: l,
              })),
              o && (d = o(t, a, d))))
          : r &&
            ((d = Ze(e, {
              startingIndex: a + (i - (a % i)),
              decrement: true,
              disabledIndices: l,
            })),
            o && (d = o(t, a, d))),
        Rn(d, i, m) && (d = a)));
    const b = kt(c / i) === m;
    ln(e, d) &&
      (r && b
        ? ((d =
            t.key === (s ? Dt : Mt)
              ? c
              : Ze(e, { startingIndex: a - (a % i) - 1, disabledIndices: l })),
          o && (d = o(t, a, d)))
        : (d = a));
  }
  return d;
}
function jn(e, t, n, r = false) {
  if (typeof n == "function" ? n(t) : n?.includes(t)) return true;
  const s = e[t];
  return s
    ? s.matches(":disabled") || (!n && Us(s))
      ? true
      : r
        ? s.hidden
        : !er(s)
    : false;
}
function nl(e) {
  return e.visibility === "hidden" || e.visibility === "collapse";
}
function er(e, t = e ? _e(e) : null) {
  return !e || !e.isConnected || !t || nl(t)
    ? false
    : typeof e.checkVisibility == "function"
      ? e.checkVisibility()
      : t.display !== "none" && t.display !== "contents";
}
const rl =
  'a[href],button,input,select,textarea,summary,details,iframe,object,embed,[tabindex],[contenteditable]:not([contenteditable="false"]),audio[controls],video[controls]';
function ol(e) {
  const t = e.assignedSlot;
  if (t) return t;
  if (e.parentElement) return e.parentElement;
  const n = e.getRootNode();
  return vt(n) ? n.host : null;
}
function Nr(e) {
  return Array.from(e.children).find((t) => We(t) === "summary");
}
function so(e) {
  const t = e ? We(e) : "";
  return (
    e != null &&
    e.matches(rl) &&
    (t !== "summary" ||
      (e.parentElement != null &&
        We(e.parentElement) === "details" &&
        Nr(e.parentElement) === e)) &&
    (t !== "details" || Nr(e) == null) &&
    (t !== "input" || e.type !== "hidden")
  );
}
function io(e) {
  if (!so(e) || !e.isConnected || e.matches(":disabled")) return false;
  for (let t = e; t; t = ol(t)) {
    const n = t !== e,
      r = We(t) === "slot";
    if (
      t.hasAttribute("inert") ||
      (n && We(t) === "details" && !t.open && !fe(Nr(t), e)) ||
      t.hasAttribute("hidden") ||
      (!r && !sl(t, n))
    )
      return false;
  }
  return true;
}
function sl(e, t) {
  const n = _e(e);
  return t ? n.display !== "none" : er(e, n);
}
function $s(e) {
  const t = e.tabIndex;
  if (t < 0) {
    const n = We(e);
    if (
      n === "details" ||
      n === "audio" ||
      n === "video" ||
      (Re(e) && e.isContentEditable)
    )
      return 0;
  }
  return t;
}
function hr(e) {
  if (We(e) !== "input") return null;
  const t = e;
  return t.type === "radio" && t.name !== "" ? t : null;
}
function qs(e, t) {
  const n = hr(e);
  if (!n) return true;
  const r = t.find((o) => {
    const s = hr(o);
    return s?.name === n.name && s.form === n.form && s.checked;
  });
  return r
    ? r === n
    : t.find((o) => {
        const s = hr(o);
        return s?.name === n.name && s.form === n.form;
      }) === n;
}
function il(e) {
  if (Re(e) && We(e) === "slot") {
    const t = e.assignedElements({ flatten: true });
    if (t.length > 0) return t;
  }
  return Re(e) && e.shadowRoot
    ? Array.from(e.shadowRoot.children)
    : Array.from(e.children);
}
function tr(e, t, n) {
  il(e).forEach((r) => {
    (t(r) && n.push(r), tr(r, t, n));
  });
}
function nr(e) {
  return io(e) && $s(e) >= 0;
}
function Ks(e) {
  const t = [];
  return (tr(e, so, t), t.filter(io));
}
function rr(e) {
  const t = Ks(e);
  return t.filter((n) => $s(n) >= 0 && qs(n, t));
}
function zs(e, t) {
  const n = rr(e),
    r = n.length;
  if (r === 0) return;
  const o = $e(Pe(e)),
    s = n.indexOf(o),
    i = s === -1 ? (t === 1 ? 0 : r - 1) : s + t;
  return n[i];
}
function Ys(e) {
  return zs(Pe(e).body, 1) || e;
}
function Gs(e) {
  return zs(Pe(e).body, -1) || e;
}
function cl(e, t, n) {
  if (!e) return null;
  const r = [];
  tr(Pe(e).body, so, r);
  const o = r.indexOf(e);
  if (o === -1) return null;
  const s = r.filter(io);
  for (let i = 1; i < r.length; i += 1) {
    const l = r[(o + t * i + r.length) % r.length];
    if (!fe(n, l) && nr(l) && qs(l, s)) return l;
  }
  return r[o];
}
function tn(e, t) {
  const n = t || e.currentTarget,
    r = e.relatedTarget;
  return !r || !fe(n, r);
}
function al(e) {
  rr(e).forEach((n) => {
    ((n.dataset.tabindex = n.getAttribute("tabindex") || ""),
      n.setAttribute("tabindex", "-1"));
  });
}
function Ro(e) {
  const t = [];
  (tr(e, (n) => Re(n) && n.matches("[data-tabindex]"), t),
    t.forEach((n) => {
      const r = n.dataset.tabindex;
      (delete n.dataset.tabindex,
        r ? n.setAttribute("tabindex", r) : n.removeAttribute("tabindex"));
    }));
}
function At(e) {
  return `data-base-ui-${e}`;
}
let En = 0;
function Xs(e, t) {
  const { preventScroll: n, sync: r, shouldFocus: o } = t;
  cancelAnimationFrame(En);
  function s() {
    (o && !o()) || e?.focus({ preventScroll: n });
  }
  if (r) return (s(), we);
  const i = requestAnimationFrame(s);
  return (
    (En = i),
    () => {
      En === i && (cancelAnimationFrame(i), (En = 0));
    }
  );
}
const Eo = "data-base-ui-inert";
let zt = /* @__PURE__ */ new WeakMap();
let Tn = /* @__PURE__ */ new WeakSet();
let Yt = /* @__PURE__ */ new WeakMap();
let mr = 0;
function Zs(e) {
  return e ? (vt(e) ? e.host : Zs(e.parentNode)) : null;
}
const To = (e, t) =>
  t
    .map((n) => {
      if (e.contains(n)) return n;
      const r = Zs(n);
      return e.contains(r) ? r : null;
    })
    .filter((n) => n != null);
const Io = (e) => {
  const t = /* @__PURE__ */ new Set();
  return (
    e.forEach((n) => {
      let r = n;
      for (; r && !t.has(r);) (t.add(r), (r = r.parentNode));
    }),
    t
  );
};
const Po = (e, t, n) => {
  const r = [],
    o = (s) => {
      !s ||
        n.has(s) ||
        Array.from(s.children).forEach((i) => {
          We(i) !== "script" && (t.has(i) ? o(i) : r.push(i));
        });
    };
  return (o(e), r);
};
function Oo(e, t = {}) {
  const { ariaHidden: n = false, mark: r = true } = t,
    o = Pe(e[0]).body,
    s = To(o, e),
    i = r ? Po(o, Io(s), new Set(s)) : [],
    l = [],
    f = [];
  if (n) {
    const c = To(
        o,
        Array.from(o.querySelectorAll('[aria-live]:not([aria-live="off" i])')),
      ),
      a = s.concat(c);
    Po(o, Io(a), new Set(a)).forEach((d) => {
      const h = d.getAttribute("aria-hidden"),
        m = h !== null && h !== "false",
        b = (zt.get(d) || 0) + 1;
      (zt.set(d, b),
        l.push(d),
        b === 1 && m && Tn.add(d),
        m || d.setAttribute("aria-hidden", "true"));
    });
  }
  return (
    i.forEach((c) => {
      const a = (Yt.get(c) || 0) + 1;
      (Yt.set(c, a), f.push(c), a === 1 && c.setAttribute(Eo, ""));
    }),
    (mr += 1),
    () => {
      (l.forEach((c) => {
        const a = (zt.get(c) || 0) - 1;
        (zt.set(c, a),
          a || (Tn.has(c) || c.removeAttribute("aria-hidden"), Tn.delete(c)));
      }),
        f.forEach((c) => {
          const a = (Yt.get(c) || 0) - 1;
          (Yt.set(c, a), a || c.removeAttribute(Eo));
        }),
        (mr -= 1),
        mr ||
          ((zt = /* @__PURE__ */ new WeakMap()),
          (Tn = /* @__PURE__ */ new WeakSet()),
          (Yt = /* @__PURE__ */ new WeakMap())));
    }
  );
}
const kp = 500;
const Mp = 500;
const ll = { style: { transition: "none" } };
const Js = "data-base-ui-click-trigger";
const ul = { fallbackAxisSide: "none" };
const Dp = { fallbackAxisSide: "end" };
const fl = { clipPath: "inset(50%)", position: "fixed", top: 0, left: 0 };
const Qs = u.createContext(null);
const ei = () => u.useContext(Qs);
const Ao = At("portal");
const dl = Bs();
function pl(e) {
  const { node: t } = e,
    [n] = u.useState(t);
  return t && t !== n ? gt.createPortal(e.children, t) : null;
}
function gl(e) {
  const {
      ref: t,
      container: n,
      componentProps: r,
      elementProps: o,
      children: s,
    } = e,
    i = gn(),
    f = ei()?.portalNode,
    [c, a] = u.useState(null),
    [p, d] = u.useState(null),
    h = ae((C) => {
      C !== null && d(C);
    }),
    m = u.useRef(null),
    [b, y] = u.useState(0),
    x = u.useRef(null);
  ($(() => {
    const C = x.current;
    C && ((x.current = null), dl(C));
  }, [b]),
    $(() => {
      if (n === null) {
        m.current && ((m.current = null), d(null), a(null));
        return;
      }
      let C = false;
      function R() {
        if (C) return;
        const M = (n && (Dn(n) ? n : n.current)) ?? f ?? document.body;
        m.current !== M && ((m.current = M), d(null), a(M));
      }
      return (
        n && !Dn(n) && !n.current ? ((x.current = R), y((M) => M + 1)) : R(),
        () => {
          ((C = true), x.current === R && (x.current = null));
        }
      );
    }, [n, f]));
  const w = Be("div", r, { ref: [t, h], props: [{ id: i, [Ao]: "" }, o] }),
    S = u.isValidElement(w) ? w.props : null,
    g = F.jsx(pl, { node: p, children: s });
  let v = null;
  return (
    c &&
      w &&
      (v =
        S && typeof w.type == "string" && Ao in S
          ? gt.createPortal(u.cloneElement(w, void 0, S.children, g), c)
          : F.jsxs(u.Fragment, { children: [gt.createPortal(w, c), g] })),
    { node: p, nodeId: S?.id, subtree: v }
  );
}
const ti = u.forwardRef(function (t, n) {
  const {
      render: r,
      className: o,
      style: s,
      children: i,
      container: l,
      portalOwnerRole: f,
      ...c
    } = t,
    {
      node: a,
      nodeId: p,
      subtree: d,
    } = gl({
      container: l,
      ref: n,
      componentProps: t,
      elementProps: c,
      children: i,
    }),
    h = u.useRef(null),
    m = u.useRef(null),
    b = u.useRef(null),
    y = u.useRef(null),
    [x, w] = u.useState(null),
    S = u.useRef(false),
    g = x?.modal,
    v = x?.open,
    C = !!x && !x.modal && x.open && !!a;
  (u.useEffect(() => {
    if (!a || g) return;
    function M(D) {
      !a ||
        !tn(D) ||
        (D.type === "focusin"
          ? S.current && (Ro(a), (S.current = false))
          : D.relatedTarget && (al(a), (S.current = true)));
    }
    return sn(xe(a, "focusin", M, true), xe(a, "focusout", M, true));
  }, [a, g]),
    $(() => {
      !a || v !== true || !S.current || (Ro(a), (S.current = false));
    }, [v, a]));
  const R = u.useMemo(
    () => ({
      beforeOutsideRef: h,
      afterOutsideRef: m,
      beforeInsideRef: b,
      afterInsideRef: y,
      portalNode: a,
      setFocusManagerState: w,
    }),
    [a],
  );
  return F.jsxs(Qs.Provider, {
    value: R,
    children: [
      d,
      C &&
        F.jsx(Fn, {
          "data-type": "outside",
          ref: h,
          onFocus: (M) => {
            if (tn(M, a)) b.current?.focus();
            else {
              const D = x.domReference;
              Gs(D)?.focus();
            }
          },
        }),
      C && F.jsx("span", { role: f, "aria-owns": p, style: fl }),
      C &&
        F.jsx(Fn, {
          "data-type": "outside",
          ref: m,
          onFocus: (M) => {
            if (tn(M, a)) y.current?.focus();
            else {
              const D = x.domReference;
              (Ys(D)?.focus(),
                x.closeOnFocusOut &&
                  x.onOpenChange(false, Ne(rn, M.nativeEvent)));
            }
          },
        }),
    ],
  });
});
function hl(e, t) {
  const n = Ee(et(e));
  return e instanceof n.KeyboardEvent
    ? "keyboard"
    : e instanceof n.FocusEvent
      ? t || "keyboard"
      : "pointerType" in e
        ? e.pointerType || (qt(e) ? "keyboard" : t || "mouse")
        : "touches" in e
          ? "touch"
          : e instanceof n.MouseEvent
            ? t || (e.detail === 0 ? "keyboard" : "mouse")
            : "";
}
const ko = 20;
let yt = [];
function co() {
  yt = yt.filter((e) => e.deref()?.isConnected);
}
function Mo(e) {
  (co(),
    e &&
      We(e) !== "body" &&
      (yt.push(new WeakRef(e)), yt.length > ko && (yt = yt.slice(-ko))));
}
function br(e) {
  co();
  for (let t = yt.length - 1; t >= 0; t -= 1) {
    const n = yt[t].deref();
    if (!e || !bt(n, "[hidden],[data-base-ui-inert]")) return n;
  }
}
function ml(e) {
  return e ? (nr(e) ? e : rr(e)[0] || e) : null;
}
function bl(e) {
  if (!e) return [];
  const t = Ee(e);
  return e instanceof t.HTMLInputElement || e instanceof t.HTMLTextAreaElement
    ? Array.from(e.labels ?? [])
    : [];
}
function Do(e) {
  if (
    (e.hasAttribute("tabindex") && !e.hasAttribute("data-tabindex")) ||
    !e.getAttribute("role")?.includes("dialog")
  )
    return;
  const n = Ks(e).filter((o) => {
      const s = o.getAttribute("data-tabindex") || "";
      return nr(o) || (o.hasAttribute("data-tabindex") && !s.startsWith("-"));
    }),
    r = e.getAttribute("tabindex");
  n.length === 0
    ? r !== "0" &&
      (e.setAttribute("tabindex", "0"), e.setAttribute("data-tabindex", "0"))
    : (r !== "-1" ||
        (e.hasAttribute("data-tabindex") &&
          e.getAttribute("data-tabindex") !== "-1")) &&
      (e.setAttribute("tabindex", "-1"), e.setAttribute("data-tabindex", "-1"));
}
function ni(e) {
  const {
      store: t,
      children: n,
      disabled: r = false,
      initialFocus: o = true,
      returnFocus: s = true,
      explicitReturnFocus: i,
      restoreFocus: l = false,
      modal: f = true,
      closeOnFocusOut: c = true,
      openInteractionType: a = "",
      nextFocusableElement: p,
      previousFocusableElement: d,
      beforeContentFocusGuardRef: h,
      getInsideElements: m,
    } = e,
    b = t.useState("open"),
    y = t.useState("anchorElement"),
    x = t.useState("positionerElement"),
    w = t.context,
    { events: S } = w,
    g = o === false,
    v = kr(y) && g,
    C = Ge(o),
    R = Ge(s),
    M = Ge(i),
    D = Ge(a),
    O = Ge(b),
    B = t.useState("popupTree"),
    N = ei(),
    j = u.useRef(false),
    P = u.useRef(false),
    re = u.useRef(false),
    K = u.useRef(null),
    q = u.useRef(""),
    k = u.useRef(""),
    te = u.useRef(null),
    ne = u.useRef(null),
    I = Wt(te, h, N?.beforeInsideRef),
    Z = Wt(ne, N?.afterInsideRef),
    Se = pt(),
    H = pt(),
    J = Ut(),
    L = Ln(x),
    ie = ae((_ = L) => (_ ? rr(_) : [])),
    de = ae(() => m?.().filter((_) => _ != null) ?? []);
  (u.useEffect(() => {
    if (r || !f) return;
    function _(pe) {
      pe.key === "Tab" && fe(L, $e(Pe(L))) && ie().length === 0 && !v && Ye(pe);
    }
    const oe = Pe(L);
    return xe(oe, "keydown", _);
  }, [r, L, f, v, ie]),
    u.useEffect(() => {
      if (r || !b) return;
      const _ = Pe(L);
      function oe() {
        re.current = false;
      }
      function pe(Y) {
        const W = et(Y),
          Q = de(),
          se =
            fe(x, W) ||
            fe(y, W) ||
            fe(N?.portalNode, W) ||
            Q.some((ee) => fe(ee, W));
        ((re.current = !se),
          (k.current = Y.pointerType || "keyboard"),
          bt(W, `[${Js}]`) &&
            ((P.current = true),
            H.start(0, () => {
              P.current = false;
            })));
      }
      function le() {
        k.current = "keyboard";
      }
      return sn(
        xe(_, "pointerdown", pe, true),
        xe(_, "pointerup", oe, true),
        xe(_, "pointercancel", oe, true),
        xe(_, "keydown", le, true),
        oe,
      );
    }, [r, x, y, L, b, N, H, de]),
    u.useEffect(() => {
      if (r || !c) return;
      const _ = Pe(L),
        oe = /* @__PURE__ */ new WeakSet();
      function pe() {
        ((P.current = true),
          H.start(0, () => {
            P.current = false;
          }));
      }
      function le(se) {
        const ee = et(se);
        nr(ee) && (K.current = ee);
      }
      function Y(se) {
        const ee = se.relatedTarget,
          ue = se.currentTarget,
          ge = et(se);
        (f && ee == null && ge != null && fe(x, ge) && Mo(ge),
          queueMicrotask(() => {
            const T = t.select("popupNodeId"),
              E = t.context.triggerElements,
              V = de(),
              U =
                ee?.hasAttribute(At("focus-guard")) &&
                [
                  te.current,
                  ne.current,
                  N?.beforeInsideRef.current,
                  N?.afterInsideRef.current,
                  N?.beforeOutsideRef.current,
                  N?.afterOutsideRef.current,
                  ft(d),
                  ft(p),
                ].includes(ee),
              G = !(
                fe(y, ee) ||
                fe(x, ee) ||
                fe(ee, x) ||
                fe(N?.portalNode, ee) ||
                V.some((A) => fe(A, ee)) ||
                E.hasMatchingElement((A) => fe(A, ee)) ||
                U ||
                B?.descendantContains(T, ee, false, true) ||
                B?.ancestors(T).some(
                  (A) =>
                    [
                      A.context?.elements.floating,
                      Ln(A.context?.elements.floating),
                    ].includes(ee) || A.context?.elements.domReference === ee,
                )
              );
            if (
              (ue === y && L && Do(L),
              l && ue !== y && !er(ge) && $e(_) === _.body)
            ) {
              if (Re(L) && (L.focus(), l === "popup")) {
                J.request(() => {
                  const ve = $e(_);
                  (ve == null || ve === _.body) && L.focus();
                });
                return;
              }
              const A = ie(),
                z = K.current,
                ye = (z && A.includes(z) ? z : null) || A[A.length - 1] || L;
              Re(ye) && ye.focus();
            }
            if (oe.has(se) || w.insideReactTree) {
              w.insideReactTree = false;
              return;
            }
            (v || !f) &&
              ee &&
              G &&
              !P.current &&
              (v || ee !== br()) &&
              ((j.current = true),
              t.select("open") && t.setOpen(false, Ne(rn, se)));
          }));
      }
      function W(se) {
        re.current ||
          (oe.add(se),
          (w.insideReactTree = true),
          Se.start(0, () => {
            w.insideReactTree = false;
          }));
      }
      const Q = Re(y) ? y : null;
      if (!(!x && !Q))
        return sn(
          Q && xe(Q, "focusout", Y),
          Q && xe(Q, "pointerdown", pe),
          x && xe(x, "focusin", le),
          x && xe(x, "focusout", Y),
          x && N && xe(x, "focusout", W, true),
        );
    }, [r, y, x, L, f, B, N, t, c, l, ie, v, w, Se, H, J, p, d, de]),
    u.useEffect(() => {
      if (r || !x || !b) return;
      const _ = Array.from(
          N?.portalNode?.querySelectorAll(`[${At("portal")}]`) || [],
        ),
        oe = B?.ancestors(t.select("popupNodeId")).find((se) =>
          kr(se.context?.elements.domReference || null),
        )?.context?.elements.domReference,
        le = [
          ...[
            x,
            ..._,
            te.current,
            ne.current,
            N?.beforeOutsideRef.current,
            N?.afterOutsideRef.current,
            ...de(),
          ],
          oe,
          ft(d),
          ft(p),
          v ? y : null,
          ...(v ? bl(y) : []),
        ].filter((se) => se != null),
        Y = Oo(le, { ariaHidden: f || v, mark: false }),
        W = [x, ..._].filter((se) => se != null),
        Q = Oo(W);
      return () => {
        (Q(), Y());
      };
    }, [b, r, y, x, f, N, v, B, t, p, d, de]),
    $(() => {
      if (!b || r || !Re(L)) return;
      ((q.current = ""), (k.current = ""));
      const _ = Pe(L),
        oe = $e(_);
      queueMicrotask(() => {
        const pe = C.current,
          le = typeof pe == "function" ? pe(D.current || "") : pe;
        if (le === void 0 || le === false || fe(L, oe)) return;
        let W = null;
        const Q = () => (W == null && (W = ie(L)), W[0] || L);
        let se;
        (le === true || le === null ? (se = Q()) : (se = ft(le)),
          (se = se || Q()));
        const ee = fe(L, $e(_)),
          ue = w.openEvent,
          ge = ue?.type === "mousedown" && qt(ue);
        Xs(se, {
          sync: ge,
          preventScroll: se === L,
          shouldFocus() {
            if (!O.current) return false;
            if (ee) return true;
            const T = $e(_);
            return !(T !== se && fe(L, T));
          },
        });
      });
    }, [r, b, L, ie, C, D, O, w]));
  const me = u.useRef(null);
  ($(() => {
    if (r || !L) {
      me.current = null;
      return;
    }
    me.current && ((me.current.cancelled = true), (me.current = null));
    const _ = Pe(L),
      oe = $e(_),
      pe = D.current == null;
    Mo(oe === _.body && !pe ? y : oe);
    function le(W) {
      if (
        (W.open || (q.current = hl(W.nativeEvent, k.current)),
        ((W.reason === rn &&
          W.triggerElement?.hasAttribute(At("focus-guard"))) ||
          (W.reason === Zr && W.nativeEvent.type === "mouseleave")) &&
          (j.current = true),
        W.reason !== Jr)
      )
        return;
      let Q =
        t.select("popupParentNodeId") != null ||
        qt(W.nativeEvent) ||
        no(W.nativeEvent);
      (Q ||
        Pe(L)
          .createElement("div")
          .focus({
            get preventScroll() {
              return ((Q = true), false);
            },
          }),
        (j.current = !Q));
    }
    S.on("openChange", le);
    function Y() {
      const W = y?.isConnected ? y : null,
        Q = oe?.isConnected && We(oe) !== "body" ? oe : null;
      return (pe ? Q || W : W || Q) || br() || null;
    }
    return () => {
      S.off("openChange", le);
      const W = $e(_),
        Q = de(),
        se =
          fe(x, W) ||
          Q.some((z) => fe(z, W)) ||
          B?.descendantContains(t.select("popupNodeId"), W, true),
        ee = R.current,
        ue = q.current,
        ge = typeof ee == "function" ? ee(ue) : ee,
        T = typeof ge == "object" && ft(ge),
        E = Y(),
        V = bt(E, `[${At("portal")}]`),
        U = bt(x, `[${At("portal")}]`),
        G = fe(U, W),
        A = { cancelled: false };
      ((me.current = A),
        queueMicrotask(() => {
          me.current === A && (me.current = null);
          const z =
            ge === void 0 || ge === false
              ? null
              : T || (V?.isConnected === false ? Y() : E);
          let ye = ml(z);
          ye?.isConnected &&
            bt(ye, "[hidden]") &&
            (ye = ([W, _.body].includes($e(_)) && br(true)) || null);
          const ve = M.current ?? typeof ee != "boolean";
          if (
            !A.cancelled &&
            ee &&
            !j.current &&
            Re(ye) &&
            (ve || ye === W || W === _.body || (G && !U?.isConnected) || se)
          ) {
            const Te = { preventScroll: true };
            (ue === "keyboard" && (Te.focusVisible = true), ye.focus(Te));
          }
          j.current = false;
        }));
    };
  }, [r, x, L, R, M, D, S, B, y, de, t]),
    $(() => {
      if (!Et || b || !x) return;
      const _ = $e(Pe(x));
      !Re(_) || !Zn(_) || (fe(x, _) && _.blur());
    }, [b, x]),
    $(() => {
      if (!(r || !N))
        return (
          N.setFocusManagerState({
            modal: f,
            closeOnFocusOut: c,
            open: b,
            onOpenChange: t.setOpen,
            domReference: y,
          }),
          () => {
            N.setFocusManagerState(null);
          }
        );
    }, [r, N, f, b, t, c, y]),
    $(() => {
      if (!(r || !L))
        return (
          Do(L),
          () => {
            queueMicrotask(co);
          }
        );
    }, [r, L]));
  const Ce = !r && (f ? !v : N != null);
  return F.jsxs(u.Fragment, {
    children: [
      Ce &&
        F.jsx(Fn, {
          "data-type": "inside",
          ref: I,
          onFocus: (_) => {
            if (f) {
              const oe = ie();
              oe[oe.length - 1]?.focus();
            } else
              N?.portalNode &&
                ((j.current = false),
                tn(_, N.portalNode)
                  ? Ys(y)?.focus()
                  : (ft(d) ?? N.beforeOutsideRef.current)?.focus());
          },
        }),
      n,
      Ce &&
        F.jsx(Fn, {
          "data-type": "inside",
          ref: Z,
          onFocus: (_) => {
            f
              ? ie()[0]?.focus()
              : N?.portalNode &&
                (c && (j.current = true),
                tn(_, N.portalNode)
                  ? Gs(y)?.focus()
                  : (
                      ft(p) ??
                      N.afterOutsideRef.current ??
                      cl(y, 1, x)
                    )?.focus());
          },
        }),
    ],
  });
}
const ri = u.createContext(void 0);
function yl() {
  const e = u.useContext(ri);
  if (e === void 0) throw new Error(nt(26));
  return e;
}
const xl = "ArrowUp";
const Sl = "ArrowDown";
const vl = "ArrowLeft";
const wl = "ArrowRight";
const Cl = "Home";
const Rl = "End";
const oi = /* @__PURE__ */ new Set([xl, Sl, vl, wl, Cl, Rl]);
const El = "Shift";
const Np = [El, "Control", "Alt", "Meta"];
function Lp(e) {
  return (
    Re(e) &&
    (e.tagName === "TEXTAREA" ||
      (e.tagName === "INPUT" && e.selectionStart != null))
  );
}
function Fp(e, t, n, r) {
  !e ||
    !t ||
    !t.scrollTo ||
    e.scrollTo({
      left: No(e, t, true, r !== "vertical", n === "ltr"),
      top: No(e, t, false, r !== "horizontal", false),
      behavior: "auto",
    });
}
function No(e, t, n, r, o) {
  const s = n ? "Left" : "Top",
    i = n ? "Right" : "Bottom",
    l = n ? "Width" : "Height",
    f = e[`scroll${s}`],
    c = e[`client${l}`];
  if (r && c < e[`scroll${l}`]) {
    const a = Tl(t, e)[n ? "left" : "top"],
      p = _e(e),
      d = _e(t),
      h = parseFloat(p[`scrollPadding${s}`]) || 0,
      m = parseFloat(p[`scrollPadding${i}`]) || 0,
      b = a - (parseFloat(d[`scrollMargin${s}`]) || 0),
      y = a + t[`offset${l}`] + (parseFloat(d[`scrollMargin${i}`]) || 0),
      x = b < f + h;
    if (y > f + c - m && (o || !x)) return y - c + m;
    if (x) return b - h;
  }
  return f;
}
function Tl(e, t) {
  const n = Lo(e),
    r = Lo(t);
  let o = n.left - r.left - t.clientLeft,
    s = n.top - r.top - t.clientTop,
    i = ct(e);
  for (; Re(i) && i !== t && !st(i);)
    ((o -= i.scrollLeft), (s -= i.scrollTop), (i = ct(i)));
  return { left: o, top: s };
}
function Lo(e) {
  let t = 0,
    n = 0,
    r = e;
  for (; r != null;) {
    ((t += r.offsetLeft), (n += r.offsetTop));
    const o = r.offsetParent;
    (o != null && ((t += o.clientLeft), (n += o.clientTop)), (r = o));
  }
  return { left: t, top: n };
}
const Vp = "data-composite-item-active";
const Il = "data-base-ui-composite-root";
const si = u.createContext(void 0);
function Bp() {
  const e = u.useContext(si);
  if (e === void 0) throw new Error(nt(33));
  return e;
}
function Pl() {
  const e = u.useContext(si) != null;
  return function (n) {
    oi.has(n.key) &&
      (e || bt(n.currentTarget, `[${Il}]`)) &&
      n.stopPropagation();
  };
}
const ii = { tabIndex: -1, [Or]: "" };
function Ol(e) {
  return (t) => (t === "touch" ? e.current : true);
}
function Fo(e) {
  e.select("open") && e.set("triggerCount", e.context.triggerElements.size);
}
function Al(e, t) {
  const n = u.useRef(null);
  return ae((r) => {
    const o = n.current;
    if (o !== null) {
      if (o.element === r && o.store === t && o.id === e) return;
      n.current = null;
      const s = o.store;
      s.context.triggerElements.getById(o.id) === o.element &&
        (s.context.triggerElements.delete(o.id), Fo(s));
    }
    r !== null &&
      e !== void 0 &&
      ((n.current = { store: t, id: e, element: r }),
      t.context.triggerElements.add(e, r),
      Fo(t));
  });
}
function kl(e, t, n, r) {
  const o = n.useState("isMountedByTrigger", e),
    s = Al(e, n),
    i = ae((f) => {
      const c = n.select("open"),
        a = n.select("activeTriggerId");
      if (a === e) {
        const p = { activeTriggerElement: f, ...(c ? r : null) };
        n.update(p);
        return;
      }
      if (a == null && c && !n.state.openedWithoutTrigger) {
        const p = { activeTriggerId: e ?? null, activeTriggerElement: f, ...r };
        n.update(p);
      }
    }),
    l = ae((f) => {
      (s(f), f && i(f));
    });
  return (
    $(() => (l(t.current), () => l(null)), [l, t, n, e]),
    $(() => {
      if (o) {
        const f = { activeTriggerElement: t.current, ...r };
        n.update(f);
      }
    }, [o, n, t, ...Object.values(r)]),
    { registerTrigger: l, isMountedByThisTrigger: o }
  );
}
function Ml(e, t) {
  (e.useSyncedValues(t),
    $(
      () => () => {
        e.update({
          activeTriggerProps: Fe,
          inactiveTriggerProps: Fe,
          popupProps: Fe,
        });
      },
      [e],
    ));
}
const Dl = "--nested-dialogs";
const Nl = "data-nested-dialog-open";
const Ll = {
  ...Yr,
  nestedDialogOpen(e) {
    return e ? { [Nl]: "" } : null;
  },
};
const Fl = u.forwardRef(function (t, n) {
  const {
      render: r,
      className: o,
      style: s,
      finalFocus: i,
      initialFocus: l,
      id: f,
      ...c
    } = t,
    a = Tt(),
    p = Pl(),
    d = a.useState("descriptionElementId"),
    h = a.useState("disablePointerDismissal"),
    m = a.useState("popupProps"),
    b = a.useState("modal"),
    y = a.useState("mounted"),
    x = a.useState("nested"),
    w = a.useState("nestedOpenDialogCount"),
    S = a.useState("open"),
    g = a.useState("openMethod"),
    v = a.useState("titleElementId"),
    C = a.useState("transitionStatus"),
    R = a.useState("role"),
    M = a.useState("defaultPopupId");
  (yl(),
    yn({
      open: S,
      ref: a.context.popupRef,
      onComplete() {
        S && a.context.onOpenChangeComplete?.(true);
      },
    }));
  const D = l === void 0 ? Ol(a.context.popupRef) : l,
    O = w > 0,
    B = a.useStateSetter("popupElement"),
    j = Be("div", t, {
      state: { open: S, nested: x, transitionStatus: C, nestedDialogOpen: O },
      props: [
        m,
        {
          id: f ?? M,
          "aria-labelledby": v,
          "aria-describedby": d,
          role: R,
          ...ii,
          hidden: !y,
          onKeyDown: p,
          style: { [Dl]: w },
        },
        c,
      ],
      ref: [n, a.context.popupRef, B],
      stateAttributesMapping: Ll,
    });
  return F.jsx(ni, {
    store: a,
    openInteractionType: g,
    disabled: !y,
    closeOnFocusOut: !h,
    initialFocus: D,
    returnFocus: i,
    modal: b !== false,
    restoreFocus: "popup",
    children: j,
  });
});
function ci(e) {
  return _r(19) ? e : e ? "true" : void 0;
}
const ai = u.forwardRef(function (t, n) {
  const { cutout: r, ...o } = t;
  let s;
  if (r) {
    const i = r.getBoundingClientRect();
    s = `polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${i.left}px ${i.top}px,${i.left}px ${i.bottom}px,${i.right}px ${i.bottom}px,${i.right}px ${i.top}px,${i.left}px ${i.top}px)`;
  }
  return F.jsx("div", {
    ref: n,
    role: "presentation",
    "data-base-ui-inert": "",
    ...o,
    style: {
      position: "fixed",
      inset: 0,
      userSelect: "none",
      WebkitUserSelect: "none",
      clipPath: s,
    },
  });
});
const Vl = u.forwardRef(function (t, n) {
  const { keepMounted: r = false, ...o } = t,
    s = Tt(),
    i = s.useState("mounted"),
    l = s.useState("modal"),
    f = s.useState("open");
  return !i && !r
    ? null
    : F.jsx(ri.Provider, {
        value: r,
        children: F.jsxs(ti, {
          ref: n,
          ...o,
          children: [
            i &&
              l === true &&
              F.jsx(ai, {
                ref: s.context.internalBackdropRef,
                inert: ci(!f),
              }),
            t.children,
          ],
        }),
      });
});
const Lr = [];
let Fr;
function Bl() {
  return Fr;
}
function Hl(e) {
  Lr.push(e);
}
function li(e) {
  const t = (n, r) => {
    const o = qe(Wl).current;
    let s;
    try {
      Fr = o;
      for (const i of Lr) i.before(o);
      s = e(n, r);
      for (const i of Lr) i.after(o);
      o.didInitialize = true;
    } finally {
      Fr = void 0;
    }
    return s;
  };
  return ((t.displayName = e.displayName || e.name), t);
}
function jl(e) {
  return u.forwardRef(li(e));
}
function Wl() {
  return { didInitialize: false };
}
let Vo = {};
let Bo = {};
let Ho = "";
function or(e, t) {
  return pn(e) ? e : t;
}
function jo(e, t, n) {
  return /hidden|clip/.test(e.getComputedStyle(or(t, n)).overflowY);
}
function _l(e) {
  if (typeof document > "u") return false;
  const t = Pe(e);
  return Ee(t).innerWidth - t.documentElement.clientWidth > 0;
}
function Ul(e, t) {
  if (!(
    typeof CSS < "u" &&
    CSS.supports &&
    CSS.supports("scrollbar-gutter", "stable")
  ))
    return false;
  const r = or(e, t),
    o = r.style.overflowY,
    s = e.style.scrollbarGutter;
  ((e.style.scrollbarGutter = "stable"), (r.style.overflowY = "scroll"));
  const i = r.offsetWidth;
  r.style.overflowY = "hidden";
  const l = r.offsetWidth;
  return ((r.style.overflowY = o), (e.style.scrollbarGutter = s), i === l);
}
function $l(e, t) {
  const n = or(e, t),
    r = { overflowY: n.style.overflowY, overflowX: n.style.overflowX };
  return (
    Object.assign(n.style, { overflowY: "hidden", overflowX: "hidden" }),
    () => {
      Object.assign(n.style, r);
    }
  );
}
function ql(e, t, n) {
  let r = 0,
    o = 0,
    s = false;
  const i = ot.create();
  if (Et && (e.visualViewport?.scale ?? 1) !== 1) return () => {};
  function l() {
    const p = e.getComputedStyle(t),
      d = e.getComputedStyle(n),
      b = (p.scrollbarGutter || "").includes("both-edges")
        ? "stable both-edges"
        : "stable";
    ((r = t.scrollTop),
      (o = t.scrollLeft),
      (Vo = {
        scrollbarGutter: t.style.scrollbarGutter,
        overflowY: t.style.overflowY,
        overflowX: t.style.overflowX,
      }),
      (Ho = t.style.scrollBehavior),
      (Bo = {
        position: n.style.position,
        height: n.style.height,
        width: n.style.width,
        boxSizing: n.style.boxSizing,
        overflowY: n.style.overflowY,
        overflowX: n.style.overflowX,
        scrollBehavior: n.style.scrollBehavior,
      }));
    const y = t.scrollHeight > t.clientHeight,
      x = t.scrollWidth > t.clientWidth,
      w = p.overflowY === "scroll" || d.overflowY === "scroll",
      S = p.overflowX === "scroll" || d.overflowX === "scroll",
      g = Math.max(0, e.innerWidth - n.clientWidth),
      v = Math.max(0, e.innerHeight - n.clientHeight),
      C = parseFloat(d.marginTop) + parseFloat(d.marginBottom),
      R = parseFloat(d.marginLeft) + parseFloat(d.marginRight),
      M = or(t, n);
    if (((s = Ul(t, n)), s)) {
      ((t.style.scrollbarGutter = b),
        (M.style.overflowY = "hidden"),
        (M.style.overflowX = "hidden"));
      return;
    }
    (Object.assign(t.style, {
      scrollbarGutter: b,
      overflowY: "hidden",
      overflowX: "hidden",
    }),
      (y || w) && (t.style.overflowY = "scroll"),
      (x || S) && (t.style.overflowX = "scroll"),
      Object.assign(n.style, {
        position: "relative",
        height: C || v ? `calc(100dvh - ${C + v}px)` : "100dvh",
        width: R || g ? `calc(100vw - ${R + g}px)` : "100vw",
        boxSizing: "border-box",
        overflowY: "hidden",
        overflowX: "hidden",
        scrollBehavior: "unset",
      }),
      (n.scrollTop = r),
      (n.scrollLeft = o),
      t.setAttribute("data-base-ui-scroll-locked", ""),
      (t.style.scrollBehavior = "unset"));
  }
  function f() {
    (Object.assign(t.style, Vo),
      Object.assign(n.style, Bo),
      s ||
        ((t.scrollTop = r),
        (t.scrollLeft = o),
        t.removeAttribute("data-base-ui-scroll-locked"),
        (t.style.scrollBehavior = Ho)));
  }
  function c() {
    (f(), i.request(l));
  }
  l();
  const a = xe(e, "resize", c);
  return () => {
    (i.cancel(), f(), typeof e.removeEventListener == "function" && a());
  };
}
class Kl {
  lockCount = 0;
  restore = null;
  timeoutLock = $t.create();
  timeoutUnlock = $t.create();
  acquire(t) {
    return (
      (this.lockCount += 1),
      this.lockCount === 1 &&
        this.restore === null &&
        this.timeoutLock.start(0, () => this.lock(t)),
      this.release
    );
  }
  release = () => {
    ((this.lockCount -= 1),
      this.lockCount === 0 &&
        this.restore &&
        this.timeoutUnlock.start(0, this.unlock));
  };
  unlock = () => {
    this.lockCount === 0 &&
      this.restore &&
      (this.restore(), (this.restore = null));
  };
  lock(t) {
    if (this.lockCount === 0 || this.restore !== null) return;
    const n = Pe(t),
      r = n.documentElement,
      o = n.body,
      s = Ee(r);
    if (jo(s, r, o)) {
      const l = new s.MutationObserver(() => {
          jo(s, r, o) || (l.disconnect(), (this.restore = null), this.lock(t));
        }),
        f = { attributes: true };
      (l.observe(r, f), l.observe(o, f), (this.restore = () => l.disconnect()));
      return;
    }
    const i = Gn || !_l(t);
    this.restore = i ? $l(r, o) : ql(s, r, o);
  }
}
const zl = new Kl();
function ui(e = true, t = null) {
  $(() => {
    if (e) return zl.acquire(t);
  }, [e, t]);
}
let Wo = 0;
const yr = /* @__PURE__ */ new WeakMap();
const xr = /* @__PURE__ */ new WeakMap();
const Yl = () => true;
function fi(e, t = {}) {
  const {
      enabled: n = true,
      escapeKey: r = true,
      outsidePress: o = Yl,
      outsidePressEvent: s = "sloppy",
      referencePress: i,
      bubbles: l,
    } = t,
    f = e.useState("open"),
    c = e.useState("positionerElement"),
    a = e.context,
    { events: p } = a,
    d = e.useState("popupTree"),
    h = ae(o),
    m = ae(() => s),
    b = typeof l == "boolean" ? l : (l?.escapeKey ?? false),
    y = l !== false,
    x = u.useRef(false),
    w = u.useRef(false),
    S = u.useRef(false),
    g = u.useRef(false),
    v = u.useRef(false),
    C = u.useRef(""),
    R = u.useRef(null),
    M = pt(),
    D = pt(),
    O = pt(),
    B = ae(() => {
      (D.clear(), (a.insideReactTree = false));
    }),
    N = ae(
      (I) =>
        Zt(I, e.select("positionerElement")) ||
        Zt(I, e.select("anchorElement")),
    ),
    j = ae((I) => {
      i?.() && e.setOpen(false, Ne(Jn, I.nativeEvent));
    }),
    P = ae((I) => {
      if (!f || !n || !r || I.key !== "Escape") return;
      const Z = za(I) ? I.nativeEvent : I,
        Se = Z.keyCode === 229;
      if (
        v.current ||
        Z.isComposing ||
        Se ||
        (!b && d?.hasBlockingChild(e.select("popupNodeId"), "escapeKeyBubbles"))
      )
        return;
      const H = Ne(Qr, Z);
      (e.setOpen(false, H),
        H.isCanceled || I.preventDefault(),
        !b && !H.isPropagationAllowed && I.stopPropagation());
    }),
    re = u.useMemo(() => (f ? ((Wo += 1), Wo) : 0), [f]),
    K = ae(() => {
      ((a.insideReactTree = true), D.start(0, B));
    }),
    q = ae((I) => {
      if (!f || !n || I.button !== 0) return;
      const Z = et(I.nativeEvent);
      fe(e.select("positionerElement"), Z) &&
        (x.current || ((x.current = true), (w.current = false)));
    }),
    k = ae((I) => {
      !f ||
        !n ||
        ((I.defaultPrevented || I.nativeEvent.defaultPrevented) &&
          x.current &&
          (w.current = true));
    });
  (u.useEffect(() => {
    function I(Z) {
      Z.open || (g.current = false);
    }
    return (
      p.on("openChange", I),
      () => {
        p.off("openChange", I);
      }
    );
  }, [p]),
    u.useEffect(() => B, [B]),
    u.useEffect(() => {
      if (!f || !n)
        return (
          f ||
            ((g.current = false),
            (v.current = false),
            (C.current = ""),
            (R.current = null)),
          B
        );
      ((a.escapeKeyBubbles = b), (a.outsidePressBubbles = y));
      const I = new $t(),
        Z = Pe(c);
      function Se() {
        ((v.current = true),
          O.start(Et ? 5 : 0, () => {
            v.current = false;
          }));
      }
      function H() {
        ((S.current = true),
          I.start(0, () => {
            S.current = false;
          }));
      }
      function J() {
        ((x.current = false), (w.current = false));
      }
      function L() {
        const T = C.current,
          E = T === "pen" || !T ? "mouse" : T,
          V = m(),
          U = typeof V == "function" ? V() : V;
        return typeof U == "string" ? U : U[E];
      }
      function ie(T) {
        const E = L();
        return (
          (E === "intentional" && T.type !== "click") ||
          (E === "sloppy" && T.type === "click")
        );
      }
      function de(T) {
        return (
          N(T) ||
          d
            ?.descendants(e.select("popupNodeId"))
            .some((E) => Zt(T, E.context?.elements.floating))
        );
      }
      function me(T) {
        if (ie(T)) {
          (T.type !== "click" && !N(T) && (I.clear(), (S.current = false)),
            B());
          return;
        }
        if (a.insideReactTree) {
          B();
          return;
        }
        if ((xr.get(T) ?? 0) > re) return;
        const E = et(T),
          V = `[${At("inert")}]`,
          U = De(E) ? E.getRootNode() : null,
          G = Array.from(
            (vt(U) ? U : Pe(e.select("positionerElement"))).querySelectorAll(V),
          );
        if (e.context.triggerElements.hasMatchingElement((ye) => fe(ye, E)))
          return;
        let z = De(E) ? E : null;
        for (; z && !st(z);) {
          const ye = ct(z);
          if (st(ye) || !De(ye)) break;
          z = ye;
        }
        if (!(
          G.length &&
          De(E) &&
          !la(E) &&
          !fe(E, e.select("positionerElement")) &&
          G.every((ye) => !fe(z, ye))
        )) {
          if (Re(E) && !("touches" in T)) {
            const ye = st(E),
              ve = _e(E),
              Te = /auto|scroll/,
              Ke = ye || Te.test(ve.overflowX),
              He = ye || Te.test(ve.overflowY),
              Me = Ke && E.clientWidth > 0 && E.scrollWidth > E.clientWidth,
              Qe = He && E.clientHeight > 0 && E.scrollHeight > E.clientHeight,
              ze = ve.direction === "rtl",
              ce =
                Qe &&
                (ze
                  ? T.offsetX <= E.offsetWidth - E.clientWidth
                  : T.offsetX > E.clientWidth),
              X = Me && T.offsetY > E.clientHeight;
            if (ce || X) return;
          }
          if (!de(T)) {
            if (L() === "intentional") {
              if (T.detail !== 0 && !qt(T) && !g.current) return;
              if (S.current) {
                (I.clear(), (S.current = false));
                return;
              }
            }
            h(T) &&
              (d?.hasBlockingChild(
                e.select("popupNodeId"),
                "outsidePressBubbles",
              ) ||
                (e.setOpen(false, Ne(Jr, T)), B()));
          }
        }
      }
      function Ce(T) {
        L() !== "sloppy" ||
          T.pointerType === "touch" ||
          !e.select("open") ||
          N(T) ||
          me(T);
      }
      function _(T) {
        if (L() !== "sloppy" || !e.select("open") || N(T)) return;
        const E = T.touches[0];
        E &&
          ((R.current = {
            startTime: Date.now(),
            startX: E.clientX,
            startY: E.clientY,
            dismissOnTouchEnd: false,
            dismissOnMouseDown: true,
          }),
          M.start(1e3, () => {
            R.current &&
              ((R.current.dismissOnTouchEnd = false),
              (R.current.dismissOnMouseDown = false));
          }));
      }
      function oe(T, E) {
        const V = et(T);
        if (!V) return;
        const U = xe(V, T.type, (G) => {
          (U(), G === T && E(T));
        });
      }
      function pe(T) {
        ((C.current = "touch"), oe(T, _));
      }
      function le(T) {
        (M.clear(),
          T.type === "pointerdown" &&
            (T.button === 0 && (g.current = true), (C.current = T.pointerType)),
          !(
            T.type === "mousedown" &&
            R.current &&
            !R.current.dismissOnMouseDown
          ) &&
            oe(T, (E) => {
              E.type === "pointerdown" ? Ce(E) : me(E);
            }));
      }
      function Y(T) {
        if ((T.type === "pointercancel" && (g.current = false), !x.current))
          return;
        const E = w.current;
        if ((J(), L() === "intentional")) {
          if (T.type === "pointercancel") {
            E && H();
            return;
          }
          if (!de(T)) {
            if (E) {
              H();
              return;
            }
            h(T) && (I.clear(), (S.current = true), B());
          }
        }
      }
      function W(T) {
        if (L() !== "sloppy" || !R.current || N(T)) return;
        const E = T.touches[0];
        if (!E) return;
        const V = Math.abs(E.clientX - R.current.startX),
          U = Math.abs(E.clientY - R.current.startY),
          G = Math.sqrt(V * V + U * U);
        (G > 5 && (R.current.dismissOnTouchEnd = true),
          G > 10 && (me(T), M.clear(), (R.current = null)));
      }
      function Q(T) {
        oe(T, W);
      }
      function se(T) {
        L() !== "sloppy" ||
          !R.current ||
          N(T) ||
          (R.current.dismissOnTouchEnd && me(T), M.clear(), (R.current = null));
      }
      function ee(T) {
        oe(T, se);
      }
      function ue(T) {
        Zt(T, e.select("positionerElement")) &&
          xr.set(T, Math.max(xr.get(T) ?? 0, re));
      }
      const ge = sn(
        xe(Z, "pointerdown", ue, true),
        xe(Z, "mousedown", ue, true),
        xe(Z, "click", ue, true),
        xe(Z, "touchmove", ue, { capture: true, passive: true }),
        xe(Z, "touchend", ue, { capture: true, passive: true }),
        r &&
          sn(
            xe(
              Z,
              "keydown",
              (T) => {
                b || yr.set(T, Math.max(yr.get(T) ?? 0, re));
              },
              true,
            ),
            xe(Z, "keydown", (T) => {
              re >= (yr.get(T) ?? 0) && P(T);
            }),
            xe(Z, "compositionend", Se),
          ),
        xe(Z, "click", le, true),
        xe(Z, "pointerdown", le, true),
        xe(Z, "pointerup", Y, true),
        xe(Z, "pointercancel", Y, true),
        xe(Z, "mousedown", le, true),
        xe(Z, "mouseup", Y, true),
        xe(Z, "touchstart", pe, { capture: true, passive: true }),
        xe(Z, "touchmove", Q, { capture: true, passive: true }),
        xe(Z, "touchend", ee, { capture: true, passive: true }),
      );
      return () => {
        (ge(), I.clear(), J(), (S.current = false));
      };
    }, [a, c, r, h, f, n, b, y, P, re, B, m, N, d, e, M, O]));
  const te = u.useMemo(
      () => ({ onKeyDown: P, onPointerDown: j, onClick: j }),
      [P, j],
    ),
    ne = u.useMemo(
      () => ({
        onKeyDown: P,
        onPointerDown: k,
        onMouseDown: k,
        onClickCapture: K,
        onMouseDownCapture(I) {
          (K(), q(I));
        },
        onPointerDownCapture(I) {
          (K(), q(I));
        },
        onMouseUpCapture: K,
        onTouchEndCapture: K,
        onTouchMoveCapture: K,
      }),
      [P, K, q, k],
    );
  return u.useMemo(
    () => (n ? { reference: te, floating: ne, trigger: te } : {}),
    [n, te, ne],
  );
}
function Gl({ store: e, parentContext: t, isDrawer: n }) {
  const r = e.useState("open"),
    o = e.useState("mounted"),
    s = e.useState("disablePointerDismissal"),
    i = e.useState("modal"),
    l = e.useState("popupElement"),
    [f, c] = u.useState(0),
    [a, p] = u.useState(0),
    d = f === 0,
    h = fi(e, {
      outsidePressEvent() {
        return e.context.internalBackdropRef.current ||
          e.context.backdropRef.current
          ? "intentional"
          : {
              mouse: i === "trap-focus" ? "sloppy" : "intentional",
              touch: "sloppy",
            };
      },
      outsidePress(m) {
        if (
          !e.context.outsidePressEnabledRef.current ||
          ("button" in m && m.button !== 0)
        )
          return false;
        if ("touches" in m) {
          if (m.type === "touchend") {
            if (m.changedTouches.length !== 1 || m.touches.length !== 0)
              return false;
          } else if (m.touches.length !== 1) return false;
        }
        const b = et(m);
        if (d && !s) {
          if (i) {
            const y = e.context.internalBackdropRef.current,
              x = e.context.backdropRef.current;
            return y || x
              ? y === b ||
                  x === b ||
                  (fe(b, l) &&
                    !(De(b) && b.hasAttribute("data-base-ui-portal")))
              : true;
          }
          return true;
        }
        return false;
      },
      escapeKey: d,
    });
  return (
    ui(r && i === true, l),
    e.useContextCallback("onNestedDialogOpen", (m, b) => {
      (!e.select("open") && !e.select("mounted")) || (c(m), p(b));
    }),
    $(() => {
      !r && !o && (c(0), p(0));
    }, [r, o]),
    $(() => {
      if (r)
        return (
          t?.onNestedDialogOpen?.(f + 1, a + (n ? 1 : 0)),
          () => t?.onNestedDialogOpen?.(0, 0)
        );
    }, [n, r, f, a, t]),
    Ml(e, {
      activeTriggerProps: h.reference,
      inactiveTriggerProps: h.trigger,
      popupProps: h.floating,
      nestedOpenDialogCount: f,
      nestedOpenDrawerCount: a,
    }),
    null
  );
}
var Sr = { exports: {} };
var vr = {};
var _o;
function Xl() {
  if (_o) return vr;
  _o = 1;
  var e = ls();
  function t(p, d) {
    return (p === d && (p !== 0 || 1 / p === 1 / d)) || (p !== p && d !== d);
  }
  var n = typeof Object.is == "function" ? Object.is : t,
    r = e.useState,
    o = e.useEffect,
    s = e.useLayoutEffect,
    i = e.useDebugValue;
  function l(p, d) {
    var h = d(),
      m = r({ inst: { value: h, getSnapshot: d } }),
      b = m[0].inst,
      y = m[1];
    return (
      s(
        function () {
          ((b.value = h), (b.getSnapshot = d), f(b) && y({ inst: b }));
        },
        [p, h, d],
      ),
      o(
        function () {
          return (
            f(b) && y({ inst: b }),
            p(function () {
              f(b) && y({ inst: b });
            })
          );
        },
        [p],
      ),
      i(h),
      h
    );
  }
  function f(p) {
    var d = p.getSnapshot;
    p = p.value;
    try {
      var h = d();
      return !n(p, h);
    } catch {
      return true;
    }
  }
  function c(p, d) {
    return d();
  }
  var a =
    typeof window > "u" ||
    typeof window.document > "u" ||
    typeof window.document.createElement > "u"
      ? c
      : l;
  return (
    (vr.useSyncExternalStore =
      e.useSyncExternalStore !== void 0 ? e.useSyncExternalStore : a),
    vr
  );
}
var Uo;
function di() {
  return (Uo || ((Uo = 1), (Sr.exports = Xl())), Sr.exports);
}
var ao = di();
var wr = { exports: {} };
var Cr = {};
var $o;
function Zl() {
  if ($o) return Cr;
  $o = 1;
  var e = ls(),
    t = di();
  function n(c, a) {
    return (c === a && (c !== 0 || 1 / c === 1 / a)) || (c !== c && a !== a);
  }
  var r = typeof Object.is == "function" ? Object.is : n,
    o = t.useSyncExternalStore,
    s = e.useRef,
    i = e.useEffect,
    l = e.useMemo,
    f = e.useDebugValue;
  return (
    (Cr.useSyncExternalStoreWithSelector = function (c, a, p, d, h) {
      var m = s(null);
      if (m.current === null) {
        var b = { hasValue: false, value: null };
        m.current = b;
      } else b = m.current;
      m = l(
        function () {
          function x(C) {
            if (!w) {
              if (
                ((w = true), (S = C), (C = d(C)), h !== void 0 && b.hasValue)
              ) {
                var R = b.value;
                if (h(R, C)) return (g = R);
              }
              return (g = C);
            }
            if (((R = g), r(S, C))) return R;
            var M = d(C);
            return h !== void 0 && h(R, M) ? ((S = C), R) : ((S = C), (g = M));
          }
          var w = false,
            S,
            g,
            v = p === void 0 ? null : p;
          return [
            function () {
              return x(a());
            },
            v === null
              ? void 0
              : function () {
                  return x(v());
                },
          ];
        },
        [a, p, d, h],
      );
      var y = o(c, m[0], m[1]);
      return (
        i(
          function () {
            ((b.hasValue = true), (b.value = y));
          },
          [y],
        ),
        f(y),
        y
      );
    }),
    Cr
  );
}
var qo;
function Jl() {
  return (qo || ((qo = 1), (wr.exports = Zl())), wr.exports);
}
var Ql = Jl();
const eu = _r(19);
const tu = eu ? ru : ou;
function pi(e, t, n, r, o) {
  return tu(e, t, n, r, o);
}
function nu(e, t, n, r, o) {
  const s = u.useCallback(() => t(e.getSnapshot(), n, r, o), [e, t, n, r, o]);
  return ao.useSyncExternalStore(e.subscribe, s, s);
}
Hl({
  before(e) {
    ((e.syncIndex = 0),
      e.didInitialize ||
        ((e.syncTick = 1),
        (e.syncHooks = []),
        (e.didChangeStore = true),
        (e.getSnapshot = () => {
          let t = false;
          for (let n = 0; n < e.syncHooks.length; n += 1) {
            const r = e.syncHooks[n],
              o = r.selector(r.store.state, r.a1, r.a2, r.a3);
            Object.is(r.value, o) || ((t = true), (r.value = o));
          }
          return (t && (e.syncTick += 1), e.syncTick);
        })));
  },
  after(e) {
    e.syncHooks.length > 0 &&
      (e.didChangeStore &&
        ((e.didChangeStore = false),
        (e.subscribe = (t) => {
          const n = /* @__PURE__ */ new Set();
          for (const o of e.syncHooks) n.add(o.store);
          const r = [];
          for (const o of n) r.push(o.subscribe(t));
          return () => {
            for (const o of r) o();
          };
        })),
      ao.useSyncExternalStore(e.subscribe, e.getSnapshot, e.getSnapshot));
  },
});
function ru(e, t, n, r, o) {
  const s = Bl();
  if (!s) return nu(e, t, n, r, o);
  const i = s.syncIndex;
  s.syncIndex += 1;
  let l;
  return (
    s.didInitialize
      ? ((l = s.syncHooks[i]),
        (l.store !== e ||
          l.selector !== t ||
          !Object.is(l.a1, n) ||
          !Object.is(l.a2, r) ||
          !Object.is(l.a3, o)) &&
          (l.store !== e && (s.didChangeStore = true),
          (l.store = e),
          (l.selector = t),
          (l.a1 = n),
          (l.a2 = r),
          (l.a3 = o),
          (l.value = t(e.getSnapshot(), n, r, o))))
      : ((l = {
          store: e,
          selector: t,
          a1: n,
          a2: r,
          a3: o,
          value: t(e.getSnapshot(), n, r, o),
        }),
        s.syncHooks.push(l)),
    l.value
  );
}
function ou(e, t, n, r, o) {
  return Ql.useSyncExternalStoreWithSelector(
    e.subscribe,
    e.getSnapshot,
    e.getSnapshot,
    (s) => t(s, n, r, o),
  );
}
class su {
  static create(t) {
    return new this(t);
  }
  constructor(t) {
    ((this.state = t),
      (this.listeners = /* @__PURE__ */ new Set()),
      (this.updateTick = 0));
  }
  subscribe = (t) => (
    this.listeners.add(t),
    () => {
      this.listeners.delete(t);
    }
  );
  getSnapshot = () => this.state;
  setState(t) {
    if (this.state === t) return;
    ((this.state = t), (this.updateTick += 1));
    const n = this.updateTick;
    for (const r of this.listeners) {
      if (n !== this.updateTick) return;
      r(t);
    }
  }
  update(t) {
    for (const n in t)
      if (!Object.is(this.state[n], t[n])) {
        this.setState({ ...this.state, ...t });
        return;
      }
  }
  set(t, n) {
    Object.is(this.state[t], n) || this.setState({ ...this.state, [t]: n });
  }
  notifyAll() {
    const t = { ...this.state };
    this.setState(t);
  }
  use(t, n, r, o) {
    return pi(this, t, n, r, o);
  }
}
class iu extends su {
  constructor(t, n = {}, r) {
    (super(t), (this.context = n), (this.selectors = r));
  }
  useSyncedValue(t, n) {
    u.useDebugValue(t);
    const r = this;
    $(() => {
      r.state[t] !== n && r.set(t, n);
    }, [r, t, n]);
  }
  useSyncedValueWithCleanup(t, n) {
    const r = this;
    $(
      () => (
        r.state[t] !== n && r.set(t, n),
        () => {
          r.set(t, void 0);
        }
      ),
      [r, t, n],
    );
  }
  useSyncedValues(t) {
    const n = this,
      r = Object.values(t);
    $(() => {
      n.update(t);
    }, [n, ...r]);
  }
  useControlledProp(t, n) {
    u.useDebugValue(t);
    const r = this,
      o = n !== void 0;
    $(() => {
      o && !Object.is(r.state[t], n) && r.setState({ ...r.state, [t]: n });
    }, [r, t, n, o]);
  }
  select(t, n, r, o) {
    const s = this.selectors[t];
    return s(this.state, n, r, o);
  }
  useState(t, n, r, o) {
    return (u.useDebugValue(t), pi(this, this.selectors[t], n, r, o));
  }
  useContextCallback(t, n) {
    u.useDebugValue(t);
    const r = ae(n ?? we);
    this.context[t] = r;
  }
  useStateSetter(t) {
    const n = u.useRef(void 0);
    return (
      n.current === void 0 &&
        (n.current = (r) => {
          this.set(t, r);
        }),
      n.current
    );
  }
  observe(t, n) {
    let r;
    typeof t == "function" ? (r = t) : (r = this.selectors[t]);
    let o = r(this.state);
    return (
      n(o, o, this),
      this.subscribe((s) => {
        const i = r(s);
        if (!Object.is(o, i)) {
          const l = o;
          ((o = i), n(i, l, this));
        }
      })
    );
  }
}
function gi() {
  const e = /* @__PURE__ */ new Map();
  return {
    emit(t, n) {
      e.get(t)?.forEach((r) => r(n));
    },
    on(t, n) {
      (e.has(t) || e.set(t, /* @__PURE__ */ new Set()), e.get(t).add(n));
    },
    off(t, n) {
      e.get(t)?.delete(n);
    },
  };
}
function cu(e, t, n, r, o = false) {
  const s = r.event;
  (!n || !t || o || (s != null && Ya(s))) && (e.openEvent = n ? s : void 0);
  const i = {
    open: n,
    reason: r.reason,
    nativeEvent: s,
    triggerElement: r.trigger,
  };
  e.events.emit("openChange", i);
}
class au {
  idMap = /* @__PURE__ */ new Map();
  add(t, n) {
    this.idMap.set(t, n);
  }
  delete(t) {
    this.idMap.delete(t);
  }
  hasElement(t) {
    for (const n of this.idMap.values()) if (n === t) return true;
    return false;
  }
  hasMatchingElement(t) {
    for (const n of this.idMap.values()) if (t(n)) return true;
    return false;
  }
  getById(t) {
    return this.idMap.get(t);
  }
  entries() {
    return this.idMap.entries();
  }
  elements() {
    return this.idMap.values();
  }
  get size() {
    return this.idMap.size;
  }
}
function hi(e) {
  return {
    open: false,
    openProp: void 0,
    mounted: false,
    transitionStatus: void 0,
    defaultPopupId: e,
    triggerCount: 0,
    popupTree: null,
    popupNodeId: void 0,
    popupParentNodeId: null,
    preventUnmountingOnClose: false,
    payload: void 0,
    activeTriggerId: null,
    activeTriggerElement: null,
    anchorElement: null,
    openedWithoutTrigger: false,
    openChangeReason: null,
    triggerIdProp: void 0,
    popupElement: null,
    positionerElement: null,
    anchorOverride: null,
    activeTriggerProps: Fe,
    inactiveTriggerProps: Fe,
    popupProps: Fe,
  };
}
function mi() {
  return {
    popupRef: u.createRef(),
    triggerElements: new au(),
    onOpenChange: void 0,
    onOpenChangeComplete: void 0,
    events: gi(),
  };
}
const Nt = (e) => e.triggerIdProp ?? e.activeTriggerId;
const Lt = (e) => e.openProp ?? e.open;
const un = (e) => (e.mounted ? e.activeTriggerElement : null);
const Ko = (e) => (e.popupElement?.id ?? e.defaultPopupId) || void 0;
function bi(e, t) {
  return t !== void 0 && Lt(e) && Nt(e) === t;
}
function lu(e, t) {
  return bi(e, t)
    ? true
    : t !== void 0 &&
        Lt(e) &&
        Nt(e) == null &&
        !e.openedWithoutTrigger &&
        e.triggerCount === 1;
}
const Ct = {
  open: Lt,
  mounted: (e) => e.mounted,
  transitionStatus: (e) =>
    Lt(e) && !e.mounted ? "starting" : e.transitionStatus,
  triggerCount: (e) => e.triggerCount,
  popupTree: (e) => e.popupTree,
  popupNodeId: (e) => e.popupNodeId,
  popupParentNodeId: (e) => e.popupParentNodeId,
  preventUnmountingOnClose: (e) => e.preventUnmountingOnClose,
  payload: (e) => e.payload,
  activeTriggerId: Nt,
  activeTriggerElement: un,
  popupId: Ko,
  isTriggerActive: (e, t) => t !== void 0 && Nt(e) === t,
  isOpenedByTrigger: bi,
  isMountedByTrigger: (e, t) => t !== void 0 && Nt(e) === t && e.mounted,
  triggerProps: (e, t) => (t ? e.activeTriggerProps : e.inactiveTriggerProps),
  triggerPopupId: (e, t) => (lu(e, t) ? Ko(e) : void 0),
  popupProps: (e) => e.popupProps,
  popupElement: (e) => e.popupElement,
  positionerElement: (e) => (Lt(e) && !e.mounted ? null : e.positionerElement),
  defaultPopupId: (e) => e.defaultPopupId,
  anchorElement: (e) => e.anchorElement,
  anchor: (e) => e.anchorOverride ?? un(e),
};
function uu(e, t) {
  const n = un(e),
    r = un(t);
  if (n === r) return t;
  const o = t.anchorOverride === e.anchorOverride && e.anchorOverride === n;
  return {
    ...t,
    anchorElement: r ?? t.anchorElement,
    anchorOverride: o ? r : t.anchorOverride,
  };
}
function fu(e, t, n, r) {
  const o = !t && (e.preventUnmountingOnClose || r),
    s = n?.id ?? null;
  let i = Nt(e),
    l = e.activeTriggerElement;
  return (
    (t || (s && n !== e.activeTriggerElement)) && ((i = s), (l = n ?? null)),
    {
      open: t,
      preventUnmountingOnClose: o,
      activeTriggerId: i,
      activeTriggerElement: l,
      openedWithoutTrigger: t ? n == null : e.openedWithoutTrigger,
    }
  );
}
class yi extends iu {
  openSession = {};
  appliedOpenProp = this.state.openProp;
  setState(t) {
    (!Lt(this.state) && Lt(t) && (this.openSession = {}),
      super.setState(this.anchorsToActiveTrigger() ? uu(this.state, t) : t));
  }
  anchorsToActiveTrigger() {
    return true;
  }
  clearPositioning() {
    this.update({ anchorElement: null, anchorOverride: null });
  }
  setOpen = (t, n) => {
    const r = n;
    if (!t && !this.state.open && !this.state.openProp) {
      this.context.events.emit("droppedClose", void 0);
      return;
    }
    if (this.isOpenChangeIgnored(t, r)) return;
    if (!t && r.trigger == null) {
      const f = this.getCloseTrigger();
      r.trigger = f?.isConnected ? f : void 0;
    }
    let o = false,
      s;
    if (
      ((r.preventUnmountOnClose = () => {
        ((o = true),
          s === this.openSession && this.set("preventUnmountingOnClose", true));
      }),
      this.context.onOpenChange?.(t, r),
      r.isCanceled)
    )
      return;
    cu(
      this.context,
      Ct.open(this.state),
      t,
      r,
      r.trigger != null && r.trigger !== this.state.activeTriggerElement,
    );
    const i = this.prepareOpenChange(t, r),
      l = () => {
        this.update({
          ...i,
          ...fu(this.state, t, r.trigger, o),
          openChangeReason: r.reason,
        });
      };
    (t || (s = this.openSession),
      this.isCommittedSynchronously(r) ? gt.flushSync(l) : l());
  };
  isOpenChangeIgnored(t, n) {
    return false;
  }
  getCloseTrigger() {
    const t = Nt(this.state);
    if (t != null)
      return this.context.triggerElements.getById(t) ?? un(this.state);
  }
  prepareOpenChange(t, n) {
    return {};
  }
  applyOpenProp(t) {
    const n = t !== this.appliedOpenProp;
    ((this.appliedOpenProp = t),
      !(t === void 0 || t === this.state.open) &&
        this.update({
          ...(n ? this.prepareOpenPropChange() : void 0),
          ...(t ? void 0 : { open: false }),
        }));
  }
  prepareOpenPropChange() {
    return {};
  }
  isCommittedSynchronously(t) {
    return t.reason === Zr;
  }
  resetOnUnmount() {
    const t = { mounted: false, preventUnmountingOnClose: false };
    (this.state.open ||
      ((t.activeTriggerId = null), (t.activeTriggerElement = null)),
      this.update({ ...this.prepareUnmount(), ...t }));
  }
  prepareUnmount() {
    return {};
  }
}
function Hp(e, t) {
  return e && t === Ta
    ? { instantType: "focus" }
    : !e && (t === Jn || t === Qr)
      ? { instantType: "dismiss" }
      : t === Zr
        ? { instantType: void 0 }
        : {};
}
function xi(e, t) {
  return (e === Jn || e === kn) && t?.detail === 0;
}
function du(e, t, n) {
  if (xi(t, n) || (e && t === on)) return "click";
  if (!e && (t === Qr || t === on || t == null)) return "dismiss";
}
const pu = {
  ...Ct,
  modal: (e) => e.modal,
  nested: (e) => e.nested,
  nestedOpenDialogCount: (e) => e.nestedOpenDialogCount,
  nestedOpenDrawerCount: (e) => e.nestedOpenDrawerCount,
  disablePointerDismissal: (e) => e.disablePointerDismissal,
  openMethod: (e) => e.openMethod,
  descriptionElementId: (e) => e.descriptionElementId,
  titleElementId: (e) => e.titleElementId,
  viewportElement: (e) => e.viewportElement,
  role: (e) => e.role,
  positionerElement: (e) => e.popupElement,
};
class gu extends yi {
  constructor(t, n) {
    super(hu(t, n), mu(), pu);
  }
}
function hu(e, t) {
  return {
    ...hi(t),
    modal: true,
    disablePointerDismissal: false,
    viewportElement: null,
    descriptionElementId: void 0,
    titleElementId: void 0,
    openMethod: null,
    nested: false,
    nestedOpenDialogCount: 0,
    nestedOpenDrawerCount: 0,
    role: "dialog",
    ...e,
  };
}
function mu() {
  return {
    ...mi(),
    backdropRef: u.createRef(),
    internalBackdropRef: u.createRef(),
    outsidePressEnabledRef: { current: true },
  };
}
class bu {
  nodes = [];
  events = gi();
  addNode(t) {
    this.nodes.push(t);
  }
  removeNode(t) {
    const n = this.nodes.indexOf(t);
    n !== -1 && this.nodes.splice(n, 1);
  }
  getNode(t) {
    return this.nodes.find((n) => n.id === t);
  }
  descendants(t, n = true) {
    return this.nodes
      .filter((r) => r.parentId === t)
      .flatMap((r) => [
        ...(!n || r.context?.open ? [r] : []),
        ...this.descendants(r.id, n),
      ]);
  }
  ancestors(t) {
    const n = [];
    let r = this.getNode(this.getNode(t)?.parentId);
    for (; r;) (n.push(r), (r = this.getNode(r.parentId)));
    return n;
  }
  hasBlockingChild(t, n) {
    return this.descendants(t).some((r) => !r.context.rootStore.context[n]);
  }
  descendantContains(t, n, r = false, o = false) {
    return this.descendants(t, !r).some(
      (s) =>
        fe(s.context?.elements.floating, n) ||
        (o && fe(s.context?.elements.domReference, n)),
    );
  }
}
const Si = u.createContext(void 0);
const vi = u.createContext(null);
const wi = () => u.useContext(Si) || null;
const Ci = () => u.useContext(vi);
function jp(e) {
  const t = Ci(),
    n = wi();
  $(() => {
    if (!e) return;
    const r = { id: e, parentId: n };
    return (
      t?.addNode(r),
      () => {
        t?.removeNode(r);
      }
    );
  }, [t, e, n]);
}
function Wp(e) {
  const { children: t, id: n } = e;
  return F.jsx(Si.Provider, { value: n, children: t });
}
function _p(e) {
  const { children: t } = e,
    n = qe(() => new bu()).current;
  return F.jsx(vi.Provider, { value: n, children: t });
}
function yu(e) {
  const {
      open: t,
      ref: n,
      preventUnmountOnClose: r,
      setPreventUnmountOnClose: o,
      onUnmount: s,
      animateInitialOpen: i,
      subscribeToAttach: l,
    } = e,
    f = ae(o),
    { mounted: c, setMounted: a, transitionStatus: p } = to(t, false, false, i),
    d = t ? false : r;
  $(() => {
    t && f(false);
  }, [t, f]);
  const h = u.useRef(c),
    [m, b] = u.useState(0),
    y = u.useRef(0),
    x = u.useRef(null);
  let w = false;
  const S = () => {
    ((w = true), (h.current = false), a(false), s());
  };
  $(() => {
    (w || (h.current = c),
      x.current !== null &&
        x.current <= m &&
        ((x.current = null), !t && h.current && S()));
  });
  const g = ae(() => {
      if (h.current) {
        if (t) {
          ((y.current += 1), (x.current = y.current), b(y.current));
          return;
        }
        S();
      }
    }),
    v = c && !t && !d,
    [C, R] = u.useState(0);
  return (
    u.useEffect(() => {
      if (!v || n.current != null || !l) return;
      const M = l(() => {
        n.current != null && (M(), R((D) => D + 1));
      });
      return M;
    }, [v, n, l]),
    yn({
      enabled: v,
      open: t,
      ref: n,
      restartKey: C,
      onComplete() {
        t || g();
      },
    }),
    {
      mounted: c,
      transitionStatus: p,
      preventUnmountingOnClose: d,
      forceUnmount: g,
    }
  );
}
function xu(e, t, n = {}) {
  const r = gn();
  return Su(e, t, r, n);
}
function Su(e, t, n, r) {
  const {
      open: o,
      defaultOpen: s = false,
      triggerId: i,
      defaultTriggerId: l = null,
    } = e,
    {
      closeOnActiveTriggerUnmount: f = false,
      animateInitialOpen: c = false,
      disabled: a = false,
      ownsTreeNode: p,
    } = r,
    d = Ti(
      (S) =>
        t({ open: s, openProp: o, activeTriggerId: l, triggerIdProp: i }, S),
      n,
      p,
    ),
    h = Ri(d, e, a);
  d.useControlledProp("triggerIdProp", i);
  const m = d.useState("open"),
    b = !a && m,
    y = d.useState("mounted"),
    x = d.useState("payload");
  Ru(d, { closeOnActiveTriggerUnmount: f });
  const w = Ei(d, h, e, c);
  return { store: d, open: b, mounted: y, payload: x, transitionStatus: w };
}
function vu(e, t, n) {
  const { open: r, defaultOpen: o = false } = e,
    s = Ti(
      (f) =>
        t(
          {
            open: o,
            openProp: r,
            activeTriggerId: null,
            triggerIdProp: void 0,
          },
          f,
        ),
      gn(),
    ),
    i = Ri(s, e, false),
    l = Ei(s, i, e, false, n);
  return { store: s, open: i, transitionStatus: l };
}
function Ri(e, t, n) {
  const { open: r, onOpenChange: o, onOpenChangeComplete: s } = t;
  (e.useControlledProp("openProp", r),
    e.useContextCallback("onOpenChange", o),
    e.useContextCallback("onOpenChangeComplete", s));
  const i = e.useState("open");
  return !n && (r ?? i);
}
function Ei(e, t, n, r, o) {
  const { forceUnmount: s, transitionStatus: i } = Eu(t, e, n.open, r, o);
  return (
    u.useImperativeHandle(
      n.actionsRef,
      () => ({ unmount: s, close: () => e.setOpen(false, Ne(ka)) }),
      [s, e],
    ),
    i
  );
}
function wu(e) {
  const { store: t, handle: n, interactions: r, children: o, payload: s } = e;
  return F.jsxs(u.Fragment, {
    children: [
      n && F.jsx(Cu, { handle: n, store: t }),
      r,
      typeof o == "function" ? o({ payload: s }) : o,
    ],
  });
}
function Ti(e, t, n) {
  const r = Ci(),
    o = wi(),
    s = gn(),
    i = n ? s : void 0,
    l = qe(() => {
      const f = e(t);
      return (
        f.update({ popupTree: r, popupNodeId: i, popupParentNodeId: o }),
        f
      );
    }).current;
  return (
    l.useSyncedValue("defaultPopupId", t),
    l.useSyncedValues({ popupTree: r, popupNodeId: i, popupParentNodeId: o }),
    l
  );
}
function Cu({ handle: e, store: t }) {
  return ($(() => e.attachStore(t), [e, t]), null);
}
function Ru(e, t = {}) {
  const { closeOnActiveTriggerUnmount: n = false } = t,
    r = u.useRef(null),
    o = e.useState("open"),
    s = e.useState("triggerCount"),
    i = e.useState("activeTriggerId"),
    l = e.useState("activeTriggerElement");
  $(() => {
    if (!o) {
      ((r.current = null),
        e.set("triggerCount", 0),
        e.set("openedWithoutTrigger", false));
      return;
    }
    const f = e.context.triggerElements.size,
      c = { triggerCount: f },
      a = e.select("activeTriggerId");
    let p = null;
    if (a) {
      const d = e.context.triggerElements.getById(a);
      if (d)
        ((r.current = a),
          d !== e.state.activeTriggerElement && (c.activeTriggerElement = d));
      else {
        for (const [h, m] of e.context.triggerElements.entries())
          if (m === e.state.activeTriggerElement) {
            ((c.activeTriggerId = h),
              (c.activeTriggerElement = m),
              (r.current = h));
            break;
          }
        c.activeTriggerId === void 0 &&
          (r.current === a ? (p = a) : (r.current = null));
      }
    } else r.current = null;
    if (!p && !a && !e.state.openedWithoutTrigger && f === 1) {
      const d = e.context.triggerElements.entries().next();
      if (!d.done) {
        const [h, m] = d.value;
        ((c.activeTriggerId = h),
          (c.activeTriggerElement = m),
          (r.current = h));
      }
    }
    (e.update(c),
      p &&
        n &&
        queueMicrotask(() => {
          if (
            e.select("open") &&
            e.select("activeTriggerId") === p &&
            !e.context.triggerElements.getById(p)
          ) {
            const d = Ne(wt);
            (e.setOpen(false, d),
              d.isCanceled ||
                e.update({
                  activeTriggerId: null,
                  activeTriggerElement: null,
                }));
          }
        }));
  }, [o, e, s, i, l, n]);
}
function Eu(e, t, n, r, o = t.context.popupRef) {
  $(() => {
    t.applyOpenProp(n);
  }, [n, t]);
  const {
    mounted: s,
    transitionStatus: i,
    forceUnmount: l,
  } = yu({
    open: e,
    ref: o,
    subscribeToAttach: t.subscribe,
    preventUnmountOnClose: t.useState("preventUnmountingOnClose"),
    setPreventUnmountOnClose: (f) => t.set("preventUnmountingOnClose", f),
    animateInitialOpen: r,
    onUnmount() {
      (t.resetOnUnmount(), t.context.onOpenChangeComplete?.(false));
    },
  });
  return (
    qe(() => (t.set("mounted", s), null)),
    t.useSyncedValues({ mounted: s, transitionStatus: i }),
    { forceUnmount: l, transitionStatus: i }
  );
}
function Tu(e, t) {
  ($(() => {
    t || e.set("openMethod", null);
  }, [t, e]),
    $(
      () => () => {
        e.set("openMethod", null);
      },
      [e],
    ));
}
function Iu(e, t) {
  const {
      children: n,
      disablePointerDismissal: r = false,
      modal: o = true,
      handle: s,
    } = t,
    i = e === "drawer",
    l = o,
    f = r,
    c = "dialog",
    a = Tt(true),
    p = a != null,
    d = { modal: l, disablePointerDismissal: f, nested: p, role: c },
    {
      store: h,
      open: m,
      mounted: b,
      payload: y,
    } = xu(t, (w, S) => new gu({ ...w, ...d }, S));
  (h.useSyncedValues(d), Tu(h, m));
  const x = m || b || s != null;
  return F.jsx(Hs.Provider, {
    value: h,
    children: wu({
      store: h,
      handle: s,
      interactions:
        x && F.jsx(Gl, { store: h, parentContext: a?.context, isDrawer: i }),
      children: n,
      payload: y,
    }),
  });
}
const Pu = li(function (t) {
  return Iu("dialog", t);
});
const Ou = u.forwardRef(function (t, n) {
  const { render: r, className: o, style: s, id: i, ...l } = t,
    f = Tt(),
    c = _s(f, "titleElementId"),
    a = Ws(t, c);
  return Be("h2", t, { ref: n, props: [{ id: a }, l] });
});
function Au(e) {
  const t = u.useCallback(
      (r) => (e === void 0 ? we : e.subscribeStore(r)),
      [e],
    ),
    n = u.useCallback(() => (e === void 0 ? void 0 : e.store), [e]);
  return ao.useSyncExternalStore(t, n, () => e?.serverStore);
}
function Ii(e, t = {}) {
  const {
      enabled: n = true,
      event: r = "click",
      toggle: o = true,
      ignoreMouse: s = false,
      stickIfOpen: i = true,
      touchOpenDelay: l = 0,
      reason: f = Jn,
    } = t,
    c = e.context,
    a = u.useRef(void 0),
    p = Ut(),
    d = pt(),
    h = u.useMemo(() => {
      function m(y, x, w, S) {
        const g = Ne(f, x, w);
        y && S === "touch" && l > 0
          ? d.start(l, () => {
              e.setOpen(true, g);
            })
          : e.setOpen(y, g);
      }
      function b(y, x, w) {
        const S = c.openEvent,
          g = e.select("anchorElement") !== x;
        return (y && g) || !y || !o
          ? true
          : S && (typeof i == "function" ? i() : i)
            ? !w(S.type)
            : false;
      }
      return {
        onPointerDown(y) {
          a.current =
            pr(y.pointerType, true) && no(y.nativeEvent)
              ? "virtual"
              : y.pointerType;
        },
        onMouseDown(y) {
          const x = a.current,
            w = y.nativeEvent,
            S = e.select("open");
          if (y.button !== 0 || r === "click" || (pr(x, true) && s)) return;
          const g = b(
              S,
              y.currentTarget,
              (M) => M === "click" || M === "mousedown",
            ),
            v = et(w),
            C = Zn(v);
          if (C || x === "virtual") {
            const M = C ? v : y.currentTarget;
            (!S &&
              !C &&
              !y.defaultPrevented &&
              M.focus({ preventScroll: true }),
              m(g, w, M, x));
            return;
          }
          const R = y.currentTarget;
          p.request(() => {
            m(g, w, R, x);
          });
        },
        onClick(y) {
          if (r === "mousedown-only") return;
          const x = a.current;
          if (r === "mousedown" && x) {
            a.current = void 0;
            return;
          }
          if (pr(x, true) && s) return;
          const w = e.select("open"),
            S = b(
              w,
              y.currentTarget,
              (g) =>
                g === "click" ||
                g === "mousedown" ||
                g === "keydown" ||
                g === "keyup",
            );
          m(S, y.nativeEvent, y.currentTarget, x);
        },
        onKeyDown() {
          a.current = void 0;
        },
      };
    }, [c, r, s, f, e, i, o, p, d, l]);
  return u.useMemo(() => (n ? { reference: h } : Fe), [n, h]);
}
function ku(e) {
  const t = u.useRef(""),
    n = u.useCallback(
      (o) => {
        o.defaultPrevented ||
          ((t.current = o.pointerType), e(o, o.pointerType));
      },
      [e],
    );
  return {
    onClick: u.useCallback(
      (o) => {
        if (o.detail === 0) {
          e(o, "keyboard");
          return;
        }
        ("pointerType" in o ? e(o, o.pointerType) : e(o, t.current),
          (t.current = ""));
      },
      [e],
    ),
    onPointerDown: n,
  };
}
function Pi(e, t) {
  const n = ae((s, i) => {
      (typeof e == "function" ? e() : e) || t(i || (Gn ? "touch" : ""));
    }),
    { onClick: r, onPointerDown: o } = ku(n);
  return u.useMemo(() => ({ onClick: r, onPointerDown: o }), [r, o]);
}
function Mu(e) {
  const [t, n] = u.useState(null),
    r = Pi(e, n);
  return (
    eo(e, (o) => {
      o && !e && n(null);
    }),
    u.useMemo(() => ({ openMethod: t, triggerProps: r }), [t, r])
  );
}
const Du = jl(function (t, n) {
  const {
      render: r,
      className: o,
      style: s,
      disabled: i = false,
      nativeButton: l = true,
      id: f,
      payload: c,
      handle: a,
      ...p
    } = t,
    d = Tt(true),
    m = Au(a) ?? d;
  if (!m) throw new Error(nt(79));
  const b = hn(f),
    y = m.useState("isOpenedByTrigger", b),
    x = m.useState("triggerPopupId", b),
    w = u.useRef(null),
    { registerTrigger: S, isMountedByThisTrigger: g } = kl(b, w, m, {
      payload: c,
    }),
    { getButtonProps: v, buttonRef: C } = mn({ disabled: i, native: l }),
    R = Ii(m),
    M = Pi(
      () => m.select("open"),
      (B) => {
        m.set("openMethod", B);
      },
    ),
    D = { disabled: i, open: y },
    O = m.useState("triggerProps", g);
  return Be("button", t, {
    state: D,
    ref: [C, n, S, w],
    props: [
      R.reference,
      O,
      M,
      {
        [Js]: "",
        id: b,
        "aria-haspopup": "dialog",
        "aria-expanded": y,
        "aria-controls": x,
      },
      p,
      v,
    ],
    stateAttributesMapping: As,
  });
});
function Up({
  icon: e,
  onAfterClose: t,
  open: n,
  onOpenChange: r,
  className: o,
  trigger: s,
  placement: i = "center",
  title: l,
  description: f,
  children: c,
  footer: a,
}) {
  const p = u.useRef(null);
  return F.jsxs(Pu, {
    open: n,
    onOpenChange: r,
    onOpenChangeComplete: t
      ? (d) => {
          d || t();
        }
      : void 0,
    children: [
      s && F.jsx(Du, { render: s }),
      F.jsxs(Vl, {
        children: [
          F.jsx(Ua, {
            className:
              "fixed inset-0 z-40 bg-fu-scrim transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
          }),
          F.jsxs(Fl, {
            ref: p,
            initialFocus: e
              ? (d) =>
                  (d !== "touch" &&
                    p.current?.querySelector("input[role=combobox]")) ||
                  p.current
              : void 0,
            className:
              (o ?? "") +
              (i === "right"
                ? " fixed inset-y-0 right-0 z-50 flex h-dvh w-[min(820px,100vw)] flex-col bg-fu-surface shadow-fu-overlay outline-none transition-transform duration-200 ease-out data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full motion-reduce:transition-none"
                : " modal fixed left-1/2 top-1/2 z-50 w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-overlay outline-none transition-[opacity,transform] duration-200 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0"),
            children: [
              F.jsxs("div", {
                className: "flex items-start justify-between gap-4",
                children: [
                  e &&
                    F.jsx("span", {
                      className: "card-icon",
                      children: F.jsx(jt, { name: e, size: 21 }),
                    }),
                  F.jsxs("div", {
                    children: [
                      F.jsx(Ou, {
                        className:
                          "text-base font-medium tracking-[-0.01em] text-fu-ink",
                        children: l,
                      }),
                      f &&
                        F.jsx(qa, {
                          className:
                            "mt-1 text-[13px] leading-relaxed text-fu-muted",
                          children: f,
                        }),
                    ],
                  }),
                  F.jsx($a, {
                    "aria-label": "Close",
                    className:
                      "-mr-1 -mt-1 rounded-fu-xs p-1 text-fu-muted hover:bg-fu-hover hover:text-fu-ink",
                    children: F.jsx(jt, { name: "x", size: 16 }),
                  }),
                ],
              }),
              c && F.jsx("div", { className: "mt-4", children: c }),
              a &&
                F.jsx("div", {
                  className: "mt-5 flex justify-end gap-2",
                  children: a,
                }),
            ],
          }),
        ],
      }),
    ],
  });
}
function Nu(e) {
  const t = u.useRef(true);
  t.current && ((t.current = false), e());
}
function Lu(e) {
  const [t, n] = u.useState({ current: e, previous: null });
  return (
    Object.is(e, t.current) || n({ current: e, previous: t.current }),
    t.previous
  );
}
function sr(e, t, n) {
  switch (e) {
    case "vertical":
      return t;
    case "horizontal":
      return n;
    default:
      return t || n;
  }
}
function In(e, t) {
  return sr(t, e === Kr || e === Xn, e === Mt || e === Dt);
}
function Rr(e, t, n) {
  return (
    sr(t, e === Xn, n ? e === Mt : e === Dt) ||
    e === "Enter" ||
    e === " " ||
    e === ""
  );
}
function Fu(e, t, n) {
  return sr(t, n ? e === Mt : e === Dt, e === Xn);
}
function Vu(e, t, n, r) {
  const o = n ? e === Dt : e === Mt,
    s = e === Kr;
  return t === "both" || (t === "horizontal" && r)
    ? e === "Escape"
    : sr(t, o, s);
}
function Bu(e, t) {
  const {
      listRef: n,
      activeIndex: r,
      onNavigate: o = () => {},
      enabled: s = true,
      selectedIndex: i = null,
      allowEscape: l = false,
      loopFocus: f = false,
      nested: c = false,
      rtl: a = false,
      virtual: p = false,
      focusItemOnOpen: d = "auto",
      focusItemOnHover: h = true,
      openOnArrowKeyDown: m = true,
      disabledIndices: b = void 0,
      orientation: y = "vertical",
      triggerOrientation: x = y,
      parentOrientation: w,
      id: S,
      resetOnPointerLeave: g = true,
      nestedReturnFocusRef: v,
      grid: C,
      closeOnTab: R = false,
    } = t,
    M = C != null,
    D = e.useState("open"),
    O = e.useState("positionerElement"),
    B = e.useState("anchorElement"),
    N = e.context,
    j = Ln(O),
    P = kr(B),
    re = Ge(j),
    K = e.useState("popupTree"),
    q = u.useRef(d),
    k = u.useRef(i ?? -1),
    te = u.useRef(null),
    ne = u.useRef(true),
    I = ae((V) => {
      o(k.current === -1 ? null : k.current, V);
    }),
    Z = u.useRef(!!O),
    Se = u.useRef(D),
    H = u.useRef(false),
    J = u.useRef(false),
    L = u.useRef(null),
    ie = Ge(b),
    de = Ge(D),
    me = Ge(i),
    Ce = Ge(g),
    _ = Ut(),
    oe = Ut(),
    pe = ae(() => {
      _.cancel();
      function V(z) {
        p || (L.current = Xs(z, { sync: H.current, preventScroll: true }));
      }
      const U = n.current[k.current],
        G = J.current;
      U && V(U);
      const A = () => {
        const z = n.current[k.current] || U;
        z &&
          (U || V(z),
          (G || !ne.current) &&
            z.scrollIntoView?.({ block: "nearest", inline: "nearest" }));
      };
      H.current ? A() : _.request(A);
    });
  ($(() => {
    N.orientation = y;
  }, [N, y]),
    $(() => {
      D || (te.current = null);
    }, [D]),
    $(() => {
      (!D || d !== "auto") && (q.current = d);
    }, [D, d]),
    $(() => {
      s &&
        (D && O
          ? ((k.current = i ?? -1),
            q.current && i != null && ((J.current = true), I()))
          : Z.current && ((k.current = -1), I()));
    }, [s, D, O, i, I]),
    $(() => {
      if (s) {
        if (!D) {
          H.current = false;
          return;
        }
        if (O)
          if (r == null) {
            if (((H.current = false), me.current != null)) return;
            if (
              (Z.current && ((k.current = -1), pe()),
              (!Se.current || !Z.current) &&
                q.current &&
                (te.current != null || q.current === true))
            ) {
              let V = 0;
              const U = () => {
                n.current[0] == null
                  ? (V === 0 ? queueMicrotask(U) : V === 1 && oe.request(U),
                    (V += 1))
                  : ((k.current =
                      te.current == null || Rr(te.current, x, a) || c
                        ? gr(n)
                        : Co(n)),
                    (te.current = null),
                    I());
              };
              U();
            }
          } else
            ln(n.current, r) || ((k.current = r), pe(), (J.current = false));
      }
    }, [s, D, O, r, me, c, n, x, a, I, pe, oe]),
    $(() => {
      if (!s || O || !K || p || !Z.current) return;
      const V = K.getNode(e.select("popupParentNodeId"))?.context?.elements
          .floating,
        U = $e(Pe(B ?? V ?? null)),
        G = K.nodes.some((A) => fe(A.context?.elements.floating, U));
      V && !G && ne.current && V.focus({ preventScroll: true });
    }, [s, O, B, K, e, p]),
    $(() => {
      ((Se.current = D), (Z.current = !!O));
    }));
  const le = r != null,
    Y = ae((V) => {
      if (!de.current) return;
      const U = n.current.indexOf(V.currentTarget);
      U !== -1 && (k.current !== U || r !== U) && ((k.current = U), I(V));
    }),
    W = ae(
      () =>
        w ??
        K?.getNode(e.select("popupParentNodeId"))?.context?.rootStore.context
          .orientation,
    ),
    Q = ae(() => gr(n, ie.current)),
    se = ae((V) => {
      if (
        ((ne.current = false),
        (H.current = true),
        V.which === 229 || (!de.current && V.currentTarget === re.current))
      )
        return;
      if (c && Vu(V.key, y, a, M)) {
        (In(V.key, W()) || Ye(V), e.setOpen(false, Ne(on, V.nativeEvent)));
        const z = v?.current ?? B;
        Re(z) && z.focus();
        return;
      }
      r != null && r !== k.current && !ln(n.current, r) && (k.current = r);
      const U = k.current,
        G = gr(n, b),
        A = Co(n, b);
      if (
        (P ||
          (V.key === "Home" && (Ye(V), (k.current = G), I(V)),
          V.key === "End" && (Ye(V), (k.current = A), I(V))),
        C != null)
      ) {
        const z = C(V, k.current, n, y, f, a, b, G, A);
        if (
          (z != null && z !== k.current && ((k.current = z), I(V)),
          y === "both")
        )
          return;
      }
      if (In(V.key, y)) {
        Ye(V);
        const z = $e(V.currentTarget.ownerDocument);
        if (
          D &&
          !p &&
          fe(V.currentTarget, z) &&
          !n.current.some((Te) => Te != null && fe(Te, z))
        ) {
          ((k.current = Rr(V.key, y, a) ? G : A),
            I(V),
            r === k.current && pe());
          return;
        }
        const { index: ye, wrapped: ve } = tl(n.current, U, {
          decrement: !Rr(V.key, y, a),
          loopFocus: f,
          allowEscape: l,
          disabledIndices: b,
          minIndex: G,
          maxIndex: A,
        });
        (ve && (H.current = false), (k.current = ye), I(V));
      }
    }),
    ee = u.useMemo(
      () => ({
        onFocus(U) {
          ((H.current = true), Y(U));
        },
        onMouseMove(U) {
          wo(U) || ((H.current = true), (J.current = false), h && Y(U));
        },
        onPointerLeave(U) {
          if (
            !de.current ||
            !ne.current ||
            U.pointerType === "touch" ||
            ((H.current = true), !Ce.current)
          )
            return;
          const G = De(U.relatedTarget) ? U.relatedTarget : null;
          if (
            !(!h || n.current.some((A) => fe(A, G))) &&
            (L.current?.(), (L.current = null), (k.current = -1), I(U), !p)
          ) {
            const A = re.current,
              z = $e(Pe(A));
            A && fe(A, z) && A.focus({ preventScroll: true });
          }
        },
      }),
      [Y, de, re, h, n, I, Ce, p],
    ),
    ue = u.useMemo(
      () => p && D && le && { "aria-activedescendant": `${S}-${r}` },
      [p, D, le, S, r],
    ),
    ge = u.useMemo(
      () => ({
        ...(P ? {} : ue),
        onKeyDown(V) {
          if (V.key === "Tab" && (V.shiftKey || R) && D && !p) {
            const U = et(V.nativeEvent);
            if (U && !fe(re.current, U)) return;
            Ye(V);
            const G = Ne(rn, V.nativeEvent);
            e.setOpen(false, G);
            const A = v?.current ?? B;
            !G.isCanceled && Re(A) && A.focus();
            return;
          }
          se(V);
        },
        onPointerMove(V) {
          wo(V) || (ne.current = true);
        },
      }),
      [ue, se, re, P, e, D, p, B, v, R],
    ),
    T = u.useMemo(() => {
      function V(A) {
        e.setOpen(true, Ne(on, A.nativeEvent, A.currentTarget));
      }
      function U(A) {
        d === "auto" && qt(A.nativeEvent) && (q.current = !p);
      }
      function G(A) {
        ((q.current = d),
          d === "auto" && no(A.nativeEvent) && (q.current = true));
      }
      return {
        onKeyDown(A) {
          const z = e.select("open");
          ne.current = false;
          const ye = A.key.startsWith("Arrow"),
            ve = Fu(A.key, W(), a),
            Te = In(A.key, z ? y : x),
            Ke = (c ? ve : Te) || A.key === "Enter" || A.key.trim() === "";
          if (p && z && (!c || Zn(A.currentTarget))) return se(A);
          if (!(!z && !m && ye)) {
            if (Ke) {
              const He = In(A.key, W());
              te.current = c && He ? null : A.key;
            }
            if (c) {
              ve &&
                (Ye(A),
                z ? ((k.current = Q()), I(A), p && re.current?.focus()) : V(A));
              return;
            }
            Te &&
              (me.current != null && (k.current = me.current),
              Ye(A),
              !z && m ? V(A) : se(A),
              z && I(A));
          }
        },
        onFocus(A) {
          A.target === A.currentTarget &&
            e.select("open") &&
            !p &&
            ((k.current = -1), I(A));
        },
        onPointerDown: G,
        onPointerEnter: G,
        onMouseDown: U,
        onClick: U,
      };
    }, [se, d, Q, c, I, e, m, y, x, W, a, me, p, re]),
    E = u.useMemo(() => ({ ...ue, ...T }), [ue, T]);
  return u.useMemo(
    () => (s ? { reference: E, floating: ge, item: ee, trigger: T } : {}),
    [s, E, ge, T, ee],
  );
}
function Hu(e) {
  const {
      getLabel: t,
      getCount: n,
      elementsRef: r,
      getActiveIndex: o,
      onMatch: s,
      disabledIndices: i,
      onTyping: l,
      resetMs: f = 750,
      selectedIndex: c = null,
      stopTypingKeys: a = false,
    } = e,
    p = ae(l),
    d = pt(),
    h = u.useRef(""),
    m = u.useRef(-1),
    b = u.useRef(null),
    y = ae(() => h.current !== ""),
    x = ae((g) => {
      function v(N) {
        return r?.current[N];
      }
      function C(N) {
        const j = v(N);
        return (j && !er(j)) || j?.matches(":disabled")
          ? false
          : i == null || !jn(Ue, N, i);
      }
      function R(N, j = 0) {
        const P = n();
        if (P === 0) return -1;
        const re = ((j % P) + P) % P,
          K = N.toLowerCase();
        for (let q = 0; q < P; q += 1) {
          const k = (re + q) % P;
          if (!(!t(k)?.toLowerCase().startsWith(K) || !C(k))) return k;
        }
        return -1;
      }
      if (
        (h.current.length > 0 && g.key === " " && (Ye(g), p?.(true)),
        h.current.length > 0 &&
          h.current[0] !== " " &&
          R(h.current) === -1 &&
          g.key !== " " &&
          p?.(false),
        g.key.length !== 1 || g.ctrlKey || g.metaKey || g.altKey)
      )
        return;
      a && g.key !== " " && (Ye(g), p?.(true));
      const M = h.current === "";
      (M && (m.current = c ?? o() ?? -1),
        h.current === g.key &&
          R(g.key + g.key) === -1 &&
          ((h.current = ""), (m.current = b.current)),
        (h.current += g.key),
        d.start(f, () => {
          ((h.current = ""), (m.current = b.current), p?.(false));
        }));
      const O = ((M ? (c ?? o() ?? -1) : m.current) ?? 0) + 1,
        B = R(h.current, O);
      B !== -1
        ? (s?.(B, g), (b.current = B))
        : g.key !== " " && ((h.current = ""), p?.(false));
    }),
    w = ae(() => {
      (d.clear(), (h.current = ""), (m.current = b.current), p?.(false));
    }),
    S = ae(() => {
      (d.clear(),
        (b.current = null),
        h.current !== "" && ((h.current = ""), p?.(false)));
    });
  return { onKeyDown: x, isTyping: y, endSession: w, reset: S };
}
function ju(e, t) {
  const {
      listRef: n,
      activeIndex: r,
      enabled: o = true,
      selectedIndex: s = null,
      ...i
    } = t,
    l = e.useState("open"),
    {
      onKeyDown: f,
      endSession: c,
      reset: a,
    } = Hu({
      ...i,
      selectedIndex: s,
      getActiveIndex: () => r,
      getLabel: (h) => n.current[h],
      getCount: () => n.current.length,
      stopTypingKeys: l,
    }),
    p = ae((h) => {
      const m = h.relatedTarget,
        b = e.select("anchorElement"),
        y = e.select("positionerElement");
      fe(b, m) || fe(y, m) || c();
    });
  $(() => {
    (!l && s !== null) || a();
  }, [l, s, a]);
  const d = u.useMemo(() => ({ onKeyDown: f, onBlur: p }), [f, p]);
  return u.useMemo(() => (o ? { reference: d, floating: d } : {}), [o, d]);
}
const lo = u.createContext(void 0);
const Oi = u.createContext(null);
const Ai = u.createContext(false);
function It() {
  const e = u.useContext(lo);
  if (e === void 0) throw new Error(nt(60));
  return e;
}
function Wu() {
  const e = u.useContext(Oi);
  if (e === null) throw new Error(nt(60));
  return e;
}
function _u() {
  return u.useContext(Ai);
}
function Uu(e, t, n = Object.is) {
  const { length: r } = e;
  if (r !== t.length) return false;
  for (let o = 0; o < r; o += 1) if (!n(e[o], t[o])) return false;
  return true;
}
const ki = (e, t) => Object.is(e, t);
function Rt(e, t, n) {
  return e == null || t == null ? Object.is(e, t) : n(e, t);
}
function $u(e, t, n) {
  return Array.isArray(e) && Array.isArray(t)
    ? !Uu(e, t, (r, o) => Rt(r, o, n))
    : e !== t;
}
function Vr(e, t, n) {
  return e ? e.some((r) => (r === void 0 ? false : Rt(t, r, n))) : false;
}
function Mi(e, t, n) {
  return e ? e.findIndex((r) => (r === void 0 ? false : Rt(r, t, n))) : -1;
}
function qu(e, t) {
  if (t !== ki) return (r) => Vr(e, r, t);
  const n = new Set(e);
  return (
    n.delete(void 0),
    (r) => n.has(r) && (r !== 0 || e.some((o) => Object.is(r, o)))
  );
}
function uo(e, t, n, r) {
  const o = r && Array.isArray(t) ? e.findIndex(qu(t, n)) : Mi(e, t, n);
  return o === -1 ? null : o;
}
function $p(e, t, n, r, o, s) {
  return Vr(r, t, o)
    ? s != null && e > s && Vr(r, n[s], o)
      ? s
      : e
    : e === s
      ? uo(n, r, o, true)
      : s;
}
function Ku(e, t, n) {
  return e.filter((r) => !Rt(t, r, n));
}
function Br(e) {
  if (e == null) return "";
  if (typeof e == "string") return e;
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}
function zu(e) {
  return typeof e == "object" && e != null && Array.isArray(e.items);
}
function Di(e) {
  return zu(e?.[0]);
}
function qp(e) {
  return Di(e) ? e.flatMap((t) => t.items) : e;
}
function Ni(e, t) {
  return Di(e) ? e.some((n) => n.items.some(t)) : e.some(t);
}
function Yu(e) {
  return Array.isArray(e)
    ? Ni(e, (t) => t != null && t.value == null && t.label != null)
    : e != null && "null" in e;
}
function Li(e, t) {
  if (t && e != null) return t(e) ?? "";
  if (e && typeof e == "object") {
    if ("label" in e && e.label != null) return String(e.label);
    if ("value" in e) return String(e.value);
  }
  return Br(e);
}
function Mn(e, t) {
  return t && e != null
    ? (t(e) ?? "")
    : e && typeof e == "object" && "value" in e && "label" in e
      ? Br(e.value)
      : Br(e);
}
function Fi(e, t, n) {
  if (n && e != null) return n(e);
  const r = e != null && typeof e == "object";
  if (r && "label" in e && e.label != null) return e.label;
  let o;
  if (Array.isArray(t)) {
    if (!r || "value" in e) {
      const s = r ? e.value : e;
      Ni(t, (i) =>
        i != null && i.value === s ? ((o = i.label), true) : false,
      );
    }
  } else t && Object.hasOwn(t, e) && (o = t[e]);
  return o ?? Li(e);
}
function Gu(e, t, n) {
  const r = [];
  return (
    e.forEach((o, s) => {
      (s > 0 && r.push(", "),
        r.push(F.jsx(u.Fragment, { children: Fi(o, t, n) }, s)));
    }),
    r
  );
}
function Xu(e, t) {
  return e === on || xi(e, t);
}
const Zu = {
  ...Ct,
  id: (e) => e.id,
  labelId: (e) => e.labelId,
  itemToStringLabel: (e) => e.itemToStringLabel,
  isItemEqualToValue: (e) => e.isItemEqualToValue,
  selectedValue: (e) => e.selectedValue,
  selectionMode: (e) => e.selectionMode,
  forceMounted: (e) => e.forceMounted,
  openMethod: (e) => e.openMethod,
  instantType: (e) => e.instantType,
  activeIndex: (e) => e.activeIndex,
  selectedIndex: (e) => e.selectedIndex,
  isActive: (e, t) => e.activeIndex === t,
  triggerElement: (e) => e.triggerElement,
  listElement: (e) => e.listElement,
  popupSide: (e) => e.popupSide,
  anchor: (e) => e.anchorOverride ?? e.anchorElement,
  disabled: (e) => e.disabled,
  readOnly: (e) => e.readOnly,
  required: (e) => e.required,
  modal: (e) => e.modal,
};
class Ju extends yi {
  setState(t) {
    const n = this.state,
      r = this.getAnchorElement(t);
    if (
      r !== this.getAnchorElement(n) ||
      Ct.open(t) !== Ct.open(n) ||
      t.positionerElement !== n.positionerElement
    ) {
      super.setState({ ...t, anchorElement: r });
      return;
    }
    super.setState(t);
  }
  anchorsToActiveTrigger() {
    return false;
  }
  prepareOpenChange(t, n) {
    return { instantType: du(t, n.reason, n.event) };
  }
  prepareOpenPropChange() {
    return { instantType: void 0 };
  }
}
const Qu = {
  ...Zu,
  items: (e) => e.items,
  hasNullItemLabel: (e, t) => t && Yu(e.items),
  multiple: (e) => e.selectionMode === "multiple",
  highlightItemOnHover: (e) => e.highlightItemOnHover,
  hasSelectedValue: (e) => {
    const { selectedValue: t, itemToStringValue: n } = e;
    return t == null
      ? false
      : e.selectionMode === "multiple" && Array.isArray(t)
        ? t.length > 0
        : Mn(t, n) !== "";
  },
  isActiveWhileOpen: (e, t) => Ct.open(e) && e.activeIndex === t,
  isSelected: (e, t) => {
    const n = e.isItemEqualToValue,
      r = e.selectedValue;
    return e.selectionMode === "multiple"
      ? Array.isArray(r) && r.some((o) => Rt(t, o, n))
      : Rt(t, r, n);
  },
  keyboardOpen: (e) => e.keyboardOpen,
  navigateFromSelected: (e) => e.navigateFromSelected,
  inputProps: (e) => e.inputProps,
  highlightedItemId: (e) => e.highlightedItem?.id || void 0,
  itemRoot: (e) => e.itemRoot,
  scrollUpArrowVisible: (e) => e.scrollUpArrowVisible,
  scrollDownArrowVisible: (e) => e.scrollDownArrowVisible,
  hasScrollArrows: (e) => e.hasScrollArrows,
};
class ef extends Ju {
  getAnchorElement(t) {
    return t.triggerElement;
  }
  setState(t) {
    const n = this.state,
      o =
        Ct.open(t) && Ct.transitionStatus(t) === void 0
          ? t.selectionAnchor
          : t.selectedValue;
    if (
      o === n.selectionAnchor &&
      t.itemValues === n.itemValues &&
      t.isItemEqualToValue === n.isItemEqualToValue &&
      t.selectionMode === n.selectionMode
    ) {
      super.setState(t);
      return;
    }
    const i = uo(
      t.itemValues,
      o,
      t.isItemEqualToValue,
      t.selectionMode === "multiple",
    );
    super.setState({ ...t, selectionAnchor: o, selectedIndex: i });
  }
  prepareOpenChange(t, n) {
    return {
      ...super.prepareOpenChange(t, n),
      keyboardOpen: t && Xu(n.reason, n.event),
    };
  }
  prepareUnmount() {
    return {
      activeIndex: null,
      openMethod: null,
      scrollUpArrowVisible: false,
      scrollDownArrowVisible: false,
    };
  }
}
function tf(e) {
  return e == null
    ? wt
    : e.type.startsWith("key")
      ? Pa
      : e.type.startsWith("mouse") || e.type.startsWith("pointer")
        ? Oa
        : wt;
}
function Jt(e, t = Number.MIN_SAFE_INTEGER, n = Number.MAX_SAFE_INTEGER) {
  return Math.max(t, Math.min(e, n));
}
const dt = 1;
function nf(e, t) {
  return Math.max(0, e - t);
}
function rf(e, t) {
  if (t <= 0) return 0;
  const n = Jt(e, 0, t),
    r = n,
    o = t - n,
    s = r <= dt,
    i = o <= dt;
  return s && i ? (r <= o ? 0 : t) : s ? 0 : i ? t : n;
}
function Wn(e, t) {
  e && Object.assign(e.style, t);
}
function Qt(e) {
  return nf(e.scrollHeight, e.clientHeight);
}
const of = {
  position: "relative",
  maxHeight: "100%",
  overflowX: "hidden",
  overflowY: "auto",
};
function sf(e, t, n, r, o) {
  return e || t || n || r || o ? void 0 : "hidden";
}
const cf = u.createContext(null);
function af(e) {
  const {
      id: t,
      value: n,
      defaultValue: r = null,
      onValueChange: o,
      open: s,
      defaultOpen: i = false,
      onOpenChange: l,
      name: f,
      form: c,
      autoComplete: a,
      disabled: p = false,
      readOnly: d = false,
      required: h = false,
      modal: m = true,
      actionsRef: b,
      inputRef: y,
      onOpenChangeComplete: x,
      items: w,
      multiple: S = false,
      itemToStringLabel: g,
      itemToStringValue: v,
      isItemEqualToValue: C = ki,
      highlightItemOnHover: R = true,
      onItemHighlighted: M,
      children: D,
      filterable: O = false,
      allowEscape: B,
      resetOnPointerLeave: N,
    } = e,
    { clearErrors: j } = Ns(),
    {
      setDirty: P,
      setTouched: re,
      setFocused: K,
      validityData: q,
      setFilled: k,
      name: te,
      disabled: ne,
      validation: I,
      validationMode: Z,
      setValidityData: Se,
    } = bn(),
    H = Xr({ id: t }),
    J = ne || p,
    L = te ?? f,
    [ie, de] = us({
      controlled: n,
      default: S ? (r ?? Ue) : r,
      name: "Select",
      state: "value",
    }),
    me = u.useRef([]),
    Ce = u.useRef([]),
    _ = u.useRef(null),
    oe = u.useRef(null),
    pe = u.useRef(0),
    le = u.useRef(null),
    Y = u.useRef([]),
    W = u.useRef(false),
    Q = u.useRef(null),
    se = u.useRef(Ue),
    ee = u.useRef({
      allowSelectedMouseUp: false,
      allowUnselectedMouseUp: false,
      dragY: 0,
    }),
    ue = u.useRef(false),
    ge = u.useRef(ie),
    T = ae((he, Ie) => {
      (l?.(he, Ie),
        !Ie.isCanceled &&
          !he &&
          (Ie.reason === rn || Ie.reason === Jr) &&
          (re(true), K(false), Z === "onBlur" && I.commit(ie)));
    }),
    { store: E, open: V } = vu(
      {
        open: s,
        defaultOpen: i,
        onOpenChange: T,
        onOpenChangeComplete: x,
        actionsRef: b,
      },
      (he, Ie) =>
        new ef(
          {
            ...hi(Ie),
            ...he,
            id: H,
            labelId: void 0,
            modal: m,
            selectionMode: S ? "multiple" : "single",
            disabled: J,
            readOnly: d,
            required: h,
            highlightItemOnHover: R,
            itemToStringLabel: g,
            itemToStringValue: v,
            isItemEqualToValue: C,
            selectedValue: ie,
            items: w,
            forceMounted: false,
            openMethod: null,
            instantType: void 0,
            activeIndex: null,
            selectedIndex: null,
            itemRoot: {
              props: Fe,
              multiple: S,
              disabled: J,
              readOnly: d,
              isItemEqualToValue: C,
            },
            triggerElement: null,
            listElement: null,
            popupSide: null,
            scrollUpArrowVisible: false,
            scrollDownArrowVisible: false,
            hasScrollArrows: false,
            keyboardOpen: false,
            navigateFromSelected: false,
            inputProps: Fe,
            highlightedItem: void 0,
            itemValues: Ue,
            selectionAnchor: ie,
          },
          {
            ...mi(),
            isItemEqualToValue: C,
            setValue: we,
            onItemToggle: we,
            handleScrollArrowVisibility: we,
            syncHighlight: we,
            listRef: me,
            popupRef: _,
            scrollHandlerRef: oe,
            scrollArrowsMountedCountRef: pe,
            valueRef: le,
            valuesRef: Y,
            labelsRef: Ce,
            typingRef: W,
            selectionRef: ee,
            firstItemTextRef: Q,
            itemTextRefsRef: se,
            alignItemWithTriggerActiveRef: ue,
            initialValueRef: ge,
            filterable: O,
          },
          Qu,
        ),
    ),
    { openMethod: U, triggerProps: G } = Mu(V),
    A = E.useState("activeIndex"),
    z = E.useState("selectedIndex"),
    ye = E.useState("keyboardOpen"),
    ve = E.useState("navigateFromSelected"),
    Te = E.useState("triggerElement"),
    Ke = Lu(U),
    He = U ?? Ke,
    Me = u.useMemo(
      () => (S && Array.isArray(ie) ? ie.map((he) => Mn(he, v)) : Mn(ie, v)),
      [S, ie, v],
    ),
    Qe = S ? "" : Me,
    ze = Ge(Te),
    ce = ae(() => Me);
  Ds(ze, H, ie, ce, !J, f);
  const X = S ? Array.isArray(ie) && ie.length > 0 : ie != null && Qe !== "";
  ($(() => {
    k(X);
  }, [X, k]),
    eo(ie, () => {
      (j(L), P($u(ie, q.initialValue, C)), I.change(ie));
    }));
  const be = ae((he, Ie, Xe) => {
      (o?.(he, Ie),
        !Ie.isCanceled && (de(he), Xe && E.context.onItemToggle(Xe.value, Ie)));
    }),
    Oe = ae((he) => {
      const Ie = Qt(he),
        Xe = rf(he.scrollTop, Ie),
        Ht = Xe > 0,
        mt = Xe < Ie;
      (E.set("scrollUpArrowVisible", Ht), E.set("scrollDownArrowVisible", mt));
    }),
    Le = Ii(E, { enabled: !J, event: "mousedown" }),
    Ae = fi(E),
    ke = u.useRef(void 0),
    Ve = u.useRef({ index: null, value: void 0 });
  function lt() {
    const he = E.state.activeIndex,
      Ie = he === null ? void 0 : me.current[he];
    if (Ie?.isConnected === false) return;
    O && E.set("highlightedItem", Ie ?? void 0);
    const Xe = he === null ? void 0 : Y.current[he],
      Ht = Ve.current;
    if (
      (he !== null && Xe === void 0) ||
      (he === Ht.index && Rt(Xe, Ht.value, C))
    )
      return;
    const mt = ke.current;
    ((ke.current = void 0),
      (Ve.current = { index: he, value: Xe }),
      M?.(Xe, Ea(tf(mt), mt, { index: he ?? -1 })));
  }
  $(() => E.context.syncHighlight(), [A, E]);
  const rt = O && !ve ? null : z,
    je = Bu(E, {
      enabled: !J,
      listRef: me,
      activeIndex: A,
      selectedIndex: rt,
      disabledIndices: Ue,
      virtual: O,
      focusItemOnOpen: O ? ye || rt !== null : void 0,
      loopFocus: O,
      allowEscape: B,
      resetOnPointerLeave: N,
      onNavigate(he, Ie) {
        (he === null && !V) ||
          (he !== E.state.activeIndex && (ke.current = Ie?.nativeEvent),
          E.set("activeIndex", he));
      },
      focusItemOnHover: R,
    }),
    ut = ju(E, {
      enabled: !J && (V ? !O : !d && !S),
      listRef: Ce,
      activeIndex: A,
      selectedIndex: z,
      disabledIndices: (he) => Us(me.current[he]),
      onMatch(he, Ie) {
        V
          ? (he !== E.state.activeIndex && (ke.current = Ie.nativeEvent),
            E.set("activeIndex", he))
          : be(Y.current[he], Ne(wt));
      },
      onTyping(he) {
        W.current = he;
      },
    }),
    Vt = u.useMemo(() => {
      if (!O) return je.reference;
      if (!je.trigger) return Fe;
      const { onFocus: he, ...Ie } = je.trigger;
      return Ie;
    }, [O, je.reference, je.trigger]);
  E.useSyncedValue("inputProps", O ? (je.reference ?? Fe) : Fe);
  const Pt = u.useMemo(
      () => Ft(ut.reference, Vt, Ae.reference, Le.reference, G),
      [Le.reference, ut.reference, Vt, Ae.reference, G],
    ),
    Bt = u.useMemo(
      () => Ft(ii, O ? Fe : ut.floating, je.floating, Ae.floating),
      [O, ut.floating, je.floating, Ae.floating],
    ),
    Sn = je.item ?? Fe,
    vn = u.useMemo(
      () => ({
        props: Sn,
        multiple: S,
        disabled: J,
        readOnly: d,
        isItemEqualToValue: C,
      }),
      [Sn, S, J, d, C],
    );
  (E.useContextCallback("isItemEqualToValue", C),
    E.useContextCallback("setValue", be),
    E.useContextCallback("handleScrollArrowVisibility", Oe),
    E.useContextCallback("syncHighlight", lt),
    Nu(() => {
      E.update({ popupProps: Bt, activeTriggerProps: Pt, itemRoot: vn });
    }),
    E.useSyncedValues({
      id: H,
      modal: m,
      selectionMode: S ? "multiple" : "single",
      disabled: J,
      readOnly: d,
      required: h,
      highlightItemOnHover: R,
      selectedValue: ie,
      popupProps: Bt,
      activeTriggerProps: Pt,
      itemRoot: vn,
      items: w,
      itemToStringLabel: g,
      itemToStringValue: v,
      isItemEqualToValue: C,
      openMethod: He,
    }));
  const tc = Wt(y, I.inputRef),
    go = S ? void 0 : L,
    nc = u.useMemo(
      () =>
        !S || !Array.isArray(Me) || !L
          ? null
          : Me.map((he) =>
              F.jsx(
                "input",
                { type: "hidden", form: c, name: L, value: he, disabled: J },
                he,
              ),
            ),
      [S, Me, c, L, J],
    ),
    rc = u.useMemo(() => ({ value: ie, multiple: S }), [ie, S]);
  return F.jsxs(lo.Provider, {
    value: E,
    children: [
      F.jsx(Oi.Provider, {
        value: rc,
        children: F.jsx(Ai.Provider, { value: J, children: D }),
      }),
      F.jsx("input", {
        ...I.getValidationProps(J, {
          onFocus() {
            E.state.triggerElement?.focus({ focusVisible: true });
          },
          onChange(he) {
            if (he.nativeEvent.defaultPrevented || J || d) return;
            const Ie = he.currentTarget.value,
              Xe = Ne(wt, he.nativeEvent);
            function Ht() {
              if (S) return;
              const mt = Ie.toLowerCase();
              let cr = Y.current.findIndex(
                (ar) =>
                  Mn(ar, v).toLowerCase() === mt ||
                  Li(ar, g).toLowerCase() === mt,
              );
              cr === -1 &&
                (cr = Y.current.findIndex(
                  (ar, oc) => Ce.current[oc]?.toLowerCase() === mt,
                ));
              const ho = Y.current[cr];
              ho != null && be(ho, Xe);
            }
            (E.set("forceMounted", true), queueMicrotask(Ht));
          },
        }),
        id: H && go == null ? `${H}-hidden-input` : void 0,
        form: c,
        name: go,
        type: sf(Se !== we, L, a, h, y),
        autoComplete: a,
        value: Qe,
        disabled: J,
        required: h && !(S && X),
        readOnly: d,
        ref: tc,
        style: L ? hs : ms,
        onInvalid: Fs,
        tabIndex: -1,
        "aria-hidden": true,
        suppressHydrationWarning: true,
      }),
      nc,
    ],
  });
}
function lf(e) {
  const t = u.useContext(cf);
  return t === null
    ? F.jsx(af, { ...e })
    : F.jsx(t.Root, { ...e, filterOptions: t.options });
}
function uf(e, t) {
  return e ?? t;
}
const Pn = 5;
function ff(e, t) {
  const n = df(t);
  return (
    e.clientX >= n.left - Pn &&
    e.clientX <= n.right + Pn &&
    e.clientY >= n.top - Pn &&
    e.clientY <= n.bottom + Pn
  );
}
function df(e) {
  const t = e.getBoundingClientRect(),
    n = Ee(e);
  if (qr) return t;
  const r = n.getComputedStyle(e, "::before"),
    o = n.getComputedStyle(e, "::after");
  if (!(r.content !== "none" || o.content !== "none")) return t;
  const i = parseFloat(r.width) || 0,
    l = parseFloat(r.height) || 0,
    f = parseFloat(o.width) || 0,
    c = parseFloat(o.height) || 0,
    a = Math.max(t.width, i, f),
    p = Math.max(t.height, l, c),
    d = a - t.width,
    h = p - t.height;
  return {
    left: t.left - d / 2,
    right: t.right + d / 2,
    top: t.top - h / 2,
    bottom: t.bottom + h / 2,
  };
}
const pf = "data-popup-side";
const gf = u.createContext(null);
function fo() {
  const e = u.useContext(gf);
  return u.useContext(lo)?.context.filterable ? e : null;
}
function hf() {
  return Fe;
}
const mf = 400;
const bf = {
  ...aa,
  ...ys,
  popupSide: (e) => (e ? { [pf]: e } : null),
  value: () => null,
};
const yf = u.forwardRef(function (t, n) {
  const {
      render: r,
      className: o,
      id: s,
      disabled: i = false,
      nativeButton: l = true,
      style: f,
      ...c
    } = t,
    {
      setTouched: a,
      validationMode: p,
      validation: d,
      state: h,
      disabled: m,
    } = bn(),
    { labelId: b } = Gr(),
    y = It(),
    x = y.useState("readOnly"),
    w = y.useState("required"),
    S = _u(),
    g = m || S || i,
    v = y.useState("open"),
    C = y.useState("mounted"),
    R = y.useState("selectedValue"),
    M = y.useState("triggerProps", true),
    D = y.useState("positionerElement"),
    O = y.useState("listElement"),
    B = y.useState("popupSide"),
    N = y.useState("id"),
    j = y.useState("labelId"),
    P = y.useState("hasSelectedValue"),
    re = C && D ? B : null,
    K = s ?? N,
    q = uf(b, j);
  Xr({ id: s });
  const k = Ge(D),
    te = u.useRef(null),
    ne = Ms(g, te),
    { getButtonProps: I, buttonRef: Z } = mn({ disabled: g, native: l }),
    Se = y.useStateSetter("triggerElement"),
    H = pt(),
    J = pt(),
    L = u.useRef(we);
  u.useEffect(() => {
    if (v)
      return (
        J.start(mf, () => {
          ((y.context.selectionRef.current.allowUnselectedMouseUp = true),
            (y.context.selectionRef.current.allowSelectedMouseUp = true));
        }),
        () => {
          (J.clear(), L.current());
        }
      );
    y.context.selectionRef.current = {
      allowSelectedMouseUp: false,
      allowUnselectedMouseUp: false,
      dragY: 0,
    };
  }, [v, y, J]);
  const de = (fo()?.useTriggerProps ?? hf)(),
    me = Ft(
      M,
      {
        id: K,
        role: "combobox",
        "aria-expanded": v,
        "aria-haspopup": "listbox",
        "aria-controls": v ? (O?.id ?? Ln(D)?.id) : void 0,
        "aria-labelledby": q,
        "aria-readonly": x || void 0,
        "aria-required": w || void 0,
        tabIndex: g ? -1 : 0,
        onFocus(oe) {
          (ne(true),
            v &&
              y.context.alignItemWithTriggerActiveRef.current &&
              y.setOpen(false, Ne(wt, oe.nativeEvent)),
            H.start(0, () => {
              y.set("forceMounted", true);
            }));
        },
        onBlur(oe) {
          fe(D, oe.relatedTarget) ||
            (a(true), ne(false), p === "onBlur" && d.commit(R));
        },
        onMouseDown(oe) {
          if (v) return;
          const pe = Pe(oe.currentTarget);
          function le(Y) {
            if (!te.current) return;
            const W = et(Y);
            fe(te.current, W) ||
              fe(k.current, W) ||
              ff(Y, te.current) ||
              y.setOpen(false, Ne(Aa, Y));
          }
          (L.current(), (L.current = xe(pe, "mouseup", le, { once: true })));
        },
      },
      de,
      c,
      I,
    ),
    Ce = d.getValidationProps(g, me);
  Ce.role = "combobox";
  const _ = {
    ...h,
    open: v,
    disabled: g,
    value: R,
    readOnly: x,
    popupSide: re,
    placeholder: !P,
  };
  return Be("button", t, {
    ref: [n, te, Z, Se],
    state: _,
    stateAttributesMapping: bf,
    props: Ce,
  });
});
const xf = { value: () => null };
const Sf = u.forwardRef(function (t, n) {
  const {
      className: r,
      render: o,
      children: s,
      placeholder: i,
      style: l,
      ...f
    } = t,
    c = It(),
    a = c.useState("selectedValue"),
    p = c.useState("items"),
    d = c.useState("itemToStringLabel"),
    h = c.useState("hasSelectedValue"),
    m = !h && i != null && s == null,
    b = c.useState("hasNullItemLabel", m),
    y = { value: a, placeholder: !h };
  let x = null;
  return (
    typeof s == "function"
      ? (x = s(a))
      : s != null
        ? (x = s)
        : m && !b
          ? (x = i)
          : Array.isArray(a)
            ? (x = Gu(a, p, d))
            : (x = Fi(a, p, d)),
    Be("span", t, {
      state: y,
      ref: [n, c.context.valueRef],
      props: [{ children: x }, f],
      stateAttributesMapping: xf,
    })
  );
});
const vf = u.forwardRef(function (t, n) {
  const { render: r, className: o, style: s, ...i } = t,
    c = { open: It().useState("open") };
  return Be("span", t, {
    state: c,
    ref: n,
    props: [{ "aria-hidden": true, children: "\u25BC" }, i],
    stateAttributesMapping: As,
  });
});
const wf = u.forwardRef(function (t, n) {
  const r = It(),
    o = r.useState("mounted"),
    s = r.useState("forceMounted");
  return o || s ? F.jsx(ti, { ref: n, ...t }) : null;
});
const Vi = u.createContext({
  register: we,
  unregister: we,
  subscribeMapChange: () => we,
  guessIndex: () => -1,
});
function Cf() {
  return u.useContext(Vi);
}
class Rf {
  dirty = true;
  #a = null;
  #e = null;
  #n = null;
  #t = null;
  #r = 0;
  #s = null;
  #i = Ue;
  constructor(t) {
    ((this.elementsRef = t.elementsRef),
      (this.labelsRef = t.labelsRef),
      (this.onMapChange = t.onMapChange),
      (this.requestFlush = t.requestFlush));
  }
  get context() {
    return (
      (this.#a ??= {
        register: (t, n) => {
          this.#e ??= /* @__PURE__ */ new Map();
          const r = this.#e.get(t);
          (this.#e.set(t, r && r.setIndex !== n.setIndex ? Ef(r, n) : n),
            this.#c());
        },
        unregister: (t) => {
          this.#e?.delete(t) && this.#c();
        },
        subscribeMapChange: (t) => {
          this.#n ??= /* @__PURE__ */ new Set();
          const n = this.#n;
          return (
            n.add(t),
            () => {
              n.delete(t);
            }
          );
        },
        guessIndex: () => {
          const t = this.#r;
          return ((this.#r += 1), t);
        },
      }),
      this.#a
    );
  }
  setRefs(t, n) {
    (this.elementsRef === t && this.labelsRef === n) ||
      (this.#u(),
      (this.elementsRef = t),
      (this.labelsRef = n),
      (t.current.length = 0),
      n && (n.current.length = 0),
      (this.dirty = true));
  }
  flush() {
    if (((this.dirty = false), !this.#e?.size)) {
      this.#f();
      return;
    }
    const t = this.#t,
      [n, r] = Of(this.#e);
    ((this.#t = n),
      this.#d(n),
      Af(this.#i, r) || this.#p(r),
      !(t && If(t, n)) &&
        (n.forEach((o) => {
          Hi(o.registration) && o.registration.setIndex(o.index);
        }),
        this.#l(n)));
  }
  dispose() {
    (this.#o(), this.#u(), (this.#t = null), (this.dirty = true));
  }
  #f() {
    ((this.#r = 0),
      this.#t?.length !== 0 &&
        ((this.#t = Ue),
        this.#o(),
        (this.elementsRef.current.length = 0),
        this.labelsRef && (this.labelsRef.current.length = 0),
        this.#l(Ue)));
  }
  #l(t) {
    if (!this.#n?.size && !this.onMapChange) return;
    const n = Pf(t);
    (this.#n?.forEach((r) => r(n)), this.onMapChange?.(n));
  }
  #c() {
    this.dirty || ((this.dirty = true), this.requestFlush());
  }
  #d(t) {
    const n = this.elementsRef.current,
      r = this.labelsRef?.current;
    ((n.length = 0),
      r && (r.length = 0),
      t.forEach((o) => {
        ((n[o.index] = o.element), r && (r[o.index] = Tf(o)));
      }),
      (this.#r = n.length));
  }
  #u() {
    ((this.elementsRef.current = []),
      this.labelsRef && (this.labelsRef.current = []));
  }
  #p(t) {
    if (
      (this.#o(),
      (this.#i = t),
      typeof MutationObserver != "function" || t.length < 2)
    )
      return;
    const n = new MutationObserver((o) => {
      Df(o) && !kf(t) && (this.#o(), this.#c());
    });
    this.#s = n;
    const r = /* @__PURE__ */ new Set();
    for (let o = 1; o < t.length; o += 1) {
      const s = Mf(t[o - 1], t[o]);
      s && r.add(s);
    }
    r.forEach((o) => n.observe(o, { childList: true }));
  }
  #o() {
    (this.#s?.disconnect(), (this.#s = null), (this.#i = Ue));
  }
}
const Bi = /* @__PURE__ */ new WeakSet();
function Ef(e, t) {
  const n = {
    ...t,
    setIndex(r) {
      (Hi(e) && e.setIndex(r), t.index === null && t.setIndex(r));
    },
  };
  return (Bi.add(n), n);
}
function Hi(e) {
  return e.index === null || Bi.has(e);
}
function Tf(e) {
  const { label: t, textRef: n } = e.registration;
  return t !== void 0 ? t : (n?.current?.textContent ?? e.element.textContent);
}
function If(e, t) {
  return (
    e.length === t.length &&
    t.every((n, r) => {
      const o = e[r];
      return (
        n.index === o.index &&
        n.element === o.element &&
        n.registration.index === o.registration.index &&
        n.registration.metadata === o.registration.metadata
      );
    })
  );
}
function Pf(e) {
  const t = /* @__PURE__ */ new Map();
  return (
    e.forEach((n) => {
      t.set(n.element, { ...n.registration.metadata, index: n.index });
    }),
    t
  );
}
function Of(e) {
  const t = [],
    n = [];
  (e.forEach((i, l) => {
    if (!l.isConnected) return;
    const f = i.index,
      c = { index: f ?? -1, element: l, registration: i };
    f === null ? n.push(c) : f >= 0 && t.push(c);
  }),
    n.sort((i, l) => ji(i.element, l.element)));
  const r = n.map((i) => i.element);
  if (t.length === 0)
    return (
      n.forEach((i, l) => {
        i.index = l;
      }),
      [n, r]
    );
  const o = new Set(t.map((i) => i.index));
  let s = 0;
  return (
    n.forEach((i) => {
      for (; o.has(s);) s += 1;
      ((i.index = s), t.push(i), (s += 1));
    }),
    t.sort((i, l) => i.index - l.index),
    [t, r]
  );
}
function Af(e, t) {
  return e.length === t.length && e.every((n, r) => n === t[r]);
}
function kf(e) {
  let t = null;
  for (const n of e)
    if (n.isConnected) {
      if (t && ji(t, n) > 0) return false;
      t = n;
    }
  return true;
}
function Mf(e, t) {
  let n = e.parentElement;
  for (; n && !n.contains(t);) n = n.parentElement;
  return n;
}
function Df(e) {
  for (const t of e)
    for (let n = 0; n < t.removedNodes.length; n += 1)
      if (t.removedNodes[n].isConnected) return true;
  return false;
}
function ji(e, t) {
  return e.nextElementSibling === t
    ? -1
    : t.nextElementSibling === e
      ? 1
      : e.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1;
}
function Nf(e) {
  const { elementsRef: t, labelsRef: n, onMapChange: r } = e,
    o = Ts(),
    s = qe(
      () => new Rf({ elementsRef: t, labelsRef: n, requestFlush: o }),
    ).current;
  return (
    $(() => {
      ((s.onMapChange = r), s.setRefs(t, n), s.dirty && s.flush());
    }),
    $(() => () => s.dispose(), [s]),
    s.context
  );
}
function Lf(e) {
  const t = Nf(e);
  return F.jsx(Vi.Provider, { value: t, children: e.children });
}
function zo(e, t, n) {
  let { reference: r, floating: o } = e;
  const s = Je(t),
    i = Qn(t),
    l = Bn(s),
    f = Bn(i),
    c = tt(t),
    a = it(t),
    p = r[f] / 2 - o[f] / 2;
  return {
    [s]: c === "top" || c === "left" ? r[s] - o[l] : r[s] + r[l],
    [i]:
      r[i] +
      r[f] / 2 -
      o[f] / 2 +
      (a ? p * (a === "end" ? 1 : -1) * (n && s === "y" ? -1 : 1) : 0),
  };
}
async function Ff(e, t) {
  var n;
  t === void 0 && (t = {});
  const { x: r, y: o, platform: s, rects: i, elements: l, strategy: f } = e,
    {
      boundary: c = "clippingAncestors",
      rootBoundary: a = "viewport",
      elementContext: p = "floating",
      altBoundary: d = false,
      padding: h = 0,
    } = ht(t, e),
    m = Dr(h),
    y = l[d ? (p === "floating" ? "reference" : "floating") : p],
    x = an(
      await s.getClippingRect({
        element:
          (n = await (s.isElement == null ? void 0 : s.isElement(y))) == null ||
          n
            ? y
            : y.contextElement ||
              (await (s.getDocumentElement == null
                ? void 0
                : s.getDocumentElement(l.floating))),
        boundary: c,
        rootBoundary: a,
        strategy: f,
      }),
    ),
    w =
      p === "floating"
        ? { x: r, y: o, width: i.floating.width, height: i.floating.height }
        : i.reference,
    S = await (s.getOffsetParent == null
      ? void 0
      : s.getOffsetParent(l.floating)),
    g = an(
      s.convertOffsetParentRelativeRectToViewportRelativeRect
        ? await s.convertOffsetParentRelativeRectToViewportRelativeRect({
            elements: l,
            rect: w,
            offsetParent: S,
            strategy: f,
          })
        : w,
    ),
    v = w.width ? g.width / w.width : 0,
    C = w.height ? g.height / w.height : 0,
    R = ((await (s.isElement == null ? void 0 : s.isElement(S))) &&
      (await (s.getScale == null ? void 0 : s.getScale(S)))) || {
      x: v || C || 1,
      y: C || v || 1,
    };
  return {
    top: (x.top - g.top + m.top) / R.y,
    bottom: (g.bottom - x.bottom + m.bottom) / R.y,
    left: (x.left - g.left + m.left) / R.x,
    right: (g.right - x.right + m.right) / R.x,
  };
}
const Vf = 50;
const Bf = async (e, t, n) => {
  const {
      placement: r = "bottom",
      strategy: o = "absolute",
      middleware: s = [],
      platform: i,
    } = n,
    l = i.detectOverflow ? i : { ...i, detectOverflow: Ff },
    f = await (i.isRTL == null ? void 0 : i.isRTL(t));
  let c = await i.getElementRects({ reference: e, floating: t, strategy: o }),
    { x: a, y: p } = zo(c, r, f),
    d = r,
    h = 0;
  const m = {};
  for (let b = 0; b < s.length; b++) {
    const y = s[b];
    if (!y) continue;
    const { name: x, fn: w } = y,
      {
        x: S,
        y: g,
        data: v,
        reset: C,
      } = await w({
        x: a,
        y: p,
        initialPlacement: r,
        placement: d,
        strategy: o,
        middlewareData: m,
        rects: c,
        platform: l,
        elements: { reference: e, floating: t },
      });
    ((a = S ?? a),
      (p = g ?? p),
      (m[x] = { ...m[x], ...v }),
      C &&
        h < Vf &&
        (h++,
        typeof C == "object" &&
          (C.placement && (d = C.placement),
          C.rects &&
            (c =
              C.rects === true
                ? await i.getElementRects({
                    reference: e,
                    floating: t,
                    strategy: o,
                  })
                : C.rects),
          ({ x: a, y: p } = zo(c, d, f))),
        (b = -1)));
  }
  return { x: a, y: p, placement: d, strategy: o, middlewareData: m };
};
const Hf = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      name: "flip",
      options: e,
      async fn(t) {
        var n, r;
        const {
            placement: o,
            middlewareData: s,
            rects: i,
            initialPlacement: l,
            platform: f,
            elements: c,
          } = t,
          {
            mainAxis: a = true,
            crossAxis: p = true,
            fallbackPlacements: d,
            fallbackStrategy: h = "bestFit",
            fallbackAxisSideDirection: m = "none",
            flipAlignment: b = true,
            ...y
          } = ht(e, t);
        if ((n = s.arrow) != null && n.alignmentOffset) return {};
        const x = tt(o),
          w = Je(l),
          S = tt(l) === l,
          g = await (f.isRTL == null ? void 0 : f.isRTL(c.floating)),
          v = d || (S || !b ? [Hn(l)] : Za(l)),
          C = m !== "none";
        !d && C && v.push(...Qa(l, b, m, g));
        const R = [l, ...v],
          M = await f.detectOverflow(t, y),
          D = [];
        let O = ((r = s.flip) == null ? void 0 : r.overflows) || [];
        if ((a && D.push(M[x]), p)) {
          const P = Xa(o, i, g);
          D.push(M[P[0]], M[P[1]]);
        }
        if (
          ((O = [...O, { placement: o, overflows: D }]),
          !D.every((P) => P <= 0))
        ) {
          var B, N;
          const P = (((B = s.flip) == null ? void 0 : B.index) || 0) + 1,
            re = R[P];
          if (
            re &&
            (!(p === "alignment" ? w !== Je(re) : false) ||
              O.every((k) =>
                Je(k.placement) === w ? k.overflows[0] > 0 : true,
              ))
          )
            return {
              data: { index: P, overflows: O },
              reset: { placement: re },
            };
          let K =
            (N = O.filter((q) => q.overflows[0] <= 0).sort(
              (q, k) => q.overflows[1] - k.overflows[1],
            )[0]) == null
              ? void 0
              : N.placement;
          if (!K)
            if (h === "bestFit") {
              var j;
              K =
                (j = O.filter((q) => {
                  const k = Je(q.placement);
                  return !C || k === w || k === "y";
                })
                  .map((q) => [
                    q.placement,
                    q.overflows.reduce((k, te) => k + (te > 0 ? te : 0), 0),
                  ])
                  .sort((q, k) => q[1] - k[1])[0]) == null
                  ? void 0
                  : j[0];
            } else h === "initialPlacement" && (K = l);
          if (o !== K) return { reset: { placement: K } };
        }
        return {};
      },
    }
  );
};
const Wi = /* @__PURE__ */ new Set(["left", "top"]);
async function jf(e, t) {
  const { placement: n, platform: r, elements: o } = e,
    s = await (r.isRTL == null ? void 0 : r.isRTL(o.floating)),
    i = tt(n),
    l = it(n),
    f = Je(n) === "y",
    c = Wi.has(i) ? -1 : 1,
    a = s && f ? -1 : 1,
    p = ht(t, e);
  let d,
    h = 0,
    m;
  return (
    typeof p == "number"
      ? (d = p)
      : ((d = p.mainAxis || 0), (h = p.crossAxis || 0), (m = p.alignmentAxis)),
    l && typeof m == "number" && (h = l === "end" ? m * -1 : m),
    f ? { x: h * a, y: d * c } : { x: d * c, y: h * a }
  );
}
const Wf = function (e) {
  return (
    e === void 0 && (e = 0),
    {
      name: "offset",
      options: e,
      async fn(t) {
        var n, r;
        const { x: o, y: s, placement: i, middlewareData: l } = t,
          f = await jf(t, e);
        return i === ((n = l.offset) == null ? void 0 : n.placement) &&
          (r = l.arrow) != null &&
          r.alignmentOffset
          ? {}
          : { x: o + f.x, y: s + f.y, data: { ...f, placement: i } };
      },
    }
  );
};
const _f = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      name: "shift",
      options: e,
      async fn(t) {
        const { x: n, y: r, placement: o, platform: s } = t,
          {
            mainAxis: i = true,
            crossAxis: l = false,
            limiter: f = {
              fn: (x) => {
                let { x: w, y: S } = x;
                return { x: w, y: S };
              },
            },
            ...c
          } = ht(e, t),
          a = await s.detectOverflow(t, c),
          p = Je(o),
          d = oo(p);
        let h = t[d],
          m = t[p];
        const b = (x, w) =>
          ro(
            w + a[x === "y" ? "top" : "left"],
            w,
            w - a[x === "y" ? "bottom" : "right"],
          );
        (i && (h = b(d, h)), l && (m = b(p, m)));
        const y = f.fn({ ...t, [d]: h, [p]: m });
        return {
          ...y,
          data: { x: y.x - n, y: y.y - r, enabled: { [d]: i, [p]: l } },
        };
      },
    }
  );
};
const Uf = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      options: e,
      fn(t) {
        const { placement: n, rects: r, middlewareData: o } = t,
          { offset: s = 0, mainAxis: i = true, crossAxis: l = true } = ht(e, t),
          f = Je(n),
          c = oo(f);
        let a = t[c],
          p = t[f];
        const d = ht(s, t),
          { mainAxis: h = 0, crossAxis: m = 0 } =
            typeof d == "number" ? { mainAxis: d } : d;
        if (i) {
          const y = c === "y" ? "height" : "width",
            x = r.reference[c] - r.floating[y] + h,
            w = r.reference[c] + r.reference[y] - h;
          a < x ? (a = x) : a > w && (a = w);
        }
        if (l) {
          var b;
          const y = c === "y" ? "width" : "height",
            x = Wi.has(tt(n)),
            w = ((b = o.offset) == null ? void 0 : b[f]) || 0,
            S = r.reference[f] - r.floating[y] + (x ? w : m),
            g = r.reference[f] + r.reference[y] + (x ? -m : w);
          p < S ? (p = S) : p > g && (p = g);
        }
        return { [c]: a, [f]: p };
      },
    }
  );
};
const $f = function (e) {
  return (
    e === void 0 && (e = {}),
    {
      name: "size",
      options: e,
      async fn(t) {
        const { placement: n, rects: r, platform: o, elements: s } = t,
          { apply: i = () => {}, ...l } = ht(e, t),
          f = await o.detectOverflow(t, l),
          c = tt(n),
          a = it(n),
          p = Je(n) === "y",
          { width: d, height: h } = r.floating;
        let m, b;
        p
          ? ((m = c),
            (b =
              a ===
              ((await (o.isRTL == null ? void 0 : o.isRTL(s.floating)))
                ? "start"
                : "end")
                ? "left"
                : "right"))
          : ((b = c), (m = a === "end" ? "top" : "bottom"));
        const y = h - f.top - f.bottom,
          x = d - f.left - f.right,
          w = cn(h - f[m], y),
          S = cn(d - f[b], x),
          g = t.middlewareData.shift,
          v = !g;
        let C = w,
          R = S;
        (g != null && g.enabled.x && (R = x),
          g != null && g.enabled.y && (C = y),
          v &&
            !a &&
            (p
              ? (R = d - 2 * xt(f.left, f.right))
              : (C = h - 2 * xt(f.top, f.bottom))),
          await i({ ...t, availableWidth: R, availableHeight: C }));
        const M = await o.getDimensions(s.floating);
        return d !== M.width || h !== M.height
          ? { reset: { rects: true } }
          : {};
      },
    }
  );
};
function _i(e) {
  const t = _e(e);
  let n = parseFloat(t.width) || 0,
    r = parseFloat(t.height) || 0;
  const o = Re(e),
    s = o ? e.offsetWidth : n,
    i = o ? e.offsetHeight : r,
    l = Vn(n) !== s || Vn(r) !== i;
  return (l && ((n = s), (r = i)), { width: n, height: r, $: l });
}
function po(e) {
  return De(e) ? e : e.contextElement;
}
function fn(e) {
  const t = po(e);
  if (!Re(t)) return St(1);
  const n = t.getBoundingClientRect(),
    { width: r, height: o, $: s } = _i(t),
    i = (s ? Vn(n.width) : n.width) / r,
    l = (s ? Vn(n.height) : n.height) / o;
  return {
    x: i && Number.isFinite(i) ? i : 1,
    y: l && Number.isFinite(l) ? l : 1,
  };
}
const qf = St(0);
function Ui(e) {
  const t = Ee(e);
  return !jr() || !t.visualViewport
    ? qf
    : { x: t.visualViewport.offsetLeft, y: t.visualViewport.offsetTop };
}
function Kf(e, t, n) {
  return (t === void 0 && (t = false), !!n && t && n === Ee(e));
}
function dn(e, t, n, r) {
  (t === void 0 && (t = false), n === void 0 && (n = false));
  const o = e.getBoundingClientRect(),
    s = po(e),
    i = t && (!r || De(r)) ? fn(r || e) : St(1),
    l = Kf(s, n, r) ? Ui(s) : St(0);
  let f = (o.left + l.x) / i.x,
    c = (o.top + l.y) / i.y,
    a = o.width / i.x,
    p = o.height / i.y;
  if (s && r) {
    const d = Ee(s),
      h = De(r) ? Ee(r) : r;
    let m = d,
      b = Tr(m);
    for (; b && h !== m;) {
      const y = fn(b),
        x = b.getBoundingClientRect(),
        w = _e(b),
        S = x.left + (b.clientLeft + parseFloat(w.paddingLeft)) * y.x,
        g = x.top + (b.clientTop + parseFloat(w.paddingTop)) * y.y;
      ((f *= y.x),
        (c *= y.y),
        (a *= y.x),
        (p *= y.y),
        (f += S),
        (c += g),
        (m = Ee(b)),
        (b = Tr(m)));
    }
  }
  return an({ width: a, height: p, x: f, y: c });
}
function _n(e) {
  return e.currentCSSZoom || 1;
}
function ir(e, t) {
  return (
    t === void 0 && (t = e.getBoundingClientRect()),
    t.left + e.scrollLeft
  );
}
function $i(e, t) {
  const n = e.getBoundingClientRect(),
    r = n.left + t.scrollLeft - ir(e, n),
    o = n.top + t.scrollTop;
  return { x: r, y: o };
}
function zf(e) {
  let { elements: t, rect: n, offsetParent: r, strategy: o } = e;
  const s = o === "fixed",
    i = at(r);
  if (r === i) return n;
  let l = { scrollLeft: 0, scrollTop: 0 },
    f = St(1),
    c = 0,
    a = 0;
  const p = Re(r);
  if ((p || !s) && ((We(r) !== "body" || pn(i)) && (l = Wr(r)), p)) {
    const h = dn(r);
    ((f = fn(r)),
      (c = h.x + r.clientLeft * f.x),
      (a = h.y + r.clientTop * f.y));
  }
  const d = !p && !s ? $i(i, l) : St(0);
  return (
    !De(r) && t && (f = St(_n(t.floating))),
    {
      width: n.width * f.x,
      height: n.height * f.y,
      x: n.x * f.x - l.scrollLeft * (p ? f.x : 1) + c + d.x,
      y: n.y * f.y - l.scrollTop * (p ? f.y : 1) + a + d.y,
    }
  );
}
function Yf(e) {
  return e.getClientRects ? Array.from(e.getClientRects()) : [];
}
function Gf(e) {
  const t = Wr(e),
    n = e.ownerDocument.body || e,
    r = xt(e.scrollWidth, e.clientWidth, n.scrollWidth, n.clientWidth),
    o = xt(e.scrollHeight, e.clientHeight, n.scrollHeight, n.clientHeight);
  let s = -t.scrollLeft + ir(e);
  const i = -t.scrollTop;
  return (
    _e(n).direction === "rtl" && (s += xt(e.clientWidth, n.clientWidth) - r),
    { width: r, height: o, x: s, y: i }
  );
}
const Xf = 25;
function Zf(e, t, n) {
  n === void 0 && (n = "viewport");
  const r = n === "layoutViewport",
    o = Ee(e),
    s = at(e),
    i = o.visualViewport;
  let l = s.clientWidth,
    f = s.clientHeight,
    c = 0,
    a = 0;
  if (i) {
    const m = !jr() || t === "fixed";
    r
      ? m || ((c = -i.offsetLeft), (a = -i.offsetTop))
      : ((l = i.width),
        (f = i.height),
        m && ((c = i.offsetLeft), (a = i.offsetTop)));
  }
  const p = s.getBoundingClientRect(),
    d = ir(s, p),
    h =
      o.document.compatMode === "BackCompat"
        ? l - s.clientWidth
        : s.clientWidth - s.offsetWidth * _n(s);
  if (d <= 0 && h > 0 && h / _n(s.ownerDocument.body || s) <= Xf) {
    const m = _e(s).scrollbarGutter;
    m && m !== "auto" && (l -= h);
  }
  return { width: l, height: f, x: c, y: a };
}
function Jf(e, t) {
  const n = dn(e, true, t === "fixed"),
    r = n.top + e.clientTop,
    o = n.left + e.clientLeft,
    s = fn(e),
    i = e.clientWidth * s.x,
    l = e.clientHeight * s.y,
    f = o * s.x,
    c = r * s.y;
  return { width: i, height: l, x: f, y: c };
}
function Yo(e, t, n) {
  let r;
  if (t === "viewport" || t === "layoutViewport") r = Zf(e, n, t);
  else if (t === "document") r = Gf(at(e));
  else if (De(t)) r = Jf(t, n);
  else {
    const o = Ui(e);
    r = { x: t.x - o.x, y: t.y - o.y, width: t.width, height: t.height };
  }
  return an(r);
}
function Qf(e, t) {
  const n = t.get(e);
  if (n) return n;
  let r = _t(e, [], false).filter((l) => De(l) && !st(l)),
    o = null;
  const s = _e(e).position === "fixed";
  let i = s ? ct(e) : e;
  for (; De(i) && !st(i);) {
    const l = _e(i),
      f = Hr(i),
      c = o ? o.position : s ? "fixed" : "";
    if (
      (!f && (c === "fixed" || (c === "absolute" && l.position === "static"))
        ? (r = r.filter((p) => p !== i))
        : (o = l),
      zn(i))
    ) {
      const p = _t(i, [], false);
      r = r.filter((d) => !p.includes(d));
      break;
    }
    i = ct(i);
  }
  return (t.set(e, r), r);
}
function ed(e) {
  let { element: t, boundary: n, rootBoundary: r, strategy: o } = e;
  const i = [
      ...(n === "clippingAncestors"
        ? zn(t)
          ? []
          : Qf(t, this._c)
        : [].concat(n)),
      r,
    ],
    l = Yo(t, i[0], o);
  let f = l.top,
    c = l.right,
    a = l.bottom,
    p = l.left;
  for (let d = 1; d < i.length; d++) {
    const h = Yo(t, i[d], o);
    ((f = xt(h.top, f)),
      (c = cn(h.right, c)),
      (a = cn(h.bottom, a)),
      (p = xt(h.left, p)));
  }
  return { width: c - p, height: a - f, x: p, y: f };
}
function td(e) {
  const { width: t, height: n } = _i(e);
  return { width: t, height: n };
}
function nd(e, t, n, r) {
  const o = Re(t),
    s = at(t),
    i = n === "fixed",
    l = dn(e, true, i, t);
  let f = { scrollLeft: 0, scrollTop: 0 },
    c = 0,
    a = 0;
  if ((o || !i) && ((We(t) !== "body" || pn(s)) && (f = Wr(t)), o)) {
    const h = dn(t, true, i, t);
    ((c = h.x + t.clientLeft), (a = h.y + t.clientTop));
  }
  o || (c = ir(s));
  const p = !o && !i ? $i(s, f) : St(0),
    d = De(t) ? 1 : _n(r);
  return {
    x: (l.left + f.scrollLeft - c - p.x) / d,
    y: (l.top + f.scrollTop - a - p.y) / d,
    width: l.width / d,
    height: l.height / d,
  };
}
function Er(e) {
  return _e(e).position === "static";
}
function Go(e, t) {
  if (!Re(e) || _e(e).position === "fixed") return null;
  if (t) return t(e);
  let n = e.offsetParent;
  return (at(e) === n && (n = n.ownerDocument.body), n);
}
function qi(e, t) {
  const n = Ee(e);
  if (zn(e)) return n;
  if (!Re(e)) {
    let o = ct(e);
    for (; o && !st(o);) {
      if (De(o) && !Er(o)) return o;
      o = ct(o);
    }
    return n;
  }
  let r = Go(e, t);
  for (; r && dc(r) && Er(r);) r = Go(r, t);
  return r && st(r) && Er(r) && !Hr(r) ? n : r || hc(e) || n;
}
const rd = async function (e) {
  const t = this.getOffsetParent || qi,
    n = this.getDimensions,
    r = await n(e.floating);
  return {
    reference: nd(e.reference, await t(e.floating), e.strategy, e.floating),
    floating: { x: 0, y: 0, width: r.width, height: r.height },
  };
};
function od(e) {
  return _e(e).direction === "rtl";
}
const Ki = {
  convertOffsetParentRelativeRectToViewportRelativeRect: zf,
  getDocumentElement: at,
  getClippingRect: ed,
  getOffsetParent: qi,
  getElementRects: rd,
  getClientRects: Yf,
  getDimensions: td,
  getScale: fn,
  isElement: De,
  isRTL: od,
};
function zi(e, t) {
  return (
    e.x === t.x && e.y === t.y && e.width === t.width && e.height === t.height
  );
}
function sd(e, t, n) {
  let r = null,
    o;
  const s = at(e);
  function i() {
    var a;
    (clearTimeout(o), (a = r) == null || a.disconnect(), (r = null));
  }
  function l(a, p) {
    (a === void 0 && (a = false), p === void 0 && (p = 1), i());
    const d = e.getBoundingClientRect(),
      { left: h, top: m, width: b, height: y } = d;
    if ((a || t(), !b || !y)) return;
    const x = kt(m),
      w = kt(s.clientWidth - (h + b)),
      S = kt(s.clientHeight - (m + y)),
      g = kt(h),
      C = {
        rootMargin: -x + "px " + -w + "px " + -S + "px " + -g + "px",
        threshold: ro(0, p, 1) || 1,
      };
    let R = true;
    function M(D) {
      const O = D[0].intersectionRatio;
      if (!zi(d, e.getBoundingClientRect())) return l();
      if (O !== p) {
        if (!R) return l();
        O
          ? l(false, O)
          : (o = setTimeout(() => {
              l(false, 1e-7);
            }, 1e3));
      }
      R = false;
    }
    try {
      r = new IntersectionObserver(M, { ...C, root: s.ownerDocument });
    } catch {
      r = new IntersectionObserver(M, C);
    }
    r.observe(e);
  }
  const f = Ee(e),
    c = () => l(n);
  return (
    f.addEventListener("resize", c),
    l(true),
    () => {
      (f.removeEventListener("resize", c), i());
    }
  );
}
function Xo(e, t, n, r) {
  r === void 0 && (r = {});
  const {
      ancestorScroll: o = true,
      ancestorResize: s = true,
      elementResize: i = typeof ResizeObserver == "function",
      layoutShift: l = typeof IntersectionObserver == "function",
      animationFrame: f = false,
    } = r,
    c = po(e),
    a = o || s ? [...(c ? _t(c) : []), ...(t ? _t(t) : [])] : [];
  a.forEach((v) => {
    (o && v.addEventListener("scroll", n),
      s && v.addEventListener("resize", n));
  });
  const p = c && l ? sd(c, n, s) : null;
  let d = -1,
    h = null,
    m = -1,
    b = -1,
    y = false;
  i &&
    ((h = new ResizeObserver((v) => {
      let C = false,
        R = false;
      (v.forEach((M) => {
        let { target: D, contentRect: O } = M;
        if (D !== t) {
          ((C = true), (R = true));
          return;
        }
        y && ((y = false), (C = true));
        const { width: B, height: N } = O;
        ((B !== m || N !== b) && (C = true), (m = B), (b = N));
      }),
        C &&
          (h &&
            t &&
            (h.unobserve(t),
            cancelAnimationFrame(d),
            (d = requestAnimationFrame(() => {
              var M;
              (M = h) == null || M.observe(t);
            })),
            (y = R)),
          n()));
    })),
    c && !f && h.observe(c),
    t && h.observe(t));
  let x,
    w = null,
    S = false;
  f && g();
  function g() {
    const v = dn(e);
    (w && !zi(w, v) && n(), (w = v), S || (x = requestAnimationFrame(g)));
  }
  return (
    n(),
    () => {
      var v;
      (a.forEach((C) => {
        (o && C.removeEventListener("scroll", n),
          s && C.removeEventListener("resize", n));
      }),
        p?.(),
        (v = h) == null || v.disconnect(),
        (h = null),
        f && ((S = true), cancelAnimationFrame(x)));
    }
  );
}
const id = Wf;
const cd = _f;
const ad = Hf;
const ld = $f;
const ud = Uf;
const fd = (e, t, n) => {
  const r = /* @__PURE__ */ new Map(),
    o = n ?? {},
    s = { ...Ki, ...o.platform, _c: r };
  return Bf(e, t, { ...o, platform: s });
};
var dd = typeof document < "u";
var pd = function () {};
var On = dd ? u.useLayoutEffect : pd;
function Un(e, t) {
  if (e === t) return true;
  if (typeof e != typeof t) return false;
  if (typeof e == "function" && e.toString() === t.toString()) return true;
  let n, r, o;
  if (e && t && typeof e == "object") {
    if (Array.isArray(e)) {
      if (((n = e.length), n !== t.length)) return false;
      for (r = n; r-- !== 0;) if (!Un(e[r], t[r])) return false;
      return true;
    }
    if (((o = Object.keys(e)), (n = o.length), n !== Object.keys(t).length))
      return false;
    for (r = n; r-- !== 0;) if (!{}.hasOwnProperty.call(t, o[r])) return false;
    for (r = n; r-- !== 0;) {
      const s = o[r];
      if (!(s === "_owner" && e.$$typeof) && !Un(e[s], t[s])) return false;
    }
    return true;
  }
  return e !== e && t !== t;
}
function Yi(e) {
  return typeof window > "u"
    ? 1
    : (e.ownerDocument.defaultView || window).devicePixelRatio || 1;
}
function Zo(e, t) {
  const n = Yi(e);
  return Math.round(t * n) / n;
}
const gd = { ...as };
const hd = gd.useInsertionEffect || ((e) => e());
function Jo(e) {
  const t = u.useRef(e);
  return (
    hd(() => {
      t.current = e;
    }),
    t
  );
}
function md(e) {
  e === void 0 && (e = {});
  const {
      placement: t = "bottom",
      strategy: n = "absolute",
      middleware: r = [],
      platform: o,
      elements: { reference: s, floating: i } = {},
      transform: l = true,
      whileElementsMounted: f,
      open: c,
    } = e,
    [a, p] = u.useState({
      x: 0,
      y: 0,
      strategy: n,
      placement: t,
      middlewareData: {},
      isPositioned: false,
    }),
    [d, h] = u.useState(r);
  Un(d, r) || h(r);
  const [m, b] = u.useState(null),
    [y, x] = u.useState(null),
    w = u.useCallback((k) => {
      k !== C.current && ((C.current = k), b(k));
    }, []),
    S = u.useCallback((k) => {
      k !== R.current && ((R.current = k), x(k));
    }, []),
    g = s || m,
    v = i || y,
    C = u.useRef(null),
    R = u.useRef(null),
    M = u.useRef(a),
    D = f != null,
    O = Jo(f),
    B = Jo({
      placement: t,
      strategy: n,
      middleware: d,
      ...(o && { platform: o }),
      open: c,
    }),
    N = u.useCallback(() => {
      !C.current ||
        !R.current ||
        fd(C.current, R.current, B.current).then((k) => {
          const te = { ...k, isPositioned: B.current.open !== false };
          j.current &&
            !Un(M.current, te) &&
            ((M.current = te),
            gt.flushSync(() => {
              p(te);
            }));
        });
    }, [B]);
  On(() => {
    c === false &&
      M.current.isPositioned &&
      ((M.current.isPositioned = false),
      p((k) => ({ ...k, isPositioned: false })));
  }, [c]);
  const j = u.useRef(false);
  On(
    () => (
      (j.current = true),
      () => {
        j.current = false;
      }
    ),
    [],
  );
  const P = u.useRef(false);
  (On(() => {
    if ((g && (C.current = g), v && (R.current = v), g && v)) {
      if (((P.current = true), O.current)) return O.current(g, v, N);
      N();
    }
  }, [g, v, N, O, D]),
    On(() => {
      (g && v && !P.current && N(), (P.current = false));
    }, [g, v, N, D, t, n, d]));
  const re = u.useMemo(
      () => ({ reference: C, floating: R, setReference: w, setFloating: S }),
      [w, S],
    ),
    K = u.useMemo(() => ({ reference: g, floating: v }), [g, v]),
    q = u.useMemo(() => {
      const k = { position: n, left: 0, top: 0 };
      if (!K.floating) return k;
      const te = Zo(K.floating, a.x),
        ne = Zo(K.floating, a.y);
      return l
        ? {
            ...k,
            transform: "translate(" + te + "px, " + ne + "px)",
            ...(Yi(K.floating) >= 1.5 && { willChange: "transform" }),
          }
        : { position: n, left: te, top: ne };
    }, [n, l, K.floating, a.x, a.y]);
  return u.useMemo(
    () => ({ ...a, update: N, refs: re, elements: K, floatingStyles: q }),
    [a, N, re, K, q],
  );
}
const xn = (e) => (t, n) => ({ ...e(t), options: [t, n] });
const bd = xn(id);
const yd = xn(cd);
const xd = xn(ud);
const Sd = xn(ad);
const vd = xn(ld);
function wd(e) {
  const { rootStore: t } = e,
    n = t.useState("anchor"),
    r = t.useState("positionerElement"),
    o = t.useState("anchorElement"),
    s = t.useState("open"),
    [i, l] = u.useState(null),
    f = t.useState("popupTree"),
    c = u.useMemo(() => ({ reference: n, floating: r }), [n, r]),
    a = md({ ...e, elements: { ...c, ...(i && { reference: i }) } }),
    p = u.useCallback(
      (b) => {
        const y = De(b)
          ? {
              getBoundingClientRect: () => b.getBoundingClientRect(),
              getClientRects: () => b.getClientRects(),
              contextElement: b,
            }
          : b;
        (l(y), a.refs.setReference(y));
      },
      [a.refs],
    ),
    d = u.useMemo(() => ({ ...a.refs, setPositionReference: p }), [a.refs, p]),
    h = u.useMemo(() => ({ ...a.elements, domReference: o }), [a.elements, o]),
    m = u.useMemo(
      () => ({ ...a, open: s, refs: d, elements: h, rootStore: t }),
      [a, d, h, t, s],
    );
  return (
    $(() => {
      t.context.positioning = m;
      const b = f?.getNode(t.select("popupNodeId"));
      b && (b.context = m);
    }),
    u.useMemo(() => ({ ...a, context: m, refs: d, elements: h }), [a, d, h, m])
  );
}
const Cd = u.createContext(void 0);
function Gi() {
  return u.useContext(Cd)?.direction ?? "ltr";
}
const Rd = (e, t) => ({
  name: "arrow",
  options: t,
  async fn(n) {
    const {
        placement: r,
        rects: o,
        platform: s,
        elements: i,
        middlewareData: l,
      } = n,
      f = e.current,
      c = Qn(r),
      a = Bn(c),
      d = (await (f && s.getDimensions(f)))?.[a] ?? 0,
      h = o.reference[a] + o.reference[c] - n[c] - o.floating[a],
      m = n[c] - o.reference[c],
      b =
        i.floating[c === "y" ? "clientHeight" : "clientWidth"] || o.floating[a],
      y = h / 2 - m / 2,
      x = b / 2 - d / 2,
      w = Math.min(f ? t : 0, x - 1),
      S = x + y,
      g = ro(w, S, b - d - w),
      v =
        !l.arrow &&
        it(r) != null &&
        S !== g &&
        o.reference[a] / 2 - w - d / 2 < 0,
      C = v ? S - g : 0;
    return {
      [c]: n[c] + C,
      data: {
        [c]: g,
        centerOffset: S - g - C,
        ...(v && { alignmentOffset: C }),
      },
      reset: v,
    };
  },
});
const Ed = {
  name: "hide",
  async fn(e) {
    const { width: t, height: n, x: r, y: o } = e.rects.reference,
      s = t === 0 && n === 0 && r === 0 && o === 0,
      i = await e.platform.detectOverflow(e, { elementContext: "reference" });
    return {
      data: {
        referenceHidden:
          i.top - n >= 0 ||
          i.right - t >= 0 ||
          i.bottom - n >= 0 ||
          i.left - t >= 0 ||
          s,
      },
    };
  },
};
const Td = "--available-width";
const Id = "--available-height";
const Pd = "--anchor-width";
const Od = "--anchor-height";
const Ad = "--transform-origin";
const Qo = Td;
const es = Id;
function Xi(e, t, n) {
  return (e === "inline-start" || e === "inline-end") &&
    (t === "right" || t === "left")
    ? (t === "right") === n
      ? "inline-start"
      : "inline-end"
    : t;
}
function kd(e, t) {
  return e === "inline-start"
    ? t
      ? "right"
      : "left"
    : e === "inline-end"
      ? t
        ? "left"
        : "right"
      : e;
}
function ts(e, t, n) {
  const { rects: r, placement: o } = e;
  return {
    side: Xi(t, tt(o), n),
    align: it(o) || "center",
    anchor: { width: r.reference.width, height: r.reference.height },
    positioner: { width: r.floating.width, height: r.floating.height },
  };
}
function Md(e) {
  const {
      anchor: t,
      positionMethod: n = "absolute",
      side: r = "bottom",
      sideOffset: o = 0,
      align: s = "center",
      alignOffset: i = 0,
      collisionBoundary: l = "clipping-ancestors",
      collisionPadding: f = 5,
      sticky: c = false,
      arrowPadding: a = 5,
      disableAnchorTracking: p = false,
      inline: d,
      keepMounted: h,
      interactionStore: m,
      mounted: b,
      collisionAvoidance: y,
      shift: x,
      adaptiveOrigin: w,
      lazyFlip: S,
    } = e,
    g = y.side || "flip",
    v = y.align || "flip",
    C = y.fallbackAxisSide || "end",
    R = x?.crossAxis,
    M = x?.rootBoundary,
    D = typeof t == "function" ? true : t,
    O = Ge({ anchor: t, mounted: b, sideOffset: o, alignOffset: i }),
    N = Gi() === "rtl",
    [j, P] = u.useState(null);
  !b && j !== null && P(null);
  const re = S === "placement",
    K = j ? tt(j) : null,
    q = j && re ? it(j) || "center" : null,
    k = K || kd(r, N),
    te = q || s,
    ne = te === "center" ? k : `${k}-${te}`,
    I = Dr(0),
    Z = Dr(0);
  function Se(ce, X) {
    const be = typeof f == "number" ? f : f[ce] || 0;
    ((I[ce] = be), (Z[ce] = be + 1 + (r === X ? 1 : 0)));
  }
  (Se("top", "bottom"),
    Se("right", "left"),
    Se("bottom", "top"),
    Se("left", "right"));
  const H = {
      boundary: l === "clipping-ancestors" ? "clippingAncestors" : l,
      padding: I,
    },
    J = u.useRef(null),
    L = typeof o != "function" ? o : 0,
    ie = typeof i != "function" ? i : 0,
    de = [];
  (d && de.push(d),
    de.push(
      bd(
        (ce) => {
          let { sideOffset: X, alignOffset: be } = O.current;
          if (typeof X == "function" || typeof be == "function") {
            const Oe = ts(ce, r, N);
            ((X = ht(X, Oe)), (be = ht(be, Oe)));
          }
          return { mainAxis: X, crossAxis: be, alignmentAxis: be };
        },
        [L, ie, N, r],
      ),
    ));
  const me = v === "none" && g !== "shift",
    Ce = !me && (c || R || g === "shift"),
    _ = {
      ...H,
      padding: Z,
      mainAxis: !R && g === "flip",
      crossAxis: v === "flip" ? "alignment" : false,
      fallbackAxisSideDirection: C,
    },
    oe =
      g === "none"
        ? null
        : Sd(
            ({ middlewareData: ce }) => (ce.size ? { ..._, padding: I } : _),
            [_],
          ),
    pe = me
      ? null
      : yd(
          {
            ...H,
            rootBoundary: M,
            mainAxis: v !== "none",
            crossAxis: Ce,
            limiter:
              c || R
                ? void 0
                : xd((ce) => {
                    if (!J.current) return {};
                    const { width: X, height: be } =
                        J.current.getBoundingClientRect(),
                      Oe = Je(ce.placement),
                      Le = Oe === "y" ? X : be,
                      Ae = Oe === "y" ? I.left + I.right : I.top + I.bottom;
                    return { offset: Le / 2 + Ae / 2 };
                  }),
          },
          [H, c, R, M, I, v],
        );
  (g === "shift" || v === "shift" || te === "center"
    ? de.push(pe, oe)
    : de.push(oe, pe),
    de.push(
      vd({
        ...H,
        apply({
          elements: { floating: ce },
          availableWidth: X,
          availableHeight: be,
          rects: Oe,
        }) {
          if (!O.current.mounted) return;
          const Le = ce.style;
          (Le.setProperty(Qo, `${X}px`), Le.setProperty(es, `${be}px`));
          const Ae = Ee(ce).devicePixelRatio || 1,
            { x: ke, y: Ve, width: lt, height: rt } = Oe.reference,
            je = (Math.round((ke + lt) * Ae) - Math.round(ke * Ae)) / Ae,
            ut = (Math.round((Ve + rt) * Ae) - Math.round(Ve * Ae)) / Ae;
          (Le.setProperty(Pd, `${je}px`), Le.setProperty(Od, `${ut}px`));
        },
      }),
      Rd(J, a),
      {
        name: "transformOrigin",
        fn(ce) {
          const {
              elements: { floating: X },
              middlewareData: be,
              placement: Oe,
              platform: Le,
              rects: Ae,
              y: ke,
            } = ce,
            Ve = tt(Oe),
            lt = it(Oe),
            rt = Qn(Oe),
            je = rt === "x",
            ut = J.current,
            Vt = typeof o == "function" ? o(ts(ce, r, N)) : o;
          let Pt;
          if (!ut && lt && Math.abs(be.shift?.[rt] || 0) <= 1)
            Pt =
              (lt === "start") === (je && Le.isRTL?.(X) === true)
                ? "100%"
                : "0%";
          else {
            const Sn = be.arrow?.[rt] || 0,
              vn = ut?.[je ? "clientWidth" : "clientHeight"] || 0;
            Pt = `${Sn + vn / 2}px`;
          }
          let Bt =
            Ve === "top" || Ve === "left" ? `calc(100% + ${Vt}px)` : `${-Vt}px`;
          return (
            Ce &&
              je &&
              Math.abs(be.shift?.y || 0) > Vt &&
              (Bt = `${Ae.reference.y + Ae.reference.height / 2 - ke}px`),
            X.style.setProperty(Ad, je ? `${Pt} ${Bt}` : `${Bt} ${Pt}`),
            {}
          );
        },
      },
      Ed,
      w,
    ),
    $(() => {
      b || m.clearPositioning();
    }, [b, m]));
  const le = u.useMemo(
      () => ({
        ancestorScroll: !p,
        elementResize: !p && typeof ResizeObserver < "u",
        layoutShift: !p && typeof IntersectionObserver < "u",
      }),
      [p],
    ),
    {
      refs: Y,
      elements: W,
      x: Q,
      y: se,
      middlewareData: ee,
      update: ue,
      placement: ge,
      context: T,
      isPositioned: E,
      floatingStyles: V,
    } = wd({
      rootStore: m,
      open: h ? b : void 0,
      placement: ne,
      middleware: de,
      strategy: n,
      whileElementsMounted: h ? void 0 : (...ce) => Xo(...ce, le),
    }),
    U = ae(ue),
    G = ae((ce) => {
      ((J.current = ce), E && queueMicrotask(U));
    }),
    A = ee.adaptiveOrigin,
    z = E ? n : "fixed",
    ye = u.useMemo(() => {
      let ce;
      return (
        E
          ? w
            ? (ce = { position: z, ...(A ?? { left: Q, top: se }) })
            : (ce = { ...V, position: z })
          : (ce = { position: z, top: 0, left: 0 }),
        (ce[Qo] = "100vw"),
        (ce[es] = "100vh"),
        E || (ce.opacity = 0),
        ce
      );
    }, [w, z, A, Q, se, V, E]),
    ve = u.useRef(null);
  ($(() => {
    if (!b) return;
    const ce = O.current.anchor,
      X = typeof ce == "function" ? ce() : ce,
      be = (ns(X) ? X.current : X) || null;
    be !== ve.current && (Y.setPositionReference(be), (ve.current = be));
  }, [b, Y, D, O]),
    u.useEffect(() => {
      if (!b) return;
      const ce = O.current.anchor;
      typeof ce != "function" &&
        ns(ce) &&
        ce.current !== ve.current &&
        (Y.setPositionReference(ce.current), (ve.current = ce.current));
    }, [b, Y, D, O]),
    u.useEffect(() => {
      if (h && b && W.reference && W.floating)
        return Xo(W.reference, W.floating, ue, le);
    }, [h, b, W, ue, le]));
  const Te = tt(ge),
    Ke = Xi(r, Te, N),
    He = it(ge) || "center",
    Me = !!ee.hide?.referenceHidden;
  $(() => {
    S && b && E && (Te !== k || (re && He !== te)) && P(ge);
  }, [S, re, b, E, ge, Te, He, k, te]);
  const Qe = u.useMemo(
      () => ({ position: "absolute", top: ee.arrow?.y, left: ee.arrow?.x }),
      [ee.arrow],
    ),
    ze = ee.arrow?.centerOffset !== 0;
  return u.useMemo(
    () => ({
      positionerStyles: ye,
      arrowStyles: Qe,
      arrowRef: G,
      arrowUncentered: ze,
      side: Ke,
      align: He,
      physicalSide: Te,
      anchorHidden: Me,
      refs: Y,
      context: T,
      isPositioned: E,
      update: ue,
    }),
    [ye, Qe, G, ze, Ke, He, Te, Me, Y, T, E, ue],
  );
}
function ns(e) {
  return e != null && "current" in e;
}
const Zi = u.createContext(void 0);
function Dd() {
  const e = u.useContext(Zi);
  if (!e) throw new Error(nt(59));
  return e;
}
function Ji(e) {
  return e === "starting" ? ll : Fe;
}
function Nd(
  e,
  t,
  {
    styles: n,
    transitionStatus: r,
    props: o,
    refs: s,
    hidden: i,
    inert: l = false,
  },
) {
  const f = { ...n };
  return (
    l && (f.pointerEvents = "none"),
    Be("div", e, {
      state: t,
      ref: s,
      props: [{ role: "presentation", hidden: i, style: f }, Ji(r), o],
      stateAttributesMapping: ks,
    })
  );
}
const Ld = 20;
function Fd(e, t, n, r) {
  const [o, s] = u.useState(false);
  ($(() => {
    if (!e || !t || n == null) {
      s(false);
      return;
    }
    const i = Pe(n).documentElement.clientWidth,
      l = n.offsetWidth;
    s(i > 0 && l > 0 && l >= i - Ld);
  }, [e, t, n]),
    ui(e && (!t || o), r));
}
const Vd = { position: "fixed" };
const Bd = u.forwardRef(function (t, n) {
  const {
      anchor: r,
      className: o,
      render: s,
      positionMethod: i,
      side: l,
      align: f,
      sideOffset: c,
      alignOffset: a,
      collisionBoundary: p,
      collisionPadding: d,
      arrowPadding: h,
      sticky: m,
      disableAnchorTracking: b,
      alignItemWithTrigger: y = true,
      collisionAvoidance: x = ul,
      style: w,
      ...S
    } = t,
    g = It(),
    v = Wu(),
    { filterable: C } = g.context,
    R = !C && y,
    M = g.useState("open"),
    D = g.useState("mounted"),
    O = g.useState("modal"),
    B = g.useState("openMethod"),
    N = g.useState("instantType"),
    j = g.useState("positionerElement"),
    P = g.useState("triggerElement"),
    re = g.useState("transitionStatus"),
    [K, q] = u.useState(R),
    k = D && K && B !== "touch";
  (!D && K !== R && q(R),
    u.useImperativeHandle(g.context.alignItemWithTriggerActiveRef, () => k),
    Fd((k || O) && M, B === "touch", j, P));
  const te = Md({
      anchor: r,
      interactionStore: g,
      positionMethod: i,
      mounted: D,
      side: l,
      sideOffset: c,
      align: f,
      alignOffset: a,
      arrowPadding: h,
      collisionBoundary: p,
      collisionPadding: d,
      sticky: m,
      disableAnchorTracking: b ?? k,
      collisionAvoidance: x,
      keepMounted: true,
    }),
    ne = k ? "none" : te.side,
    I = k ? Vd : te.positionerStyles,
    Z = {
      open: M,
      side: ne,
      align: te.align,
      anchorHidden: te.anchorHidden,
      instant: N,
    };
  $(() => {
    g.set("popupSide", te.side);
  }, [g, te.side]);
  const Se = g.useStateSetter("positionerElement"),
    H = Nd(t, Z, {
      styles: I,
      transitionStatus: re,
      props: S,
      refs: [n, Se],
      hidden: !D,
      inert: !M,
    }),
    { valuesRef: J, itemTextRefsRef: L } = g.context,
    ie = g.useStateSetter("itemValues"),
    de = u.useRef(Ue),
    me = ae((_) => {
      const oe = g.state.itemValues,
        pe = de.current,
        le = [..._.keys()];
      de.current = le;
      const Y = pe.length !== le.length || le.some((G, A) => G !== pe[A]),
        W = [..._.values()],
        Q = W.map((G) => G.value),
        se = W.map((G) => G.textRef),
        { value: ee, multiple: ue } = v,
        { isItemEqualToValue: ge } = g.context,
        T = (G, A) => A >= oe.length || !Rt(G, oe[A], ge),
        E = oe.length !== Q.length || Q.some(T),
        V = Q.some((G, A) => T(G, A) && uo([G], ee, ge, ue) !== null);
      if (
        ((J.current = Q),
        (L.current = se),
        V ? g.update({ itemValues: Q, selectionAnchor: ee }) : E && ie(Q),
        g.context.syncHighlight(),
        C)
      )
        return;
      if (Y && pe.length !== 0) {
        const G = Ne(wt),
          A = (z) => Mi(Q, z, ge) !== -1;
        if (!ue && ee != null && !A(ee)) {
          const z = g.context.initialValueRef.current,
            ye = z != null && A(z) ? z : null;
          g.context.setValue(ye, G);
        }
        if (ue && Array.isArray(ee)) {
          const z = ee.filter(A);
          z.length !== ee.length && g.context.setValue(z, G);
        }
      }
      if (Y && M && k) {
        g.update({
          scrollUpArrowVisible: false,
          scrollDownArrowVisible: false,
        });
        const G = { height: "" };
        (Wn(j, G), Wn(g.context.popupRef.current, G));
      }
    });
  $(
    () => () => {
      ((J.current = Ue), (L.current = Ue), (de.current = Ue), ie(Ue));
    },
    [J, L, ie],
  );
  const Ce = u.useMemo(
    () => ({
      ...te,
      side: ne,
      alignItemWithTriggerActive: k,
      setControlledAlignItemWithTrigger: q,
    }),
    [te, ne, k, q],
  );
  return F.jsx(Lf, {
    elementsRef: g.context.listRef,
    labelsRef: g.context.labelsRef,
    onMapChange: me,
    children: F.jsxs(Zi.Provider, {
      value: Ce,
      children: [D && O && F.jsx(ai, { inert: ci(!M), cutout: P }), H],
    }),
  });
});
const $n = "base-ui-disable-scrollbar";
const Hd = "base-ui-scroll-area-content";
const jd = `.${$n}{scrollbar-width:none}@supports not (scrollbar-width:none){.${$n}::-webkit-scrollbar{display:none}}`;
const Wd = `@supports (-webkit-backdrop-filter:none){@layer{.${Hd}{--scroll-area-overflow-x-start:initial;--scroll-area-overflow-x-end:initial;--scroll-area-overflow-y-start:initial;--scroll-area-overflow-y-end:initial}}}`;
const rs = {
  className: $n,
  getElement(e) {
    return F.jsx("style", {
      nonce: e,
      href: $n,
      precedence: "base-ui:low",
      children: jd + Wd,
    });
  },
};
const _d = u.createContext(void 0);
function Ud(e) {
  return u.useContext(_d);
}
const $d = u.createContext(void 0);
const qd = { disableStyleElements: false };
function Kd() {
  return u.useContext($d) ?? qd;
}
const os = "--transform-origin";
const zd = u.forwardRef(function (t, n) {
  const {
      render: r,
      className: o,
      style: s,
      finalFocus: i,
      initialFocus: l,
      ...f
    } = t,
    c = It(),
    a = c.useState("multiple"),
    p = c.useState("readOnly"),
    d = c.useState("highlightItemOnHover"),
    {
      side: h,
      align: m,
      alignItemWithTriggerActive: b,
      isPositioned: y,
      setControlledAlignItemWithTrigger: x,
    } = Dd(),
    w = Ud() != null,
    S = Gi(),
    { nonce: g, disableStyleElements: v } = Kd(),
    C = c.useState("id"),
    R = c.useState("open"),
    M = c.useState("openMethod"),
    D = c.useState("instantType"),
    O = c.useState("mounted"),
    B = c.useState("popupProps"),
    N = c.useState("transitionStatus"),
    j = c.useState("triggerElement"),
    P = c.useState("positionerElement"),
    re = c.useState("listElement"),
    K = u.useRef(false),
    q = u.useRef(false),
    k = u.useRef({}),
    te = Ut(),
    ne = ae((H) => {
      if (!P || !c.context.popupRef.current || !q.current) return;
      const J = P.style.top === "0px",
        L = P.style.bottom === "0px";
      if (K.current || !b || (!J && !L)) {
        c.context.handleScrollArrowVisibility(H);
        return;
      }
      const ie = is(P),
        de = P.getBoundingClientRect().height / ie.y,
        me = Pe(P),
        Ce = Ee(P),
        _ = Ce.getComputedStyle(P),
        oe = parseFloat(_.marginTop),
        pe = parseFloat(_.marginBottom),
        le = ss(Ce.getComputedStyle(c.context.popupRef.current)),
        Y = Math.min(me.documentElement.clientHeight - oe - pe, le),
        W = H.scrollTop,
        Q = Qt(H);
      let se = null;
      const ee = (E) => {
          P.style.height = `${E}px`;
        },
        ue = J ? Q - W : W,
        ge = Math.min(de + ue, Y);
      if (ue <= dt) {
        const E = Jt(ue, 0, Y - de);
        (E > 0 && ee(de + E),
          (H.scrollTop = J ? Q : 0),
          Y - (de + E) <= dt && (K.current = true),
          c.context.handleScrollArrowVisibility(H));
        return;
      }
      if (Y - ge > dt) se = J ? 1 / 0 : 0;
      else if (L && W < Q) {
        const E = de + ue - Y;
        se = W - (ue - E);
      }
      const T = Math.ceil(ge);
      if ((T !== 0 && ee(T), se != null)) {
        const E = Jt(se, 0, Qt(H));
        Math.abs(H.scrollTop - E) > dt && (H.scrollTop = E);
      }
      (T >= Y - dt && (K.current = true),
        c.context.handleScrollArrowVisibility(H));
    });
  (u.useImperativeHandle(c.context.scrollHandlerRef, () => ne, [ne]),
    yn({
      open: R,
      ref: c.context.popupRef,
      onComplete() {
        R && c.context.onOpenChangeComplete?.(true);
      },
    }));
  const I = { open: R, transitionStatus: N, side: h, align: m, instant: D };
  ($(() => {
    !P ||
      !c.context.popupRef.current ||
      Object.keys(k.current).length ||
      (k.current = {
        top: P.style.top || "0",
        left: P.style.left || "0",
        right: P.style.right,
        height: P.style.height,
        bottom: P.style.bottom,
        minHeight: P.style.minHeight,
        maxHeight: P.style.maxHeight,
        marginTop: P.style.marginTop,
        marginBottom: P.style.marginBottom,
      });
  }, [c, P]),
    $(() => {
      R || b || ((q.current = false), (K.current = false), Wn(P, k.current));
    }, [R, b, P]),
    $(() => {
      const H = c.context.popupRef.current;
      if (
        !R ||
        !j ||
        !P ||
        !H ||
        (b && !y) ||
        c.state.transitionStatus === "ending"
      )
        return;
      if (((q.current = true), H.style.removeProperty(os), !b)) {
        te.request(() => c.context.handleScrollArrowVisibility(re || H));
        return;
      }
      const J = Gd(H);
      try {
        const { selectedIndex: L } = c.state;
        let ie =
          L === null
            ? null
            : (c.context.itemTextRefsRef.current[L]?.current ?? null);
        ie?.isConnected ||
          (ie =
            !c.select("hasSelectedValue") &&
            c.context.firstItemTextRef.current?.isConnected
              ? c.context.firstItemTextRef.current
              : null);
        const de = c.context.valueRef.current,
          me = Ee(P),
          Ce = me.getComputedStyle(P),
          _ = me.getComputedStyle(H),
          oe = Pe(j),
          pe = is(j),
          le = An(j.getBoundingClientRect(), pe),
          Y = An(P.getBoundingClientRect(), pe),
          W = le.height,
          Q = re || H,
          se = Q.scrollHeight,
          ee = parseFloat(_.borderBottomWidth),
          ue = parseFloat(Ce.marginTop) || 10,
          ge = parseFloat(Ce.marginBottom) || 10,
          T = parseFloat(Ce.minHeight) || 100,
          E = ss(_),
          V = 5,
          U = 5,
          G = 20,
          A = oe.documentElement.clientHeight - ue - ge,
          z = oe.documentElement.clientWidth,
          ye = A - le.bottom + W;
        let ve,
          Te = S === "rtl" ? le.right - Y.width : le.left,
          Ke = 0;
        if (ie && de) {
          const ke = An(de.getBoundingClientRect(), pe);
          ((ve = An(ie.getBoundingClientRect(), pe)),
            (Te =
              Y.left +
              (S === "rtl" ? ke.right - ve.right : ke.left - ve.left)));
          const Ve = ke.top - le.top + ke.height / 2;
          Ke = ve.top - Y.top + ve.height / 2 - Ve;
        }
        const He = ye + Ke + ge + ee;
        let Me = Math.min(A, He);
        const Qe = A - ue - ge,
          ze = He - Me,
          ce = z - U;
        ((P.style.left = `${Jt(Te, V, ce - Y.width)}px`),
          (P.style.height = `${Me}px`),
          (P.style.maxHeight = "none"),
          (P.style.marginTop = `${ue}px`),
          (P.style.marginBottom = `${ge}px`),
          (H.style.height = "100%"));
        const X = Qt(Q),
          be = ze >= X - dt;
        be && (Me = Math.min(A, Y.height) - (ze - X));
        const Oe =
            le.top < G ||
            le.bottom > A - G ||
            Math.ceil(Me) + dt < Math.min(se, T),
          Le = (me.visualViewport?.scale ?? 1) !== 1 && Et;
        if (Oe || Le) {
          (Wn(P, k.current), x(false));
          return;
        }
        const Ae = Math.max(T, Me);
        if (be) {
          const ke = Math.max(0, A - He);
          ((P.style.top = Y.height >= Qe ? "0" : `${ke}px`),
            (P.style.height = `${Me}px`),
            (Q.scrollTop = Qt(Q)));
        } else ((P.style.bottom = "0"), (Q.scrollTop = ze));
        if (ve) {
          const ke = Y.top,
            Ve = Y.height,
            lt = ve.top + ve.height / 2,
            rt = Jt(Ve > 0 ? ((lt - ke) / Ve) * 100 : 50, 0, 100);
          H.style.setProperty(os, `50% ${rt}%`);
        }
        ((Ae === A || Me >= E) && (K.current = true),
          c.context.handleScrollArrowVisibility(Q),
          d &&
            c.state.selectedIndex === null &&
            c.state.activeIndex === null &&
            c.context.listRef.current[0] != null &&
            c.set("activeIndex", 0));
      } finally {
        J();
      }
    }, [c, R, P, j, b, x, te, re, d, S, y]),
    u.useEffect(() => {
      if (!b || !P || !R) return;
      const H = Ee(P);
      function J(L) {
        c.setOpen(false, Ne(Ma, L));
      }
      return xe(H, "resize", J);
    }, [c, b, P, R]));
  const Z = {
      ...(re
        ? { role: "presentation" }
        : {
            role: "listbox",
            "aria-multiselectable": a || void 0,
            "aria-readonly": p || void 0,
            id: `${C}-list`,
          }),
      onKeyDown(H) {
        w && oi.has(H.key) && H.stopPropagation();
      },
      onScroll(H) {
        re || ne(H.currentTarget);
      },
      ...(b && { style: re ? { height: "100%" } : of }),
      className: !re && b ? rs.className : void 0,
    },
    Se = Be("div", t, {
      ref: [n, c.context.popupRef, c.useStateSetter("popupElement")],
      state: I,
      stateAttributesMapping: Yr,
      props: [B, Z, Ji(N), f],
    });
  return F.jsxs(u.Fragment, {
    children: [
      !v && rs.getElement(g),
      F.jsx(ni, {
        store: c,
        modal: false,
        disabled: !O,
        openInteractionType: M,
        initialFocus: l,
        returnFocus: i,
        restoreFocus: true,
        previousFocusableElement: j,
        children: Se,
      }),
    ],
  });
});
const Yd = u.forwardRef(function (t, n) {
  const r = fo()?.Popup ?? zd;
  return F.jsx(r, { ...t, ref: n });
});
function ss(e) {
  const t = e.maxHeight;
  return (t.endsWith("px") && parseFloat(t)) || 1 / 0;
}
function is(e) {
  return Ki.getScale(e);
}
function An(e, t) {
  return an({
    x: e.x / t.x,
    y: e.y / t.y,
    width: e.width / t.x,
    height: e.height / t.y,
  });
}
const cs = [
  ["transform", "none"],
  ["scale", "1"],
  ["translate", "0 0"],
];
function Gd(e) {
  const { style: t } = e,
    n = {};
  for (const [r, o] of cs)
    ((n[r] = t.getPropertyValue(r)), t.setProperty(r, o, "important"));
  return () => {
    for (const [r] of cs) {
      const o = n[r];
      o ? t.setProperty(r, o) : t.removeProperty(r);
    }
  };
}
function Xd(e = {}) {
  const { guess: t, label: n, metadata: r, textRef: o, index: s, list: i } = e,
    l = Cf(),
    { register: f, unregister: c, guessIndex: a } = i ?? l;
  let p = -1;
  const [d, h] = u.useState(
      s == null && t ? () => (p === -1 && (p = a()), p) : -1,
    ),
    m = s ?? d,
    b = qe(() => Zd(d, h)).current;
  return {
    ref: u.useCallback(
      (x) => {
        (b.element && c(b.element),
          (b.element = x),
          x &&
            f(x, {
              metadata: r ?? null,
              index: s ?? null,
              label: n,
              textRef: o,
              setIndex: b.setIndex,
            }));
      },
      [s, f, c, r, n, o, b],
    ),
    index: m,
  };
}
function Zd(e, t) {
  const n = {
    element: null,
    index: e,
    setIndex(r) {
      n.index !== r && ((n.index = r), t(r));
    },
  };
  return n;
}
const Qi = u.createContext(void 0);
function ec() {
  const e = u.useContext(Qi);
  if (!e) throw new Error(nt(57));
  return e;
}
const Jd = u.forwardRef(function (t, n) {
  const {
      render: r,
      className: o,
      style: s,
      value: i = null,
      label: l,
      disabled: f = false,
      nativeButton: c = false,
      ...a
    } = t,
    p = u.useRef(null),
    d = u.useMemo(() => ({ value: i, textRef: p }), [i]),
    h = Xd({ guess: true, label: l, textRef: p, metadata: d }),
    m = It(),
    {
      props: b,
      multiple: y,
      disabled: x,
      readOnly: w,
      isItemEqualToValue: S,
    } = m.useState("itemRoot"),
    g = x || f,
    v = m.useState("isActive", h.index),
    C = m.useState("isActiveWhileOpen", h.index),
    R = m.useState("isSelected", i),
    M = h.index,
    D = u.useRef(null),
    O = u.useRef("mouse"),
    B = u.useRef(false),
    { getButtonProps: N, buttonRef: j } = mn({
      disabled: g,
      focusableWhenDisabled: true,
      native: c,
      composite: true,
    }),
    P = { disabled: g, selected: R, highlighted: v };
  function re(ne) {
    if (x || w) return;
    const I = m.state.selectedValue;
    if (y) {
      const Z = Array.isArray(I) ? I : [],
        Se = R ? Ku(Z, i, S) : [...Z, i];
      m.context.setValue(Se, Ne(kn, ne), { value: i });
    } else (m.context.setValue(i, Ne(kn, ne)), m.setOpen(false, Ne(kn, ne)));
  }
  function K() {
    m.context.selectionRef.current.dragY = 0;
  }
  const q = {
      role: "option",
      "aria-selected": R,
      tabIndex: C ? 0 : -1,
      onKeyDown(ne) {
        (m.set("activeIndex", M),
          ne.key === " " && m.context.typingRef.current && ne.preventDefault());
      },
      onClick(ne) {
        const I = O.current !== "touch",
          Z = ne.nativeEvent.pointerType,
          Se = I && qt(ne.nativeEvent) && (Z !== void 0 || v),
          H = !m.context.filterable && I && !Se && !B.current;
        ((B.current = false), !(g || H) && re(ne.nativeEvent));
      },
      onPointerEnter(ne) {
        O.current = ne.pointerType;
      },
      onPointerMove(ne) {
        if (ne.pointerType === "mouse" && ne.buttons === 1) {
          const I = m.context.selectionRef.current;
          ((I.dragY += ne.movementY),
            I.dragY ** 2 >= 64 && (I.allowUnselectedMouseUp = true));
        }
      },
      onPointerDown(ne) {
        ((O.current = ne.pointerType), (B.current = true), K());
      },
      onMouseUp(ne) {
        if ((K(), g || O.current === "touch" || B.current)) return;
        const I = m.context.selectionRef.current;
        (R ? I.allowSelectedMouseUp : I.allowUnselectedMouseUp) &&
          ((B.current = true),
          m.context.filterable || D.current?.focus({ preventScroll: true }),
          D.current && en(D.current, ne, { detail: 1, pointerType: "mouse" }),
          (B.current = false));
      },
    },
    k = Be("div", t, {
      ref: [j, n, h.ref, D],
      state: P,
      props: [b, q, a, N],
    }),
    te = u.useMemo(() => ({ selected: R, index: M, textRef: p }), [R, M, p]);
  return F.jsx(Qi.Provider, { value: te, children: k });
});
const Qd = u.memo(
  u.forwardRef(function (t, n) {
    const r = fo()?.Item ?? Jd;
    return F.jsx(r, { ...t, ref: n });
  }),
);
const ep = u.memo(
  u.forwardRef(function (t, n) {
    const {
        render: r,
        className: o,
        style: s,
        keepMounted: i,
        selected: l,
        ...f
      } = t,
      c = u.useRef(null),
      { transitionStatus: a, setMounted: p } = to(l),
      h = Be("span", t, {
        ref: [n, c],
        state: { selected: l, transitionStatus: a },
        props: [{ "aria-hidden": true, children: "\u2714\uFE0F" }, f],
        stateAttributesMapping: zr,
      });
    return (
      yn({
        batch: true,
        enabled: !l,
        open: l,
        ref: c,
        onComplete() {
          l || p(false);
        },
      }),
      h
    );
  }),
);
const tp = u.forwardRef(function (t, n) {
  const { selected: r } = ec();
  return t.keepMounted || r ? F.jsx(ep, { ...t, selected: r, ref: n }) : null;
});
const np = u.memo(
  u.forwardRef(function (t, n) {
    const { index: r, textRef: o } = ec(),
      s = It(),
      { render: i, className: l, style: f, ...c } = t,
      a = u.useCallback(
        (p) => {
          p && r === 0 && (s.context.firstItemTextRef.current = p);
        },
        [s, r],
      );
    return Be("div", t, { ref: [a, n, o], props: c });
  }),
);
function Kp({
  id: e,
  error: t,
  feedbackId: n,
  options: r,
  disabled: o,
  defaultValue: s,
  value: i,
  onValueChange: l,
  className: f,
  ariaLabel: c,
  portalContainer: a,
}) {
  return F.jsxs(lf, {
    disabled: o,
    items: r,
    defaultValue: i === void 0 ? (s ?? r[0]?.value) : void 0,
    value: i,
    onValueChange: (p) => l?.(p),
    children: [
      F.jsxs(yf, {
        id: e,
        "aria-invalid": t || n ? true : void 0,
        "aria-describedby": e && t ? e + "-help" : n,
        "aria-label": c,
        className: Gt(
          "inline-flex h-8 items-center gap-1.5 rounded-fu-sm border border-fu-line-strong bg-fu-surface pl-2.5 pr-2 text-sm font-medium text-fu-ink transition-colors hover:bg-fu-hover data-[popup-open]:bg-fu-hover focus-visible:outline-2 focus-visible:outline-fu-accent",
          f,
        ),
        children: [
          F.jsx(Sf, {}),
          F.jsx(vf, {
            className:
              "text-fu-muted transition-transform duration-150 data-[popup-open]:rotate-180",
            children: F.jsx(jt, { name: "chevron-down", size: 14 }),
          }),
        ],
      }),
      t &&
        F.jsx("p", {
          role: "alert",
          id: e ? e + "-help" : void 0,
          className: "text-xs text-fu-negative-text",
          children: t,
        }),
      F.jsx(wf, {
        container: a,
        children: F.jsx(Bd, {
          sideOffset: 6,
          alignItemWithTrigger: false,
          className: "z-50",
          children: F.jsx(Yd, {
            "aria-label": c,
            className:
              "min-w-[var(--anchor-width)] max-w-[var(--available-width)] max-h-[var(--available-height)] overflow-y-auto overscroll-contain wrap-anywhere origin-[var(--transform-origin)] rounded-fu-md border border-fu-line bg-fu-surface p-1 shadow-fu-overlay outline-none transition-[opacity,transform] duration-150 data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0",
            children: r.map((p) =>
              F.jsxs(
                Qd,
                {
                  value: p.value,
                  className:
                    "flex cursor-default select-none items-center justify-between gap-6 rounded-fu-xs px-2.5 py-2 text-sm text-fu-body outline-none data-[highlighted]:bg-fu-hover data-[highlighted]:text-fu-ink",
                  children: [
                    F.jsx(np, { children: p.label }),
                    F.jsx(tp, {
                      className: "text-fu-accent-text",
                      children: F.jsx(jt, { name: "check", size: 14 }),
                    }),
                  ],
                },
                p.value,
              ),
            ),
          }),
        }),
      }),
    ],
  });
}
const rp = {
  revision: "2026-12-27.grades.1",
  scienceKeys: ["science-anatomy", "science-physiology", "science-biology"],
  quarterRatio: 0.6666666666666666,
  gradeScale: [
    { grade: "A+", points: 4 },
    { grade: "A", points: 4 },
    { grade: "A-", points: 3.7 },
    { grade: "B+", points: 3.3 },
    { grade: "B", points: 3 },
    { grade: "B-", points: 2.7 },
    { grade: "C+", points: 2.3 },
    { grade: "C", points: 2 },
    { grade: "C-", points: 1.7 },
    { grade: "D+", points: 1.3 },
    { grade: "D", points: 1 },
    { grade: "D-", points: 0.7 },
    { grade: "F", points: 0 },
  ],
  partialScience: true,
  teasMonths: 12,
  teasAttempt: "firstPassing",
  remediationReview: true,
  volunteerAggregate: "review",
};
const op = "LBCC";
const sp = "East Los Angeles College";
const ip = [
  {
    title: "Anatomy",
    descriptor: "BIOL 110 B",
    note: "ANAT 1 is the catalog listing for Human Anatomy. LBCC reviews outside science courses and lab attendance.",
    requirement: "science-anatomy",
    description:
      "Anatomy covers where organs and tissues are and how they fit together. Look for a separate anatomy course with a hands-on lab.",
  },
  {
    title: "Physiology",
    descriptor: "BIOL 120 B",
    note: "Review PHYSI 1, credit and the completion date. A scheduled class earns no grade points.",
    requirement: "science-physiology",
    description:
      "Physiology explains how body systems work, from breathing to blood pressure. Look for a separate physiology course with a lab.",
  },
  {
    title: "Microbiology",
    descriptor: "",
    note: "This file has no microbiology designations. Check for a direct agreement with LBCC before requesting a course review.",
    requirement: "science-biology",
    description:
      "Microbiology covers microbes, infection and immunity. The lab teaches you to identify and handle microorganisms.",
  },
  {
    title: "English composition",
    descriptor: "ENGL 100",
    note: "Check the English area required for this application cycle. Separate approved course alternatives from required sequences.",
    requirement: "english",
    description:
      "Composition focuses on making an argument and supporting it with sources. Look for a college writing course that meets the English GE area.",
  },
  {
    title: "Statistics",
    descriptor: "MATH 110",
    note: "Test each alternative against the math requirement. LBCC\u2019s MATH 21A and 21B require both courses. STAT C1000 is a separate option.",
    requirement: "math",
    description:
      "Statistics teaches you to interpret data and weigh evidence. A psychology course can count if it covers those skills.",
  },
  {
    title: "Combined A&P",
    descriptor: "BIOL 115 S",
    note: "LBCC Generic ADN requires separate anatomy and physiology courses. Combined A&P does not satisfy either requirement.",
    excludes: ["science-anatomy", "science-physiology"],
  },
  {
    title: "Introduction to nursing",
    requirement: "points-intro",
    supplemental: true,
    descriptor: "",
    description:
      "An introduction to professional nursing roles, patient care and the nursing process.",
    note: "No shared C-ID is on file. Ask the program to review the course outline and evidence of completion.",
    listings: [
      {
        campus: "Long Beach City College",
        code: "ADN 810",
        title: "Introduction to Nursing",
      },
    ],
  },
  {
    title: "READ 84",
    requirement: "points-reading",
    supplemental: true,
    descriptor: "",
    description:
      "Analytical reading develops strategies for interpreting college texts and evaluating arguments.",
    note: "No shared C-ID is on file. Ask the program to review the course outline and evidence of completion.",
    listings: [
      {
        campus: "Long Beach City College",
        code: "READ 84",
        title: "Analytical Reading",
      },
    ],
  },
  {
    title: "Pharmacology",
    requirement: "points-pharmacology",
    supplemental: true,
    descriptor: "",
    description:
      "Look for a course covering medication classes, effects and safe administration.",
    note: "No shared C-ID is on file. Ask the program to review the course outline and evidence of completion.",
  },
  {
    title: "Developmental psychology",
    descriptor: "PSY 180",
    note: "A shared C-ID and a passing grade count toward the planning estimate. The program confirms credit.",
    requirement: "points-development",
    description:
      "Lifespan psychology follows physical, social and cognitive development from infancy through aging. This course can earn bonus points.",
    supplemental: true,
  },
  {
    title: "Medical math",
    requirement: "points-math",
    supplemental: true,
    descriptor: "",
    description:
      "Look for dosage calculations, conversions and measurement in a clinical setting.",
    note: "No shared C-ID is on file. Ask the program to review the course outline and evidence of completion.",
  },
  {
    title: "Pathophysiology",
    requirement: "points-pathophysiology",
    supplemental: true,
    descriptor: "",
    description:
      "Pathophysiology explains how disease changes the way the body functions.",
    note: "No shared C-ID is on file. Ask the program to review the course outline and evidence of completion.",
  },
  {
    title: "Medical terminology",
    requirement: "points-terminology",
    supplemental: true,
    descriptor: "",
    description:
      "Medical terminology covers the language of anatomy, clinical conditions and procedures.",
    note: "No shared C-ID is on file. Ask the program to review the course outline and evidence of completion.",
    listings: [
      {
        campus: "Long Beach City College",
        code: "AH 60",
        title: "Medical Terminology",
      },
      {
        campus: "Los Angeles Harbor College",
        code: "BIOLOGY 033",
        title: "Medical Terminology",
      },
    ],
  },
  {
    title: "Medical Spanish",
    requirement: "points-spanish",
    supplemental: true,
    descriptor: "",
    description:
      "Look for Spanish used in patient interviews and clinical care, beyond general conversation.",
    note: "No shared C-ID is on file. Ask the program to review the course outline and evidence of completion.",
  },
];
const cp = [
  {
    category: "Prerequisites",
    title: "Separate sciences required",
    text: "LBCC Generic ADN requires separate anatomy and physiology courses. Combined A&P does not satisfy either requirement.",
    status: "pending",
  },
  {
    category: "Course equivalencies",
    title: "Microbiology",
    text: "ELAC MICRO 020 matches LBCC BIOLOGY 2 for planning. LBCC reviews the lab and transcript.",
    status: "pending",
    match: {
      campus: "East Los Angeles College",
      code: "MICRO 020",
      target: "BIOLOGY 2",
      requirement: "science-biology",
      title: "General Microbiology",
    },
  },
  {
    category: "Selection",
    title: "Relevant coursework GPA",
    text: "Use graded prerequisites and matched supplemental courses for planning. Language, literature, accounting and advanced statistics are excluded from this estimate.",
    status: "pending",
  },
];
const ap = {
  basis: "Matched prerequisites and supplemental courses with posted grades",
  exclude: ["language", "literature", "accounting", "advancedStatistics"],
};
const lp = "https://www.lbcc.edu/post/common-course-numbering";
const up = [
  {
    requirement: "science-anatomy",
    code: "ANATOMY 001",
    estimateCampus: "ELAC",
  },
  {
    requirement: "science-biology",
    code: "MICRO 020",
    estimateCampus: "LACC",
  },
  { requirement: "science-physiology", code: "PHYSIOL 001" },
  { requirement: "english", code: "ENGL 1", renamed: "ENGL C1000" },
  { requirement: "math", code: "STAT 1", renamed: "STAT C1000" },
  {
    requirement: "points-courses",
    code: "BIOLOGY 033",
    estimateCampus: "LAHC",
    supplement: "Medical terminology",
  },
  {
    requirement: "points-courses",
    code: "READ 84",
    estimateCampus: "LBCC",
    supplement: "READ 84",
  },
];
const fp = {
  scoring: rp,
  shortName: op,
  defaultSender: sp,
  subjects: ip,
  notes: cp,
  ranking: ap,
  numberingUrl: lp,
  courseMappings: up,
};
const qn = fp.scoring.gradeScale;
function zp(e) {
  return e
    .trim()
    .toUpperCase()
    .replace(/[−–‐‑﹣－]/g, "-")
    .replace(/＋/g, "+");
}
function Yp(e = qn) {
  return Object.fromEntries(e.map((t) => [t.grade, t.points]));
}
function Gp(e) {
  if (e.length !== qn.length || e.some((t, n) => t.grade !== qn[n].grade))
    return "Include each letter grade once, in order from A+ through F.";
  for (const [t, { grade: n, points: r }] of e.entries()) {
    if (!Number.isFinite(r) || r < 0 || r > 4 || Number(r.toFixed(3)) !== r)
      return (
        "Enter a value from 0 to 4 with up to three decimal places for " +
        n +
        "."
      );
    if (t && r > e[t - 1].points)
      return n + " cannot be worth more than " + e[t - 1].grade + ".";
    if (n === "F" && r !== 0) return "F must be worth zero grade points.";
  }
  return "";
}
function Xp(e) {
  return qn.map(({ grade: t, points: n }) => ({ grade: t, points: n }));
}
export {
  Zn as $,
  Jn as A,
  yi as B,
  Pp as C,
  Up as D,
  hi as E,
  ni as F,
  li as G,
  xu as H,
  gp as I,
  Rp as J,
  wu as K,
  fi as L,
  Ft as M,
  Ml as N,
  Fe as O,
  pt as P,
  sn as Q,
  zc as R,
  Kp as S,
  $t as T,
  Et as U,
  De as V,
  At as W,
  $e as X,
  Pe as Y,
  mp as Z,
  Ta as _,
  Ip as a,
  bu as a$,
  yp as a0,
  Re as a1,
  Qr as a2,
  jl as a3,
  Au as a4,
  hn as a5,
  kl as a6,
  Ge as a7,
  As as a8,
  vo as a9,
  gi as aA,
  kn as aB,
  Xd as aC,
  bp as aD,
  Bp as aE,
  Ud as aF,
  Op as aG,
  oi as aH,
  Jr as aI,
  ti as aJ,
  Wa as aK,
  Md as aL,
  Dp as aM,
  Ue as aN,
  Nd as aO,
  ul as aP,
  Fd as aQ,
  si as aR,
  ai as aS,
  ci as aT,
  Wp as aU,
  Lf as aV,
  Cp as aW,
  rn as aX,
  on as aY,
  du as aZ,
  Xu as a_,
  bt as aa,
  Zr as ab,
  gl as ac,
  ii as ad,
  qe as ae,
  Vs as af,
  ys as ag,
  Ns as ah,
  bn as ai,
  Gr as aj,
  Wt as ak,
  Ms as al,
  Xr as am,
  us as an,
  Ds as ao,
  eo as ap,
  mn as aq,
  ya as ar,
  va as as,
  Fs as at,
  hs as au,
  ms as av,
  en as aw,
  fp as ax,
  Yp as ay,
  Ur as az,
  yn as b,
  Tu as b$,
  Su as b0,
  Mu as b1,
  Gi as b2,
  Bu as b3,
  tf as b4,
  ju as b5,
  Pa as b6,
  kp as b7,
  Ea as b8,
  vi as b9,
  Di as bA,
  Nu as bB,
  uo as bC,
  Mn as bD,
  vp as bE,
  Sp as bF,
  _t as bG,
  Vr as bH,
  Ku as bI,
  Mi as bJ,
  wp as bK,
  sf as bL,
  Oa as bM,
  $u as bN,
  Ia as bO,
  Sc as bP,
  Ye as bQ,
  hp as bR,
  Pr as bS,
  pa as bT,
  da as bU,
  uf as bV,
  $p as bW,
  to as bX,
  zr as bY,
  xp as bZ,
  _p as b_,
  st as ba,
  ct as bb,
  tn as bc,
  cl as bd,
  _c as be,
  Ci as bf,
  wi as bg,
  ff as bh,
  Aa as bi,
  Ii as bj,
  aa as bk,
  Fn as bl,
  Mp as bm,
  Li as bn,
  Gn as bo,
  Ap as bp,
  ln as bq,
  Zu as br,
  Ju as bs,
  Rt as bt,
  Yu as bu,
  _e as bv,
  ki as bw,
  qp as bx,
  vu as by,
  we as bz,
  Be as c,
  Pi as c0,
  Js as c1,
  jp as c2,
  Ol as c3,
  Vn as c4,
  Tp as c5,
  Ep as c6,
  Us as c7,
  js as c8,
  Vp as c9,
  _r as ca,
  $r as cb,
  Kd as cc,
  Ts as cd,
  Tl as ce,
  Fp as cf,
  jn as cg,
  er as ch,
  Ze as ci,
  Cl as cj,
  Rl as ck,
  Lp as cl,
  gr as cm,
  Co as cn,
  Sl as co,
  xl as cp,
  vl as cq,
  wl as cr,
  Np as cs,
  Il as ct,
  Wc as cu,
  fe as d,
  Ji as e,
  qn as f,
  et as g,
  _s as h,
  Ws as i,
  Xp as j,
  Gp as k,
  nt as l,
  ae as m,
  zp as n,
  pr as o,
  Yr as p,
  Ee as q,
  gt as r,
  xe as s,
  mi as t,
  $ as u,
  Ct as v,
  Hp as w,
  wt as x,
  Ne as y,
  cu as z,
};
