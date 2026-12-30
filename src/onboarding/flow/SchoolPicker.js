import { r as o, j as a } from "./BrandMark.js";
import {
  s as Vt,
  q as Us,
  o as Qs,
  l as Gs,
  g as Ks,
  h as Ws,
} from "./intake.js";
import { I as Le, B as Ys, a as $s } from "./ui.js";
import { p as Js } from "./guideRoutes.js";
import { I as Xs } from "./icon-button.js";
import { P as Zs, a as eo, b as to, c as no, d as so } from "./PopoverPopup.js";
import {
  bn as rt,
  P as zn,
  bo as oo,
  bp as ro,
  bq as io,
  l as bt,
  br as ao,
  bs as lo,
  v as co,
  bt as at,
  bu as uo,
  bv as po,
  bw as qn,
  ah as fo,
  ai as wt,
  b2 as _n,
  am as Un,
  bx as Ht,
  ae as zt,
  an as Tn,
  aN as Rt,
  by as mo,
  O as jn,
  E as go,
  bz as He,
  t as ho,
  bA as xo,
  bB as Mn,
  bC as qt,
  bD as xt,
  a7 as bo,
  b1 as wo,
  m as ve,
  ao as vo,
  x as ge,
  bE as ze,
  bF as it,
  bG as Io,
  a1 as yo,
  d as Pe,
  y as H,
  a2 as Qn,
  aY as Gn,
  aB as kn,
  aX as So,
  aI as Co,
  g as Ot,
  aa as An,
  bH as Po,
  bI as Eo,
  u as Ie,
  X as Ro,
  bJ as Qt,
  ap as ot,
  bj as Kn,
  bK as Wn,
  L as Vo,
  b3 as Oo,
  M as _t,
  ad as To,
  ak as Yn,
  at as jo,
  au as $n,
  av as Mo,
  bL as ko,
  bM as Ao,
  b8 as Lo,
  bN as Ln,
  b6 as No,
  b4 as Kt,
  ag as Fo,
  bk as Do,
  aq as Tt,
  bO as Bo,
  aj as Jn,
  al as Xn,
  a5 as Ho,
  bP as zo,
  c as Ye,
  bQ as We,
  bR as Nn,
  bS as qo,
  bT as _o,
  bU as Uo,
  V as Qo,
  aD as Go,
  b5 as Ko,
  Y as Wo,
  bh as Yo,
  bi as $o,
  bV as Jo,
  aV as Xo,
  aJ as Zo,
  aP as er,
  aQ as tr,
  aS as nr,
  aT as sr,
  aC as or,
  bW as rr,
  r as Zn,
  bX as ir,
  b as ar,
  a8 as lr,
  bY as cr,
  bZ as Fn,
} from "./grading.js";
import { p as ur, S as dr } from "./pool.js";
function es(e) {
  return Array.isArray(e)
    ? e.map((t) => es(t)).join(",")
    : e == null
      ? ""
      : String(e);
}
const Dn = new Map();
function pr(e = {}) {
  const { locale: t, ...s } = e,
    l = { usage: "search", sensitivity: "base", ignorePunctuation: !0, ...s },
    d = `${es(t)}|${JSON.stringify(l)}`,
    g = Dn.get(d);
  if (g) return g;
  const y = new Intl.Collator(t, l),
    S = {
      contains(x, c, f) {
        if (!c) return !0;
        const I = rt(x, f);
        for (let R = 0; R <= I.length - c.length; R += 1)
          if (y.compare(I.slice(R, R + c.length), c) === 0) return !0;
        return !1;
      },
      startsWith(x, c, f) {
        if (!c) return !0;
        const I = rt(x, f);
        return y.compare(I.slice(0, c.length), c) === 0;
      },
      endsWith(x, c, f) {
        if (!c) return !0;
        const I = rt(x, f),
          R = c.length;
        return I.length >= R && y.compare(I.slice(I.length - R), c) === 0;
      },
    };
  return (Dn.set(d, S), S);
}
const fr = "⁠",
  mr = 200;
function gr(e) {
  const t = e.ownerDocument.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  let s = null;
  for (; t.nextNode();) {
    const l = t.currentNode;
    l.nodeValue !== "" && (s = l);
  }
  return s;
}
function hr(e = !0) {
  const t = zn(),
    s = o.useRef(null);
  return (
    o.useEffect(() => {
      if (!e || oo) return;
      const l = s.current;
      if (l == null) return;
      const d = gr(l);
      if (d == null) return;
      const g = d.data,
        y = `${g}${fr}`;
      return (
        (d.nodeValue = y),
        t.start(mr, () => {
          d.nodeValue === y && (d.nodeValue = g);
        }),
        () => {
          (t.clear(), d.nodeValue === y && (d.nodeValue = g));
        }
      );
    }, [e, s, t]),
    s
  );
}
function xr(e, t) {
  const s = (l) => l.program.startsWith(t + ":");
  return {
    id: t,
    index: e.schools.indexOf(t),
    pathways: e.pathways.filter((l) => s({ program: l })),
    cohorts: e.cohorts?.filter(s) ?? [],
    responses: e.responses?.filter(s) ?? [],
    bsnInterests: e.bsnInterests?.filter(s) ?? [],
  };
}
function br(e, t) {
  if (e.schools.includes(t.id)) return e;
  const s = e.schools.slice();
  return (
    s.splice(t.index, 0, t.id),
    {
      schools: s,
      pathways: [...e.pathways, ...t.pathways],
      cohorts: [...(e.cohorts ?? []), ...t.cohorts],
      responses: [...(e.responses ?? []), ...t.responses],
      bsnInterests: [...(e.bsnInterests ?? []), ...t.bsnInterests],
    }
  );
}
function Bn(e) {
  return Array.isArray(e)
    ? Vt(Us([...new Set(e.filter((t) => typeof t == "string"))]))
        .slice(0, 6)
        .map((t) => t.id)
    : [];
}
function wr(e) {
  try {
    return e ? JSON.parse(sessionStorage.getItem(e) ?? "null") : null;
  } catch {
    return null;
  }
}
function vr(e, t) {
  if (e)
    try {
      t.length
        ? sessionStorage.setItem(e, JSON.stringify(t))
        : sessionStorage.removeItem(e);
    } catch {}
}
function Ir(e, t, s, l, d, g, y, S, x, c = 2) {
  const f = ro(s.current, {
    event: e,
    orientation: l,
    loopFocus: d,
    rtl: g,
    cols: c,
    disabledIndices: y,
    minIndex: S,
    maxIndex: x,
    prevIndex: t > x ? S : t,
    stopEvent: !0,
  });
  return io(s.current, f) ? void 0 : f;
}
const ts = o.createContext(void 0),
  ns = o.createContext(void 0),
  ss = o.createContext(!1),
  os = o.createContext(""),
  rs = o.createContext(!1);
