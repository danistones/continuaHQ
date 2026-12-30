import { r as N, j as t } from "./BrandMark.js";
import {
  f as bt,
  n as yt,
  S as ne,
  C as wt,
  r as kt,
  D as je,
  h as $e,
  i as Je,
  c as Ze,
} from "./grading.js";
import { A as Ct, b as Re, r as St } from "./Workspace.js";
import { a as B, I as oe, B as Z, f as Nt } from "./ui.js";
import { S as Qe, D as De, R as Xe } from "./pool.js";
import {
  b as be,
  p as $,
  s as At,
  t as Pt,
  d as It,
  e as qt,
  r as Et,
} from "./estimate.js";
import { a as l, C as Ut } from "./errors.js";
import { t as z, a as Tt } from "./transfer.js";
import { s as Mt, o as Ge } from "./model.js";
import {
  d as Oe,
  t as Se,
  b as ye,
  l as Rt,
  c as Dt,
} from "./documentIdentity.js";
import { r as Gt, m as Ot } from "./programPolicy.js";
import {
  f as Ft,
  j as Bt,
  k as Kt,
  s as Lt,
  v as zt,
  l as Wt,
} from "./setup.js";
import { T as _t } from "./tabs.js";
import {
  e as et,
  a as Ne,
  f as tt,
  b as le,
  g as Vt,
  k as Ht,
  m as Yt,
  n as Fe,
} from "./intake.js";

import { I as $t } from "./icon-button.js";
import {
  u as st,
  P as Jt,
  a as Zt,
  b as Qt,
  c as Xt,
  d as es,
} from "./PopoverPopup.js";
l.union(
  l.object({ manualId: l.id("recordCourses"), updatedAt: l.number() }),
  l.object({
    school: l.string(),
    fileKey: l.optional(l.string()),
    uploadedAt: l.number(),
    key: l.string(),
    previous: l.union(l.number(), l.null()),
  }),
);
function on(e) {
  return "manualId" in e
    ? "manual:" + e.manualId
    : JSON.stringify([
        e.school,
        e.uploadedAt,
        e.key,
        ...(e.fileKey ? [e.fileKey] : []),
      ]);
}
l.object({
  key: l.string(),
  values: l.record(l.string(), l.string()),
  note: l.string(),
  at: l.number(),
});
l.object({
  collegeId: l.string(),
  term: l.string(),
  code: l.string(),
  title: l.string(),
  units: l.number(),
  unitSystem: l.union(l.literal("semester"), l.literal("quarter")),
  lab: l.union(
    l.literal("Unknown"),
    l.literal("In person"),
    l.literal("Online"),
    l.literal("No lab"),
  ),
  status: l.union(
    l.literal("In progress"),
    l.literal("Planned"),
    l.literal("Completed"),
  ),
  grade: l.string(),
});
const ts = [
    "A+",
    "A",
    "A-",
    "B+",
    "B",
    "B-",
    "C+",
    "C",
    "C-",
    "D+",
    "D",
    "D-",
    "F",
    "P",
    "NP",
    "CR",
    "NC",
    "S",
    "U",
    "W",
    "EW",
    "MW",
    "I",
    "IP",
    "AU",
    "RD",
  ],
  ss = ["Unknown", "In person", "Online", "No lab"],
  ns = {
    campus: "College or campus",
    code: "Course code",
    title: "Title",
    term: "Term",
    units: "Units",
    grade: "Grade",
    lab: "Lab format",
    unitSystem: "Unit system",
    date: "Date",
    score: "TEAS score (%)",
    level: "Credential",
    field: "Field",
    points: "Grade points",
    hours: "Hours",
    course: "Course",
    provider: "Provider",
    holder: "Name on document",
    issuer: "Issuing institution",
    kind: "Evidence type",
    page: "Page",
  },
  ln = ns,
  cn = {
    grade: ts,
    lab: ss,
    unitSystem: ["semester", "quarter"],
    level: ["AS", "BS", "MS", "certificate", "other"],
    field: ["healthcare", "other", "unknown"],
    kind: [
      "veteran",
      "hours",
      "foster",
      "certificate",
      "financial",
      "language",
      "disability",
      "dependent",
      "repeat",
      "school",
      "license",
    ],
  };
function dn(e, s = [], r = !1, n) {
  const a = [],
    i = (o, d, m) => {
      const v = Object.fromEntries(
          Object.entries(m).map(([f, y]) => [f, String(y ?? "")]),
        ),
        u = s.find((f) => f.key === o);
      a.push({
        key: o,
        label: d,
        original: v,
        values: { ...v, ...u?.values },
        change: u,
      });
    },
    c = e.record;
  return (
    r ||
      i("document", "Document details", { holder: e.holder, issuer: e.issuer }),
    c?.courses.forEach((o, d) =>
      i("course-" + d, "Course", {
        campus: c.kind === "ucla" && n ? n : o.campus,
        code: o.code,
        title: o.title,
        term: o.term,
        units: o.units,
        grade:
          o.grade ?? (o.inProgress || c.kind === "schedule" ? "IP" : void 0),
        lab: "Unknown",
        unitSystem:
          c.unitSystem ?? (c.kind === "ucla" ? "quarter" : "semester"),
        page: o.page,
      }),
    ),
    c?.exams?.forEach((o, d) =>
      i("exam-" + d, "ATI TEAS", {
        date: o.date,
        score: o.score,
        page: o.page,
      }),
    ),
    c?.awards?.forEach((o, d) =>
      i("award-" + d, "Posted award", {
        title: o.title,
        level: o.level,
        field: o.field,
        date: o.date,
        page: o.page,
      }),
    ),
    c?.total &&
      i("total", "Transcript totals", {
        units: c.total.units,
        points: c.total.points,
        unitSystem:
          c.unitSystem ?? (c.kind === "ucla" ? "quarter" : "semester"),
        page: c.total.page,
      }),
    c?.transfers?.forEach((o, d) =>
      i("transfer-" + d, "Transfer credit", { campus: o.campus, page: o.page }),
    ),
    e.history?.forEach((o, d) =>
      i("history-" + d, "Program history", {
        title: o.title,
        date: o.date,
        page: o.page,
      }),
    ),
    e.certificates?.forEach((o, d) =>
      i("cert-" + d, "Course certificate", { course: o.course, page: o.page }),
    ),
    e.completion &&
      i("completion", "Completion", {
        provider: e.completion.provider,
        title: e.completion.title,
        page: e.completion.page,
      }),
    e.clues.forEach((o, d) =>
      i("clue-" + d, "Supporting evidence", {
        kind: o.kind,
        ...(o.kind === "hours" ? { hours: o.hours } : {}),
        page: o.page,
      }),
    ),
    a
  );
}
function Be(e) {
  return be(e);
}
const Ke = { Winter: [1, 3], Spring: [1, 6], Summer: [5, 9], Fall: [8, 12] };
function rs(e, s = new Date()) {
  const [r, n] = e.split(" ");
  if (!Object.hasOwn(Ke, r) || !/^\d{4}$/.test(n ?? "")) return "unknown";
  const [a, i] = Ke[r],
    c = (s.getUTCFullYear() - Number(n)) * 12 + s.getUTCMonth() + 1;
  return c < a ? "future" : c > i ? "past" : "current";
}
function un(e = new Date()) {
  const s = e.getUTCMonth() + 1;
  return (
    (s <= 2 ? "Winter" : s <= 5 ? "Spring" : s <= 8 ? "Summer" : "Fall") +
    " " +
    e.getUTCFullYear()
  );
}
function ue({ target: e }) {
  return e.kind === "school"
    ? e.school
    : e.kind === "teas"
      ? "ATI TEAS report"
      : e.label;
}
function Le(e) {
  return (
    e.target.kind +
    ":" +
    ue(e) +
    (e.target.fileKey ? ":" + e.target.fileKey : "")
  );
}
function pn({ doc: e, item: s }) {
  return [e.name ?? ue(e), s.values.page && "Page " + s.values.page]
    .filter(Boolean)
    .join(" · ");
}
const ze = (e) => {
    switch (e?.toUpperCase().trim()) {
      case "IP":
      case "IN PROGRESS":
        return "In progress";
      case "W":
      case "EW":
      case "MW":
        return "Withdrawn";
      case "I":
      case "RD":
      case "":
      case void 0:
        return "Grade pending";
      case "F":
      case "NP":
      case "NC":
      case "U":
        return "No credit";
      case "AU":
        return "Audit";
      default:
        return "Completed";
    }
  },
  as = Object.entries(Tt);
