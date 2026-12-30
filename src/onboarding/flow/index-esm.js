var P = Object.defineProperty,
  R = Object.defineProperties,
  $ = Object.getOwnPropertyDescriptors,
  d = Object.getOwnPropertySymbols,
  k = Object.prototype.hasOwnProperty,
  A = Object.prototype.propertyIsEnumerable,
  S = (t, r, e) =>
    r in t
      ? P(t, r, { enumerable: !0, configurable: !0, writable: !0, value: e })
      : (t[r] = e),
  c = (t, r) => {
    for (var e in r || (r = {})) k.call(r, e) && S(t, e, r[e]);
    if (d) for (var e of d(r)) A.call(r, e) && S(t, e, r[e]);
    return t;
  },
  _ = (t, r) => R(t, $(r)),
  j = (t, r) => {
    var e = {};
    for (var n in t) k.call(t, n) && r.indexOf(n) < 0 && (e[n] = t[n]);
    if (t != null && d)
      for (var n of d(t)) r.indexOf(n) < 0 && A.call(t, n) && (e[n] = t[n]);
    return e;
  },
  m = (t, r, e) => {
    if (!r.has(t)) throw TypeError("Cannot " + e);
  },
  I = (t, r, e) => (
    m(t, r, "read from private field"),
    e ? e.call(t) : r.get(t)
  ),
  b = (t, r, e) => {
    if (r.has(t))
      throw TypeError("Cannot add the same private member more than once");
    r instanceof WeakSet ? r.add(t) : r.set(t, e);
  },
  C = (t, r, e, n) => (m(t, r, "write to private field"), r.set(t, e), e),
  U = (t, r, e) => (m(t, r, "access private method"), e),
  w = (t, r, e) =>
    new Promise((n, l) => {
      var a = (s) => {
          try {
            i(e.next(s));
          } catch (u) {
            l(u);
          }
        },
        h = (s) => {
          try {
            i(e.throw(s));
          } catch (u) {
            l(u);
          }
        },
        i = (s) => (s.done ? n(s.value) : Promise.resolve(s.value).then(a, h));
      i((e = e.apply(t, r)).next());
    }),
  N = "https://api.mapbox.com/autofill/v1",
  W = "suggest",
  M = "retrieve",
  D = `${N}/${W}`,
  F = `${N}/${M}`,
  o = class {
    constructor(t, r) {
      if (isNaN(t) || isNaN(r))
        throw new Error(`Invalid LngLat object: (${t}, ${r})`);
      if (((this.lng = +t), (this.lat = +r), this.lat > 90 || this.lat < -90))
        throw new Error(
          "Invalid LngLat latitude value: must be between -90 and 90",
        );
      if (this.lng > 180 || this.lng < -180)
        throw new Error(
          "Invalid LngLat longitude value: must be between -180 and 180",
        );
    }
    toArray() {
      return [this.lng, this.lat];
    }
    toString() {
      return `LngLat(${this.lng}, ${this.lat})`;
    }
    static convert(t) {
      if (t instanceof o) return new o(t.lng, t.lat);
      if (Array.isArray(t) && t.length === 2)
        return new o(Number(t[0]), Number(t[1]));
      if (
        !Array.isArray(t) &&
        typeof t == "object" &&
        t !== null &&
        ("lng" in t || "lon" in t) &&
        "lat" in t
      )
        return new o(Number("lng" in t ? t.lng : t.lon), Number(t.lat));
      throw new Error(
        "`LngLatLike` argument must be specified as an object {lng: <lng>, lat: <lat>}, an object {lon: <lng>, lat: <lat>}, or an array of [<lng>, <lat>]",
      );
    }
  },
  g = class {
    constructor(t, r) {
      ((this._sw = o.convert(t)), (this._ne = o.convert(r)));
    }
    getSouthWest() {
      return this._sw;
    }
    getNorthEast() {
      return this._ne;
    }
    getNorthWest() {
      return new o(this.getWest(), this.getNorth());
    }
    getSouthEast() {
      return new o(this.getEast(), this.getSouth());
    }
    getWest() {
      return this._sw.lng;
    }
    getSouth() {
      return this._sw.lat;
    }
    getEast() {
      return this._ne.lng;
    }
    getNorth() {
      return this._ne.lat;
    }
    toArray() {
      return [this._sw.toArray(), this._ne.toArray()];
    }
    toFlatArray() {
      return [this._sw.lng, this._sw.lat, this._ne.lng, this._ne.lat];
    }
    toString() {
      return `LngLatBounds(${this._sw.toString()}, ${this._ne.toString()})`;
    }
    static convert(t) {
      if (!t) throw new Error("Invalid LngLatBounds convert value: falsy");
      if (t instanceof g) return new g(t.getSouthWest(), t.getNorthEast());
      if (Array.isArray(t) && t.length === 2)
        return new g(o.convert(t[0]), o.convert(t[1]));
      if (Array.isArray(t) && t.length === 4)
        return new g(o.convert([t[0], t[1]]), o.convert([t[2], t[3]]));
      throw new Error(
        "`LngLatBoundsLike` argument must be specified as an array [<LngLatLike>, <LngLatLike>] or an array [<west>, <south>, <east>, <north>]",
      );
    }
  };