function ye() {
  const e = o.useContext(ts);
  if (!e) throw new Error(bt(22));
  return e;
}
function vt() {
  const e = o.useContext(ns);
  if (!e) throw new Error(bt(24));
  return e;
}
function Wt() {
  return o.useContext(os);
}
function yr() {
  return o.useContext(ss);
}
function is() {
  return o.useContext(rs);
}
const Sr = {
  ...ao,
  items: (e) => e.items,
  hasNullItemLabel: (e, t) => (t ? uo(e.items) : !1),
  hasSelectionChips: (e) => {
    const t = e.selectedValue;
    return Array.isArray(t) && t.length > 0;
  },
  hasSelectedValue: (e) => {
    const { selectedValue: t, selectionMode: s } = e;
    return t == null
      ? !1
      : s === "multiple" && Array.isArray(t)
        ? t.length > 0
        : !0;
  },
  inline: (e) => e.inline,
  isSelected: (e, t) => {
    const s = e.isItemEqualToValue,
      l = e.selectedValue;
    return Array.isArray(l) ? l.some((d) => at(t, d, s)) : at(t, l, s);
  },
  listProps: (e) => e.listProps,
  inputProps: (e) => e.inputProps,
  itemRoot: (e) => e.itemRoot,
  popupElementId: (e) => e.popupElementId,
  inputElement: (e) => e.inputElement,
  inputGroupElement: (e) => e.inputGroupElement,
  interactionOpen: (e) => co.open(e) || e.inline,
  interactionPositionerElement: (e) => e.positionerElement,
  inputInsidePopup: (e) => e.inputInsidePopup,
  inputOwnsFormValue: (e) => e.inputOwnsFormValue,
  name: (e) => e.name,
  form: (e) => e.form,
  grid: (e) => e.grid,
  virtualized: (e) => e.virtualized,
  autoHighlight: (e) => e.autoHighlight,
  adaptiveOrigin: (e) => e.adaptiveOrigin,
};
class Cr extends lo {
  interactions = Pr(this);
  getAnchorElement(t) {
    return t.inputInsidePopup ? t.triggerElement : t.inputElement;
  }
  isOpenChangeIgnored(t) {
    return t === this.select("open");
  }
  prepareUnmount() {
    return (this.context.handleUnmount(), {});
  }
}
function Pr(e) {
  const t = (s) =>
    s === "open"
      ? "interactionOpen"
      : s === "positionerElement"
        ? "interactionPositionerElement"
        : s;
  return {
    select: (s) => e.select(t(s)),
    useState: (s) => e.useState(t(s)),
    set: (s, l) => e.set(s, l),
    setOpen: e.setOpen,
    context: e.context,
    clearPositioning: () => e.clearPositioning(),
  };
}
function Er(e) {
  return e == null ? void 0 : `${e}-popup`;
}
function Rr(e, t) {
  return (s, l) => (s == null ? !1 : e.contains(s, l, t));
}
function Vr(e, t, s) {
  const l = t.trim(),
    d = s.trim();
  return l !== "" && l.length === d.length && e.contains(l, d);
}
const Or = pr;
function Tr(e, t = !1) {
  const { overflowY: s } = po(e);
  return s !== "auto" && s !== "scroll"
    ? !1
    : t
      ? e.clientHeight > 0
      : e.scrollHeight > e.clientHeight;
}
function jr(e, t, s) {
  const l = e.get(t);
  if (l !== void 0 || s === qn) return l;
  for (const [d, g] of e) if (at(d, t, s)) return g;
}
function Mr(e) {
  const {
      id: t,
      onOpenChangeComplete: s,
      defaultSelectedValue: l = null,
      selectedValue: d,
      onSelectedValueChange: g,
      defaultInputValue: y,
      inputValue: S,
      open: x,
      defaultOpen: c = !1,
      selectionMode: f,
      name: I,
      form: R,
      disabled: N = !1,
      readOnly: b = !1,
      required: M = !1,
      inputRef: p,
      grid: O = !1,
      items: n,
      filteredItems: w,
      filter: L,
      filterQuery: _,
      openOnInputClick: $ = !0,
      autoHighlight: D = !1,
      keepHighlight: oe = !1,
      highlightItemOnHover: P = !0,
      loopFocus: h = !0,
      itemToStringLabel: F,
      itemToStringValue: k,
      isItemEqualToValue: E = qn,
      virtualized: X = !1,
      inline: Se = !1,
      fillInputOnItemPress: re = !0,
      modal: qe = !1,
      limit: Z = -1,
      autoComplete: ie = "list",
      formAutoComplete: Ee,
      locale: _e,
      submitOnItemClick: V = !1,
    } = e,
    { clearErrors: K } = fo(),
    {
      setDirty: Ue,
      validityData: Qe,
      setFilled: Te,
      name: $e,
      disabled: Je,
      setTouched: lt,
      setFocused: Ge,
      validationMode: Ne,
      validation: he,
      setValidityData: Xe,
    } = wt(),
    ct = _n(),
    Ce = Un({ id: t }),
    z = Or({ locale: _e }),
    q = Array.isArray(n) ? null : n;
  if (q && typeof q.label != "function") throw new Error(bt(100));
  const J = q ? q.data : n,
    ue = q?.value,
    m = ue ? void 0 : J,
    C = o.useMemo(() => {
      if (!w || !ue) return;
      const r = Ht(w),
        i = r.map(ue);
      let v;
      return {
        values: i,
        findItem(j, B) {
          if (!v) {
            v = new Map();
            for (let Q = 0; Q < i.length; Q += 1)
              v.has(i[Q]) || v.set(i[Q], r[Q]);
          }
          return jr(v, j, B);
        },
      };
    }, [w, ue]),
    xe = o.useMemo(
      () =>
        q
          ? (r) =>
              q.label(r, E, (i) => {
                const v = C?.findItem(i, E);
                return v != null ? q.itemLabel(v) : rt(i, F);
              })
          : F,
      [q, F, C, E],
    ),
    de = o.useMemo(
      () =>
        q
          ? Object.assign((r) => q.itemLabel(r), { selected: (r) => rt(r, xe) })
          : F,
      [q, xe, F],
    );
  function U(r) {
    return rt(r, xe);
  }
  const [se, be] = o.useState(!1),
    [pe, Re] = o.useState(null),
    Fe = o.useRef(pe),
    Ze = o.useRef([]),
    ut = o.useRef([]),
    dt = o.useRef(null),
    Ve = o.useRef(null),
    Jt = o.useRef(null),
    ps = o.useRef(null),
    fs = o.useRef(null),
    Xt = o.useRef(null),
    Zt = o.useRef(!1),
    en = o.useRef(null),
    tn = o.useRef(null),
    Mt = o.useRef(null),
    W = zt(() => ({ index: -1, query: null })).current,
    fe = o.useRef(null),
    je = o.useRef([]),
    nn = o.useRef(null),
    ae = Je || N,
    De = $e ?? I,
    le = f === "multiple",
    Oe = f === "single",
    kt = S !== void 0 || y !== void 0,
    we = J !== void 0,
    sn = w !== void 0,
    pt = we || sn;
  let ce;
  D === "always" ? (ce = "always") : (ce = D ? "input-change" : !1);
  const [T, ms] = Tn({
      controlled: d,
      default: le ? (l ?? Rt) : l,
      name: "Combobox",
      state: "selectedValue",
    }),
    At = o.useMemo(
      () => (L === null ? () => !0 : L !== void 0 ? L : Rr(z, de)),
      [L, z, de],
    ),
    on = zt(() => (kt ? (y ?? "") : Oe ? U(T) : "")).current,
    [ee, gs] = Tn({
      controlled: S,
      default: on,
      name: "Combobox",
      state: "inputValue",
    }),
    rn = {
      id: Ce,
      selectedValue: T,
      items: m,
      inline: Se,
      selectionMode: f,
      name: De,
      form: R,
      disabled: ae,
      readOnly: b,
      required: M,
      grid: O,
      virtualized: X,
      openOnInputClick: $,
      itemToStringLabel: xe,
      modal: qe,
      autoHighlight: ce,
      isItemEqualToValue: E,
      submitOnItemClick: V,
      hasInputValue: kt,
    },
    Lt = zt(() => ({
      target: dt,
      get current() {
        return this.target.current;
      },
    })).current,
    {
      store: u,
      open: G,
      transitionStatus: hs,
    } = mo(
      {
        open: x,
        defaultOpen: c,
        onOpenChange: (r, i) => Es(r, i),
        onOpenChangeComplete: s,
        actionsRef: e.actionsRef,
      },
      (r, i) =>
        new Cr(
          {
            ...go(i),
            ...r,
            ...rn,
            labelId: void 0,
            forceMounted: !1,
            activeIndex: null,
            selectedIndex: null,
            listProps: {},
            inputProps: {},
            itemRoot: {
              props: jn,
              id: Ce,
              selectionMode: f,
              disabled: ae,
              readOnly: b,
              isItemEqualToValue: E,
            },
            listElement: null,
            popupElementId: void 0,
            triggerElement: null,
            inputElement: null,
            inputGroupElement: null,
            popupSide: null,
            openMethod: null,
            inputInsidePopup: !0,
            inputOwnsFormValue: f === "none",
            instantType: void 0,
            adaptiveOrigin: void 0,
          },
          {
            ...ho(),
            handleUnmount: He,
            setInputValue: He,
            setSelectedValue: He,
            setIndices: He,
            handleSelection: He,
            forceMount: He,
            requestSubmit: He,
            listRef: Ze,
            labelsRef: ut,
            popupRef: dt,
            emptyRef: Xt,
            inputRef: Ve,
            startDismissRef: ps,
            endDismissRef: fs,
            chipsContainerRef: en,
            clearRef: tn,
            valuesRef: je,
            pointerDownItemRef: nn,
            selectionEventRef: Mt,
          },
          Sr,
        ),
      Lt,
    ),
    an = xo(J),
    Me = !G && pe !== null ? pe : String(ee).trim(),
    Ke = Oe ? U(T) : "",
    ln = Oe && !se && Me !== "" && Vr(z, Ke, Me),
    cn = _ ?? Me,
    et = ln ? "" : cn,
    un = we && sn && ln && (!q || q.hasValue(T, E)),
    It = o.useMemo(() => (J ? Ht(J) : Rt), [J]),
    ft = o.useMemo(() => {
      if (w && !un) return w;
      if (!J) return Rt;
      if (an) {
        const i = J,
          v = [];
        let j = 0;
        for (const B of i) {
          if (Z > -1 && j >= Z) break;
          const Q = Z > -1 ? Z - j : 1 / 0,
            A = et === "" ? B.items.slice(0, Q) : [];
          if (et !== "")
            for (const Y of B.items) {
              if (A.length >= Q) break;
              At(Y, et, de) && A.push(Y);
            }
          if (A.length > 0) {
            const Y = { ...B, items: A };
            (v.push(Y), (j += A.length));
          }
        }
        return v;
      }
      if (et === "") return Z > -1 ? It.slice(0, Z) : It;
      const r = [];
      for (const i of It) {
        if (Z > -1 && r.length >= Z) break;
        At(i, et, de) && r.push(i);
      }
      return r;
    }, [w, un, J, an, et, Z, At, de, It]),
    te = o.useMemo(() => {
      if (C && ft === w) return C.values;
      const r = Ht(ft);
      return ue ? r.map((i) => ue(i)) : r;
    }, [ft, w, C, ue]);
  Mn(() => {
    Se && G && we && f !== "none" && u.set("selectedIndex", qt(te, T, E, le));
  });
  const tt = f === "none" ? ee : T,
    xs = o.useMemo(
      () =>
        f === "none"
          ? tt
          : Array.isArray(T)
            ? T.map((r) => xt(r, k))
            : xt(T, k),
      [tt, k, f, T],
    ),
    dn = u.useState("activeIndex"),
    bs = u.useState("selectedIndex"),
    Nt = u.useState("positionerElement"),
    ws = u.useState("listElement"),
    yt = u.useState("triggerElement"),
    Ft = u.useState("inputElement"),
    vs = u.useState("inputGroupElement"),
    ne = u.useState("inline"),
    ke = u.useState("inputInsidePopup"),
    Is = u.useState("inputOwnsFormValue"),
    pn = Oe && !kt && !ke,
    fn = pn && !se,
    Dt = pt && (G || ne) ? (fn ? Ke : cn) : null,
    mn = Oe && !ke && ee === Ke,
    ys = bo(yt),
    { openMethod: Ss, triggerProps: Cs } = wo(G),
    Ps = ve(() => xs);
  vo(ke ? ys : Ve, Ce, tt, Ps, !ae, I);
  const gn = ve(() => {
    J ? (ut.current = te.map(U)) : u.set("forceMounted", !0);
  });
  function mt(r, i, v, j) {
    if (i === -1 && W.index === -1) return;
    ((W.value = r),
      (W.index = i),
      v !== void 0 &&
        ((W.pointer = v === Ao),
        (W.query = i === -1 || v === ge ? null : Dt),
        (W.selection = T)));
    const B = j && v ? v : ge,
      Q = W.pointer ? void 0 : e.onInlineHighlight;
    (e.onItemHighlighted?.(r, Lo(B, j, { index: i })), Q?.(r));
  }
  const Ae = ve((r) => {
      const i = {};
      (r.activeIndex !== void 0 && (i.activeIndex = r.activeIndex),
        r.selectedIndex !== void 0 && (i.selectedIndex = r.selectedIndex),
        u.update(i));
      const v = r.activeIndex;
      v !== void 0 &&
        mt(v === null ? void 0 : je.current[v], v ?? -1, r.type || ge, r.event);
    }),
    Be = ve((r, i) => {
      if ((e.onInputValueChange?.(r, i), !i.isCanceled)) {
        if (((Zt.current = i.reason === ze), i.reason === it)) {
          G && pe !== null && Re(null);
          const v = i.event,
            j = v.inputType;
          if (
            v.type === "compositionend" ||
            (j != null && j !== "" && j !== "insertReplacementText")
          ) {
            const Q = r.trim() !== "";
            (Q && be(!0), (fe.current = { hasQuery: Q }));
            const A = u.state.listElement;
            if (!u.state.virtualized && A) {
              const Y = dt.current;
              for (const me of Io(A.firstElementChild ?? A)) {
                if (
                  !yo(me) ||
                  (Y ? !Pe(Y, me) : me.getAttribute("role") === "dialog")
                )
                  break;
                if (Tr(me)) {
                  me.scrollTop = 0;
                  break;
                }
              }
            }
            Q &&
              ce &&
              u.state.activeIndex == null &&
              (G || ne) &&
              u.set("activeIndex", 0);
          }
        } else
          i.reason === ze &&
            r === "" &&
            u.state.inputInsidePopup &&
            (fe.current = { hasQuery: !1, selection: !0 });
        gs(r);
      }
    }),
    hn = ve((r) => {
      const i =
        !r && ke && !ne && ee !== "" && (String(ee).trim() === pe || ee === Ke);
      (!r && (i || ee === "" || mn) && be(!1), Re(null), i && Be("", H(ze)));
    }),
    Es = ve((r, i) => {
      if (
        (i.reason === Qn &&
          we &&
          te.length === 0 &&
          !Xt.current &&
          i.allowPropagation(),
        e.onOpenChange?.(r, i),
        fe.current?.hasQuery &&
          (i.reason === it) === i.isCanceled &&
          (fe.current = null),
        !i.isCanceled &&
          ((W.openedByKey = r && i.reason === Gn),
          r && pe !== null && hn(i.reason === it),
          !r &&
            se &&
            (Oe
              ? (ne || Re(Me), Me === "" && be(!1))
              : le &&
                (ne || Re(Me),
                ke && Ae({ activeIndex: null }),
                (!ke || ne) &&
                  Be(
                    "",
                    H(ze, i.event, void 0, { isItemPress: i.reason === kn }),
                  ))),
          !r &&
            ke &&
            (i.reason === So || i.reason === Co) &&
            (lt(!0), Ge(!1), Ne === "onBlur")))
      ) {
        const v = f === "none" ? ee : T;
        he.commit(v);
      }
    }),
    St = ve((r, i) => {
      if ((g?.(r, i), i.isCanceled)) return;
      (ms(r),
        ((f === "none" && dt.current && re) ||
          (Oe && !u.state.inputInsidePopup)) &&
          Be(U(r), H(i.reason, i.event)));
    }),
    Rs = ve((r, i) => {
      const v = Ot(r),
        j = Mt.current ?? r;
      Mt.current = null;
      const B = H(kn, j),
        Q = An(v, "a")?.getAttribute("href");
      if (Q) {
        Q.startsWith("#") && u.setOpen(!1, B);
        return;
      }
      if (le) {
        const A = Array.isArray(T) ? T : [],
          Y = Po(A, i, E),
          me = Y ? Eo(A, i, E) : [...A, i];
        if (
          (St(me, B),
          B.isCanceled || !(Ve.current ? Ve.current.value.trim() !== "" : !1))
        )
          return;
        if (u.state.inputInsidePopup) {
          Be("", H(ze, B.event, void 0, { isItemPress: !0 }));
          const st = fe.current;
          st && !Y && (st.toggledValue = i);
        } else u.setOpen(!1, B);
      } else {
        if ((St(i, B), B.isCanceled)) return;
        u.setOpen(!1, B);
      }
    }),
    Vs = ve(() => {
      const r = Jt.current?.form ?? u.state.inputElement?.form;
      r && typeof r.requestSubmit == "function" && r.requestSubmit();
    }),
    Os = ve(() => {
      if (
        (be(!1),
        Re(null),
        Ae(
          f === "none"
            ? { activeIndex: null, selectedIndex: null }
            : { activeIndex: null },
        ),
        Oe || (le && !Zt.current))
      ) {
        const r = Oe && !u.state.inputInsidePopup ? U(T) : "";
        Ve.current && Ve.current.value !== r && Be(r, H(r === "" ? ze : ge));
      }
    }),
    gt = o.useMemo(
      () => (ne && Nt ? { current: An(Nt, '[role="dialog"]') } : dt),
      [ne, Nt],
    );
  (Ie(() => {
    Lt.target = gt;
  }, [Lt, gt]),
    Ie(
      function () {
        const i = Fe.current !== null && pe === null;
        if (
          ((Fe.current = pe),
          (G && (!i || !we)) || (G || (nn.current = null), f === "none"))
        )
          return;
        const v = we ? te : je.current;
        Ae({ selectedIndex: qt(v, T, E, le) });
      },
      [G, pe, T, f, le, we, te, E, Ae],
    ),
    Ie(() => {
      J && ((je.current = te), (Ze.current.length = te.length));
    }, [J, te]),
    Ie(() => {
      !G && fe.current?.hasQuery && (fe.current = null);
    }, [G]));
  const xn = ve(() => {
    if (
      ((W.query !== Dt || fe.current) && (W.query = null),
      !G && ne && gt.current)
    ) {
      ((W.query = null), (fe.current = null));
      return;
    }
    const r = pt ? te : je.current,
      i = fe.current;
    if (i) {
      const A = G || ne || u.state.positionerElement?.hidden === !1;
      if (i.hasQuery) {
        const Y = Ve.current;
        !ce ||
        String(ee).trim() === "" ||
        (ne && ce !== "always" && (!Y || Ro(Y.ownerDocument) !== Y))
          ? (fe.current = null)
          : A &&
            (r[0] !== void 0 || !pt) &&
            (u.set("activeIndex", 0), (fe.current = null));
      } else if (String(ee).trim() === "" && ((fe.current = null), A)) {
        const Y = i.selection;
        (ce === "always" &&
          !Y &&
          u.state.selectionMode === "none" &&
          u.set("activeIndex", 0),
          queueMicrotask(() => {
            if (
              (!u.select("open") && (!u.state.inline || gt.current)) ||
              (Ve.current && Ve.current.value.trim() !== "")
            )
              return;
            const me = u.state.selectedValue,
              ht = u.state.selectionMode === "multiple";
            if (
              ht && Array.isArray(me)
                ? me.length > 0
                : u.state.selectionMode !== "none" && me != null
            ) {
              const Vn = pt ? te : je.current,
                On = Qt(Vn, i.toggledValue, u.state.isItemEqualToValue);
              u.set(
                "activeIndex",
                On !== -1 ? On : qt(Vn, me, u.state.isItemEqualToValue, ht),
              );
            } else
              Y
                ? u.set("activeIndex", null)
                : ce === "always" && u.set("activeIndex", 0);
          }));
      }
    }
    if (!G && !ne) return;
    const v = u.state.activeIndex;
    if (v == null) {
      if (ce === "always" && r.length > 0) {
        u.set("activeIndex", 0);
        return;
      }
      mt(void 0, -1, ge);
      return;
    }
    const j = r[v],
      B = W.value,
      Q = at(j, B, E);
    if (W.query !== null && B !== void 0 && W.index === v && !Q) {
      const A = Qt(te, B, E);
      if (A !== -1) {
        (u.set("activeIndex", A), mt(te[A], A));
        return;
      }
    }
    if (v >= r.length) {
      (mt(void 0, -1, ge), u.set("activeIndex", null));
      return;
    }
    (W.index !== v || !Q) && mt(j, v, ge);
  });
  (Ie(xn, [dn, ce, xn, W, Dt, pt, te, ne, G, gt, u, ee]),
    Ie(() => {
      if (f === "none") {
        Te(String(ee) !== "");
        return;
      }
      Te(le ? Array.isArray(T) && T.length > 0 : T != null);
    }, [Te, f, ee, T, le]),
    o.useEffect(() => {
      we && ce && te.length === 0 && Ae({ activeIndex: null });
    }, [we, ce, te.length, Ae]));
  function Ts() {
    G && Me !== "" && Me !== String(on) && !mn && be(!0);
  }
  function js() {
    G && pe !== null && hn(!1);
  }
  let bn = !1;
  function wn() {
    !bn && ee !== Ke && ((bn = !0), Be(Ke, H(ge)));
  }
  function Ms() {
    f !== "none" &&
      (K(De), Ue(Ln(T, Qe.initialValue, E)), he.change(T), pn && wn());
  }
  function vn() {
    fn && wn();
  }
  function ks() {
    f === "none" && (K(De), Ue(ee !== Qe.initialValue), he.change(ee));
  }
  (ot(Me, Ts), ot(G, js), ot(T, Ms), ot(Ke, vn), ot(J, vn), ot(ee, ks));
  const In = O ? "grid" : "listbox",
    Ct = G || ne,
    yn = Ct ? "true" : "false",
    Sn = Ct ? ws?.id : void 0,
    Pt = o.useMemo(() => {
      const r = Ft?.tagName === "INPUT",
        i = Ft == null || r,
        v = i || Ct,
        j = i
          ? {
              autoComplete: "off",
              spellCheck: "false",
              autoCorrect: "off",
              autoCapitalize: "none",
            }
          : {};
      return (
        v &&
          ((j.role = "combobox"),
          (j["aria-expanded"] = yn),
          (j["aria-haspopup"] = In),
          (j["aria-controls"] = Sn),
          (j["aria-autocomplete"] = b ? "none" : ie)),
        { reference: j, floating: { role: "presentation" } }
      );
    }, [Ft, Ct, yn, In, Sn, ie, b]),
    Cn = Kn(u.interactions, {
      enabled: !ae && $,
      event: "mousedown-only",
      toggle: !1,
      touchOpenDelay: ke ? 0 : 100,
      reason: Wn,
    }),
    Et = Vo(u.interactions, {
      enabled: !ae && !ne,
      outsidePressEvent: { mouse: "sloppy", touch: "intentional" },
      bubbles: ne ? !0 : void 0,
      outsidePress(r) {
        const i = Ot(r);
        return (
          !Pe(yt, i) && !Pe(tn.current, i) && !Pe(en.current, i) && !Pe(vs, i)
        );
      },
    }),
    nt = Oo(u.interactions, {
      enabled: !ae,
      id: Ce,
      listRef: Ze,
      activeIndex: dn,
      selectedIndex: bs,
      virtual: !0,
      loopFocus: h,
      allowEscape: h && !ce,
      focusItemOnOpen: se || (f === "none" && !ce) ? !1 : "auto",
      focusItemOnHover: P,
      resetOnPointerLeave: !oe,
      orientation: O ? "horizontal" : void 0,
      rtl: ct === "rtl",
      disabledIndices: Rt,
      grid: O ? Ir : void 0,
      onNavigate(r, i) {
        if ((!i && !G && !(ne && r === null)) || (!G && hs === "ending"))
          return;
        const v = W.openedByKey;
        W.openedByKey = !1;
        const j = W.selection;
        (!i &&
          r !== null &&
          W.query !== null &&
          (Object.is(j, T) || (le ? !Ln(T, j, E) : at(T, j, E)))) ||
          Ae({
            activeIndex: r,
            type: v && !i ? No : Kt(i),
            event: i?.nativeEvent,
          });
      },
    }),
    As = o.useMemo(
      () =>
        _t(
          nt.reference,
          {
            onKeyDown(r) {
              O &&
                u.state.activeIndex == null &&
                (r.key === "ArrowLeft" || r.key === "ArrowRight") &&
                r.preventBaseUIHandler();
            },
          },
          Et.reference,
          Cn.reference,
          Pt.reference,
        ),
      [nt.reference, Et.reference, Cn.reference, Pt.reference, O, u],
    ),
    Ls = o.useMemo(() => _t(To, Et.floating), [Et.floating]),
    Ns = o.useMemo(
      () => _t(nt.floating, Pt.floating),
      [nt.floating, Pt.floating],
    ),
    Fs = o.useMemo(() => {
      const r = nt.item;
      return {
        props: r ? { ...r, onFocus: void 0 } : jn,
        id: Ce,
        selectionMode: f,
        disabled: ae,
        readOnly: b,
        isItemEqualToValue: E,
      };
    }, [nt.item, Ce, f, ae, b, E]);
  (u.useContextCallback("handleUnmount", Os),
    u.useContextCallback("setInputValue", Be),
    u.useContextCallback("setSelectedValue", St),
    u.useContextCallback("setIndices", Ae),
    u.useContextCallback("handleSelection", Rs),
    u.useContextCallback("forceMount", gn),
    u.useContextCallback("requestSubmit", Vs));
  const Pn = {
    popupProps: Ls,
    listProps: Ns,
    inputProps: As,
    activeTriggerProps: Cs,
    itemRoot: Fs,
  };
  Mn(() => {
    u.update(Pn);
  });
  const En = { ...rn, ...Pn, openMethod: Ss };
  Ie(() => {
    u.update({
      ...En,
      inputOwnsFormValue: f === "none" && (Se || !u.state.inputInsidePopup),
    });
  }, [u, ...Object.values(En)]);
  const Ds = Yn(p, he.inputRef, Jt),
    Bs = o.useMemo(
      () => ({ hasItems: we, filteredItems: ft, flatFilteredValues: te }),
      [we, ft, te],
    ),
    Hs = o.useMemo(() => (Array.isArray(tt) ? "" : xt(tt, k)), [tt, k]),
    zs = le && Array.isArray(T) && T.length > 0,
    Rn = !le && !(f === "none" && Is),
    Bt = Rn ? De : void 0,
    qs = o.useMemo(
      () =>
        !le || !Array.isArray(T) || !De
          ? null
          : T.map((r) => {
              const i = xt(r, k);
              return a.jsx(
                "input",
                { type: "hidden", form: R, name: De, value: i, disabled: ae },
                i,
              );
            }),
      [le, T, R, De, k, ae],
    ),
    _s = a.jsxs(o.Fragment, {
      children: [
        e.children,
        a.jsx("input", {
          ...he.getValidationProps(ae, {
            onFocus() {
              if (ke) {
                yt?.focus();
                return;
              }
              (Ve.current || yt)?.focus();
            },
            onChange(r) {
              if (!Rn || r.nativeEvent.defaultPrevented || ae || b) return;
              const i = r.currentTarget.value,
                v = i.toLowerCase(),
                j = H(ge, r.nativeEvent),
                B = () =>
                  je.current.findIndex(
                    (A) =>
                      xt(A, k).toLowerCase() === v || U(A).toLowerCase() === v,
                  );
              function Q() {
                if (f === "none") {
                  Be(i, j);
                  return;
                }
                let A = B();
                A === -1 &&
                  (A = je.current.findIndex((me, ht) => {
                    const st = ut.current[ht];
                    return st != null && st.toLowerCase() === v;
                  }));
                const Y = je.current[A];
                Y != null && St(Y, j);
              }
              (Oe && (gn(), J && B() === -1 && u.set("forceMounted", !0)),
                queueMicrotask(Q));
            },
          }),
          id: Ce && Bt == null ? `${Ce}-hidden-input` : void 0,
          form: R,
          name: Bt,
          type: ko(Xe !== He, De, Ee, M, p),
          autoComplete: Ee,
          disabled: ae,
          required: M && !zs,
          readOnly: b,
          value: Hs,
          ref: Ds,
          style: Bt ? $n : Mo,
          onInvalid: jo,
          tabIndex: -1,
          "aria-hidden": !0,
          suppressHydrationWarning: !0,
        }),
        qs,
      ],
    });
  return a.jsx(ts.Provider, {
    value: u,
    children: a.jsx(ss.Provider, {
      value: we,
      children: a.jsx(ns.Provider, {
        value: Bs,
        children: a.jsx(os.Provider, {
          value: ee,
          children: a.jsx(rs.Provider, { value: ae, children: _s }),
        }),
      }),
    }),
  });
}
function kr(e) {
  const {
    multiple: t = !1,
    defaultValue: s,
    value: l,
    onValueChange: d,
    autoComplete: g,
    ...y
  } = e;
  return a.jsx(Mr, {
    ...y,
    selectionMode: t ? "multiple" : "single",
    selectedValue: l,
    defaultSelectedValue: s,
    onSelectedValueChange: d,
    formAutoComplete: g,
  });
}
const Ar = "data-popup-side",
  Lr = "data-list-empty",
  Yt = {
    ...Do,
    ...Fo,
    popupSide: (e) => (e ? { [Ar]: e } : null),
    listEmpty: (e) => (e ? { [Lr]: "" } : null),
  },
  Nr = o.createContext(void 0);
