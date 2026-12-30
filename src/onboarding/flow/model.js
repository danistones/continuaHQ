import { n as l, ay as h } from "./grading.js";
import { r as p } from "./programPolicy.js";
function u(e, n) {
  return e.entries.filter((o) => o.value.kind === n);
}
function m(e, n) {
  if (!n.trim()) return { note: "", points: null };
  const o = Number(n);
  if (
    !/^\d+(\.\d+)?$/.test(n) ||
    !Number.isFinite(o) ||
    o < 0 ||
    (e.upperLimit !== void 0 && o > e.upperLimit)
  )
    return { note: "Check the value.", points: null };
  const i = e.gpaScope ? p(o, e.precision) : o,
    r = e.bands.filter(
      (t) =>
        (t.low === void 0 || (t.excludeLow ? i > t.low : i >= t.low)) &&
        (t.high === void 0 || (t.excludeHigh ? i < t.high : i <= t.high)),
    );
  return r.length !== 1
    ? {
        note: r.length
          ? "Overlapping bands. Ask the program."
          : "No published band. Check with the program.",
        points: null,
      }
    : { note: "", points: r[0].points, band: r[0].label };
}
function g(e, n) {
  const o = [...new Set(n)].map((i) => e.bands[i]?.points ?? 0);
  return Math.min(
    e.max,
    e.calculation === "add" ? o.reduce((i, r) => i + r, 0) : Math.max(0, ...o),
  );
}
function f(e, n, o, i = h()) {
  const r = (s) => s.replace(/\s+/g, "").toUpperCase(),
    t = e.options.find((s) => r(s.code) === r(n.code) && !!r(n.code)),
    a = [];
  if (
    (o && a.push("The school needs to clarify part of this rule."),
    n.code.trim()
      ? n.origin === "external" || !t
        ? a.push(e.transfer)
        : t.relation === "recommended" || t.relation === "example"
          ? a.push(
              "Listed as " +
                (t.relation === "example" ? "an example" : "a recommendation") +
                ". Check the GE area for your catalog year.",
            )
          : a.push(
              "The course code matches a listing. This is a planning check only.",
            )
      : a.push("Enter the course code from your transcript."),
    e.grade === "Pass" &&
      !n.grade &&
      a.push("Verify that the grade is passing."),
    e.grade && e.grade !== "Pass")
  ) {
    const s = l(n.grade);
    s
      ? !Object.hasOwn(i, s) || !Object.hasOwn(i, e.grade)
        ? a.push("Ask how this grade is evaluated.")
        : i[s] < i[e.grade] &&
          a.push("Below the listed minimum of " + e.grade + ".")
      : a.push("Check your final grade against the minimum.");
  }
  return (
    e.lab === "inPerson" &&
      n.lab !== "yes" &&
      a.push(
        n.lab === "no"
          ? "Online labs do not meet this rule."
          : "Verify that the lab was in person.",
      ),
    e.years !== void 0 && n.age === "older"
      ? a.push(
          "Outside the listed recency window. Ask about options before retaking.",
        )
      : e.years !== void 0 &&
        n.age !== "within" &&
        a.push("Check completion against the application deadline."),
    a
  );
}
function y(e) {
  return e.title === "Overall GPA" && e.value.gpaScope === "programRelevant"
    ? "Relevant coursework GPA"
    : e.title;
}
export { f as c, y as f, u as o, m as s, g as t };
