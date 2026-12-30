import { j as u } from "./BrandMark.js";
import { w as r, S as g } from "./DocumentReading.js";
function i({ item: e, fields: a, includeNote: s = !1 }) {
  if (!e?.change) return null;
  const n = Object.keys(e.change.values).filter((t) => !a || a.includes(t)),
    l = !a || s ? e.change.note : "";
  if (!n.length && !l) return null;
  const c =
      n.length === 1
        ? r[n[0]] + " changed"
        : n.length
          ? "Student changes"
          : "Student note",
    o = n.map(
      (t) =>
        (n.length > 1 ? r[t] + " · " : "") +
        (e.original[t] || "Blank") +
        " → " +
        (e.values[t] || "Blank"),
    );
  return (
    l && o.push(l),
    u.jsx(g, {
      change: !0,
      label: c + " · " + (e.values.code || e.label),
      text: [
        ...o,
        "Student edit · " + new Date(e.change.at).toLocaleDateString(),
      ].join(`
`),
    })
  );
}
export { i as C };