function Fr() {
  return o.useContext(Nr);
}
const as = o.createContext(void 0);
function ls(e) {
  const t = o.useContext(as);
  if (t === void 0 && !e) throw new Error(bt(21));
  return t;
}
const Dr = o.forwardRef(function (t, s) {
  const l = ye(),
    { buttonRef: d, getButtonProps: g } = Tt({ native: !1 }),
    y = Yn(s, d);
  function S(c) {
    l.setOpen(!1, H(Bo, c.nativeEvent, c.currentTarget));
  }
  const x = g({ onClick: S });
  return a.jsx("span", {
    ref: y,
    ...x,
    "aria-label": "Dismiss",
    tabIndex: void 0,
    style: $n,
  });
});
function $t(e) {
  const t = e.useState("mounted"),
    s = e.useState("popupSide"),
    l = e.useState("positionerElement");
  return t && l ? s : null;
}
function jt() {
  return vt().filteredItems.length === 0;
}
function Br(e) {
  return e === "rtl"
    ? ["ArrowRight", "ArrowLeft"]
    : ["ArrowLeft", "ArrowRight"];
}
function Gt(e, t, s) {
  const l = e.context.listRef.current[t];
  l &&
    ((e.context.selectionEventRef.current = s),
    l.click(),
    (e.context.selectionEventRef.current = null));
}
const Hr = o.forwardRef(function (t, s) {
  const {
      render: l,
      className: d,
      disabled: g = !1,
      id: y,
      style: S,
      ...x
    } = t,
    {
      state: c,
      disabled: f,
      setTouched: I,
      validationMode: R,
      validation: N,
    } = wt(),
    { labelId: b } = Jn(),
    M = Fr(),
    O = !!ls(!0),
    n = ye(),
    w = Wt(),
    L = _n(),
    _ = n.useState("required"),
    $ = is(),
    D = n.useState("readOnly"),
    oe = n.useState("name"),
    P = n.useState("form"),
    h = n.useState("selectionMode"),
    F = n.useState("autoHighlight"),
    k = n.useState("inputProps"),
    E = n.useState("triggerProps", !0),
    X = n.useState("open"),
    Se = n.useState("mounted"),
    re = n.useState("selectedValue"),
    qe = n.useState("id"),
    Z = n.useState("inline"),
    ie = n.useState("modal"),
    Ee = !!F,
    _e = $t(n),
    V = f || $ || g,
    K = jt(),
    Ue = Xn(V, n.context.inputRef),
    Qe = O || Z,
    Te = !Qe || ie,
    $e = Ho(y ?? (Qe ? void 0 : qe)),
    Je = O ? zo : c,
    [lt, Ge] = o.useState(null),
    Ne = o.useRef(!1),
    he = o.useRef(null);
  Ie(() => {
    X || (he.current = null);
  }, [X]);
  const Xe = h === "none" && !O,
    ct = ve((m) => {
      const C = O || n.state.inline;
      (C && !n.state.hasInputValue && n.context.setInputValue("", H(ge)),
        n.update({
          inputElement: m,
          inputInsidePopup: C,
          inputOwnsFormValue: Xe,
        }));
    }),
    Ce = O ? x : N.getValidationProps(V, x);
  function z(m) {
    n.context.setIndices({
      activeIndex: null,
      selectedIndex: null,
      type: Kt(m),
      event: m,
    });
  }
  const q = {
      ...Je,
      open: X,
      disabled: V,
      readOnly: D,
      popupSide: _e,
      listEmpty: K,
    },
    J = Ye("input", t, {
      state: q,
      ref: [s, n.context.inputRef, ct],
      props: [
        k,
        E,
        {
          value: lt ?? w,
          "aria-readonly": D || void 0,
          "aria-required": _ || void 0,
          "aria-labelledby": b,
          disabled: V,
          readOnly: D,
          required: h === "none" ? _ : void 0,
          form: P,
          ...(Xe && oe && { name: oe }),
          id: $e,
          onFocus() {
            if ((Ue(!0), !Z)) return;
            const m = he.current;
            ((he.current = null),
              !(m == null || !Object.hasOwn(n.context.valuesRef.current, m)) &&
                n.context.setIndices({ activeIndex: m }));
          },
          onBlur() {
            (I(!0), Ue(!1));
            const m = n.state.activeIndex;
            if (
              (Z &&
                m !== null &&
                F !== "always" &&
                ((he.current = m), n.context.setIndices({ activeIndex: null })),
              R === "onBlur")
            ) {
              const C = h === "none" ? w : re;
              N.commit(C);
            }
          },
          onCompositionStart(m) {
            qo || ((Ne.current = !0), Ge(m.currentTarget.value));
          },
          onCompositionEnd(m) {
            Ne.current = !1;
            const C = m.currentTarget.value;
            (Ge(null), n.context.setInputValue(C, H(it, m.nativeEvent)));
          },
          onChange(m) {
            const C = m.nativeEvent,
              xe = C.inputType,
              de = !xe || xe === "insertReplacementText",
              U = Ne.current || !de;
            function se(Fe) {
              D || V || !Fe || !U || (n.setOpen(!0, H(it, C)), Ee || z(C));
            }
            if (Ne.current) {
              const Fe = m.currentTarget.value;
              (Ge(Fe),
                Fe === "" &&
                  !n.state.openOnInputClick &&
                  !n.state.inputInsidePopup &&
                  n.setOpen(!1, H(ze, C)));
              const Ze = Fe.trim(),
                ut = Ee && Ze !== "";
              (se(Ze), X && n.state.activeIndex !== null && !ut && z(C));
              return;
            }
            const be = H(it, C);
            if (
              (n.context.setInputValue(m.currentTarget.value, be),
              be.isCanceled)
            )
              return;
            const pe = m.currentTarget.value === "",
              Re = H(ze, C);
            (pe &&
              !n.state.inputInsidePopup &&
              (h === "single" && n.context.setSelectedValue(null, Re),
              n.state.openOnInputClick || n.setOpen(!1, Re)),
              se(m.currentTarget.value.trim()),
              X && n.state.activeIndex !== null && !Ee && z(C));
          },
          onKeyDown(m) {
            if (m.ctrlKey || m.shiftKey || m.altKey || m.metaKey) return;
            if (V || D) {
              D &&
                m.key === "Enter" &&
                X &&
                n.state.activeIndex !== null &&
                We(m);
              return;
            }
            const C = m.currentTarget,
              xe = C.scrollWidth - C.clientWidth,
              de = L === "rtl";
            if (m.key === "Home") {
              We(m);
              const U = Nn && de ? C.value.length : 0;
              (C.setSelectionRange(U, U), (C.scrollLeft = 0));
              return;
            }
            if (m.key === "End") {
              We(m);
              const U = Nn && de ? 0 : C.value.length;
              (C.setSelectionRange(U, U), (C.scrollLeft = de ? -xe : xe));
              return;
            }
            if (!Se && m.key === "Escape") {
              const U =
                  h === "multiple" && Array.isArray(re)
                    ? re.length === 0
                    : re === null,
                se = H(Qn, m.nativeEvent),
                be = h === "multiple" ? [] : null;
              (n.context.setInputValue("", se),
                n.context.setSelectedValue(be, se),
                !U &&
                  !n.state.inline &&
                  !se.isPropagationAllowed &&
                  m.stopPropagation());
              return;
            }
            if (
              M &&
              m.key === "Backspace" &&
              C.value === "" &&
              Array.isArray(re) &&
              re.length > 0
            ) {
              const U = M.current.length,
                se = U > 0 ? U - 1 : re.length - 1,
                be = re.filter((pe, Re) => Re !== se);
              (z(m.nativeEvent),
                n.context.setSelectedValue(be, H(ge, m.nativeEvent)));
              return;
            }
            if (
              (M &&
                m.key === Br(L)[0] &&
                (C.selectionStart ?? 0) === 0 &&
                re.length > 0 &&
                (m.preventDefault(), M.current[M.current.length - 1]?.focus()),
              m.which !== 229)
            ) {
              if (m.key === " " && X && C.value === "") {
                (We(m),
                  n.state.activeIndex !== null &&
                    Gt(n, n.state.activeIndex, m.nativeEvent));
                return;
              }
              if (m.key === "Enter" && X) {
                const U = n.state.activeIndex,
                  se = m.nativeEvent;
                if (U === null) {
                  if (Z) return;
                  n.setOpen(!1, H(ge, se));
                  return;
                }
                (We(m), Gt(n, U, se));
              }
            }
          },
        },
        Ce,
      ],
      stateAttributesMapping: Yt,
    }),
    ue = O ? a.jsx(_o.Provider, { value: Uo, children: J }) : J;
  return a.jsxs(o.Fragment, {
    children: [X && Te && a.jsx(Dr, { ref: n.context.startDismissRef }), ue],
  });
});
function zr(e, t, s, l) {
  if (e.baseUIHandlerPrevented) return;
  const d = Ot(e.nativeEvent),
    g = Qo(d) ? d : null;
  (g && !Pe(e.currentTarget, g)) ||
    (g !== e.currentTarget && (l?.(g) || Go(g, e.currentTarget))) ||
    (e.preventDefault(),
    !s &&
      (t.context.inputRef.current?.focus(),
      t.state.openOnInputClick && t.setOpen(!0, H(Wn, e.nativeEvent))));
}
const qr = o.forwardRef(function (t, s) {
    const { render: l, className: d, style: g, ...y } = t,
      { state: S } = wt(),
      x = ye(),
      c = x.useState("open"),
      f = x.useState("disabled"),
      I = x.useState("readOnly"),
      R = x.useState("hasSelectedValue"),
      N = x.useState("selectionMode"),
      b = $t(x),
      M = f,
      p = jt(),
      n = {
        ...S,
        open: c,
        disabled: M,
        readOnly: I,
        popupSide: b,
        listEmpty: p,
        placeholder: N === "none" ? !1 : !R,
      },
      w = x.useStateSetter("inputGroupElement");
    return Ye("div", t, {
      ref: [s, w],
      props: [
        {
          role: "group",
          onMouseDown(L) {
            zr(L, x, M, (_) => Pe(x.context.chipsContainerRef.current, _));
          },
        },
        y,
      ],
      state: n,
      stateAttributesMapping: Yt,
    });
  }),
  _r = o.forwardRef(function (t, s) {
    const {
        render: l,
        className: d,
        nativeButton: g = !0,
        disabled: y = !1,
        id: S,
        style: x,
        ...c
      } = t,
      {
        state: f,
        disabled: I,
        setTouched: R,
        validationMode: N,
        validation: b,
      } = wt(),
      { labelId: M } = Jn(),
      p = ye(),
      O = p.useState("selectionMode"),
      n = is(),
      w = p.useState("readOnly"),
      L = p.useState("required"),
      _ = p.useState("positionerElement"),
      $ = p.useState("listElement"),
      D = p.useState("popupElementId"),
      oe = p.useState("triggerProps", !0),
      P = p.useState("inputInsidePopup"),
      h = p.useState("id"),
      F = p.useState("labelId"),
      k = p.useState("open"),
      E = p.useState("selectedValue"),
      X = p.useState("activeIndex"),
      Se = p.useState("selectedIndex"),
      re = p.useState("hasSelectedValue"),
      qe = Wt(),
      Z = zn(),
      ie = I || n || y,
      Ee = jt(),
      _e = $t(p),
      V = o.useRef(null),
      K = Xn(ie, V);
    Un({ id: P ? S : void 0 });
    const Ue = P ? (S ?? h) : S,
      Qe = Jo(M, F);
    let Te;
    k && P ? (Te = D ?? Er(h)) : k && (Te = $?.id);
    const $e = o.useRef("");
    function Je(z) {
      $e.current = z.pointerType;
    }
    const { reference: lt } = Ko(p.interactions, {
        enabled: !k && !w && !n && O === "single",
        listRef: p.context.labelsRef,
        activeIndex: X,
        selectedIndex: Se,
        onMatch(z) {
          const q = p.context.valuesRef.current[z];
          q !== void 0 && p.context.setSelectedValue(q, H(ge));
        },
      }),
      { reference: Ge } = Kn(p.interactions, {
        enabled: !n,
        event: "mousedown",
        stickIfOpen: !1,
      }),
      { buttonRef: Ne, getButtonProps: he } = Tt({ native: g, disabled: ie }),
      Xe = {
        ...f,
        readOnly: w,
        open: k,
        disabled: ie,
        popupSide: _e,
        listEmpty: Ee,
        placeholder: O === "none" ? !1 : !re,
      },
      ct = p.useStateSetter("triggerElement");
    return Ye("button", t, {
      ref: [s, Ne, V, ct],
      state: Xe,
      props: [
        oe,
        Ge,
        lt,
        {
          id: Ue,
          tabIndex: P ? 0 : -1,
          role: P ? "combobox" : void 0,
          "aria-expanded": k,
          "aria-haspopup": P ? "dialog" : "listbox",
          "aria-controls": Te,
          "aria-required": (P && L) || void 0,
          "aria-readonly": (P && w) || void 0,
          "aria-labelledby": Qe,
          onPointerDown: Je,
          onPointerEnter: Je,
          onFocus() {
            (K(!0), !ie && Z.start(0, p.context.forceMount));
          },
          onBlur(z) {
            if (!Pe(_, z.relatedTarget) && (R(!0), K(!1), N === "onBlur")) {
              const q = O === "none" ? qe : E;
              b.commit(q);
            }
          },
          onMouseDown(z) {
            if (
              ie ||
              (P || p.interactions.set("anchorElement", z.currentTarget),
              p.context.forceMount(),
              $e.current !== "touch" &&
                (p.context.inputRef.current?.focus(), P || z.preventDefault()),
              k)
            )
              return;
            const q = Wo(z.currentTarget);
            function J(ue) {
              const m = p.state.triggerElement;
              if (!m) return;
              const C = Ot(ue),
                xe = p.state.positionerElement,
                de = p.state.listElement;
              Pe(m, C) ||
                Pe(xe, C) ||
                Pe(de, C) ||
                Yo(ue, m) ||
                p.setOpen(!1, H($o, ue));
            }
            P && q.addEventListener("mouseup", J, { once: !0 });
          },
          onKeyDown(z) {
            (z.key === "ArrowDown" || z.key === "ArrowUp") &&
              (We(z),
              p.setOpen(!0, H(Gn, z.nativeEvent)),
              p.context.inputRef.current?.focus());
          },
        },
        b.getValidationProps(ie, c),
        he,
      ],
      stateAttributesMapping: Yt,
    });
  }),
  Ur = o.createContext(null);