function G() {
  const r = (
    Math.random().toString(16) +
    Date.now().toString(16) +
    Math.random().toString(16)
  ).replace(/\./g, "");
  return [
    r.slice(0, 8),
    r.slice(8, 12),
    "4" + r.slice(12, 15) + "-8" + r.slice(15, 18),
    r.slice(18, 30),
  ].join("-");
}
var v = class {
    constructor(t) {
      this.id = t ?? G();
    }
    toString() {
      return this.id;
    }
    static convert(t) {
      return new v(t instanceof v ? t.id : t.toString());
    }
  },
  B = "Unknown error",
  q = class extends Error {
    constructor(t, r) {
      (super(String(t.message || t.error || B)),
        (this.name = "MapboxError"),
        (this.statusCode = r));
    }
    toString() {
      return `${this.name} (${this.statusCode}): ${this.message}`;
    }
  };
function E(t) {
  return w(this, null, function* () {
    if (!t.ok) {
      const r = yield t.json();
      throw new q(r, t.status);
    }
  });
}
var L = globalThis.fetch,
  H = globalThis.AbortController;
function p() {
  if (!L)
    throw new Error(
      "Fetch implementation not found. Please include a fetch polyfill in your application or use `polyfillFetch` from `@mapbox/search-js-core` to fix this issue.",
    );
  return { fetch: L, AbortController: H };
}
function x(...t) {
  const r = [];
  for (const e of t) {
    if (!e) continue;
    const n = Object.entries(e);
    for (const [l, a] of n)
      a != null && r.push(`${l}=${encodeURIComponent(String(a))}`);
  }
  return r.join("&");
}
var f,
  y,
  T,
  O = class {
    constructor(t = {}) {
      (b(this, y), b(this, f, void 0));
      const r = t,
        { accessToken: e } = r,
        n = j(r, ["accessToken"]);
      ((this.accessToken = e), (this.defaults = c(c({}, O.defaults), n)));
    }
    get responseHeaders() {
      return I(this, f);
    }
    suggest(t, r) {
      return w(this, null, function* () {
        if (!t) throw new Error("searchText is required");
        const { sessionToken: e, signal: n } = r,
          l = _(c(c({}, this.defaults), r), { sessionToken: e }),
          a = new URL(`${D}/${encodeURIComponent(t)}`);
        a.search = U(this, y, T).call(this, l);
        const { fetch: h } = p(),
          i = yield h(a.toString(), { signal: n });
        (C(this, f, i.headers), yield E(i));
        const s = yield i.json();
        return _(c({}, s), {
          suggestions: s.suggestions.map((u) =>
            _(c({}, u), { original_search_text: t, _source: "mapbox" }),
          ),
          url: a.toString(),
        });
      });
    }
    retrieve(t, r) {
      return w(this, null, function* () {
        if (!t) throw new Error("suggestion is required");
        if (!this.canRetrieve(t))
          throw new Error("suggestion cannot be retrieved");
        const { sessionToken: e, signal: n } = r,
          l = v.convert(e),
          a = new URL(`${F}/${t.action.id}`);
        a.search = x({ access_token: this.accessToken, session_token: l.id });
        const { fetch: h } = p(),
          i = yield h(a.toString(), { signal: n });
        yield E(i);
        const s = yield i.json();
        return ((s.url = a.toString()), s);
      });
    }
    canRetrieve(t) {
      const r = t.action;
      return typeof r?.id == "string";
    }
  },
  V = O;
f = new WeakMap();
y = new WeakSet();
T = function (t) {
  return x(
    {
      types: "address",
      access_token: this.accessToken,
      streets: t.streets,
      language: t.language,
      country: t.country,
      limit: t.limit,
    },
    t.sessionToken && { session_token: v.convert(t.sessionToken).id },
    t.proximity && {
      proximity:
        typeof t.proximity == "string"
          ? t.proximity
          : o.convert(t.proximity).toArray().join(","),
    },
    t.bbox && {
      bbox:
        typeof t.bbox == "string"
          ? t.bbox
          : g.convert(t.bbox).toFlatArray().join(","),
    },
  );
};
V.defaults = { language: "en", proximity: "ip", streets: !0 };
export {
  V as AddressAutofillCore,
  o as LngLat,
  g as LngLatBounds,
  V as MapboxAutofill,
  q as MapboxError,
  v as SessionToken,
};