function mn({ doc: e, item: s }) {
  return e.target.kind === "school" &&
    e.uploadedAt !== null &&
    s.key.startsWith("course-")
    ? {
        school: e.target.school,
        ...(e.target.fileKey ? { fileKey: e.target.fileKey } : {}),
        uploadedAt: e.uploadedAt,
        key: s.key,
        previous: s.change?.at ?? null,
      }
    : void 0;
}
function hn(e) {
  return { manualId: e.id, updatedAt: e.updatedAt };
}
function is(e, s, r) {
  const n = rs(s, r);
  return e === "In progress"
    ? n === "future"
      ? "Planned"
      : n === "current"
        ? "In progress"
        : "Grade pending"
    : e === "Grade pending" && n === "future"
      ? "Planned"
      : e;
}
function os(e, s, r = new Date()) {
  const n = [],
    a = new Map();
  function i(u, f, y, j, x) {
    const p = j[0],
      g = p ? void 0 : x[0],
      w = p ? j.map((M) => M.item.values) : x.map(o),
      k = [];
    for (const M of ["grade", "units", "unitSystem", "lab"])
      new Set(
        w
          .map((E) => {
            const S = E[M];
            return M === "grade" ? $(S) : S === "Unknown" ? void 0 : S;
          })
          .filter(Boolean),
      ).size > 1 && (k.push(M), (f = { ...f, [M]: "" }));
    const b = Pt(f.campus) || "Unknown college",
      C = as.find(([, M]) => M.toLowerCase() === b.toLowerCase())?.[0] ?? b,
      A = It(f.term) || "Unknown term",
      I =
        s && !k.length
          ? qt(s.program.paths[0], s.catalog, {
              code: f.code ?? "",
              title: f.title,
              campus: C,
              term: A,
              grade: f.grade === "IP" ? void 0 : f.grade || void 0,
              units: Number(f.units),
              page: Number(f.page ?? 1),
              inPersonLab:
                f.lab === "In person"
                  ? !0
                  : f.lab === "Online" || f.lab === "No lab"
                    ? !1
                    : void 0,
            })
          : [];
    n.push({
      id: u,
      values: f,
      status: k.length ? "Check sources" : is(y, A, r),
      sources: j,
      manualSources: x,
      conflicts: k,
      links: I,
      reading: p,
      plan: g,
      school: b,
      term: A,
    });
  }
  for (const u of e.documents)
    for (const f of u.items) {
      if (!f.key.startsWith("course-")) continue;
      const y = f.values,
        j = Be(y) ?? Le(u) + ":" + f.key,
        x = a.get(j) ?? [];
      (x.push({ doc: u, item: f }), a.set(j, x));
    }
  function c(u) {
    return (
      +(u.doc.target.kind === "school") * 16 +
      +!!$(u.item.original.grade) * 8 +
      +!!$(u.item.values.grade) * 4 +
      +!!u.item.change * 2 +
      +!!u.item.values.grade
    );
  }
  function o({ school: u, course: f }) {
    const {
      code: y,
      title: j,
      term: x,
      units: p,
      grade: g,
      lab: w,
      unitSystem: k,
    } = f;
    return {
      campus: u,
      code: y,
      title: j,
      term: x,
      units: String(p),
      grade: g,
      lab: w,
      unitSystem: k,
    };
  }
  const d = new Map();
  for (const u of e.plans) {
    const f = Be(o(u)) ?? u.id,
      y = d.get(f) ?? [];
    (y.push(u), d.set(f, y));
  }
  const m = [];
  for (const [u, f] of a) {
    f.sort(
      (p, g) =>
        c(g) - c(p) || (g.doc.uploadedAt ?? 0) - (p.doc.uploadedAt ?? 0),
    );
    const { doc: y, item: j } = f[0],
      x = d.get(u) ?? [];
    (d.delete(u),
      m.push(...x),
      i(Le(y) + ":" + j.key, j.values, ze(j.values.grade), f, x));
  }
  for (const u of d.values()) {
    u.sort(
      (x, p) =>
        +!!$(p.course.grade) - +!!$(x.course.grade) ||
        p.updatedAt - x.updatedAt,
    );
    const f = u[0],
      { grade: y, status: j } = f.course;
    (m.push(...u.slice(1)),
      i(f.id, o(f), j === "Completed" ? ze(y) : j, [], u));
  }
  const v = new Map();
  for (const u of n) {
    if (u.status === "Planned") continue;
    const f = At(u.values);
    if (!f || z(u.term) === null) continue;
    const y = v.get(f) ?? [];
    (y.push(u), v.set(f, y));
  }
  for (const u of v.values()) {
    if (u.length < 2) continue;
    u.sort((y, j) => z(y.term) - z(j.term));
    const f = u.map((y) => y.term + " · " + (y.values.grade || y.status));
    u.forEach((y, j) => {
      y.attempts = { index: j + 1, terms: f };
    });
  }
  return { rows: n, reconciled: m };
}
function fn(e, s = !1) {
  const r = new Map();
  for (const n of e) {
    let a = r.get(n.school);
    a || ((a = new Map()), r.set(n.school, a));
    const i = a.get(n.term) ?? [];
    (i.push(n), a.set(n.term, i));
  }
  return [...r]
    .sort(([n], [a]) => n.localeCompare(a))
    .map(([n, a]) => ({
      school: n,
      terms: [...a]
        .sort(([i], [c]) => (z(c) ?? 0) - (z(i) ?? 0) || c.localeCompare(i))
        .map(([i, c]) => ({
          term: i,
          classes: c.sort(
            (o, d) =>
              (s ? +!!d.links.length - +!!o.links.length : 0) ||
              +(d.status === "Check sources") -
                +(o.status === "Check sources") ||
              +(d.status === "Grade pending") -
                +(o.status === "Grade pending") ||
              (o.values.code ?? "").localeCompare(d.values.code ?? "", void 0, {
                numeric: !0,
              }),
          ),
        })),
    }));
}
const V = ["science", "relevant"];
function gn(e, s) {
  const r = new Set(),
    n = (i) => {
      const c = Oe(e, i).slice(0, -4);
      let o = c + ".pdf",
        d = 1;
      for (; r.has(o.toLowerCase());) {
        const m = " (" + ++d + ").pdf";
        let v = Array.from(c);
        for (; new TextEncoder().encode(v.join("") + m).length > 255;) v.pop();
        o = v.join("") + m;
      }
      return (r.add(o.toLowerCase()), o);
    },
    a = s.documents.flatMap((i) =>
      i.uploadedAt === null
        ? []
        : [
            {
              name: n(i.target),
              label: ue(i),
              ...(i.requirement ? { requirement: i.requirement } : {}),
              at: i.uploadedAt,
              type:
                i.target.kind === "school"
                  ? "Transcript"
                  : i.target.kind === "teas"
                    ? "Exam"
                    : "Supporting",
              available: !1,
              status:
                !i.readable || i.needsAttention
                  ? "Check file"
                  : i.items.some((c) => c.change)
                    ? "Corrected"
                    : "On file",
            },
          ],
    );
  for (const i of s.syllabi) {
    const c = [i.code, i.school, i.term].join(" · ");
    a.push({
      name: n({ kind: "supplemental", label: "Syllabus - " + c }),
      label: c,
      type: "Syllabus",
      at: i.uploadedAt,
      status: "On file",
      available: !1,
    });
  }
  return {
    files: a,
    archive: Oe(e, {
      kind: "supplemental",
      label: "Application documents",
    }).replace(/\.pdf$/, ".zip"),
  };
}
function vn(e, s, r, n, a, i, c) {
  const o = e.documents.filter((b) => b.uploadedAt !== null),
    d = s?.path,
    m = s?.catalog.guidance?.scoring,
    v = new Map((m?.gradeScale ?? bt).map((b) => [b.grade, b.points])),
    u = d ? Ge(d, "factor") : [],
    f = (b) =>
      u.find(
        (C) =>
          C.key === (b === "science" ? "points-science" : "points-overall"),
      )?.value,
    j = os(
      e,
      s && { program: { paths: [s.path] }, catalog: s.catalog },
      a,
    ).rows.map((b) => {
      const C = b.values.units?.trim() ? Number(b.values.units) : NaN,
        A = v.get(yt(b.values.grade ?? "")),
        I =
          (!b.reading || b.reading.doc.target.kind === "school") &&
          !b.conflicts.length &&
          ["Completed", "No credit"].includes(b.status) &&
          A !== void 0 &&
          Number.isFinite(C) &&
          C > 0 &&
          ["semester", "quarter"].includes(b.values.unitSystem ?? ""),
        R = (
          d
            ? Ge(d, "course").filter((S) =>
                b.links.some(
                  (q) =>
                    q.kind === "Prerequisite" &&
                    q.title === S.title &&
                    !q.caution,
                ),
              )
            : []
        ).map((S) => S.key),
        E = (S) => {
          const q = f(S);
          return q?.gpaScope === "allCollege"
            ? !0
            : q?.gpaCourseKeys?.length
              ? R.some((G) => q.gpaCourseKeys.includes(G))
              : S === "science" || q?.gpaScope === "lifeScience"
                ? R.some(
                    (G) =>
                      m?.scienceKeys.includes(G) ?? G.startsWith("science-"),
                  )
                : b.links.some((G) => !G.caution);
        };
      return {
        code: b.values.code || "—",
        title: b.values.title || "",
        school: b.school,
        term: b.term,
        status: b.status,
        grade: b.values.grade || "",
        units: Number.isFinite(C) ? C : null,
        quarter: b.values.unitSystem === "quarter",
        weight: I
          ? C *
            (b.values.unitSystem === "quarter" ? (m?.quarterRatio ?? 2 / 3) : 1)
          : 0,
        value: I ? A : null,
        links: b.links.map(
          (S) => S.title + (S.caution ? " · " + S.caution : ""),
        ),
        science: E("science"),
        relevant: E("relevant"),
        attempt: b.attempts?.index ?? null,
        manual: !b.reading,
        sources: b.sources.map((S) => ({
          index: o.indexOf(S.doc),
          label: ue(S.doc),
          page: S.item.values.page ?? "",
          corrected: !!S.item.change,
          original: S.item.change ? (S.item.original.grade ?? null) : null,
        })),
      };
    }),
    x = (b) =>
      j.flatMap((C, A) =>
        C.value !== null &&
        !C.manual &&
        C[b] &&
        !C.attempt &&
        !C.sources.some((I) => I.corrected)
          ? [A]
          : [],
      ),
    p = { science: x("science"), relevant: x("relevant") },
    g = r && Et(r, n),
    w = g && {
      documented: g.documented,
      projected: g.projected,
      maximum: g.maximum,
      rows: g.rows.map((b, C) => {
        const A = r.results[C];
        return {
          ...b,
          maximum: A.row.value.max,
          why: A.why,
          band: A.band ?? null,
          formula: A.formula ?? null,
          proof: A.row.value.proof,
          question: A.question ?? null,
          provisional: !!A.provisional,
          facts: (A.trace ?? []).map((I) => ({
            index: I.fileIndex === void 0 ? null : I.fileIndex,
            search: I.search ?? null,
            label: I.label,
            detail: I.detail,
            usage: I.usage,
            page: I.page ?? null,
            calculation: I.calculation ?? null,
          })),
        };
      }),
    },
    k = e.documents
      .flatMap((b) =>
        b.target.kind === "teas"
          ? b.items
              .filter((C) => C.key.startsWith("exam-"))
              .map((C) => ({
                score: Number(C.values.score),
                date: C.values.date ?? "",
              }))
          : [],
      )
      .filter((b) => Number.isFinite(b.score) && b.score >= 0 && b.score <= 100)
      .sort((b, C) => C.date.localeCompare(b.date));
  return {
    courses: j,
    baseline: p,
    points: w,
    rules: { science: f("science") ?? null, relevant: f("relevant") ?? null },
    uncertain:
      !f("relevant")?.gpaCourseKeys?.length &&
      f("relevant")?.gpaScope !== "allCollege",
    exam: r?.exam
      ? { score: r.exam.score, date: r.exam.date, matched: !0 }
      : k.length
        ? { ...k[0], matched: !1 }
        : null,
    exams: k,
    incomplete:
      !!r?.incomplete ||
      o.some(
        (b) =>
          b.target.kind === "school" && !b.items.some((C) => C.key === "total"),
      ),
    overall: r?.knownOverall?.value ?? null,
  };
}
function nt({ counted: e, pending: s }) {
  return (
    e +
    (e === 1 ? " course counted" : " courses counted") +
    (s ? " · " + s + " excluded" : "")
  );
}
function Ae(e) {
  return e.value !== null && e.weight > 0
    ? ""
    : e.status === "Check sources"
      ? "Check conflicting transcript entries"
      : ["Completed", "No credit"].includes(e.status)
        ? e.grade
          ? !e.units || e.units < 0
            ? "Check course units"
            : ["P", "NP", "S", "U", "CR", "NC"].includes(e.grade)
              ? "Non-GPA grade"
              : "Check grade scale or transcript source"
          : "Grade pending"
        : e.status;
}
function ls(e, s) {
  return V.flatMap((r) =>
    s[r].map((n) => {
      const a = e.courses[n];
      return [
        r === "science" ? "Science" : "Relevant",
        a.code,
        a.school,
        a.term,
        a.grade || a.status,
        a.units === null
          ? "Units pending"
          : String(a.units) + (a.quarter ? " qtr" : " sem"),
        ...(a.value === null
          ? ["Planned", "In progress", "Grade pending"].includes(a.status)
            ? ["Pending"]
            : ["Not counted", Ae(a)]
          : a.manual
            ? ["Self-reported"]
            : []),
      ].join(" · ");
    }),
  );
}
function rt(e, s) {
  return V.flatMap((r) => {
    const n = new Set(e[r]),
      a = new Set(s[r]);
    return [
      ...s[r]
        .filter((i) => !n.has(i))
        .map((i) => ({ scope: r, index: i, added: !0 })),
      ...e[r]
        .filter((i) => !a.has(i))
        .map((i) => ({ scope: r, index: i, added: !1 })),
    ];
  });
}
function xn(e, s, r) {
  const n = rt(s, r),
    a = (i) => {
      const c = { science: [], relevant: [] };
      for (const o of n) o.added === i && c[o.scope].push(o.index);
      return ls(e, c);
    };
  return {
    before: V.map((i) => ee(e, i, s[i]).value),
    added: a(!0),
    removed: a(!1),
  };
}
function ee(e, s, r) {
  const n = s === "overall" ? null : e.rules[s],
    a = n?.weighting === "equal";
  let i = 0,
    c = 0,
    o = 0;
  if (new Set(r).size !== r.length) throw Error("Duplicate course.");
  for (const u of r) {
    const f = e.courses[u];
    if (!Number.isInteger(u) || !f) throw Error("Unknown course.");
    if (f.value === null || f.weight <= 0) {
      c++;
      continue;
    }
    const y = a ? 1 : f.weight;
    ((i += y * f.value), (o += y));
  }
  const d = o ? i / o : null,
    m = d === null ? null : Gt(d, n?.precision),
    v = n?.calculation === "range" && d !== null ? Mt(n, String(d)) : null;
  return {
    total: i,
    weight: o,
    value: m,
    equal: a,
    band: v,
    pending: c,
    counted: r.length - c,
  };
}
function cs(e, s = e.selection) {
  const r = e.points?.rows ?? [];
  return (e.sections?.length ? e.sections : r).map(({ key: a, title: i }) => {
    const c = r.find((v) => v.key === a),
      o = new Set(),
      d = (v) => {
        v !== null && e.files[v] && o.add(v);
      };
    for (const v of c?.facts ?? [])
      (v.usage === "basis" || v.usage === "review") && d(v.index);
    const m =
      a === "points-science"
        ? "science"
        : a === "points-overall"
          ? "relevant"
          : void 0;
    if (m)
      for (const v of s[m]) {
        const u = e.courses[v];
        if (u && u.value !== null) for (const f of u.sources) d(f.index);
      }
    return (
      e.files.forEach((v, u) => {
        ((v.type === "Exam" && a === "points-teas") ||
          v.requirement === i ||
          v.label === i ||
          (v.requirement && c?.labels.includes(v.requirement))) &&
          d(u);
      }),
      { key: a, title: i, files: o }
    );
  });
}
const ds = [
  "All statuses",
  "In progress",
  "Completed",
  "Self-reported",
  "Multiple attempts",
  "Grade pending",
  "Planned",
  "No credit",
  "Withdrawn",
  "Check sources",
  "Audit",
];
function We(e, s) {
  return s === "All statuses"
    ? !0
    : s === "Self-reported"
      ? e.manual
      : s === "Multiple attempts"
        ? e.attempt !== null
        : e.status === s;
}
function us(e, s, r) {
  const n = ds.map((i) => ({
    value: i,
    label: i + " (" + e.filter(({ c }) => We(c, i)).length + ")",
  }));
  return {
    rows: e
      .filter(({ c: i }) => We(i, s))
      .sort((i, c) => {
        const o = z(i.c.term),
          d = z(c.c.term);
        return o === null || d === null
          ? o === d
            ? i.i - c.i
            : o === null
              ? 1
              : -1
          : r === "newest" &&
              (i.c.status === "Planned") != (c.c.status === "Planned")
            ? i.c.status === "Planned"
              ? 1
              : -1
            : (r === "newest" ? d - o : o - d) || i.i - c.i;
      }),
    statusOptions: n,
  };
}
const ps = Uint32Array.from({ length: 256 }, (e, s) => {
  for (let r = 0; r < 8; r++) s = s & 1 ? 3988292384 ^ (s >>> 1) : s >>> 1;
  return s >>> 0;
});
async function ms(e, s) {
  if (!e.length || e.length > 65535) throw Error("Check the document count.");
  const r = new Set(),
    n = [],
    a = [];
  let i = 0,
    c = 0;
  for (const [d, m] of e.entries()) {
    const v = m.name.normalize("NFKC").toLowerCase(),
      u = new TextEncoder().encode(m.name);
    if (
      r.has(v) ||
      u.length > 255 ||
      !v.endsWith(".pdf") ||
      /[\\/:\x00-\x1f]/.test(v)
    )
      throw Error("Check document names.");
    r.add(v);
    const f = new Uint8Array(await s(d));
    if (!f.length || i + c + f.length + 76 + u.length * 2 > 4294967295)
      throw Error("Check document sizes.");
    let y = 4294967295;
    for (const g of f) y = ps[(y ^ g) & 255] ^ (y >>> 8);
    const j = new Date(m.at),
      x = new DataView(new ArrayBuffer(30));
    (x.setUint32(0, 67324752, !0),
      x.setUint16(4, 20, !0),
      x.setUint16(6, 2048, !0),
      x.setUint16(
        10,
        (j.getUTCHours() << 11) |
          (j.getUTCMinutes() << 5) |
          (j.getUTCSeconds() >> 1),
        !0,
      ),
      x.setUint16(
        12,
        (Math.max(0, j.getUTCFullYear() - 1980) << 9) |
          ((j.getUTCMonth() + 1) << 5) |
          j.getUTCDate(),
        !0,
      ),
      x.setUint32(14, ~y, !0),
      x.setUint32(18, f.length, !0),
      x.setUint32(22, f.length, !0),
      x.setUint16(26, u.length, !0));
    const p = new DataView(new ArrayBuffer(46));
    (p.setUint32(0, 33639248, !0),
      p.setUint16(4, 20, !0),
      new Uint8Array(p.buffer).set(new Uint8Array(x.buffer, 4), 6),
      p.setUint32(42, i, !0),
      n.push(x.buffer, u, new Blob([f])),
      a.push(p.buffer, u),
      (i += 30 + u.length + f.length),
      (c += 46 + u.length));
  }
  const o = new DataView(new ArrayBuffer(22));
  return (
    o.setUint32(0, 101010256, !0),
    o.setUint16(8, e.length, !0),
    o.setUint16(10, e.length, !0),
    o.setUint32(12, c, !0),
    o.setUint32(16, i, !0),
    new Blob([...n, ...a, o.buffer], { type: "application/zip" })
  );
}
const hs = N.lazy(() => (() => import("./PdfReader.js"))()),
  _ = {
    science: "Science GPA",
    relevant: "Relevant coursework GPA",
    overall: "Overall GPA",
  },
  te = (e) => (e === null ? "—" : e.toFixed(2)),
  _e = (e) => String(Number(e.toFixed(4))),
  J = 8,
  fs = (e, s) => e.length === s.length && e.every((r) => s.includes(r)),
  Ve = (e) => ({ science: [...e.science], relevant: [...e.relevant] }),
  gs = [
    { value: "all", label: "All courses" },
    { value: "program", label: "Program courses" },
    { value: "overall", label: "Graded courses" },
    { value: "science", label: "Science GPA" },
    { value: "relevant", label: "Relevant GPA" },
  ],
  He = (e) => e + (e === 1 ? " course" : " courses");
