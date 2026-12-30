import { a as C } from "./transfer.js";
const u = {
  ...C,
  UCLA: "University of California, Los Angeles",
  LACCD: "Los Angeles Community College District",
};
function c(t) {
  return t
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}
const a = new Map(
  Object.entries(u).flatMap(([t, e]) => [
    [c(e), t],
    [c(t), t],
  ]),
);
a.set("losangelescommunitycollegedistrictoffice", "LACCD");
a.set("uclosangeles", "UCLA");
function d(t) {
  const e = c(t);
  return a.get(e) ?? e;
}
function U(t) {
  const e = d(t);
  return Object.hasOwn(u, e) ? u[e] : t;
}
function h(t) {
  const e = t
    .replace(
      /^(?:(?:spring|summer|fall|winter) (?:19|20)\d\d|(?:19|20)\d\d (?:spring|summer|fall|winter))\s*[:–-]?\s*/i,
      "",
    )
    .replace(
      /^(?:(?:sending |transfer )?(?:institution|school|college)(?: name)?|from)\s*[:–-]\s*/i,
      "",
    )
    .split(
      /\s+(?:applied (?:to|toward)|(?:transfer )?(?:units|credits|hours) (?:earned|accepted)|(?:\d+\s+)?terms? to |(?:spring|summer|winter|fall) (?:19|20)\d\d|\d+(?:\.\d+)?(?:\s|$))/i,
      1,
    )[0]
    .replace(/\s*[:–-]?\s*$/, "")
    .replace(/\bCOL\.?$/i, "College")
    .trim();
  if (!e || e.length > 125 || !/^[\p{L}\p{M}&.'’ ,–-]+$/u.test(e)) return;
  const r = a.get(c(e));
  if (r) return r;
  if (!(
    !/\b(?:college|university|institute|polytechnic|community college district)\b/i.test(
      e,
    ) ||
    /^(?:college|university|institute|institution|school|from|transfer|other|no|total)$|^(?:no |transfer |other |total |test |advanced placement |college board|college level )|\b(?:student|school name|grade|course|credit|units|hours|earned|gpa|unofficial|official|transcript|examination|recipient|applicant|name|term|degree|major|admission|registrar|program|office|information|directory|code|abbreviations|semester)\b/i.test(
      e,
    ) ||
    e.split(" ").length > 14
  ))
    return e
      .replace(/\b[A-Z]{2,}\b/g, (n) =>
        /^(?:UC|CSU|SUNY|CUNY|USC|NYU|MIT|LA)$/.test(n)
          ? n
          : n[0] + n.slice(1).toLowerCase(),
      )
      .replace(/ (Of|The|And|At) /g, (n) => n.toLowerCase());
}
const L =
    /^(?:(?:transfer(?:red)? (?:course )?credits?|transfer courses?|credits? transferred|credits?) (?:from|earned at)|transfer (?:institution|school|college)(?: name)?|transferred from)\s*[:–-]?\s*(.*)$/i,
  b =
    /^(?:transfer(?:red)? (?:courses?|credits?|institutions?)(?: accepted(?: by (?:the )?institution)?| summary| information| institution psd)?|incoming transfer credit|credits? transferred)(?:\s*[:–-])?$/i,
  A =
    /^(?:beginning|end of|academic|institutional (?:credit|course)|student|college directory|test credit|exam credit|course\b|subject\b|degrees?|name\b|college codes?|transfer totals?|credit career|total transfer|term gpa|cum gpa|page\b)/i;
function w(t) {
  const e = [],
    r = new Set();
  for (const [n, m] of t.entries()) {
    let o = 0;
    for (const g of m.split(`
`)) {
      const s = g
        .replace(/[|#*_]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (!s || s.length > 400) continue;
      const i = s.match(L);
      if (b.test(s) || (i && !i[1])) {
        o = i ? 1 : 28;
        continue;
      }
      if ((A.test(s) && (o = 0), !i && !o)) continue;
      o && o--;
      const p = i ? i[1] : s;
      if (
        !i &&
        /^(?:ELAC|LACC|LAHC|LAVC|LAPC|LAMC|WLAC|LASC|LATTC)\s+/i.test(s)
      )
        continue;
      const l = h(p);
      if (!l) continue;
      const f = d(l);
      if (
        !r.has(f) &&
        (r.add(f), e.push({ campus: l, page: n + 1 }), e.length >= 80)
      )
        return e;
    }
  }
  return e;
}
export { U as a, d as i, w as t };
