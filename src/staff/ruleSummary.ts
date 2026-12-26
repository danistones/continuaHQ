import type { Criterion } from "../../convex/poolModel.ts";
import { tokens, zips } from "../../convex/programPolicy.ts";

export function reviewNote(r: Criterion) {
  const p = r.policy;
  if (p?.kind === "zip" && !p.approved) return "ZIP list awaiting approval";
  if (p?.kind === "gpa" && p.scope !== "all" && !tokens(p.included).length)
    return "Course list awaiting approval";
  if (r.mode !== "range") return "";
  const overlap = r.bands.some((b, i) =>
    r.bands.slice(i + 1).some((a) => {
      if (a.low == null || b.low == null) return false;
      const lower = Math.max(a.low, b.low);
      const upper = Math.min(a.high ?? Infinity, b.high ?? Infinity);
      return (
        lower < upper ||
        (lower === upper &&
          !(a.excludeLow && a.low === lower) &&
          !(b.excludeLow && b.low === lower))
      );
    }),
  );
  return overlap ? "Overlapping score ranges" : "";
}

export function ruleSummary(r: Criterion) {
  const p = r.policy;
  switch (p?.kind) {
    case "gpa":
      return [
        p.scope === "all"
          ? "All college grades"
          : p.included || "Course list pending",
        p.excluded ? "Exclude " + p.excluded : "",
        p.weighting === "units" ? "Unit weighted" : "Equal weights",
        "Repeats · " + p.repeats,
        "Precision · " + p.precision,
      ]
        .filter(Boolean)
        .join(" · ");
    case "zip":
      return p.approved
        ? zips(p.codes).length + " ZIP codes · " + p.source + " · " + p.asOf
        : "Manual ZIP review";
    case "exam":
      return (
        (p.attempt === "firstPassing"
          ? "First passing"
          : p.attempt === "latest"
            ? "Latest"
            : "Highest") +
        " attempt · " +
        p.minimum +
        "% minimum"
      );
    case "courses":
      return "Minimum · " + p.minimumGrade;
    case "degree":
      return [p.fields, p.accreditation, p.posted ? "Must be issued" : ""]
        .filter(Boolean)
        .join(" · ");
    case "language":
      return [
        p.languages,
        "Letters from " + p.issuers,
        p.contact ? "Contact required" : "",
        p.letterhead ? "Letterhead required" : "",
      ]
        .filter(Boolean)
        .join(" · ");
    default:
      return "";
  }
}
export function optionLabel(r: Criterion, b: Criterion["bands"][number]) {
  const bounds =
    r.mode === "range" && b.low !== undefined
      ? (b.excludeLow ? "> " : "≥ ") +
        b.low +
        (b.high !== undefined ? " and ≤ " + b.high : "")
      : b.label;
  return (
    [bounds, b.aliases, b.evidence].filter(Boolean).join(" · ") +
    " (" +
    b.points +
    " pts)"
  );
}