function vs(e, s, r) {
  const n = ee(e, r, s[r]);
  return t.jsxs(
    "div",
    {
      children: [
        t.jsx("strong", { children: _[r] }),
        t.jsxs("p", { children: [te(n.value), " · ", nt(n)] }),
        t.jsx("small", {
          children: n.weight
            ? _e(n.total) +
              " ÷ " +
              _e(n.weight) +
              (n.equal ? " courses" : " semester units")
            : "No graded courses selected",
        }),
        n.value !== null &&
          t.jsx("small", {
            children:
              e.rules[r]?.precision === "truncate"
                ? "Truncated to two decimals"
                : e.rules[r]?.precision === "round"
                  ? "Rounded to two decimals"
                  : "Uses the unrounded GPA",
          }),
        n.band &&
          t.jsx("small", {
            children:
              n.band.points === null
                ? n.band.note
                : "Band preview · " + n.band.points + " pts · " + n.band.band,
          }),
      ],
    },
    r,
  );
}
function pe({ count: e, index: s, change: r, noun: n, size: a = J }) {
  const i = Math.ceil(e / a),
    c = s * a + 1,
    o = Math.min((s + 1) * a, e);
  return e
    ? t.jsxs("div", {
        className: "ar-line ar-pages",
        children: [
          t.jsxs("span", {
            "aria-live": "polite",
            children: [
              c === o ? c : c + "–" + o,
              " of ",
              e,
              " ",
              e === 1 ? n.slice(0, -1) : n,
            ],
          }),
          i > 1 &&
            t.jsxs("div", {
              className: "ar-flex",
              children: [
                t.jsx(B, {
                  size: "sm",
                  variant: "secondary",
                  disabled: !s,
                  onClick: () => r(s - 1),
                  children: "Previous",
                }),
                t.jsxs("span", { children: ["Page ", s + 1, " of ", i] }),
                t.jsx(B, {
                  size: "sm",
                  variant: "secondary",
                  disabled: s + 1 >= i,
                  onClick: () => r(s + 1),
                  children: "Next",
                }),
              ],
            }),
        ],
      })
    : null;
}
function xs({ data: e, selected: s, edits: r }) {
  const [n, a] = N.useState(0),
    i = new Set(r.map((d) => d.scope)).size > 1,
    c = 3,
    o = Math.min(n, Math.max(0, Math.ceil(r.length / c) - 1));
  return t.jsxs("div", {
    className: "ar-comparison",
    children: [
      V.map((d) => {
        const m = e.selection[d],
          v = s[d];
        if (fs(m, v)) return null;
        const u = ee(e, d, m),
          f = ee(e, d, v);
        return t.jsxs(
          "section",
          {
            children: [
              t.jsx("h3", { children: _[d] }),
              t.jsx("div", {
                className: "ar-before-after",
                children: [u, f].map((y, j) =>
                  t.jsxs(
                    "div",
                    {
                      children: [
                        t.jsx("small", { children: j ? "After" : "Before" }),
                        t.jsx("strong", { children: te(y.value) }),
                        t.jsxs("span", {
                          children: [
                            nt(y),
                            y.band?.points != null &&
                              " · " + y.band.points + " pts",
                          ],
                        }),
                      ],
                    },
                    j,
                  ),
                ),
              }),
            ],
          },
          d,
        );
      }),
      !r.length &&
        t.jsx("p", {
          children: "The selected courses and GPAs are unchanged.",
        }),
      r.length > c &&
        t.jsx(pe, {
          count: r.length,
          size: c,
          index: o,
          change: a,
          noun: "changes",
        }),
      r.slice(o * c, (o + 1) * c).map(({ index: d, scope: m, added: v }) => {
        const u = e.courses[d];
        return t.jsxs(
          "div",
          {
            className: "ar-difference",
            children: [
              t.jsx(Z, {
                tone: v ? "positive" : "negative",
                children: v ? "Added" : "Removed",
              }),
              t.jsxs("div", {
                children: [
                  i &&
                    t.jsx("small", { className: "ar-scope", children: _[m] }),
                  t.jsx("b", { children: u.code }),
                  u.title && " · " + u.title,
                  t.jsxs("small", {
                    children: [
                      u.school,
                      " · ",
                      u.term,
                      " ·",
                      " ",
                      u.units === null
                        ? "Units pending"
                        : u.units + (u.quarter ? " qtr" : " sem") + " units",
                      v && u.value === null && " · Not counted · " + Ae(u),
                    ],
                  }),
                ],
              }),
              t.jsx("b", { children: u.grade || u.status }),
            ],
          },
          m + d,
        );
      }),
    ],
  });
}
function js({ data: e, open: s }) {
  const r = e.points;
  return r
    ? t.jsxs("div", {
        className: "ar-points",
        children: [
          t.jsxs("div", {
            className: "ar-line",
            children: [
              t.jsxs("strong", {
                children: [r.documented, " of ", r.maximum, " from files"],
              }),
              t.jsxs("span", {
                children: [r.projected, " projected · Student estimate"],
              }),
            ],
          }),
          t.jsx("p", {
            className: "ar-note",
            children: r.rows.length
              ? "Expand a criterion for its calculation and evidence. A dash means points could not be determined."
              : "This earlier application includes signed totals only.",
          }),
          e.history[0]?.current &&
            t.jsxs("details", {
              children: [
                t.jsx("summary", { children: "Saved GPA calculations" }),
                t.jsx("div", {
                  className: "ar-line ar-explain",
                  children: V.map((n) => vs(e, e.selection, n)),
                }),
              ],
            }),
          r.rows.map((n) =>
            t.jsxs(
              "details",
              {
                children: [
                  t.jsxs("summary", {
                    children: [
                      t.jsx("span", { children: n.title }),
                      t.jsxs("b", {
                        children: [
                          n.scored ? n.documented : "—",
                          " / ",
                          n.maximum,
                        ],
                      }),
                    ],
                  }),
                  t.jsxs("div", {
                    className: "ar-explain",
                    children: [
                      t.jsx("p", { children: n.summary }),
                      n.band &&
                        t.jsxs("p", {
                          children: [
                            t.jsx("b", { children: "Band" }),
                            " · ",
                            n.band,
                          ],
                        }),
                      n.formula && t.jsx("p", { children: n.formula }),
                      n.why &&
                        n.why !== n.summary &&
                        t.jsx("p", { children: n.why }),
                      n.proof &&
                        t.jsxs("p", {
                          children: [
                            t.jsx("b", { children: "Evidence required" }),
                            " · ",
                            n.proof,
                          ],
                        }),
                      n.facts.map((a, i) =>
                        t.jsxs(
                          "div",
                          {
                            className: "ar-fact",
                            children: [
                              t.jsx(Z, {
                                tone:
                                  a.usage === "basis"
                                    ? "positive"
                                    : a.usage === "review"
                                      ? "warning"
                                      : "neutral",
                                children:
                                  a.usage === "basis"
                                    ? "Counted"
                                    : a.usage === "review"
                                      ? "Check"
                                      : "Excluded",
                              }),
                              t.jsxs("div", {
                                children: [
                                  a.label,
                                  a.page ? " · p. " + a.page : "",
                                  t.jsx("small", { children: a.detail }),
                                  a.calculation &&
                                    t.jsx("small", { children: a.calculation }),
                                  a.index !== null &&
                                    e.files[a.index]?.available &&
                                    t.jsxs(B, {
                                      size: "sm",
                                      variant: "ghost",
                                      onClick: () =>
                                        s(
                                          a.index,
                                          a.page ?? 1,
                                          a.search ?? void 0,
                                        ),
                                      children: [
                                        "View source",
                                        a.page ? " · p. " + a.page : "",
                                      ],
                                    }),
                                ],
                              }),
                            ],
                          },
                          i,
                        ),
                      ),
                      n.projected > n.documented &&
                        t.jsxs("p", {
                          children: [
                            "Projected ",
                            n.projected,
                            " pts · ",
                            n.labels.join(", "),
                          ],
                        }),
                      (n.question || n.provisional) &&
                        t.jsx("p", {
                          className: "ar-note",
                          children:
                            n.question || "Requires program confirmation.",
                        }),
                    ],
                  }),
                ],
              },
              n.key,
            ),
          ),
        ],
      })
    : t.jsx("p", {
        className: "ar-empty",
        children:
          "No point estimate is available. Check the program rubric and supporting files.",
      });
}
function bs(e, s) {
  const r = URL.createObjectURL(e),
    n = document.createElement("a");
  ((n.href = r),
    (n.download = s),
    n.click(),
    setTimeout(() => URL.revokeObjectURL(r), 3e4));
}
function we({ name: e, placeholder: s, value: r, values: n, change: a }) {
  const i = Array.from(new Set(n)).sort((c, o) =>
    e === "Term" ? (z(o) ?? -1) - (z(c) ?? -1) : c.localeCompare(o),
  );
  return t.jsx(ne, {
    ariaLabel: e,
    value: r,
    options: [
      { value: "", label: s },
      ...i.map((c) => ({ value: c, label: c })),
    ],
    onValueChange: a,
  });
}
function at({ access: e, files: s = !1 }) {
  const r =
    e === "notice"
      ? "An earlier permission limits access. The student can open Student record, select Review updated file access and confirm full access for this program."
      : e === "counselor"
        ? "Counselors can review coursework and evidence summaries. Contact details and original PDFs are limited to admissions staff."
        : e === "contact" && !s
          ? "The student’s contact permission is missing. They can review it in Personal information."
          : null;
  return r ? t.jsx("p", { className: "ar-access", children: r }) : null;
}
function ys({ data: e, selected: s, open: r }) {
  const [n, a] = N.useState(0),
    i = { query: "", type: "", support: "" },
    [c, o] = N.useState(i),
    d = e.files,
    m = cs(e, s),
    v = m.find((x) => x.key === c.support),
    u = c.query.trim().toLowerCase(),
    f = d
      .map((x, p) => ({
        file: x,
        i: p,
        support: [
          ...new Set(m.filter((g) => g.files.has(p)).map((g) => g.title)),
        ],
      }))
      .filter(
        ({ file: x, i: p, support: g }) =>
          (!c.type || x.type === c.type) &&
          (!v || v.files.has(p)) &&
          [x.label, x.type, Re(x.at), ...g].join(" ").toLowerCase().includes(u),
      ),
    y = Math.min(n, Math.max(0, Math.ceil(f.length / J) - 1));
  function j(x, p) {
    (o({ ...c, [x]: p }), a(0));
  }
  return d.length
    ? t.jsxs(t.Fragment, {
        children: [
          t.jsx(at, { access: e.access, files: !0 }),
          e.access !== "counselor" &&
            e.access !== "notice" &&
            d.some((x) => !x.available) &&
            t.jsx("p", {
              className: "ar-access",
              children:
                "Files marked “No preview” have no verified original available for this record.",
            }),
          t.jsxs("div", {
            className: "ar-filters ar-document-filters",
            children: [
              t.jsx(Qe, {
                shortcut: "",
                "aria-label": "Search documents",
                placeholder: "Document or requirement",
                value: c.query,
                onChange: (x) => j("query", x.target.value),
              }),
              t.jsx(we, {
                name: "Document type",
                placeholder: "All types",
                values: d.map((x) => x.type),
                value: c.type,
                change: (x) => j("type", x),
              }),
              t.jsx(ne, {
                ariaLabel: "Selection criteria section",
                value: v?.key ?? "",
                options: [
                  { label: "All requirements", value: "" },
                  ...m.map((x) => ({ value: x.key, label: x.title })),
                ],
                onValueChange: (x) => j("support", x),
              }),
            ],
          }),
          t.jsx(pe, {
            count: f.length,
            index: y,
            change: a,
            noun: "documents",
          }),
          f.length === 0
            ? t.jsx("p", {
                className: "ar-empty",
                children:
                  v && !v.files.size
                    ? "No documents are linked to " + v.title + "."
                    : "No documents match these filters.",
              })
            : t.jsx("div", {
                className: "ar-scroll",
                children: t.jsxs(Xe, {
                  "aria-label": "Application documents",
                  className: "ar-doc-table",
                  children: [
                    t.jsxs("colgroup", {
                      children: [
                        t.jsx("col", {}),
                        t.jsx("col", {}),
                        t.jsx("col", {}),
                        t.jsx("col", {}),
                        t.jsx("col", {}),
                      ],
                    }),
                    t.jsx("thead", {
                      children: t.jsxs("tr", {
                        children: [
                          t.jsx("th", { children: "Document" }),
                          t.jsx("th", { children: "Type" }),
                          t.jsx("th", { children: "Supports" }),
                          t.jsx("th", { children: "Uploaded" }),
                          t.jsx("th", { children: "Action" }),
                        ],
                      }),
                    }),
                    t.jsx("tbody", {
                      children: f
                        .slice(y * J, (y + 1) * J)
                        .map(({ file: x, i: p, support: g }) =>
                          t.jsxs(
                            "tr",
                            {
                              children: [
                                t.jsx("td", {
                                  children: t.jsx("b", {
                                    className: "ar-doc-copy",
                                    title: x.label,
                                    children: x.label,
                                  }),
                                }),
                                t.jsx("td", {
                                  "data-label": "Type",
                                  children: x.type,
                                }),
                                t.jsx("td", {
                                  "data-label": "Supports",
                                  className: "ar-evidence",
                                  children: t.jsx("div", {
                                    className: "ar-doc-copy",
                                    title: g.join(" · "),
                                    children: g.join(" · ") || "—",
                                  }),
                                }),
                                t.jsx("td", {
                                  "data-label": "Uploaded",
                                  children: Re(x.at),
                                }),
                                t.jsx("td", {
                                  "data-label": "Action",
                                  children: x.available
                                    ? t.jsx(B, {
                                        size: "sm",
                                        variant: "secondary",
                                        "aria-label": "Open " + x.label,
                                        onClick: () => r(p),
                                        children: "Open",
                                      })
                                    : t.jsx(Z, {
                                        children:
                                          e.access === "notice"
                                            ? "Limited access"
                                            : e.access === "counselor"
                                              ? "Restricted"
                                              : "No preview",
                                      }),
                                }),
                              ],
                            },
                            x.name,
                          ),
                        ),
                    }),
                  ],
                }),
              }),
        ],
      })
    : t.jsx("p", {
        className: "ar-empty",
        children: "No documents on file for this program.",
      });
}
function ws({ data: e }) {
  const { personal: s, access: r } = e;
  if (!s)
    return t.jsx("p", {
      className: "ar-empty",
      children: "Personal information is unavailable.",
    });
  const n = r === "notice" || r === "counselor" || r === "contact",
    a = [
      ["Legal name", s.name],
      ...(s.preferred ? [["Preferred name", s.preferred]] : []),
      ["Continua ID", s.continuaId],
      ...(s.collegeId ? [["College student ID", s.collegeId]] : []),
      ...(n
        ? []
        : [
            ["Email", s.email],
            ["Phone", s.phone && Ft(s.phone)],
            ["Mailing address", s.mailing],
          ]),
    ];
  return t.jsxs(t.Fragment, {
    children: [
      t.jsx(at, { access: r }),
      t.jsx("dl", {
        className: "ar-person",
        "data-fields": a.length,
        "data-private": "",
        children: a.map(([i, c]) =>
          t.jsxs(
            "div",
            {
              className: i === "Mailing address" ? "ar-address" : void 0,
              children: [
                t.jsx("dt", { children: i }),
                t.jsx("dd", { children: c || "Not provided" }),
              ],
            },
            i,
          ),
        ),
      }),
    ],
  });
}
function ks({ data: e }) {
  const [s, r] = N.useState(0),
    n = 3,
    a = e.history.length;
  if (!a)
    return t.jsx("p", {
      className: "ar-empty",
      children: "No GPA reviews saved yet.",
    });
  const i = Math.min(s, Math.ceil(a / n) - 1);
  return t.jsxs("div", {
    className: "ar-history",
    children: [
      a === 12 && t.jsx("small", { children: "Showing the latest 12 reviews" }),
      a > n &&
        t.jsx(pe, { count: a, size: n, index: i, change: r, noun: "reviews" }),
      e.history
        .slice(i * n, (i + 1) * n)
        .map((c) => t.jsx(Cs, { entry: c, person: e.personal }, c.revision)),
    ],
  });
}
function Cs({ entry: e, person: s }) {
  const [r, n] = N.useState(!1),
    a = e.before
      ? [
          ...(e.added ?? []).map((o) => ({ action: "Added", text: o })),
          ...(e.removed ?? []).map((o) => ({ action: "Removed", text: o })),
        ]
      : [],
    i = e.before
      ? a.length
        ? "Changed GPA selections"
        : "Confirmed GPA selections"
      : "Saved GPA selections",
    c = 3;
  return t.jsxs("article", {
    "data-private": "",
    children: [
      t.jsxs("div", {
        className: "ar-line",
        children: [
          t.jsx("b", { children: i }),
          t.jsxs("small", {
            children: [
              t.jsx("time", {
                dateTime: new Date(e.at).toISOString(),
                children: new Date(e.at).toLocaleString(),
              }),
              !e.current && " · Earlier record",
            ],
          }),
        ],
      }),
      t.jsxs("dl", {
        className: "ar-people",
        children: [
          t.jsxs("div", {
            children: [
              t.jsx("dt", { children: "Staff" }),
              t.jsxs("dd", {
                children: [
                  t.jsx("b", { children: e.reviewer }),
                  " · ",
                  e.role ? St[e.role] : "Role unavailable",
                ],
              }),
            ],
          }),
          s &&
            t.jsxs("div", {
              children: [
                t.jsx("dt", { children: "Student" }),
                t.jsxs("dd", {
                  children: [
                    t.jsx("b", { children: s.name }),
                    " · Continua ID ",
                    s.continuaId,
                  ],
                }),
              ],
            }),
        ],
      }),
      t.jsx("div", {
        className: "ar-values",
        children: V.map((o, d) =>
          t.jsxs(
            "span",
            {
              children: [
                _[o],
                " ",
                t.jsxs("b", {
                  children: [
                    e.before && te(e.before[d]) + " → ",
                    te(e.values[d]),
                  ],
                }),
              ],
            },
            o,
          ),
        ),
      }),
      !e.before &&
        t.jsx("small", {
          children:
            "Course changes couldn’t be verified for this earlier review.",
        }),
      e.reason && t.jsx("p", { children: e.reason }),
      a.slice(0, r ? void 0 : c).map(({ action: o, text: d }, m) =>
        t.jsxs(
          "div",
          {
            className: "ar-change",
            children: [
              t.jsx(Z, {
                tone: o === "Added" ? "positive" : "negative",
                children: o,
              }),
              t.jsx("span", { children: d }),
            ],
          },
          m,
        ),
      ),
      a.length > c &&
        t.jsx(B, {
          variant: "ghost",
          size: "sm",
          "aria-expanded": r,
          onClick: () => n(!r),
          children: r ? "Show less" : "Show more",
        }),
    ],
  });
}
function jn({ data: e, load: s, save: r, openSubmission: n }) {
  const a = N.useContext(Ct),
    [i, c] = N.useState("Personal information"),
    [o, d] = N.useState("newest"),
    [m, v] = N.useState(""),
    [u, f] = N.useState("all"),
    [y, j] = N.useState("All statuses"),
    [x, p] = N.useState(""),
    [g, w] = N.useState(""),
    [k, b] = N.useState(0),
    [C, A] = N.useState(null),
    [I, M] = N.useState(!1),
    [R, E] = N.useState(!1),
    [S, q] = N.useState(""),
    [G, H] = N.useState(""),
    [L, T] = N.useState(""),
    [D, F] = N.useState(),
    W = (h, P = 1, U) =>
      F({
        index: h,
        page: P,
        search: U,
        identity: e.files[h].key ?? e.files[h].name,
      }),
    Y = D && e.files[D.index],
    me = Y?.available && (Y.key ?? Y.name) === D?.identity;
  N.useEffect(() => {
    D && !me && F(void 0);
  }, [D, me]);
  const qe = N.useRef(0),
    he = N.useRef(!1),
    fe = JSON.stringify(e.files.map((h) => h.available));
  N.useEffect(
    () => (
      (he.current = !0),
      () => {
        he.current = !1;
      }
    ),
    [],
  );
  const Ee = N.useRef(fe);
  Ee.current = fe;
  const Q = e.files,
    X = Q.flatMap((h, P) => (h.available && !h.previewOnly ? [P] : []));
  async function dt() {
    if (L || !X.length) return;
    (q(""), H(""));
    const h = () => {
      if (!he.current || Ee.current !== fe) throw Error("Expired");
    };
    try {
      T("Preparing…");
      const P = await ms(
        X.map((U) => Q[U]),
        async (U) => (
          h(),
          T("Preparing " + (U + 1) + " of " + X.length),
          s(X[U])
        ),
      );
      (h(), bs(P, e.archive));
    } catch {
      q("Couldn’t finish the download. Check access and try again.");
    } finally {
      T("");
    }
  }
  const O = C ?? e.selection,
    ut = e.courses.flatMap((h, P) =>
      h.value !== null && !h.manual ? [P] : [],
    ),
    Ue = ee(e, "overall", ut),
    pt = e.courses
      .map((h, P) => ({ c: h, i: P }))
      .filter(
        ({ c: h, i: P }) =>
          (u === "all" ||
            (u === "program" &&
              (h.links.length > 0 ||
                O.science.includes(P) ||
                O.relevant.includes(P))) ||
            (u === "overall" && h.value !== null && !h.manual) ||
            (u === "science" && O.science.includes(P)) ||
            (u === "relevant" && O.relevant.includes(P))) &&
          (!g || g === (h.school || "Unknown college")) &&
          (!x || x === (h.term || "Unknown term")) &&
          [h.title, h.code, h.term, h.school, ...h.links]
            .join(" ")
            .toLowerCase()
            .includes(m.trim().toLowerCase()),
      ),
    { rows: re, statusOptions: mt } = us(pt, y, o),
    ge = Math.min(k, Math.max(0, Math.ceil(re.length / J) - 1)),
    ae = rt(e.selection, O),
    ht = ae.length > 0;
  function Te(h) {
    (c("Courses"), f(h), b(0), v(""), j("All statuses"), p(""), w(""));
  }
  function ft(h, P) {
    const U = O[h];
    A({
      ...O,
      [h]: U.includes(P)
        ? U.filter((se) => se !== P)
        : [...U, P].sort((se, ve) => se - ve),
    });
  }
  function Me() {
    (A(null), M(!1), q(""));
  }
  async function gt() {
    if (!R) {
      if (qe.current !== (e.history[0]?.revision ?? 0)) {
        q(
          "A colleague saved a newer review. Cancel your edits and reopen Review GPAs.",
        );
        return;
      }
      (E(!0), q(""));
      try {
        (await r(O),
          Me(),
          H("GPA review saved. Student estimates are unchanged."));
      } catch (h) {
        q(
          h instanceof Ut
            ? String(h.data)
            : "Couldn’t save the GPA review. Check the record and try again.",
        );
      } finally {
        E(!1);
      }
    }
  }
  const ie = (h, P, U, se, ve = !1) =>
      t.jsxs(
        "button",
        {
          type: "button",
          className: "ar-kpi",
          "aria-pressed": ve,
          onClick: se,
          children: [
            t.jsx("span", { children: h }),
            t.jsx("strong", { children: P }),
            t.jsx("small", { children: U }),
          ],
        },
        h,
      ),
    vt = t.jsxs(t.Fragment, {
      children: [
        t.jsxs("div", {
          className: "ar-filters ar-course-filters",
          "data-extended": e.canEdit,
          children: [
            t.jsx(Qe, {
              shortcut: "",
              "aria-label": "Search courses",
              placeholder: "Course, college or term",
              value: m,
              onChange: (h) => {
                (v(h.target.value), b(0));
              },
            }),
            t.jsx(we, {
              name: "College",
              placeholder: "All colleges",
              values: e.courses.map((h) => h.school || "Unknown college"),
              value: g,
              change: (h) => {
                (w(h), b(0));
              },
            }),
            t.jsx(we, {
              name: "Term",
              placeholder: "All terms",
              values: e.courses.map((h) => h.term || "Unknown term"),
              value: x,
              change: (h) => {
                (p(h), b(0));
              },
            }),
            t.jsx(ne, {
              ariaLabel: "Course group",
              value: u,
              options: gs,
              onValueChange: (h) => {
                (f(h), b(0));
              },
            }),
            t.jsx(ne, {
              ariaLabel: "Course status",
              value: y,
              options: mt,
              onValueChange: (h) => {
                (j(h), b(0));
              },
            }),
            t.jsx(ne, {
              ariaLabel: "Course order",
              value: o,
              options: [
                { label: "Newest first", value: "newest" },
                { label: "Oldest first", value: "oldest" },
              ],
              onValueChange: (h) => {
                (d(h), b(0));
              },
            }),
            C &&
              t.jsx(De, {
                trigger: t.jsx(B, {
                  size: "sm",
                  disabled: R,
                  trailing: t.jsx(oe, { name: "chevron-down", size: 16 }),
                  children: "Actions",
                }),
                items: [
                  {
                    label: "Save review",
                    disabled: !ht && !e.uncertain,
                    onSelect: () => M(!0),
                  },
                  { label: "Use defaults", onSelect: () => A(Ve(e.baseline)) },
                  "separator",
                  { label: "Cancel", onSelect: Me },
                ],
              }),
            e.canEdit &&
              !C &&
              t.jsx(B, {
                size: "sm",
                variant: "secondary",
                leading: t.jsx(oe, { name: "Pencil", size: 15 }),
                onClick: () => {
                  ((qe.current = e.history[0]?.revision ?? 0),
                    A(Ve(O)),
                    (u === "science" || u === "relevant") && (f("all"), b(0)),
                    H(""),
                    q(""));
                },
                children: "Review GPAs",
              }),
          ],
        }),
        e.history.length > 0 &&
          !e.history[0].current &&
          t.jsx("p", {
            className: "ar-note",
            children:
              "The record or rules changed. Earlier GPA selections are in History and no longer apply.",
          }),
        re.length
          ? t.jsx("div", {
              className: "ar-scroll",
              role: "region",
              "aria-label": "Course history",
              tabIndex: 0,
              children: t.jsxs(Xe, {
                "aria-label": "Applicant courses",
                children: [
                  t.jsx("thead", {
                    children: t.jsxs("tr", {
                      children: [
                        t.jsx("th", { children: "Course" }),
                        t.jsx("th", { children: "College / term" }),
                        t.jsx("th", { children: "Units" }),
                        t.jsx("th", { children: "Grade" }),
                        t.jsx("th", { children: "Status" }),
                        t.jsx("th", { children: "Science" }),
                        t.jsx("th", { children: "Relevant" }),
                      ],
                    }),
                  }),
                  t.jsx("tbody", {
                    children: re
                      .slice(ge * J, (ge + 1) * J)
                      .map(({ c: h, i: P }) =>
                        t.jsxs(
                          "tr",
                          {
                            children: [
                              t.jsxs("td", {
                                children: [
                                  t.jsx("b", { children: h.code }),
                                  t.jsx("small", { children: h.title }),
                                ],
                              }),
                              t.jsxs("td", {
                                "data-label": "College / term",
                                children: [
                                  h.school,
                                  t.jsx("small", { children: h.term }),
                                ],
                              }),
                              t.jsxs("td", {
                                "data-label": "Units",
                                children: [
                                  h.units ?? "—",
                                  h.quarter ? " qtr" : "",
                                ],
                              }),
                              t.jsx("td", {
                                "data-label": "Grade",
                                children: t.jsx("b", {
                                  children: h.grade || "—",
                                }),
                              }),
                              t.jsxs("td", {
                                "data-label": "Status",
                                children: [
                                  t.jsx(Z, {
                                    tone:
                                      h.status === "In progress"
                                        ? "accent"
                                        : h.status === "Check sources" ||
                                            h.attempt
                                          ? "warning"
                                          : "neutral",
                                    children: h.attempt
                                      ? "Attempt " + h.attempt
                                      : h.status,
                                  }),
                                  h.attempt &&
                                    t.jsx("small", { children: h.status }),
                                  h.manual &&
                                    t.jsx("small", {
                                      children: "Self-reported",
                                    }),
                                  h.sources.some((U) => U.corrected) &&
                                    t.jsx("small", {
                                      children: "Correction · Check original",
                                    }),
                                ],
                              }),
                              V.map((U) =>
                                t.jsx(
                                  "td",
                                  {
                                    "data-label": _[U],
                                    children: C
                                      ? t.jsxs(t.Fragment, {
                                          children: [
                                            t.jsx(wt, {
                                              checked: O[U].includes(P),
                                              label: t.jsx("span", {
                                                className: "sr-only",
                                                children:
                                                  _[U] +
                                                  " · " +
                                                  h.code +
                                                  " " +
                                                  h.term +
                                                  " " +
                                                  h.school,
                                              }),
                                              onCheckedChange: () => ft(U, P),
                                            }),
                                            h.value === null &&
                                              O[U].includes(P) &&
                                              t.jsxs("small", {
                                                children: [
                                                  "Not counted · ",
                                                  Ae(h),
                                                ],
                                              }),
                                          ],
                                        })
                                      : O[U].includes(P)
                                        ? t.jsx(Z, {
                                            tone:
                                              h.value === null
                                                ? "neutral"
                                                : "positive",
                                            children:
                                              h.value === null
                                                ? "Not counted"
                                                : "Counted",
                                          })
                                        : t.jsx("span", {
                                            className: "ar-dash",
                                            "aria-label": "Excluded",
                                            children: "—",
                                          }),
                                  },
                                  U,
                                ),
                              ),
                            ],
                          },
                          P,
                        ),
                      ),
                  }),
                ],
              }),
            })
          : t.jsx("p", {
              className: "ar-empty",
              children: e.courses.length
                ? "No courses match these filters."
                : "No coursework has been shared.",
            }),
        t.jsx(pe, { count: re.length, index: ge, change: b, noun: "courses" }),
      ],
    }),
    xt = {
      "Personal information": t.jsx(ws, { data: e }),
      Courses: vt,
      Documents: t.jsx(ys, { data: e, selected: O, open: W }),
      Points: t.jsx(js, { data: e, open: W }),
      History: t.jsx(ks, { data: e }),
    };
  return t.jsxs("section", {
    className: "ar-profile",
    "aria-label": "Academic review",
    children: [
      a &&
        (n || !!X.length) &&
        kt.createPortal(
          t.jsx(De, {
            trigger: t.jsx(B, {
              size: "sm",
              variant: "secondary",
              disabled: !!L,
              trailing: t.jsx(oe, { name: "chevron-down", size: 16 }),
              children: L || "Application actions",
            }),
            items: [
              ...(n ? [{ label: "View signed application", onSelect: n }] : []),
              ...(X.length
                ? [{ label: "Download documents (.zip)", onSelect: () => dt() }]
                : []),
            ],
          }),
          a,
        ),
      t.jsxs("div", {
        className: "sw-panel ar-metrics",
        children: [
          ie(
            _.overall,
            te(e.overall ?? Ue.value),
            e.incomplete
              ? "Partial record"
              : e.overall !== null
                ? "Transcript totals"
                : He(Ue.counted),
            () => Te("overall"),
            i === "Courses" && u === "overall",
          ),
          V.map((h) => {
            const P = ee(e, h, O[h]);
            return ie(
              _[h],
              te(P.value),
              He(P.counted),
              () => Te(h),
              i === "Courses" && u === h,
            );
          }),
          ie(
            "TEAS score",
            e.exam ? e.exam.score + "%" : "—",
            e.exam
              ? (e.exam.matched ? "" : "On file · ") + e.exam.date
              : "No report",
            () => c("Documents"),
          ),
          ie(
            "Points from files",
            e.points ? e.points.documented + " / " + e.points.maximum : "—",
            e.points ? e.points.projected + " projected" : "No estimate",
            () => c("Points"),
            i === "Points",
          ),
        ],
      }),
      S && !I && t.jsx("p", { role: "alert", children: S }),
      G && t.jsx("p", { role: "status", children: G }),
      t.jsx("div", {
        className: "sw-panel ar-tabs",
        children: t.jsx(_t, {
          ariaLabel: "Applicant record",
          value: i,
          onValueChange: c,
          items: Object.entries(xt).map(([h, P]) => ({
            value: h,
            label: h,
            content: P,
          })),
        }),
      }),
      D &&
        me &&
        t.jsx(je, {
          open: !0,
          placement: "right",
          className: "ar-reader",
          onOpenChange: (h) => {
            h || F(void 0);
          },
          title: Q[D.index].label,
          children: t.jsx("div", {
            className: "pt-reader",
            children: t.jsx(N.Suspense, {
              fallback: t.jsx("p", {
                role: "status",
                children: "Preparing preview…",
              }),
              children: t.jsx(
                hs,
                {
                  showIntegrity: !1,
                  load: () => s(D.index),
                  fact: {
                    label: Q[D.index].label,
                    detail: "",
                    usage: "review",
                    page: D.page,
                    search: D.search,
                  },
                },
                Q[D.index].key ?? Q[D.index].name,
              ),
            }),
          }),
        }),
      I &&
        t.jsxs(je, {
          title: "Review GPA changes",
          open: !0,
          onOpenChange: (h) => {
            !h && !R && M(!1);
          },
          className: "sw-modal ar-confirm",
          footer: t.jsxs(t.Fragment, {
            children: [
              t.jsx(B, {
                size: "sm",
                variant: "secondary",
                disabled: R,
                onClick: () => M(!1),
                children: "Back",
              }),
              t.jsx(B, {
                size: "sm",
                disabled: R,
                onClick: gt,
                children: R
                  ? "Saving…"
                  : ae.length > 3
                    ? "Confirm all " + ae.length + " changes"
                    : "Confirm review",
              }),
            ],
          }),
          children: [
            t.jsx(xs, { data: e, selected: O, edits: ae }),
            t.jsx("p", {
              className: "ar-note",
              children:
                "Only the staff review changes. The student’s transcript, estimate and admission status stay the same.",
            }),
            S && t.jsx("p", { role: "alert", children: S }),
          ],
        }),
    ],
  });
}
const Ss = N.forwardRef(function (s, r) {
    const { render: n, className: a, style: i, id: c, ...o } = s,
      d = st(),
      m = $e(d, "titleElementId"),
      v = Je(s, m);
    return Ze("h2", s, { ref: r, props: [{ id: v }, o] });
  }),
  Ns = N.forwardRef(function (s, r) {
    const { render: n, className: a, style: i, id: c, ...o } = s,
      d = st(),
      m = $e(d, "descriptionElementId"),
      v = Je(s, m);
    return Ze("p", s, { ref: r, props: [{ id: v }, o] });
  }),
  Pe = (e) => e <= new Date().toISOString().slice(0, 10);