function Qr(e) {
  const { children: t } = e,
    { filteredItems: s } = vt(),
    l = o.useContext(Ur) || s;
  return a.jsx(o.Fragment, { children: l.map(t) });
}
const Gr = o.forwardRef(function (t, s) {
    var l;
    const { render: d, className: g, style: y, children: S, ...x } = t,
      c = ye(),
      f = !!ls(!0),
      { filteredItems: I, hasItems: R } = vt(),
      N = c.useState("selectionMode"),
      b = c.useState("grid"),
      M = c.useState("readOnly"),
      p = c.useState("listProps"),
      O = c.useState("virtualized"),
      n = c.useState("forceMounted"),
      w = N === "multiple",
      L = I.length === 0,
      _ = c.useStateSetter("positionerElement"),
      $ = c.useStateSetter("listElement"),
      D = o.useMemo(
        () =>
          typeof S == "function" ? l || (l = a.jsx(Qr, { children: S })) : S,
        [S],
      ),
      oe = { empty: L },
      P = c.useState("defaultPopupId"),
      h = Ye("div", t, {
        state: oe,
        ref: [s, $, f ? null : _],
        props: [
          p,
          {
            children: D,
            tabIndex: -1,
            id: P,
            role: b ? "grid" : "listbox",
            "aria-multiselectable": w ? "true" : void 0,
            "aria-readonly": !b && M ? !0 : void 0,
            onKeyDown(k) {
              if (
                !(c.state.disabled || c.state.readOnly) &&
                k.key === "Enter"
              ) {
                const E = c.state.activeIndex;
                if (E == null) return;
                (We(k), Gt(c, E, k.nativeEvent));
              }
            },
          },
          x,
        ],
      });
    if (O) return h;
    const F = R && !n ? void 0 : c.context.labelsRef;
    return a.jsx(Xo, {
      elementsRef: c.context.listRef,
      labelsRef: F,
      children: h,
    });
  }),
  cs = o.createContext(void 0);
