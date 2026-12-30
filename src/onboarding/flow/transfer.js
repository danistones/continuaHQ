const q = {
    LBCC: "Long Beach City College",
    ELAC: "East Los Angeles College",
    LACC: "Los Angeles City College",
    LAHC: "Los Angeles Harbor College",
    LAVC: "Los Angeles Valley College",
    LAPC: "Los Angeles Pierce College",
    LAMC: "Los Angeles Mission College",
    LASC: "Los Angeles Southwest College",
    LATTC: "Los Angeles Trade Technical College",
    WLAC: "West Los Angeles College",
  },
  M = q.LBCC,
  k = void 0;
function T(e) {
  const o = e?.guidance ?? k;
  if (!o) throw Error("Guide data unavailable");
  return o;
}
const y = (e) =>
    Object.fromEntries(
      e.subjects
        .filter((o) => o.requirement)
        .map((o) => [o.requirement, o.descriptor]),
    ),
  F = (e) =>
    e === "confirmed"
      ? "Confirmed by the college"
      : "School confirmation pending",
  d = (e) => e.trim().toUpperCase().replace(/\s+/g, "");
function b(e) {
  return Object.hasOwn(q, e) ? q[e] : e;
}
function x(e) {
  const o = /^(Winter|Spring|Summer|Fall) (\d{4})$/.exec(e);
  return o
    ? Number(o[2]) * 4 + ["Winter", "Spring", "Summer", "Fall"].indexOf(o[1])
    : null;
}
function w(e, o) {
  const i = x(e.term),
    r = x(o);
  return (
    !e.hold &&
    !e.sequence &&
    e.codes.length === 1 &&
    i !== null &&
    r !== null &&
    r >= i
  );
}
function N(e, o, i) {
  const r = d(i);
  return r
    ? Object.entries(e.index[b(o)] ?? {}).flatMap(([l, a]) =>
        a
          .filter((c) => c.codes.some((s) => d(s) === r))
          .map((c) => ({ id: l, group: c })),
      )
    : [];
}
const f = (e, o, i, r = []) => ({ kind: e, message: o, id: i, targets: r });
function P(e, o, i, r, l, a) {
  const c = b(o),
    s = b(i),
    n = s === (e.school ?? M) && !!a,
    u = N(e, c, r),
    C = T(e),
    O = y(C),
    S = n ? O[a] : void 0,
    p = u.filter((t) => (!n || t.id === S) && e.index[s]?.[t.id]?.length),
    A =
      n &&
      !p.length &&
      C.subjects.find(
        (t) =>
          t.excludes?.includes(a) &&
          (u.some((h) => h.id === t.descriptor) ||
            d(t.title) === d(r) ||
            (t.title === "Combined A&P" &&
              /^(A&P|ANATOMYANDPHYSIOLOGY)$/.test(d(r)))),
      );
  if (A) return f("excluded", A.note, A.descriptor);
  const g =
    n &&
    C.notes.find(
      (t) =>
        t.match &&
        a === t.match.requirement &&
        c === t.match.campus &&
        d(r) === d(t.match.code),
    );
  if (g && g.match)
    return {
      ...f("note", g.text, void 0, [g.match.target]),
      origin: F(g.status),
    };
  if (
    n &&
    C.subjects
      .find((t) => t.requirement === a)
      ?.listings?.some((t) => t.campus === c && d(t.code) === d(r))
  )
    return f(
      "note",
      "A course is listed for this subject. The program must verify supplemental credit.",
    );
  if (!p.length)
    return n && u.length && u.every((t) => t.id !== S)
      ? f(
          "different",
          "The listed descriptor does not match this requirement. Ask the receiving program about alternatives.",
          u[0].id,
        )
      : f(
          "unknown",
          "No shared designation in these files. Ask the receiving college to check the course outline. Missing coverage does not mean a denial.",
        );
  const L = p
    .filter((t) => w(t.group, l))
    .flatMap(({ id: t, group: h }) =>
      e.index[s][t]
        .filter((m) => w(m, l))
        .map((m) => ({ id: t, group: h, destination: m })),
    );
  if (L.length) {
    const t = [...new Set(L.map((m) => m.id))],
      h = [...new Set(L.flatMap((m) => m.destination.codes))];
    return f(
      "shared",
      t.join(", ") + " · " + l + " · " + h.join(" or "),
      t.join(", "),
      h,
    );
  }
  const v = p.find((t) => t.group.sequence);
  if (v && p.every((t) => t.group.sequence))
    return f(
      "sequence",
      "This approval covers the full sequence (" +
        v.group.codes.join(" + ") +
        "). One course alone cannot establish the match.",
      v.id,
    );
  const j = p[0];
  return e.index[s][j.id].every((t) => t.sequence)
    ? f(
        "sequence",
        "The receiving college lists a complete sequence. Staff must verify all members.",
        j.id,
      )
    : f(
        "term",
        x(l) === null
          ? "Select the term when you took the course to check catalog dates."
          : "Check the catalog term or approval group with college staff. This record does not establish a match for that term.",
        j.id,
      );
}
function W(e, o, i) {
  const r = b(o),
    l = T(e),
    a = l.subjects
      .filter((s) => i && (s.requirement === i || s.excludes?.includes(i)))
      .map((s) => s.descriptor),
    c = Object.entries(e.index[r] ?? {}).flatMap(([s, n]) =>
      !i || a.includes(s) ? n.flatMap((u) => u.codes) : [],
    );
  for (const { requirement: s, listings: n } of l.subjects)
    if (i && i === s) for (const u of n ?? []) u.campus === r && c.push(u.code);
  for (const { match: s } of l.notes)
    s && r === s.campus && i === s.requirement && c.push(s.code);
  return [...new Set(c)].sort();
}
function z(e, o, i) {
  const r = o.subjects.filter((n) => n.supplemental),
    l = o.courseMappings?.find(
      (n) =>
        n.supplement &&
        n.estimateCampus === e.campus &&
        d(n.code) === d(e.code),
    );
  if (l?.supplement) return { title: l.supplement };
  const a = (n) =>
      n
        .toLowerCase()
        .trim()
        .replace(/\bintro\b/g, "introduction")
        .replace(/\s+course$/, "")
        .replace(/[^a-z0-9]/g, ""),
    c = e.title && r.find((n) => a(n.title) === a(e.title)),
    s = i
      ? r.flatMap((n) =>
          !n.requirement || !n.descriptor
            ? []
            : P(i, e.campus, i.school ?? M, e.code, e.term, n.requirement)
                  .kind === "shared"
              ? [{ title: n.title, descriptor: n.descriptor }]
              : [],
        )
      : [];
  if (!(s.length > 1 || (c && s.length && c.title !== s[0].title)))
    return s[0] ?? (c ? { title: c.title } : void 0);
}
export {
  q as a,
  P as b,
  b as c,
  F as d,
  y as e,
  N as f,
  T as g,
  W as h,
  M as l,
  d as n,
  z as s,
  x as t,
};