function it(e) {
  return e.some(
    (s) =>
      s.target.kind === "school" &&
      (s.file?.checkedKind === "school" || s.file?.confirmedAt) &&
      s.file.reading?.record?.awards?.some(
        (r) =>
          Pe(r.date) &&
          r.level !== "certificate" &&
          (["AS", "BS", "MS"].includes(r.level) ||
            /^(?:associate|bachelor|master|doctor)\b|^(?:A\.?A\.?|B\.?A\.?|M\.?A\.?|Ph\.?D\.?)(?:\s|,|$)/i.test(
              r.title,
            )),
      ),
  );
}
function ot(e) {
  return e.some(
    (s) =>
      s.target.kind === "school" &&
      (s.file?.checkedKind === "school" || s.file?.confirmedAt) &&
      s.file.reading?.record?.awards?.some(
        (r) =>
          Pe(r.date) && r.field === "healthcare" && r.level === "certificate",
      ),
  );
}
function ce(e, s) {
  const r = e.find((a) => a.id === s.program);
  if (!r) return;
  const n = r.questions.flatMap((a) => a.options).find((a) => a.id === s.key);
  if (n?.id.startsWith("course-"))
    return { label: et(n.id, n.label), course: n.label };
  if (n?.proof) return { label: n.proof, kind: n.clue ?? n.id };
  if (s.key.startsWith("request:")) return { label: s.key.slice(8) };
  if (s.key.startsWith("proof:") && r.required.includes(s.key.slice(6)))
    return { label: s.key.slice(6) };
}
function As(e) {
  return (
    e?.notes.flatMap((s) =>
      s.status === "confirmed" && s.completion ? [s.completion] : [],
    ) ?? []
  );
}
function Ps(e, s, r) {
  const n = e.completion;
  if (!n?.provider || e.alternateName) return !1;
  const a = (c) =>
      c.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " "),
    i = a(n.provider);
  return r.some(
    (c) =>
      a(c.provider) === i &&
      c.course === s &&
      (n.title
        ? [s, ...(c.aliases ?? [])].some((o) => a(o) === a(n.title))
        : e.certificates?.some((o) => o.course === s && o.page === n.page)),
  );
}
function ke(e, s, r) {
  const n = s.file?.reading;
  if (!n || n.method === "unreadable" || n.record?.kind === "schedule")
    return "review";
  const a = s.requirement && ce(e, s.requirement),
    i = r ?? a?.label;
  if (!i) return "review";
  const c = e
    .flatMap((d) =>
      d.questions.flatMap((m) =>
        m.options.map((v) => ce([d], { program: d.id, key: v.id })),
      ),
    )
    .find((d) => d?.label === i);
  if (c?.course)
    return n.certificates?.some((d) => d.course === c.course)
      ? "matched"
      : "review";
  const o = i === le ? "school" : c?.kind;
  return o
    ? n.clues.some((d) => d.kind === o)
      ? "matched"
      : i === le
        ? "wrong"
        : "review"
    : "review";
}
function Ce(e, s, r) {
  s = s.filter((a) => !a.target.fileKey);
  const n = s.find(
    (a) => a.target.kind === "supplemental" && a.target.label === r,
  );
  return n?.file && ke(e, n, r) === "matched"
    ? n
    : (s.find(
        (a) =>
          a.target.kind === "supplemental" &&
          a.file &&
          a.requirement &&
          ce(e, a.requirement)?.label === r &&
          (r !== le || ke(e, a, r) === "matched"),
      ) ?? n);
}
function Is(e, s, r, n, a) {
  const i = Ne(e, a),
    {
      labels: c,
      assigned: o,
      teas: d,
    } = tt(i, e.responses ?? [], r, ot(s), it(s)),
    m = [],
    v = (j, x) => m.push({ target: j, message: x }),
    u = s.filter((j) => !j.target.fileKey && j.target.kind === "school"),
    { ready: f } = Se(s),
    y = u.filter(f).length;
  (y &&
    (!n ||
      (n === "partial" && y === u.length && !ye(s).gaps.length) ||
      (n === "complete" && ye(s).gaps.length > 0)) &&
    v("coverage", "Confirm which colleges you’ve included."),
    u.length || v("transcripts", "Add a college and its transcript."));
  for (const j of u)
    j.target.kind === "school" &&
      (j.collegeId
        ? !f(j) &&
          !(n === "partial" && y) &&
          v(
            "school:" + j.target.school,
            "Upload a transcript for " + j.target.school + ".",
          )
        : v(
            "transcripts",
            "Select a directory match for " + j.target.school + ".",
          ));
  d &&
    !s.some(
      (j) => j.target.kind === "teas" && j.file?.checkedKind === "teas",
    ) &&
    v("teas", "Upload your ATI TEAS score report.");
  for (const j of [...c, ...o]) {
    const x = Ce(i, s, j);
    x?.file
      ? j === le &&
        ke(i, x, j) !== "matched" &&
        v("proof:" + j, "Upload a high school transcript, diploma or GED.")
      : v("proof:" + j, "Upload " + j + ".");
  }
  for (const j of i) {
    const x = e.responses?.find((p) => p.program === j.id);
    for (const p of j.questions.flatMap((g) => g.options)) {
      if (!x?.choices.includes(p.id) || !p.id.startsWith("course-")) continue;
      const g = x.sources?.find((w) => w.choice === p.id);
      (!g ||
        (g.via === "college" &&
          (!g.collegeId || !u.some((w) => w.collegeId === g.collegeId)))) &&
        v(
          j.id + ":" + p.id,
          "Select a transcript or certificate as the source of " +
            p.label +
            ".",
        );
    }
  }
  return m;
}
function Ie(e) {
  return !$(e.grade);
}
function qs(e, s, r, n, a) {
  const i = n.id.startsWith("course-"),
    c = a?.via === "external" ? et(n.id, n.label) : n.proof,
    o =
      a?.via === "college" && a.collegeId
        ? s.find(
            (m) =>
              m.collegeId === a.collegeId &&
              m.target.kind === "school" &&
              !m.target.fileKey,
          )
        : void 0,
    d = o && !o.file ? Se(s).coveredBy(o) : void 0;
  return s.filter((m) =>
    m.file
      ? m.target.kind === "supplemental"
        ? (m.requirement && m.requirement.program !== r) ||
          (i && a?.via !== "external")
          ? !1
          : m.target.label === c ||
            (!!c && m.requirement && ce(e, m.requirement)?.label === c) ||
            (m.requirement?.program === r && m.requirement.key === n.id)
        : m.target.kind !== "school"
          ? !1
          : i
            ? a?.via === "college" &&
              !!a.collegeId &&
              (m.collegeId === a.collegeId || m === d)
            : n.id === "degree" || n.id === "certificate"
      : !1,
  );
}
function Es(e, s, r, n, a = "healthcare", i, c = As(r), o) {
  const d = Ne(e, o);
  return d.flatMap((m) => {
    const v = e.responses?.find((g) => g.program === m.id),
      u = o?.find((g) => g.id === m.id),
      f = u?.criteria,
      y = u?.calculation ?? r?.calculation ?? (m.id === Vt ? Ht : Yt),
      j = f?.find((g) => g.sourceKey === "points-courses")?.policy,
      x = j?.kind === "courses" ? j.minimumGrade : void 0,
      p = f?.find((g) => g.sourceKey === "points-degree");
    return m.questions.flatMap((g) =>
      g.options
        .filter((w) => v?.choices.includes(w.id))
        .map((w) => {
          const k = v?.sources?.find((E) => E.choice === w.id),
            b = w.id.startsWith("course-"),
            C = qs(d, s, m.id, w, k),
            A = { program: m.id, key: w.id, title: w.label, detail: void 0 };
          let I,
            M = w.id === "location",
            R;
          for (const E of C) {
            const S = E.file,
              q = S.reading;
            if (
              !q ||
              q.method === "unreadable" ||
              (!q.record && E.target.kind === "school")
            ) {
              M = !0;
              continue;
            }
            E.target.kind === "supplemental" && (M = !0);
            let G, H;
            if (b)
              if (k?.via === "external") {
                if (!Ps(q, w.label, c)) continue;
                ((G = q.completion?.page),
                  (H = q.completion?.provider + " · " + w.label));
              } else
                for (const [L, T] of (q.record?.courses ?? []).entries()) {
                  if (k?.via === "college" && k.collegeId !== E.collegeId) {
                    const F = s.find((Y) => Y.collegeId === k.collegeId);
                    if (F?.target.kind !== "school") continue;
                    const W = Dt(F.target.school);
                    if (W && W !== T.campus) continue;
                  }
                  if (
                    (i
                      ? i.find(
                          (F) =>
                            F.collegeId === E.collegeId &&
                            F.fileKey === E.target.fileKey &&
                            F.index === L,
                        )
                      : r
                    )?.title === w.label
                  ) {
                    if (Ie(T)) {
                      R = { page: T.page, file: S };
                      continue;
                    }
                    if (!Ot(T.grade, x) || T.units <= 0) {
                      M = !0;
                      continue;
                    }
                    G = T.page;
                    break;
                  }
                }
            else if (E.target.kind === "school") {
              const L = w.id === "certificate";
              q.record?.checkAwardPage && (M = !0);
              for (const T of q.record?.awards ?? []) {
                if ((T.level === "certificate") !== L) continue;
                const D = p
                    ? p.bands.some((Y) => Y.label === Fe(y, T.level))
                    : !!Fe(y, T.level),
                  F = Pe(T.date);
                if (D && F && (a === "anyField" || T.field === "healthcare")) {
                  ((G = T.page), (H = T.title));
                  break;
                }
                const W =
                  !F || !D || T.field === "unknown"
                    ? "award_review"
                    : "award_other";
                (!I || W === "award_review") &&
                  (I = { status: W, detail: T.title, page: T.page, file: S });
              }
            } else
              w.id !== "location" &&
                w.id !== "degree" &&
                (G = q.clues.find((L) => L.kind === (w.clue ?? w.id))?.page);
            if (G)
              return {
                ...A,
                status: "found",
                detail: H,
                document: S.name,
                uploadedAt: S.uploadedAt,
                page: G,
                confirmed: !!S.confirmedAt,
              };
          }
          return I &&
            !(
              (w.id === "certificate" || w.id === "degree") &&
              C.some(
                (E) =>
                  E.target.kind === "supplemental" &&
                  E.file?.checkedKind === "supplemental" &&
                  E.file.reading &&
                  E.file.reading.method !== "unreadable",
              )
            )
            ? {
                ...A,
                status: I.status,
                detail: I.detail,
                document: I.file.name,
                uploadedAt: I.file.uploadedAt,
                page: I.page,
                confirmed: !!I.file.confirmedAt,
              }
            : R
              ? {
                  ...A,
                  status: "pending_grade",
                  document: R.file.name,
                  uploadedAt: R.file.uploadedAt,
                  page: R.page,
                  confirmed: !!R.file.confirmedAt,
                }
              : {
                  ...A,
                  status: M ? "review" : C.length ? "not_found" : "missing",
                  document: void 0,
                  page: void 0,
                  uploadedAt: void 0,
                  confirmed: !1,
                };
        }),
    );
  });
}
function bn(e, s, r, n) {
  return n.flatMap(({ id: a, providers: i, courseIndex: c, awardScope: o }) =>
    e.pathways.includes(a)
      ? Es({ ...e, pathways: [a] }, s, void 0, void 0, o, c, i, r)
      : [],
  );
}
function Us(e, s = []) {
  return e.flatMap((r) => {
    const n = r.requirement;
    return r.target.kind !== "supplemental" ||
      !n ||
      (n.key !== "degree" && n.key !== "location")
      ? []
      : s.some((a) => a.program === n.program && a.choices.includes(n.key))
        ? [r.target.label]
        : [];
  });
}
function lt(e) {
  const s =
    e.kind === "school"
      ? "school:" + e.school
      : e.kind === "teas"
        ? "teas"
        : "proof:" + e.label;
  return e.fileKey ? s + ":" + e.fileKey : s;
}
function Ts(e) {
  const s = e.flatMap((n) =>
      n.target.kind === "school" &&
      n.file?.checkedKind === "school" &&
      n.file.reading?.record &&
      n.file.reading.record.kind !== "schedule"
        ? [{ target: lt(n.target), courses: n.file.reading.record.courses }]
        : [],
    ),
    r = new Set(
      s.flatMap(({ courses: n }) =>
        n
          .filter((a) => $(a.grade))
          .map(be)
          .filter(Boolean),
      ),
    );
  return new Map(
    s.map(({ target: n, courses: a }) => [
      n,
      a.filter((i) => {
        if (!Ie(i)) return !1;
        const c = be(i);
        return c && r.has(c) ? !1 : (c && r.add(c), !0);
      }),
    ]),
  );
}
function yn(e) {
  const { draft: s, requests: r, programRules: n, checks: a, coverage: i } = e,
    c = Ne(s, n),
    o = e.documents.filter(
      (p) => !p.requirement || s.pathways.includes(p.requirement.program),
    ),
    d = [],
    m = (p, g, w, k) => {
      d.some((b) => b.target === p && b.action === w) ||
        d.push({
          target: p,
          title: g,
          action: w,
          ...(k?.length ? { details: k } : {}),
        });
    },
    v = Bt(c, n);
  for (const p of Kt(s.sciencePicks, v, o)) {
    const g = v.find((k) => k.program === p.program && k.key === p.key);
    Lt(o, p.source) ||
      m(g.target, g.title, "Identify the course on your transcript.", [
        g.college,
      ]);
  }
  for (const p of c) {
    const g = zt(
      p,
      s.responses?.find((w) => w.program === p.id),
      o,
    );
    g?.message &&
      (!g.stated ||
        g.totals.length ||
        o.some(
          (w) =>
            w.target.kind === "supplemental" &&
            w.target.label === g.option.proof &&
            w.file,
        )) &&
      m(p.id + ":" + g.option.id, g.option.label, g.message);
  }
  const u = Ts(o),
    f = tt(c, s.responses ?? [], r, ot(o), it(o)),
    y = new Set([...f.assigned, ...f.labels, ...Us(o, s.responses)]);
  for (const p of [...y]) {
    const g = Ce(c, o, p);
    g?.target.kind === "supplemental" && y.add(g.target.label);
  }
  const { ready: j } = Se(o);
  for (const p of o) {
    const { target: g, file: w } = p,
      k = lt(g),
      b =
        g.kind === "school"
          ? g.school
          : g.kind === "teas"
            ? "ATI TEAS"
            : g.label;
    if (
      !(g.kind === "supplemental" && !y.has(g.label)) &&
      !(g.kind === "teas" && !f.teas)
    ) {
      if (g.kind === "school" && !g.fileKey && !p.collegeId) {
        m(k, b, "Match this college to the directory.");
        continue;
      }
      if (!w) {
        g.kind === "school" && !j(p) && m(k, b, "Upload your transcript.");
        continue;
      }
      if (
        w.checkedKind !== g.kind ||
        !w.reading ||
        w.reading.method === "unreadable"
      ) {
        m(k, b, "Replace this file with a readable copy.");
        continue;
      }
      if (
        (w.nameMatch === "different" &&
          m(k, b, "Match the name in your profile or replace the document."),
        g.kind === "school")
      ) {
        const C = u.get(k);
        (C?.length &&
          m(
            k,
            b,
            "Upload an updated transcript when the final grades post.",
            C.map((A) =>
              [A.code, A.title, A.campus, A.term].filter(Boolean).join(" · "),
            ),
          ),
          p.awardExpected &&
            !w.reading.record?.awards?.length &&
            m(
              k,
              b,
              "Upload a transcript showing your award or clear “Award expected” if it doesn’t apply.",
            ));
      }
      g.kind === "teas" &&
        !w.reading.record?.exams?.length &&
        m(k, b, "Replace the report with one showing your dated TEAS scores.");
    }
  }
  for (const p of ye(o).gaps)
    Rt(o, p.name) ||
      m(
        "transfer:" + p.name,
        p.name,
        "Check this transfer credit and add the original transcript if you attended.",
        [p.source + " · p. " + p.page],
      );
  for (const { target: p, message: g } of Is(s, o, r, i, n)) {
    if (
      p.startsWith("school:") ||
      (p === "transcripts" && o.some((k) => k.target.kind === "school")) ||
      p === "coverage"
    )
      continue;
    const w = a.find((k) => k.program + ":" + k.key === p);
    if (w)
      m(p, w.title, "Select a college transcript or an external certificate.");
    else if (p.startsWith("proof:")) {
      if (d.some((C) => C.target === p)) continue;
      const k = p.slice(6),
        b = Ce(c, o, k);
      m(
        p,
        k,
        b?.file
          ? "Replace this document with one that meets the requirement."
          : "Upload the required document.",
      );
    } else m(p, p === "teas" ? "ATI TEAS" : "College transcripts", g);
  }
  const x = o.filter((p) => p.target.kind === "school" && !p.target.fileKey);
  i !== "complete" &&
    x.length &&
    x.every(j) &&
    !d.some((p) => p.target.startsWith("transfer:")) &&
    m(
      "coverage",
      "College transcripts",
      "Confirm that transcripts cover every college attended.",
    );
  for (const p of a)
    (p.key === "location" &&
      !Wt(s) &&
      !o.some(
        (g) =>
          g.requirement?.program === p.program &&
          g.requirement.key === p.key &&
          g.target.kind === "supplemental" &&
          !g.target.fileKey &&
          g.file,
      ) &&
      m(
        p.program + ":" + p.key,
        p.title,
        "Add a residential address in Personal or upload proof of residence.",
      ),
      (p.status === "not_found" ||
        p.status === "award_other" ||
        (p.status === "missing" && p.key === "degree")) &&
        m(
          p.program + ":" + p.key,
          p.title,
          "Check the evidence for this selection or deselect it if it doesn’t apply.",
        ));
  return d;
}
const K = l.number(),
  xe = l.optional(K),
  Ms = l.object({
    kind: l.union(
      l.literal("college"),
      l.literal("lbcc"),
      l.literal("district"),
      l.literal("ucla"),
      l.literal("schedule"),
      l.literal("teas"),
    ),
    courses: l.array(
      l.object({
        campus: l.string(),
        code: l.string(),
        title: l.optional(l.string()),
        term: l.string(),
        units: l.number(),
        grade: l.optional(l.string()),
        inProgress: l.optional(l.boolean()),
        page: K,
      }),
    ),
    campuses: l.optional(l.array(l.string())),
    total: l.optional(
      l.object({ points: l.number(), units: l.number(), page: K }),
    ),
    unitSystem: l.optional(
      l.union(l.literal("quarter"), l.literal("semester")),
    ),
    transfers: l.optional(l.array(l.object({ campus: l.string(), page: K }))),
    noAwardPage: xe,
    checkAwardPage: xe,
    repeatPage: xe,
    awards: l.optional(
      l.array(
        l.object({
          title: l.string(),
          date: l.string(),
          page: K,
          level: l.union(
            l.literal("MS"),
            l.literal("AS"),
            l.literal("BS"),
            l.literal("certificate"),
            l.literal("other"),
          ),
          field: l.union(
            l.literal("healthcare"),
            l.literal("unknown"),
            l.literal("other"),
          ),
        }),
      ),
    ),
    exams: l.optional(
      l.array(l.object({ date: l.string(), score: l.number(), page: K })),
    ),
  });