function Kr() {
  const e = o.useContext(cs);
  if (e === void 0) throw new Error(bt(20));
  return e;
}
const Wr = o.forwardRef(function (t, s) {
    const { keepMounted: l = !1, ...d } = t,
      g = ye(),
      y = g.useState("mounted"),
      S = g.useState("forceMounted");
    return y || l || S
      ? a.jsx(cs.Provider, { value: l, children: a.jsx(Zo, { ref: s, ...d }) })
      : null;
  }),
  Yr = o.forwardRef(function (t, s) {
    const l = ye(),
      d = Kr(),
      g = l.useState("modal"),
      y = l.useState("openMethod"),
      S = l.useState("positionerElement"),
      x = l.useState("triggerElement"),
      c = l.useState("inputElement"),
      f = l.useState("inputGroupElement"),
      I = l.useState("inputInsidePopup"),
      R = jt(),
      {
        element: N,
        positioning: b,
        open: M,
        mounted: p,
      } = ur(l, t, {
        forwardedRef: s,
        keepMounted: d,
        positioning: {
          anchor: t.anchor ?? (I ? x : (f ?? c)),
          collisionAvoidance: t.collisionAvoidance ?? er,
          lazyFlip: !0,
        },
        state: { empty: R },
      });
    return (
      tr(M && g, y === "touch", S, x),
      Ie(() => {
        l.set("popupSide", b.side);
      }, [l, b.side]),
      a.jsxs(as.Provider, {
        value: b,
        children: [
          p && g && a.jsx(nr, { inert: sr(!M), cutout: f ?? c ?? x }),
          N,
        ],
      })
    );
  }),
  $r = o.createContext(void 0),
  Jr = o.createContext(!1);
