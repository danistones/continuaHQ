const k = new Uint8Array(512),
  w = new Uint8Array(256);
(() => {
  let n = 1;
  for (let t = 0; t < 255; t++)
    ((k[t] = n), (w[n] = t), (n <<= 1), n & 256 && (n ^= 285));
  for (let t = 255; t < 512; t++) k[t] = k[t - 255];
})();
function B(n, t) {
  return n === 0 || t === 0 ? 0 : k[w[n] + w[t]];
}
function C(n) {
  let t = [1];
  for (let o = 0; o < n; o++) {
    const r = new Array(t.length + 1).fill(0);
    for (let c = 0; c < t.length; c++)
      ((r[c] ^= t[c]), (r[c + 1] ^= B(t[c], k[o])));
    t = r;
  }
  return t;
}
function M(n, t) {
  const o = C(t),
    r = new Array(t).fill(0);
  for (const c of n) {
    const e = c ^ r[0];
    if ((r.shift(), r.push(0), e !== 0))
      for (let s = 0; s < t; s++) r[s] ^= B(o[s + 1], e);
  }
  return r;
}
const P = [
    { version: 1, dataCodewords: 16, eccPerBlock: 10, blocks: 1 },
    { version: 2, dataCodewords: 28, eccPerBlock: 16, blocks: 1 },
    { version: 3, dataCodewords: 44, eccPerBlock: 26, blocks: 1 },
    { version: 4, dataCodewords: 64, eccPerBlock: 18, blocks: 2 },
    { version: 5, dataCodewords: 86, eccPerBlock: 24, blocks: 2 },
    { version: 6, dataCodewords: 108, eccPerBlock: 16, blocks: 4 },
    { version: 7, dataCodewords: 124, eccPerBlock: 18, blocks: 4 },
    { version: 8, dataCodewords: 154, eccPerBlock: 22, blocks: 4 },
    { version: 9, dataCodewords: 182, eccPerBlock: 22, blocks: 5 },
    { version: 10, dataCodewords: 216, eccPerBlock: 26, blocks: 5 },
  ],
  x = {
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50],
  };
