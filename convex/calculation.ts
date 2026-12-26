import { v, type Infer } from "convex/values";
import pilot from "../program-review/published/calculation.json" with { type: "json" };

const text = v.string();
const option = v.object({
  id: text,
  label: text,
  proof: v.optional(text),
  factor: text,
  band: v.optional(text),
  clue: v.optional(text),
  credit: v.union(
    v.literal("review"),
    v.literal("matched"),
    v.literal("hours"),
  ),
  projection: v.union(
    v.literal("degree"),
    v.literal("single"),
    v.literal("band"),
    v.literal("none"),
  ),
});
export const calculation = v.object({
  groups: v.array(
    v.object({ title: text, note: text, options: v.array(option) }),
  ),
  awards: v.array(v.object({ level: text, band: text })),
});
export type Calculation = Infer<typeof calculation>;
export type Option = Infer<typeof option> & { points?: number };

// Bootstrap only the reviewed pilot. Other programs never inherit these answers.
export const pilotCalculation = pilot as Calculation;
export const emptyCalculation: Calculation = { groups: [], awards: [] };
export function awardBand(config: Calculation, level: string) {
  return config.awards.find((a) => a.level === level)?.band;
}
export function checkCalculation(
  config: Calculation,
  entries: readonly {
    key: string;
    value: {
      kind: string;
      bands?: readonly { label: string }[];
      calculation?: string;
    };
  }[],
) {
  const ids = new Set<string>();
  const levels = new Set<string>();
  const bands = new Set<string>();
  const factors = new Map(
    entries
      .filter((e) => e.value.kind === "factor")
      .map((e) => [e.key, e.value]),
  );
  const invalid = () => {
    throw Error("Invalid scoring option, award or evidence mapping");
  };
  for (const award of config.awards) {
    if (
      !["MS", "BS", "AS", "certificate"].includes(award.level) ||
      levels.has(award.level) ||
      bands.has(award.band) ||
      !factors.get("points-degree")?.bands?.some((b) => b.label === award.band)
    )
      invalid();
    levels.add(award.level);
    bands.add(award.band);
  }
  for (const g of config.groups) {
    if (!g.title.trim() || !g.options.length) invalid();
    for (const o of g.options) {
      const f = factors.get(o.factor);
      if (
        !/^[a-z0-9-]+$/.test(o.id) ||
        ids.has(o.id) ||
        !o.label.trim() ||
        !f ||
        (o.band && !f.bands?.some((b) => b.label === o.band)) ||
        (o.projection === "band" && !o.band) ||
        (o.projection === "single" && f.bands?.length !== 1) ||
        (o.projection === "degree" &&
          (o.factor !== "points-degree" || !levels.size)) ||
        (o.id.startsWith("course-") &&
          (o.factor !== "points-courses" || o.label !== o.band)) ||
        (o.credit === "hours" &&
          (o.clue !== "hours" ||
            o.factor !== "points-hours" ||
            o.projection !== "none")) ||
        (o.credit === "matched" &&
          (!o.band ||
            !o.clue ||
            !["certificate", "foster", "veteran"].includes(o.clue))) ||
        (o.credit !== "review" && !o.proof?.trim()) ||
        (o.proof && !o.clue?.trim()) ||
        (o.clue &&
          ![
            "hours",
            "certificate",
            "financial",
            "language",
            "foster",
            "veteran",
            "dependent",
            "disability",
            "repeat",
            "license",
            "school",
          ].includes(o.clue))
      )
        invalid();
      ids.add(o.id);
    }
  }
}