function Xr() {
  return o.useContext(Jr);
}
function us(e) {
  const {
      componentProps: t,
      forwardedRef: s,
      virtualized: l,
      indexFromFilter: d,
    } = e,
    {
      render: g,
      className: y,
      style: S,
      value: x = null,
      index: c,
      disabled: f = !1,
      nativeButton: I = !1,
      ...R
    } = t,
    N = or({ guess: !0, index: c }),
    b = ye(),
    M = Xr(),
    p = yr(),
    {
      props: O,
      id: n,
      selectionMode: w,
      disabled: L,
      readOnly: _,
      isItemEqualToValue: $,
    } = b.useState("itemRoot"),
    D = L || f,
    oe = w !== "none",
    P = c ?? d ?? N.index,
    h = P !== -1,
    F = b.useState("isActive", P),
    k = b.useState("isSelected", x),
    E = o.useRef(null),
    X = n != null && h ? `${n}-${P}` : void 0,
    Se = !!k && oe;
  (Ie(() => {
    if (!(h && (l || c != null))) return;
    const K = b.context.listRef.current;
    return (
      (K[P] = E.current),
      () => {
        delete K[P];
      }
    );
  }, [h, l, P, c, b]),
    Ie(() => {
      if (!h || p) return;
      const V = b.context.valuesRef.current;
      return (
        (V[P] = x),
        () => {
          delete V[P];
        }
      );
    }, [h, p, P, x, b]),
    Ie(() => {
      if (!h || p) return;
      const V = b.state.selectedValue;
      let K = b.state.selectedIndex;
      (b.state.selectionMode === "multiple" && Array.isArray(V)
        ? (K = rr(P, x, b.context.valuesRef.current, V, $, K))
        : at(x, V, $) && (K = P),
        b.set("selectedIndex", K));
    }, [h, p, b, P, x, $]));
  const { getButtonProps: re, buttonRef: qe } = Tt({
      disabled: D,
      focusableWhenDisabled: !0,
      native: I,
      composite: !0,
    }),
    Z = { disabled: D, selected: Se, highlighted: F };
  function ie(V) {
    function K() {
      b.context.handleSelection(V, x);
    }
    b.state.submitOnItemClick
      ? (Zn.flushSync(K), b.context.requestSubmit())
      : K();
  }
  const Ee = {
      id: X,
      role: M ? "gridcell" : "option",
      "aria-selected": oe ? Se : void 0,
      tabIndex: void 0,
      onPointerDownCapture(V) {
        (V.isPrimary &&
          (b.context.pointerDownItemRef.current = V.currentTarget),
          V.preventDefault());
      },
      onMouseDown(V) {
        V.preventDefault();
      },
      onClick(V) {
        D || _ || ie(V.nativeEvent);
      },
      onMouseUp(V) {
        const K = b.context.pointerDownItemRef.current === V.currentTarget;
        ((b.context.pointerDownItemRef.current = null),
          !(D || _ || V.button !== 0 || K || !F) && ie(V.nativeEvent));
      },
    },
    _e = Ye("div", t, {
      ref: [qe, s, N.ref, E],
      state: Z,
      props: [O, Ee, R, re],
    });
  return a.jsx($r.Provider, { value: Se, children: _e });
}
function Zr(e) {
  const { componentProps: t, forwardedRef: s } = e,
    d = ye().useState("isItemEqualToValue"),
    { flatFilteredValues: g } = vt(),
    y = t.value ?? null,
    S = Qt(g, y, d);
  return a.jsx(us, {
    componentProps: t,
    forwardedRef: s,
    virtualized: !0,
    indexFromFilter: S,
  });
}
const ei = o.memo(
    o.forwardRef(function (t, s) {
      const d = ye().useState("virtualized");
      return d && t.index == null
        ? a.jsx(Zr, { componentProps: t, forwardedRef: s })
        : a.jsx(us, {
            componentProps: t,
            forwardedRef: s,
            virtualized: d,
            indexFromFilter: void 0,
          });
    }),
  ),
  ti = o.forwardRef(function (t, s) {
    const { render: l, className: d, style: g, children: y, ...S } = t,
      { filteredItems: x } = vt(),
      c = ye(),
      f = hr(),
      I = x.length === 0 ? y : null;
    return Ye("div", t, {
      ref: [s, c.context.emptyRef, f],
      props: [
        {
          children: I,
          role: "status",
          "aria-live": "polite",
          "aria-atomic": !0,
        },
        S,
      ],
    });
  }),
  ni = { ...cr, ...lr },
  si = o.forwardRef(function (t, s) {
    const {
        render: l,
        className: d,
        disabled: g = !1,
        nativeButton: y = !0,
        keepMounted: S = !1,
        style: x,
        ...c
      } = t,
      { disabled: f } = wt(),
      I = ye(),
      R = I.useState("selectionMode"),
      N = I.useState("disabled"),
      b = I.useState("readOnly"),
      M = I.useState("open"),
      p = I.useState("selectedValue"),
      O = I.useState("hasSelectionChips"),
      n = Wt();
    let w = !1;
    R === "none" ? (w = n !== "") : R === "single" ? (w = p != null) : (w = O);
    const L = f || N || g,
      { buttonRef: _, getButtonProps: $ } = Tt({ native: y, disabled: L }),
      { mounted: D, transitionStatus: oe, setMounted: P } = ir(w),
      h = { disabled: L, visible: w, open: M, transitionStatus: oe };
    ar({
      open: w,
      ref: I.context.clearRef,
      onComplete() {
        w || P(!1);
      },
    });
    const F = Ye("button", t, {
      state: h,
      ref: [s, _, I.context.clearRef],
      props: [
        {
          tabIndex: -1,
          children: "x",
          onMouseDown(E) {
            E.preventDefault();
          },
          onClick(E) {
            if (L || b) return;
            const X = Kt(E);
            (I.context.setInputValue("", H(Fn, E.nativeEvent)),
              R !== "none"
                ? (I.context.setSelectedValue(
                    Array.isArray(p) ? [] : null,
                    H(Fn, E.nativeEvent),
                  ),
                  I.context.setIndices({
                    activeIndex: null,
                    selectedIndex: null,
                    type: X,
                    event: E.nativeEvent,
                  }))
                : I.context.setIndices({
                    activeIndex: null,
                    type: X,
                    event: E.nativeEvent,
                  }),
              I.context.inputRef.current?.focus());
          },
        },
        c,
        $,
      ],
      stateAttributesMapping: ni,
    });
    return S || D ? F : null;
  }),
  oi = {
    "allan-hancock-college":
      "https://www.hancockcollege.edu/pathways/health-sciences/nursing.php",
    "american-career-college":
      "https://americancareercollege.edu/programs/associates-degree-nursing",
    "american-river-college":
      "https://arc.losrios.edu/academics/programs-majors/nursing-and-allied-health",
    "antelope-valley-college": "https://www.avc.edu/program/registered-nursing",
    "bakersfield-college":
      "https://www.bakersfieldcollege.edu/academics/pathways/hs/rn/index.html",
    "butte-college":
      "https://www.butte.edu/academic-programs/coi-hps/dept-nursing/",
    "cabrillo-college": "https://www.cabrillo.edu/nursing/",
    "california-career-college":
      "https://californiacareercollege.edu/associate-degree-in-nursing-program/",
    "career-care-institute": "https://ccicolleges.edu/registered-nurse",
    "carrington-college-sacramento":
      "https://carrington.edu/program/registered-nursing/",
    "carrington-college-visalia":
      "https://carrington.edu/program/registered-nursing/",
    "cerritos-college":
      "https://www.cerritos.edu/academics/divisions/health-occupations/registered-nurse/default.htm",
    "chabot-college": "https://www.chabotcollege.edu/nursing/",
    "chaffey-college": "https://www.chaffey.edu/acc/hwa/hwa-academics/adn.php",
    "citrus-college":
      "https://www.citruscollege.edu/academics/healthsciences/rn/",
    "city-college-of-san-francisco":
      "https://www.ccsf.edu/degrees-certificates/registered-nursing",
    "college-of-marin": "https://academics.marin.edu/program/ne",
    "college-of-san-mateo": "https://www.collegeofsanmateo.edu/nursing/",
    "college-of-the-canyons": "https://www.canyons.edu/academics/nursing/",
    "college-of-the-desert":
      "https://catalog.collegeofthedesert.edu/programs/nursing/",
    "college-of-the-redwoods":
      "https://www.redwoods.edu/academics/ho/rn/index.php",
    "college-of-the-sequoias":
      "https://www.cos.edu/en-us/academics/nursing-allied-health/registered-nursing",
    "college-of-the-siskiyous": "https://www.siskiyous.edu/cte/nurs/",
    "compton-college":
      "https://www.compton.edu/academics/health-public-services/nursing/index.aspx",
    "contra-costa-college":
      "https://www.contracosta.edu/academics/departments/nursing/",
    "copper-mountain-college":
      "https://www.cmccd.edu/programs/registered-nursing/",
    "cuesta-college":
      "https://www.cuesta.edu/academics/divisions/nah/nursingdept/registered-nursing-info/",
    "cypress-college":
      "https://www.cypresscollege.edu/academics/divisions-special-programs/health-science/registered-nursing/",
    "de-anza-college": "https://www.deanza.edu/career-training/nursing.html",
    "east-los-angeles-college":
      "https://www.elac.edu/academics/pathways/hs/nursing-dept",
    "el-camino-college":
      "https://www.elcamino.edu/academics/divisions/health-care/nursing/index.php",
    "evergreen-valley-college":
      "https://www.evc.edu/academics/nursing/index.html",
    "fresno-city-college":
      "https://www.fresnocitycollege.edu/academics/divisions/apa-division/registered-nursing/index.html",
    "gavilan-college": "https://www.gavilan.edu/academic/nursing/index.php",
    "glendale-community-college":
      "https://glendale.edu/academics/degree-certificate-programs/certificate-programs/registered-nursing.html",
    "golden-west-college":
      "https://www.goldenwestcollege.edu/nursing/index.html",
    "grossmont-college":
      "https://www.grossmont.edu/academics/programs/nursing/index.php",
    "gurnick-academy-of-medical-arts-fresno":
      "https://www.gurnick.edu/programs/adn/",
    "hartnell-college":
      "https://www.hartnell.edu/academics/meta-majors/health-sciences/registered-nursing/about.html",
    "high-desert-medical-college-lancaster":
      "https://hdmc.edu/programs/associate-degree-nursing-program-adn-rn/",
    "imperial-valley-college":
      "https://www.imperial.edu/courses-and-programs/divisions/health-and-public-safety/allied-health-department/registered-nurse.html",
    "lassen-community-college":
      "https://www.lassencollege.edu/academics/programs/registered-nursing/",
    "lemoore-college": "https://lemoorecollege.edu/academics/nursing-as/",
    "la-city-college":
      "https://www.lacc.edu/academics/pathways/hs/nursing-dept",
    "la-county-college-of-nursing-and-allied-health":
      "https://lahs.lacounty.gov/college-of-nursing-and-allied-health/",
    "la-harbor-college":
      "https://www.lahc.edu/academics/pathways/hhsps/nursing",
    "la-pierce-college":
      "https://www.lapc.edu/academics/departments/nursing-dept",
    "la-southwest-college":
      "https://www.lasc.edu/academics/pathways/hhs/nursing",
    "la-trade-tech-college":
      "https://www.lattc.edu/academics/aos/nursing-registered",
    "la-valley-college":
      "https://www.lavc.edu/academics/pathways/hps/nursing-program",
    "los-medanos-college": "https://www.losmedanos.edu/nursing/index.aspx",
    "madera-college":
      "https://www.maderacollege.edu/academics/courses/nursing-rn.html",
    "marsha-fuerst-school-of-nursing-at-glendale-career-college":
      "https://www.glendalecareer.com/programs/associate-of-art-in-nursing-registered-nursing-program/",
    "mendocino-college":
      "https://www.mendocino.edu/about/administration/administrative-departments/registered-nurse",
    "merced-college":
      "https://www.mccd.edu/schools-programs/areas-of-study/health-sciences/registered-nursing/",
    "merritt-college": "https://merritt.edu/nursing",
    "mira-costa-college":
      "https://miracosta.edu/academics/degree-and-certificate-programs/health-sciences/nursing/registered-nursing-program.html",
    "mission-college":
      "https://missioncollege.edu/academics/health-occupations-nursing/",
    "modesto-junior-college": "https://www.mjc.edu/hp/nursing.html",
    "monterey-peninsula-college":
      "https://www.mpc.edu/academics/career-academic-pathways/allied-health/nursing/rn-program.html",
    "moorpark-college":
      "https://www.moorparkcollege.edu/departments/academic/nursing-science",
    "mt-san-antonio-college": "https://www.mtsac.edu/nursing/adnprogram.html",
    "mt-san-jacinto-college": "https://www.msjc.edu/nursingandalliedhealth/",
    "napa-valley-college":
      "https://www.napavalley.edu/programs-and-academics/divisions-and-departments/health-occupations/associates-degree-in-nursing/index.html",
    "ohlone-college": "https://www.ohlone.edu/nursing",
    "pacific-college": "https://www.pacific-college.edu/registered-nursing",
    "pacific-union-college":
      "https://www.puc.edu/academics/departments/nursing-emergency/rn-education",
    "palo-verde-college":
      "https://www.paloverde.edu/academics/nursing/index.html",
    "palomar-college": "https://www.palomar.edu/nursing/",
    "pasadena-city-college":
      "https://www.pasadena.edu/academics/divisions/health-sciences/nursing-programs/rn/about.php",
    "porterville-college":
      "https://www.portervillecollege.edu/programs-and-classes/programs-certificates-and-degrees/nursing-as/index.html",
    "rio-hondo-college":
      "https://www.riohondo.edu/academics/divisions/health-science-nursing/departments-degrees-certificates/nursing/associate-degree-nursing-adn/generic-adn-program/",
    "riverside-city-college": "https://www.rcc.edu/programs/nursing.html",
    "sacramento-city-college": "https://scc.losrios.edu/nursing",
    "saddleback-college":
      "https://www.saddleback.edu/programs-degrees/all-programs/nursing",
    "san-bernardino-valley-college":
      "https://www.valleycollege.edu/academics/pathways/hwa/nursing/",
    "san-diego-city-college":
      "https://www.sdcity.edu/academics/schools-programs/math-sci-nurse/nursing/nursing-rn.aspx",
    "san-joaquin-delta-college":
      "https://www.deltacollege.edu/academics/degrees-certificates/nursing-rn",
    "santa-ana-college":
      "https://sac.edu/programs/registered-nursing-as-degree",
    "santa-barbara-city-college": "https://www.sbcc.edu/nursing/",
    "santa-monica-college":
      "https://www.smc.edu/academics/academic-departments/health-sciences/nursing.php",
    "santa-rosa-junior-college": "https://adn.santarosa.edu/",
    "shasta-college":
      "https://www.shastacollege.edu/academics/divisions-departments/health-sciences-hsup/health-sciences-programs/associate-degree-in-nursing-adn-program/",
    "sierra-college":
      "https://www.sierracollege.edu/academics/interest-areas/allied-health/registered-nursing/",
    "smith-chason-college": "https://smithchason.edu/programs/adn-program/",
    "solano-community-college":
      "https://www.solano.edu/academic-programs/nursing.php",
    "southwestern-college":
      "https://www.swccd.edu/locations/higher-education-center-at-otay-mesa/programs/nursing/associate-degree-nursing-adn/index.aspx",
    "sri-sai-krish-institute":
      "https://www.sskinstitute.org/homecare-training-associate-degree-in-nursing-adn-full-time",
    "united-nursing-college": "https://unitednursingcollege.org/",
    "unitek-college": "https://www.unitekcollege.edu/programs/?section=nursing",
    "ventura-college":
      "https://www.venturacollege.edu/departments/academic/nursing-science",
    "victor-valley-college": "https://www.vvc.edu/registered-nursing",
    "weimar-university":
      "https://weimar.edu/academics/academic-departments/nursing/",
    "xavier-college": "https://xavier-college.com/",
    "yuba-college": "https://yc.yccd.edu/nursing/",
  },
  ri = {
    [Ks]: "/programs/" + Js + "/",
    [Gs + ":lvn-rn"]: "/programs/lbcc/lvn-rn/",
  };