function g(n) {
  const t = n.version >= 10 ? 16 : 8;
  return Math.floor((n.dataCodewords * 8 - 4 - t) / 8);
}
function A(n) {
  const t = [];
  for (let o = 0; o < n.length; o += 8) {
    let r = 0;
    for (let c = 0; c < 8; c++) r = (r << 1) | (n[o + c] ?? 0);
    t.push(r);
  }
  return t;
}
function $(n, t) {
  const o = Array.from(new TextEncoder().encode(n)),
    r = [],
    c = (l, i) => {
      for (let a = i - 1; a >= 0; a--) r.push((l >> a) & 1);
    };
  (c(4, 4), c(o.length, t.version >= 10 ? 16 : 8));
  for (const l of o) c(l, 8);
  const e = t.dataCodewords * 8,
    s = Math.min(4, e - r.length);
  for (let l = 0; l < s; l++) r.push(0);
  for (; r.length % 8 !== 0;) r.push(0);
  const f = A(r),
    u = [236, 17];
  let h = 0;
  for (; f.length < t.dataCodewords;) (f.push(u[h % 2]), h++);
  return f;
}
function E(n, t) {
  const o = Math.floor(t.dataCodewords / t.blocks),
    r = t.dataCodewords % t.blocks,
    c = t.blocks - r,
    e = [],
    s = [];
  let f = 0;
  for (let l = 0; l < t.blocks; l++) {
    const i = l < c ? o : o + (r > 0 ? 1 : 0),
      a = n.slice(f, f + i);
    ((f += i), e.push(a), s.push(M(a, t.eccPerBlock)));
  }
  const u = [],
    h = Math.max(...e.map((l) => l.length));
  for (let l = 0; l < h; l++) for (const i of e) l < i.length && u.push(i[l]);
  for (let l = 0; l < t.eccPerBlock; l++) for (const i of s) u.push(i[l]);
  return u;
}
function T(n) {
  return n * 4 + 17;
}
function j(n) {
  return Array.from({ length: n }, () => Array(n).fill(null));
}
function b(n, t, o) {
  for (let r = -1; r <= 7; r++)
    for (let c = -1; c <= 7; c++) {
      const e = t + r,
        s = o + c;
      if (e < 0 || s < 0 || e >= n.length || s >= n.length) continue;
      const f = r >= 0 && r <= 6 && c >= 0 && c <= 6,
        u =
          f &&
          (r === 0 ||
            r === 6 ||
            c === 0 ||
            c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      n[e][s] = f ? u : !1;
    }
}
function q(n, t) {
  const o = x[t];
  if (o) {
    for (const r of o)
      for (const c of o)
        if (n[r][c] === null)
          for (let e = -2; e <= 2; e++)
            for (let s = -2; s <= 2; s++) {
              const f = Math.max(Math.abs(e), Math.abs(s)) !== 1;
              n[r + e][c + s] = f;
            }
  }
}
function L(n) {
  const t = n.length;
  for (let o = 0; o < 9; o++)
    (n[8][o] === null && (n[8][o] = !1), n[o][8] === null && (n[o][8] = !1));
  for (let o = 0; o < 8; o++)
    (n[8][t - 1 - o] === null && (n[8][t - 1 - o] = !1),
      n[t - 1 - o][8] === null && (n[t - 1 - o][8] = !1));
  n[t - 8][8] = !0;
}
function R(n, t) {
  const o = n.length,
    r = [];
  for (const s of t) for (let f = 7; f >= 0; f--) r.push((s >> f) & 1);
  let c = 0,
    e = !0;
  for (let s = o - 1; s > 0; s -= 2) {
    s === 6 && s--;
    for (let f = 0; f < o; f++) {
      const u = e ? o - 1 - f : f;
      for (const h of [s, s - 1])
        n[u][h] === null && ((n[u][h] = (r[c] ?? 0) === 1), c++);
    }
    e = !e;
  }
}
function F(n, t, o) {
  switch (n) {
    case 0:
      return (t + o) % 2 === 0;
    case 1:
      return t % 2 === 0;
    case 2:
      return o % 3 === 0;
    case 3:
      return (t + o) % 3 === 0;
    case 4:
      return (Math.floor(t / 2) + Math.floor(o / 3)) % 2 === 0;
    case 5:
      return ((t * o) % 2) + ((t * o) % 3) === 0;
    case 6:
      return (((t * o) % 2) + ((t * o) % 3)) % 2 === 0;
    default:
      return (((t + o) % 2) + ((t * o) % 3)) % 2 === 0;
  }
}
function p(n, t, o) {
  return n.map((r, c) => r.map((e, s) => (t[c][s] ? e : F(o, c, s) ? !e : e)));
}
function G(n) {
  const t = 0 | n;
  let o = t << 10;
  for (let r = 14; r >= 10; r--) (o >> r) & 1 && (o ^= 1335 << (r - 10));
  return ((t << 10) | o) ^ 21522;
}
function m(n, t) {
  const o = n.length,
    r = G(t),
    c = (e) => ((r >> e) & 1) === 1;
  for (let e = 0; e < 15; e++) {
    const s = c(e);
    (e < 6 ? (n[e][8] = s) : e < 8 ? (n[e + 1][8] = s) : (n[o - 15 + e][8] = s),
      e < 8
        ? (n[8][o - e - 1] = s)
        : e < 9
          ? (n[8][15 - e] = s)
          : (n[8][15 - e - 1] = s));
  }
  n[o - 8][8] = !0;
}
function y(n) {
  const t = n.length;
  let o = 0;
  const r = (e) => {
    let s = 1;
    for (let f = 1; f < e.length; f++)
      e[f] === e[f - 1] ? s++ : (s >= 5 && (o += s - 2), (s = 1));
    s >= 5 && (o += s - 2);
  };
  for (let e = 0; e < t; e++) r(n[e]);
  for (let e = 0; e < t; e++) r(n.map((s) => s[e]));
  for (let e = 0; e < t - 1; e++)
    for (let s = 0; s < t - 1; s++) {
      const f = n[e][s];
      f === n[e][s + 1] &&
        f === n[e + 1][s] &&
        f === n[e + 1][s + 1] &&
        (o += 3);
    }
  let c = 0;
  for (const e of n) for (const s of e) s && c++;
  return ((o += Math.floor(Math.abs((c * 100) / (t * t) - 50) / 5) * 10), o);
}
function N(n) {
  const t = new TextEncoder().encode(n).length,
    o = P.find((l) => g(l) >= t);
  if (!o) throw new Error("The check-in code is too long for a QR symbol.");
  const r = E($(n, o), o),
    c = T(o.version),
    e = j(c);
  (b(e, 0, 0), b(e, 0, c - 7), b(e, c - 7, 0), q(e, o.version));
  for (let l = 8; l < c - 8; l++)
    (e[6][l] === null && (e[6][l] = l % 2 === 0),
      e[l][6] === null && (e[l][6] = l % 2 === 0));
  if ((L(e), o.version >= 7)) {
    let l = o.version << 12;
    for (let a = 17; a >= 12; a--) (l >> a) & 1 && (l ^= 7973 << (a - 12));
    const i = (o.version << 12) | l;
    for (let a = 0; a < 6; a++)
      for (let d = 0; d < 3; d++) {
        const v = !!(i & (1 << (3 * a + d)));
        ((e[a][c - 11 + d] = v), (e[c - 11 + d][a] = v));
      }
  }
  const s = e.map((l) => l.map((i) => i !== null));
  R(e, r);
  const f = e.map((l) => l.map((i) => i === !0));
  let u = p(f, s, 0);
  m(u, 0);
  let h = y(u);
  for (let l = 1; l < 8; l++) {
    const i = p(f, s, l);
    m(i, l);
    const a = y(i);
    a < h && ((u = i), (h = a));
  }
  return u;
}
function O(n, t = 6) {
  const o = N(n),
    r = 4,
    c = (o.length + r * 2) * t,
    e = [];
  for (let s = 0; s < o.length; s++)
    for (let f = 0; f < o.length; f++)
      o[s][f] &&
        e.push(
          `<rect x="${(f + r) * t}" y="${(s + r) * t}" width="${t}" height="${t}" />`,
        );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c} ${c}" width="${c}" height="${c}" role="img" aria-label="Session form QR code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/> <g fill="#111111">${e.join("")}</g></svg>`;
}
export { N as a, O as q };
