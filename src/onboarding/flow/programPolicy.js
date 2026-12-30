import { a as e } from "./errors.js";
const p = "ANATOMY 1, PHYSIOLOGY 1, BIOLOGY 2",
  h = e.object({
    kind: e.literal("gpa"),
    scope: e.union(
      e.literal("all"),
      e.literal("relevant"),
      e.literal("science"),
    ),
    included: e.string(),
    excluded: e.string(),
    repeats: e.union(
      e.literal("all"),
      e.literal("latest"),
      e.literal("highest"),
      e.literal("review"),
    ),
    weighting: e.union(e.literal("units"), e.literal("equal")),
    precision: e.union(
      e.literal("exact"),
      e.literal("truncate"),
      e.literal("round"),
    ),
  }),
  k = e.union(
    h,
    e.object({
      kind: e.literal("degree"),
      fields: e.string(),
      posted: e.boolean(),
      accreditation: e.string(),
    }),
    e.object({ kind: e.literal("courses"), minimumGrade: e.string() }),
    e.object({
      kind: e.literal("language"),
      languages: e.string(),
      issuers: e.string(),
      letterhead: e.boolean(),
      contact: e.boolean(),
    }),
    e.object({
      kind: e.literal("zip"),
      codes: e.string(),
      source: e.string(),
      asOf: e.string(),
      approved: e.boolean(),
    }),
    e.object({
      kind: e.literal("exam"),
      attempt: e.union(
        e.literal("firstPassing"),
        e.literal("highest"),
        e.literal("latest"),
      ),
      minimum: e.number(),
    }),
    e.object({ kind: e.literal("document") }),
  );
e.object({
  sourceKey: e.optional(e.string()),
  title: e.string(),
  evidence: e.string(),
  due: e.union(e.literal("application"), e.literal("afterOffer")),
  conditional: e.boolean(),
  kind: e.union(
    e.literal("course"),
    e.literal("gpa"),
    e.literal("exam"),
    e.literal("document"),
    e.literal("attendance"),
  ),
  courses: e.optional(e.string()),
  grade: e.optional(e.string()),
  years: e.optional(e.number()),
  inPersonLab: e.optional(e.boolean()),
  sameCalendarYear: e.optional(e.boolean()),
  inPersonSession: e.optional(e.boolean()),
  minimum: e.optional(e.number()),
});
function x(n) {
  return (
    n.kind === "attendance" &&
    (n.sameCalendarYear ??
      /valid (?:only )?for (?:that|the same) calendar year/i.test(n.evidence))
  );
}
function O(n) {
  return (
    n.kind === "attendance" &&
    (n.inPersonSession ??
      (n.title === "In-person information session" ||
        n.evidence === "Attend an in-person session before applying."))
  );
}
function S(n, i = !1) {
  switch (n) {
    case "gpa":
      return {
        kind: n,
        scope: i ? "science" : "relevant",
        included: i ? p : "",
        excluded: "",
        weighting: "units",
        repeats: "review",
        precision: "exact",
      };
    case "language":
      return {
        kind: n,
        languages:
          "American Sign Language, Spanish, Tagalog, Arabic, Chinese, Farsi, Russian, Indian subcontinent languages, African languages, Southeast Asian languages",
        issuers: "Teacher, Employer",
        letterhead: !0,
        contact: !0,
      };
    case "degree":
      return {
        kind: n,
        fields: "Healthcare",
        accreditation: "Regionally accredited U.S. institution for degrees",
        posted: !0,
      };
    case "courses":
      return { kind: n, minimumGrade: "Completed" };
    case "exam":
      return { kind: n, attempt: "firstPassing", minimum: 62 };
    case "zip":
      return { kind: n, codes: "", source: "", asOf: "", approved: !1 };
    default:
      return { kind: "document" };
  }
}
const w = {
  "points-science": "gpa",
  "points-overall": "gpa",
  "points-courses": "courses",
  "points-degree": "degree",
  "points-language": "language",
  "points-location": "zip",
  "points-teas": "exam",
};
function C(n) {
  const i = n
    .filter((t) => t.key?.startsWith("science-"))
    .flatMap((t) => t.value.options?.map((a) => a.code) ?? [])
    .join(", ");
  return n.flatMap(({ title: t, key: a, value: r }) => {
    const o = {
      ...(a ? { sourceKey: a } : {}),
      title: t,
      due: r.due === "afterOffer" ? "afterOffer" : "application",
      conditional: r.applicability === "conditional",
    };
    if (r.kind === "course")
      return [
        {
          ...o,
          kind: "course",
          courses: r.options?.map((f) => f.code).join(", ") ?? "",
          grade: r.grade ?? "C",
          inPersonLab: r.lab === "inPerson",
          years: r.years ?? 0,
          evidence:
            (a?.startsWith("science-")
              ? "Transcript. "
              : "Transcript or approved proficiency. Listed codes are examples. ") +
            (r.transfer ?? ""),
        },
      ];
    if (r.kind !== "condition" || r.applicability === "recommended") return [];
    const u = r.guidance || t;
    return r.category === "gpa" || r.category === "exam"
      ? [
          {
            ...o,
            evidence: u,
            kind: r.category,
            minimum: r.minimum ?? 0,
            ...(r.category === "gpa"
              ? { courses: r.gpaScope === "lifeScience" ? i : "" }
              : {}),
          },
        ]
      : [
          {
            ...o,
            evidence: u,
            kind: r.category === "attendance" ? "attendance" : "document",
          },
        ];
  });
}
const m = (n) => n.trim().replace(/\s+/g, " ").toUpperCase(),
  s = (n) => [
    ...new Set(
      n
        .split(/[,;\n]/)
        .map(m)
        .filter(Boolean),
    ),
  ],
  g = (n) => [...new Set(n.split(/[,\s;]+/).filter(Boolean))];
