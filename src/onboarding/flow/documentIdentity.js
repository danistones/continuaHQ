import { i as a, a as y } from "./transferOrigins.js";
import { a as C, c as b } from "./transfer.js";
import { C as L } from "./errors.js";
const l = (o) => o.toLowerCase().replace(/[^a-z]/g, ""),
  f = "Los Angeles Community College District",
  T = (o) => [f, f + " Office"].some((t) => l(t) === l(o));
function k(o) {
  const t = o?.record;
  if (t?.kind !== "district") return [];
  const s = new Set(t.courses.map((n) => n.campus));
  return Object.entries(C)
    .filter(([n]) => n !== "LBCC" && s.has(n))
    .map(([n, c]) => ({ code: n, name: c }));
}
function x(o) {
  return Object.entries(C).find(([t, s]) => t !== "LBCC" && l(s) === l(o))?.[0];
}
function h(o, t) {
  const s = k(t),
    n = x(o);
  return s.length > 0 && (T(o) || s.some((c) => c.code === n));
}
function A(o) {
  const t = o.filter(
    (e) =>
      e.target.kind === "school" &&
      e.collegeId &&
      e.file?.checkedKind === "school" &&
      h(e.target.school ?? "", e.file.reading),
  );
  function s(e) {
    return t.find((r) => h(e, r.file?.reading));
  }
  function n(e) {
    if (!(
      e.target.kind !== "school" ||
      !e.collegeId ||
      e.target.fileKey ||
      e.file
    ))
      return s(e.target.school ?? "");
  }
  function c(e) {
    return !!e.collegeId && (e.file?.checkedKind === "school" || !!n(e));
  }
  return { sourceFor: s, coveredBy: n, ready: c };
}
function p(o) {
  const t = new Set();
  for (const { school: n, reading: c } of o)
    if (c.record?.kind === "district") {
      const e = k(c);
      e.length && t.add("LACCD");
      for (const r of e) t.add(r.code);
    } else (t.add(a(n)), c.issuer && t.add(a(c.issuer)));
  const s = [];
  for (const { school: n, reading: c, excludedTransfers: e } of o)
    for (const r of c.record?.transfers ?? []) {
      const i = a(r.campus);
      !i ||
        t.has(i) ||
        e?.includes(i) ||
        (t.add(i),
        s.push({ name: y(r.campus), source: c.issuer ?? n, page: r.page }));
    }
  return s;
}
function I(o) {
  const t = o.flatMap((e) =>
      e.target.kind === "school" &&
      e.target.school &&
      e.file?.checkedKind === "school" &&
      e.file.reading
        ? [
            {
              school: e.target.school,
              reading: e.file.reading,
              excludedTransfers: e.excludedTransfers,
            },
          ]
        : [],
    ),
    s = p(t),
    n = new Set(s.map((e) => a(e.name))),
    c = p(
      t.map(({ school: e, reading: r }) => ({ school: e, reading: r })),
    ).filter((e) => !n.has(a(e.name)));
  return { gaps: s, excluded: c };
}
function S(o, t) {
  return o.find(
    (s) =>
      s.target.kind === "school" &&
      !s.target.fileKey &&
      s.target.school &&
      a(s.target.school) === a(t),
  );
}
const d = (o) =>
  o
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}'’ -]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
function w(o, t) {
  const s = Array.from(d(o.firstName ?? ""))[0]?.toUpperCase(),
    n = d(o.lastName ?? ""),
    c =
      t.kind === "school"
        ? "Transcript - " + d(t.school)
        : t.kind === "teas"
          ? "ATI TEAS Score Report"
          : d(t.label);
  if (!n || !s || !c)
    throw new L("Check your name and document title before uploading.");
  const e = n + ", " + s + " - " + c,
    r = new TextEncoder();
  let i = "",
    u = 0;
  for (const m of e) {
    const g = r.encode(m).length;
    if (u + g > 250) break;
    ((i += m), (u += g));
  }
  return i.trim() + ".pdf";
}
function z(o) {
  switch (o.record?.kind) {
    case "lbcc":
      return b("LBCC");
    case "ucla":
      return "University of California, Los Angeles";
    case "district":
      return f;
  }
}
export { k as a, I as b, x as c, w as d, z as e, S as l, p as m, A as t };