function ii(e, t) {
  return Qs([e]).flatMap((s) => {
    if (s.unavailable) return [];
    const l = ri[s.id];
    if (l)
      return [
        { href: l, label: t?.find((g) => g.id === s.id)?.name || s.name },
      ];
    const d = oi[e];
    return !d || s.id !== e + ":adn"
      ? []
      : [{ href: d, label: "Nursing program" }];
  });
}
function ds({ school: e }) {
  const [t, s] = o.useState(e.id === "chabot-college");
  return a.jsx("span", {
    "aria-hidden": "true",
    className: "school-mark",
    children: t
      ? (
          e.alias ||
          e.name
            .split(" ")
            .map((l) => l[0])
            .join("")
        )
          .slice(0, 4)
          .toUpperCase()
      : a.jsx("img", {
          width: 36,
          height: 36,
          alt: "",
          src: "/college-marks/" + e.id + ".png",
          onError: () => s(!0),
        }),
  });
}
function ai({ school: e, rules: t }) {
  const s = ii(e.id, t),
    l = "Pathway links for " + e.name;
  return a.jsxs(a.Fragment, {
    children: [
      a.jsx(ds, { school: e }, e.id),
      a.jsxs("div", {
        className: "school-identity",
        children: [
          a.jsx("span", { children: e.name }),
          s.length > 0 &&
            a.jsxs(Zs, {
              children: [
                a.jsx(eo, {
                  openOnHover: !0,
                  delay: 140,
                  closeDelay: 180,
                  render: a.jsx(Xs, {
                    label: l,
                    size: "sm",
                    type: "button",
                    className: "school-links-trigger",
                    icon: "link",
                  }),
                }),
                a.jsx(to, {
                  children: a.jsx(no, {
                    align: "start",
                    sideOffset: 5,
                    collisionPadding: 12,
                    className: "z-[70]",
                    children: a.jsx(so, {
                      className: "school-links-popup",
                      "data-system": "auton",
                      initialFocus: (d) => d === "keyboard",
                      "aria-label": l,
                      children: s.map(({ href: d, label: g }) =>
                        a.jsxs(
                          "a",
                          {
                            href: d,
                            target: "_blank",
                            rel: "noopener noreferrer",
                            children: [
                              g,
                              a.jsx("span", {
                                className: "sr-only",
                                children: " (opens in a new tab)",
                              }),
                              a.jsx(Le, { name: "arrow-up-right", size: 16 }),
                            ],
                          },
                          d,
                        ),
                      ),
                    }),
                  }),
                }),
              ],
            }),
        ],
      }),
    ],
  });
}
function Ut(e) {
  return e
    .normalize("NFD")
    .toLowerCase()
    .replace(/\p{M}|\./gu, "")
    .replace(/\blos\s+angeles\b/g, "la")
    .replace(/\bmount\b/g, "mt")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}