function d(n) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(n) &&
    Number.isFinite(Date.parse(n)) &&
    new Date(n).toISOString().slice(0, 10) === n
  );
}
const c = (n, i) => Number.isFinite(n) && n >= 0 && n <= i;
function P(n) {
  if (n.length > 60) return "Keep at most 60 requirements.";
  const i = new Set();
  for (const t of n) {
    const a = m(t.title);
    if (!a || a.length > 110 || i.has(a))
      return "Give each requirement a unique name.";
    if ((i.add(a), !t.evidence.trim() || t.evidence.length > 900))
      return t.title + " needs evidence instructions of up to 900 characters.";
    if ((t.courses?.length ?? 0) > 2e3) return "Shorten the course list.";
    if (
      t.kind === "course" &&
      (!s(t.courses ?? "").length ||
        !t.grade?.trim() ||
        t.grade.length > 30 ||
        !Number.isInteger(t.years) ||
        !c(t.years, 100))
    )
      return t.title + " needs courses, a grade and a whole number of years.";
    if (
      (t.kind === "gpa" || t.kind === "exam") &&
      !c(t.minimum, t.kind === "gpa" ? 4 : 100)
    )
      return "Check the minimum for " + t.title + ".";
  }
  return "";
}
function b(n) {
  if (!n) return "";
  if (
    Object.entries(n).some(
      ([i, t]) =>
        typeof t == "string" && t.length > (i === "codes" ? 3e4 : 3e3),
    )
  )
    return "Shorten the evidence list.";
  switch (n.kind) {
    case "gpa": {
      const i = s(n.included);
      if (n.scope === "science" && !i.length)
        return "Name the science courses.";
      if (n.scope !== "all" && i.some((t) => s(n.excluded).includes(t)))
        return "A course cannot be both included and excluded.";
      break;
    }
    case "degree":
      if (!s(n.fields).length) return "Enter a qualifying field.";
      break;
    case "courses":
      if (!n.minimumGrade.trim()) return "Enter a completion requirement.";
      break;
    case "exam":
      if (!c(n.minimum, 100)) return "Enter an exam minimum from 0 to 100.";
      break;
    case "language":
      if (!s(n.issuers).length || !s(n.languages).length)
        return "List qualifying languages and at least one letter writer.";
      break;
    case "zip": {
      const i = g(n.codes);
      if (i.some((t) => !/^\d{5}$/.test(t)))
        return "Enter five-digit ZIP codes, separated by spaces, commas or new lines.";
      if (
        (n.asOf && !d(n.asOf)) ||
        (n.approved && (!i.length || !n.source.trim() || !d(n.asOf)))
      )
        return "Approval requires a ZIP list, source and version date.";
    }
  }
  return "";
}
function A(n, i) {
  return !n.approved || b(n) || !/^\d{5}(-\d{4})?$/.test(i.trim())
    ? null
    : g(n.codes).includes(i.trim().slice(0, 5));
}
function j(n, i) {
  return !i || i === "exact"
    ? n
    : (i === "truncate" ? Math.trunc : Math.round)((n + Number.EPSILON) * 100) /
        100;
}
const l = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-"];
function y(n) {
  const i = n?.trim().toUpperCase();
  return !i || i === "COMPLETED" ? "C" : l.includes(i) ? i : null;
}
function q(n, i) {
  const t = y(i),
    a = l.indexOf(n ?? "");
  return !!t && a >= 0 && a <= l.indexOf(t);
}
export {
  g as a,
  O as b,
  x as c,
  S as d,
  P as e,
  y as f,
  C as g,
  k as h,
  w as i,
  q as m,
  b as p,
  j as r,
  p as s,
  s as t,
  d as v,
  A as z,
};