l.object({
  consent: l.optional(
    l.object({
      version: l.union(l.literal("reducto-v1"), l.literal("account-v2")),
      at: l.number(),
    }),
  ),
  method: l.union(
    l.literal("reducto"),
    l.literal("text"),
    l.literal("ocr"),
    l.literal("unreadable"),
  ),
  pages: l.number(),
  issuer: l.optional(l.string()),
  regions: l.optional(
    l.array(
      l.object({
        page: K,
        term: l.string(),
        top: l.number(),
        left: l.number(),
        width: l.number(),
        height: l.number(),
      }),
    ),
  ),
  holder: l.optional(l.string()),
  alternateName: l.optional(l.boolean()),
  history: l.optional(
    l.array(
      l.object({ title: l.string(), page: K, date: l.optional(l.string()) }),
    ),
  ),
  completion: l.optional(
    l.object({
      page: K,
      provider: l.optional(l.string()),
      title: l.optional(l.string()),
    }),
  ),
  certificates: l.optional(l.array(l.object({ course: l.string(), page: K }))),
  record: l.optional(Ms),
  clues: l.array(
    l.object({
      kind: l.union(
        l.literal("veteran"),
        l.literal("hours"),
        l.literal("foster"),
        l.literal("certificate"),
        l.literal("financial"),
        l.literal("language"),
        l.literal("disability"),
        l.literal("dependent"),
        l.literal("repeat"),
        l.literal("school"),
        l.literal("license"),
      ),
      page: K,
      hours: l.optional(l.number()),
    }),
  ),
});
const Rs = {
  veteran: "Honorable discharge",
  dependent: "Benefits form",
  hours: "Volunteer hours",
  foster: "Foster verification",
  language: "Language letter",
  financial: "Financial aid form",
  disability: "Supporting letter",
  repeat: "Prior application",
  school: "High school record",
  certificate: "Credential",
  license: "LVN license",
};
function Ds(e) {
  const s = new Map();
  for (const r of e)
    for (const n of r) {
      const a = n.date + "-" + n.score;
      s.has(a) || s.set(a, n);
    }
  return [...s.values()]
    .sort((r, n) => r.date.localeCompare(n.date))
    .map((r, n) => ({ ...r, attempt: n + 1 }));
}
function wn(e, s) {
  return s.flatMap((r) => {
    const n = e.find((a) => a.date === r.date && a.score === r.score);
    return n ? [{ ...r, page: n.page }] : [];
  });
}
function Ye(e) {
  const s = ["winter", "spring", "summer", "fall"];
  return (
    Number(e.match(/\d{4}/)?.[0] ?? 0) * 10 +
    s.findIndex((r) => e.toLowerCase().includes(r))
  );
}
function Gs(e) {
  const s = new Map(),
    r = [];
  for (const n of [...e].sort((a, i) => Ye(i.term) - Ye(a.term))) {
    if (Ie(n)) {
      r.push(n);
      continue;
    }
    const a = s.get(n.term) ?? [];
    (a.push(n), s.set(n.term, a));
  }
  return { pending: r, terms: [...s] };
}
function de({ label: e, text: s, change: r, brief: n }) {
  const [a, i] = N.useState(!1);
  return (
    N.useEffect(() => {
      if (!a) return;
      function c(o) {
        o.key !== "Escape" || o.isComposing || (o.stopPropagation(), i(!1));
      }
      return (
        window.addEventListener("keydown", c, !0),
        () => window.removeEventListener("keydown", c, !0)
      );
    }, [a]),
    t.jsxs(Jt, {
      open: a,
      onOpenChange: i,
      children: [
        t.jsx(Zt, {
          openOnHover: !0,
          delay: 160,
          closeDelay: 120,
          render: t.jsx($t, {
            type: "button",
            icon: r ? "Edit" : "InfoCircle",
            size: "sm",
            className: r ? "source-info sr-marker" : "source-info",
            label: e,
          }),
        }),
        t.jsx(Qt, {
          children: t.jsx(Xt, {
            side: "top",
            sideOffset: 6,
            collisionPadding: 12,
            className: "z-[70]",
            children: t.jsxs(es, {
              initialFocus: !1,
              style: {
                maxHeight: "min(70vh, var(--available-height))",
                overflowY: "auto",
              },
              className:
                "source-popup rounded-fu-sm border border-fu-line bg-fu-surface shadow-fu-overlay",
              children: [
                t.jsx(Ss, { className: n ? "sr-only" : void 0, children: e }),
                t.jsx(Ns, { render: t.jsx("div", {}), children: s }),
              ],
            }),
          }),
        }),
      ],
    })
  );
}
function Os(e) {
  switch (e.nameMatch) {
    case "legal":
      return "Legal name matched";
    case "preferred":
      return "Preferred name matched";
    case "other":
      return "Other name matched";
    case "different":
      return e.reading?.alternateName
        ? "Alternate name reported · Needs review"
        : "Name differs from profile · Needs review";
    default:
      return "Document holder could not be checked";
  }
}
function Fs(e) {
  const s = e.record;
  return [
    ...(s?.exams ?? []).map((r) => ({
      label: "TEAS",
      value: r.score + "%",
      source: r.date + " · Page " + r.page,
    })),
    ...(s?.total && s.total.units > 0
      ? [
          {
            label: "Transcript GPA",
            value: (s.total.points / s.total.units).toFixed(2),
            source: "Page " + s.total.page,
          },
        ]
      : []),
    ...(e.certificates ?? []).map((r) => ({
      label: "Course certificate",
      value: r.course,
      source: "Page " + r.page,
    })),
    ...e.clues
      .filter((r) => r.hours !== void 0 || r.kind !== "hours")
      .map((r) => ({
        label: Rs[r.kind],
        value: r.hours === void 0 ? "Identified" : String(r.hours),
        source: "Page " + r.page,
      })),
    ...(e.completion?.provider
      ? [
          {
            label: "Provider",
            value: e.completion.provider,
            source:
              "Page " +
              e.completion.page +
              " · Eligibility depends on program requirements",
          },
        ]
      : []),
  ];
}
function Bs({ reading: e, school: s }) {
  return t.jsx("ul", {
    className: "posted-awards",
    children: e.record?.awards?.map((r, n) =>
      t.jsxs(
        "li",
        {
          children: [
            t.jsx("span", { children: r.title }),
            t.jsx(de, {
              label: "Award details",
              text: [
                s,
                r.level === "certificate" ? "Certificate" : "Degree",
                r.field === "healthcare" ? "Healthcare" : "",
                r.date,
                "Page " + r.page,
              ]
                .filter(Boolean)
                .join(" · "),
            }),
          ],
        },
        n,
      ),
    ),
  });
}
function ct({
  courses: e,
  pending: s = !1,
  schedule: r = !1,
  district: n = !1,
}) {
  return t.jsxs("table", {
    className: "course-lines",
    "aria-label": s
      ? "Courses without final grades"
      : "Courses for " + e[0].term,
    children: [
      t.jsx("thead", {
        children: t.jsxs("tr", {
          children: [
            t.jsx("th", { scope: "col", children: "Course" }),
            t.jsx("th", { scope: "col", children: "Units" }),
            t.jsx("th", { scope: "col", children: "Grade" }),
            t.jsx("th", {
              scope: "col",
              children: t.jsx("span", {
                className: "sr-only",
                children: "Source",
              }),
            }),
          ],
        }),
      }),
      t.jsx("tbody", {
        children: e.map((a, i) =>
          t.jsxs(
            "tr",
            {
              children: [
                t.jsxs("th", {
                  scope: "row",
                  children: [
                    t.jsx("span", { children: a.title || a.code }),
                    t.jsx("small", {
                      children: [a.title && a.code, n && a.campus, s && a.term]
                        .filter(Boolean)
                        .join(" · "),
                    }),
                  ],
                }),
                t.jsx("td", { children: a.units }),
                t.jsx("td", {
                  children: s
                    ? t.jsx(Z, {
                        tone: "warning",
                        children:
                          r || a.grade === "IP"
                            ? "In progress"
                            : a.grade === "I"
                              ? "Incomplete"
                              : "No grade",
                      })
                    : t.jsx("strong", { children: a.grade }),
                }),
                t.jsx("td", {
                  children: t.jsx(de, {
                    label: a.code + " source",
                    text: a.campus + " · " + a.term + " · Page " + a.page,
                  }),
                }),
              ],
            },
            i,
          ),
        ),
      }),
    ],
  });
}
function kn({ attempts: e, file: s, title: r }) {
  const n = s.reading;
  if (!s.checkedKind || !n)
    return t.jsx("small", {
      children: "Replace this earlier upload to check its contents.",
    });
  const a = s.checkedKind === "school",
    i = n.record,
    c = i?.courses ?? [],
    { pending: o, terms: d } = Gs(c),
    m = i?.awards ?? [],
    v = Fs(n).filter((y) => y.label !== "TEAS"),
    u = e ?? Ds([i?.exams ?? []]),
    f = i?.kind === "district";
  return t.jsx(je, {
    icon: a ? "BookBulk" : "FileBulk",
    className: "onboarding-card transcript-view",
    trigger: t.jsx(B, {
      variant: "ghost",
      size: "sm",
      type: "button",
      className: "document-details-trigger",
      "aria-label": "Details for " + r,
      children: "Details",
    }),
    title: a ? "Transcript details" : "Document details",
    description: r,
    children: t.jsxs("div", {
      className: "record-view",
      children: [
        t.jsxs("div", {
          className: "record-meta",
          children: [
            n.holder &&
              t.jsxs("span", {
                "data-review": s.nameMatch === "different",
                children: [
                  t.jsx("span", {
                    children:
                      s.nameMatch === "legal"
                        ? "Legal name"
                        : "Name on document",
                  }),
                  t.jsx("strong", { children: n.holder }),
                  s.nameMatch === "different" &&
                    t.jsx("small", { children: Os(s) }),
                ],
              }),
            c.length > 0 &&
              (n.holder || v.length > 0) &&
              t.jsxs("span", {
                className: "record-quantity",
                children: [
                  c.length,
                  " ",
                  c.length === 1 ? "course" : "courses",
                ],
              }),
            v.map(({ label: y, value: j, source: x }, p) =>
              t.jsxs(
                "span",
                {
                  className: "document-metric",
                  children: [
                    t.jsx("span", { children: y }),
                    t.jsxs("strong", {
                      children: [
                        j,
                        t.jsx(de, { label: y + " details", text: x }),
                      ],
                    }),
                  ],
                },
                p,
              ),
            ),
          ],
        }),
        !v.length &&
          !n.holder &&
          !u.length &&
          !a &&
          t.jsx("p", {
            className: "package-muted",
            children: "Open the document to check its contents.",
          }),
        !!u.length &&
          t.jsxs("section", {
            className: "attempt-list",
            children: [
              t.jsx("h3", { children: "TEAS attempts" }),
              t.jsx("p", {
                children: "Numbered by test date across your uploaded reports.",
              }),
              u.map((y) =>
                t.jsxs(
                  "div",
                  {
                    children: [
                      t.jsxs("span", { children: ["Attempt ", y.attempt] }),
                      t.jsx("span", { children: Nt(y.date) }),
                      t.jsxs("strong", { children: [y.score, "%"] }),
                    ],
                  },
                  y.attempt,
                ),
              ),
            ],
          }),
        !!o.length &&
          t.jsxs("section", {
            className: "course-alert",
            children: [
              t.jsxs("div", {
                className: "review-heading",
                children: [
                  t.jsx(oe, { name: "ClockBulk", size: 18 }),
                  t.jsxs("h3", {
                    children: [
                      o.length,
                      " ",
                      o.length === 1 ? "course needs" : "courses need",
                      " a final grade",
                    ],
                  }),
                ],
              }),
              t.jsx("p", {
                children:
                  "Upload an updated transcript once grades are posted.",
              }),
              t.jsx(ct, {
                courses: o,
                pending: !0,
                schedule: i?.kind === "schedule",
                district: f,
              }),
            ],
          }),
        a &&
          !c.length &&
          t.jsx("p", {
            className: "record-warning",
            children:
              "No course rows could be read. Check that the course table is visible in your PDF.",
          }),
        a &&
          i?.checkAwardPage &&
          t.jsxs("p", {
            className: "record-warning",
            children: [
              "An award on page ",
              i.checkAwardPage,
              " needs school review.",
            ],
          }),
        a &&
          t.jsxs("div", {
            className: "record-groups",
            children: [
              m.length
                ? t.jsxs("details", {
                    children: [
                      t.jsxs("summary", {
                        children: [
                          "Degrees and certificates ",
                          t.jsx("span", { children: m.length }),
                        ],
                      }),
                      t.jsx(Bs, { reading: n }),
                    ],
                  })
                : t.jsx("p", {
                    children: "No posted degrees or certificates identified.",
                  }),
              !!n.history?.length &&
                t.jsxs("details", {
                  children: [
                    t.jsxs("summary", {
                      children: [
                        "Program history ",
                        t.jsx("span", { children: n.history.length }),
                      ],
                    }),
                    t.jsx("p", {
                      children:
                        "Programs of study don’t establish that a degree was awarded.",
                    }),
                    t.jsx("ul", {
                      className: "posted-awards",
                      children: n.history.map((y, j) =>
                        t.jsxs(
                          "li",
                          {
                            children: [
                              y.title,
                              t.jsx(de, {
                                label: "Program details",
                                text: [y.date, "Page " + y.page]
                                  .filter(Boolean)
                                  .join(" · "),
                              }),
                            ],
                          },
                          j,
                        ),
                      ),
                    }),
                  ],
                }),
              n.history === void 0 &&
                t.jsx("p", {
                  children:
                    "Replace this earlier PDF to check program history.",
                }),
            ],
          }),
        !!d.length && t.jsx(Ks, { terms: d, district: f }),
        !v.length &&
          !u.length &&
          !a &&
          !c.length &&
          t.jsx("p", { children: "Saved for school review." }),
      ],
    }),
  });
}
function Ks({ terms: e, district: s }) {
  const [r, n] = N.useState(() => new Set([e[0][0]])),
    a = e.every(([i]) => r.has(i));
  return t.jsxs("section", {
    className: "term-list",
    children: [
      t.jsxs("div", {
        className: "term-heading",
        children: [
          t.jsx("h3", { children: "Grades by term" }),
          t.jsx(B, {
            size: "sm",
            variant: "ghost",
            type: "button",
            onClick: () => n(new Set(a ? [] : e.map(([i]) => i))),
            children: a ? "Collapse all" : "Expand all",
          }),
        ],
      }),
      e.map(([i, c]) =>
        t.jsxs(
          "details",
          {
            open: r.has(i),
            children: [
              t.jsxs("summary", {
                onClick: (o) => {
                  (o.preventDefault(),
                    n((d) => {
                      const m = new Set(d);
                      return (m.has(i) ? m.delete(i) : m.add(i), m);
                    }));
                },
                children: [
                  i,
                  t.jsxs("span", {
                    children: [
                      c.length,
                      " ",
                      c.length === 1 ? "course" : "courses",
                    ],
                  }),
                ],
              }),
              t.jsx(ct, { courses: c, district: s }),
            ],
          },
          i,
        ),
      ),
    ],
  });
}
export {
  jn as A,
  hn as B,
  mn as C,
  un as D,
  rs as E,
  ss as F,
  ts as G,
  cn as H,
  qs as I,
  kn as R,
  de as S,
  it as a,
  ke as b,
  Ts as c,
  yn as d,
  lt as e,
  bn as f,
  dn as g,
  ot as h,
  vn as i,
  gn as j,
  V as k,
  ee as l,
  Is as m,
  ls as n,
  xn as o,
  Ce as p,
  ue as q,
  wn as r,
  Us as s,
  Ds as t,
  Le as u,
  pn as v,
  ln as w,
  os as x,
  fn as y,
  on as z,
};