function Hn(e, t) {
  const s = Ut(t);
  return Ut(e.name).includes(s) || (!!e.alias && Ut(e.alias).includes(s));
}
function bi({ data: e, account: t, rules: s, onChange: l, undoSlot: d }) {
  const [g, y] = o.useState(""),
    S = o.useRef(null),
    { schools: x } = e,
    c = Vt(x),
    f = t ? "continua.recent-colleges." + t : "",
    [I, R] = o.useState(() => Bn(wr(f))),
    [N, b] = o.useState([]),
    [M, p] = o.useState(""),
    O = N.at(-1),
    n = O && Vt([O.id])[0],
    w = Vt(I.filter((h) => !x.includes(h)).slice(0, 4));
  function L(h) {
    const F = Bn(h);
    (R(F), vr(f, F));
  }
  function _(h) {
    L([h.id, ...I]);
  }
  function $() {
    S.current?.querySelector("input")?.focus({ preventScroll: !0 });
  }
  function D(h) {
    if (x.includes(h.id)) return;
    const F = N.find((k) => k.id === h.id);
    (p(h.id),
      y(""),
      _(h),
      b(N.filter((k) => k.id !== h.id)),
      l(F ? br(e, F) : { schools: [...x, h.id] }),
      $());
  }
  function oe(h) {
    const F = xr(e, h.id);
    (b([...N, F]),
      p(""),
      _(h),
      l({ schools: x.filter((k) => k !== h.id) }),
      $());
  }
  const P =
    n &&
    a.jsxs(
      "div",
      {
        className: "school-undo",
        children: [
          a.jsx(Le, { name: "CircleCheckBulk", size: 19 }),
          a.jsxs("span", { role: "status", children: [n.name, " removed"] }),
          a.jsx("button", {
            type: "button",
            onClick: () => D(n),
            children: "Undo",
          }),
          a.jsx("button", {
            "aria-label": "Dismiss removal",
            type: "button",
            onClick: () => {
              (b(N.slice(0, -1)), $());
            },
            children: a.jsx(Le, { name: "x", size: 15 }),
          }),
        ],
      },
      n.id,
    );
  return a.jsxs("div", {
    ref: S,
    className: "school-picker",
    children: [
      a.jsx(li, {
        inline: !0,
        items: Ws,
        chosen: c,
        query: g,
        setQuery: y,
        onView: _,
        onSelect: D,
      }),
      a.jsxs("details", {
        className: "school-access",
        children: [
          a.jsxs("summary", {
            children: [
              a.jsx(Le, { name: "InfoCircle", size: 15 }),
              "What can colleges see?",
            ],
          }),
          a.jsx("p", {
            children:
              "Selected colleges see your name, Continua ID and progress. Completing setup also shares your record with program staff. Removing a college stops live access. Signed applications and attendance records remain on file.",
          }),
        ],
      }),
      a.jsxs("div", {
        role: "status",
        className: "sr-only",
        "aria-atomic": "true",
        children: [
          c.length,
          " ",
          c.length === 1 ? "school" : "schools",
          " selected",
        ],
      }),
      c.length > 0 &&
        a.jsxs("section", {
          className: "school-selections",
          "aria-label": "Selected schools",
          children: [
            a.jsxs("h2", {
              children: [
                "Selected schools ",
                a.jsx(Ys, { tone: "accent", children: c.length }),
              ],
            }),
            a.jsx("ul", {
              className: "flex flex-col gap-2.5",
              children: c.map((h) =>
                a.jsxs(
                  "li",
                  {
                    "data-added": M === h.id,
                    children: [
                      a.jsx(ai, { school: h, rules: s }),
                      a.jsxs($s, {
                        className: "school-remove",
                        type: "button",
                        variant: "secondary",
                        size: "sm",
                        "aria-label": "Remove " + h.name,
                        onClick: () => oe(h),
                        children: [
                          a.jsx("span", { children: "Remove" }),
                          a.jsx(Le, { name: "x", size: 17 }),
                        ],
                      }),
                    ],
                  },
                  h.id,
                ),
              ),
            }),
          ],
        }),
      w.length > 0 &&
        a.jsxs("section", {
          className: "recent-colleges",
          "aria-label": "Recently viewed",
          children: [
            a.jsxs("div", {
              children: [
                a.jsx("h2", { children: "Recently viewed" }),
                a.jsx("button", {
                  type: "button",
                  onClick: () => {
                    (L([]), $());
                  },
                  "aria-label": "Clear recently viewed colleges",
                  children: "Clear",
                }),
              ],
            }),
            a.jsx("ul", {
              children: w.map((h) =>
                a.jsx(
                  "li",
                  {
                    children: a.jsxs("button", {
                      type: "button",
                      "aria-label": "Add " + h.name,
                      onClick: () => D(h),
                      children: [
                        a.jsx(ds, { school: h }),
                        a.jsx("span", { children: h.name }),
                        a.jsx(Le, { name: "plus", size: 16 }),
                      ],
                    }),
                  },
                  h.id,
                ),
              ),
            }),
          ],
        }),
      d && P ? Zn.createPortal(P, d) : P,
    ],
  });
}
function li({
  items: e,
  chosen: t,
  query: s,
  setQuery: l,
  onSelect: d,
  onView: g,
  inline: y = !1,
  remote: S = !1,
  label: x = "Search schools",
}) {
  const [c, f] = o.useState(S && !!s),
    I = o.useRef(null),
    R = o.useRef(void 0),
    N = o.useRef(g);
  (o.useLayoutEffect(() => {
    N.current = g;
  }, [g]),
    o.useLayoutEffect(() => () => window.clearTimeout(R.current), [c, s]));
  function b(n) {
    (window.clearTimeout(R.current),
      n && g && (R.current = window.setTimeout(() => N.current?.(n), 650)));
  }
  const M = o.useRef(null);
  o.useLayoutEffect(() => {
    if (!y || !c) return;
    const n = I.current?.closest(".school-search"),
      w = n?.closest(".setup-scroll");
    if (!n || !w) return;
    const L = n.getBoundingClientRect(),
      _ = w.getBoundingClientRect();
    _.bottom - L.bottom < 170 && (w.scrollTop += L.top - _.top - 10);
  }, [y, c]);
  const p = o.useRef(0);
  o.useLayoutEffect(() => {
    const n = M.current;
    if (!n || !g) return;
    if (c) {
      n.getAnimations().forEach((L) => L.cancel());
      return;
    }
    const w = p.current;
    ((p.current = 0),
      w &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
        n.animate([{ height: w + "px" }, { height: "0px" }], {
          duration: 210,
          easing: "cubic-bezier(.2,.75,.3,1)",
        }));
  }, [c]);
  const O = (e ?? []).filter(
    (n) =>
      !t.some(
        (w) => n.id === w.id || n.name.toLowerCase() === w.name.toLowerCase(),
      ),
  );
  return a.jsxs(kr, {
    open: c,
    onOpenChange: f,
    onItemHighlighted: (n, w) => {
      w.reason === "keyboard" && b(n);
    },
    items: O,
    itemToStringLabel: (n) => n.name,
    filter: S ? null : Hn,
    openOnInputClick: !0,
    autoHighlight: !0,
    value: null,
    inputValue: s,
    onInputValueChange: (n, w) => l(w.reason === "item-press" ? "" : n),
    onValueChange: (n) => {
      n &&
        O.some((w) => w.id === n.id) &&
        ((p.current = M.current?.offsetHeight ?? 0), l(""), d(n));
    },
    children: [
      a.jsxs(qr, {
        className: "school-search",
        onKeyDown: (n) => {
          (n.key === "Tab" && f(!1),
            n.target === I.current && n.key === "Enter" && n.preventDefault());
        },
        children: [
          a.jsx(Hr, {
            ref: I,
            render: a.jsx(dr, { shortcut: "", placeholder: x }),
            "aria-label": x,
          }),
          s &&
            a.jsx(si, {
              keepMounted: !0,
              "aria-label": "Clear search",
              children: a.jsx(Le, { name: "x", size: 17 }),
            }),
          a.jsx(_r, {
            "aria-label": S ? "Browse colleges" : "Browse schools",
            children: a.jsx(Le, { name: "chevron-down", size: 20 }),
          }),
        ],
      }),
      y && a.jsx("div", { className: "relative", ref: M }),
      c &&
        a.jsx(Wr, {
          container: y ? M : void 0,
          children: a.jsx(Yr, {
            className: y ? "school-inline" : "school-options",
            style: y
              ? { position: "static", transform: "none", width: "100%" }
              : void 0,
            sideOffset: 6,
            children: a.jsxs("div", {
              className: "school-popup",
              children: [
                a.jsx(ti, {
                  className: "school-empty",
                  children: e
                    ? S && !O.length
                      ? e.length
                        ? "Already on your list."
                        : "No match. Try the full college name or city."
                      : O.length
                        ? t.some((n) => Hn(n, s))
                          ? "Already on your list."
                          : "No matching schools. Try a different name."
                        : "All schools are selected."
                    : "Searching…",
                }),
                a.jsx(Gr, {
                  "aria-label": S
                    ? "College directory"
                    : "California ADN schools",
                  children: (n) =>
                    a.jsxs(
                      ei,
                      {
                        value: n,
                        onPointerEnter: g ? () => b(n) : void 0,
                        onPointerLeave: g ? () => b() : void 0,
                        children: [
                          n.name,
                          a.jsx(Le, { name: "plus", size: 18 }),
                        ],
                      },
                      n.id,
                    ),
                }),
              ],
            }),
          }),
        }),
    ],
  });
}
export {
  Dr as C,
  ds as S,
  vr as a,
  ls as b,
  jt as c,
  kr as d,
  Hr as e,
  Wr as f,
  Er as g,
  Yr as h,
  Gr as i,
  ei as j,
  li as k,
  ai as l,
  bi as m,
  wr as t,
  ye as u,
};
