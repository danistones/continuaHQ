import type { MutationCtx } from "../_generated/server";

const PROGRAMS = [
  {
    slug: "harbor-adn",
    name: "Harbor College ADN",
    institutionName: "Harbor College",
    track: "ADN",
    published: true,
    cycleLabel: "Fall 2027 synthetic",
    synthetic: true,
  },
  {
    slug: "harbor-lvn-rn",
    name: "Harbor College LVN to RN",
    institutionName: "Harbor College",
    track: "LVN-RN",
    published: true,
    cycleLabel: "Spring 2028 synthetic",
    synthetic: true,
  },
  {
    slug: "cedar-adn",
    name: "Cedar Ridge College ADN",
    institutionName: "Cedar Ridge College",
    track: "ADN",
    published: true,
    synthetic: true,
  },
  {
    slug: "harbor-retired-adn",
    name: "Harbor College retired ADN track",
    institutionName: "Harbor College",
    track: "ADN",
    published: false,
    cycleLabel: "Closed synthetic cycle",
    synthetic: true,
  },
] as const;

/** Synthetic program catalog used by saved-program tracking. */
export async function ensureProfileCatalog(ctx: MutationCtx): Promise<void> {
  for (const program of PROGRAMS) {
    const existing = await ctx.db
      .query("catalogPrograms")
      .withIndex("by_slug", (q) => q.eq("slug", program.slug))
      .unique();
    if (!existing) {
      await ctx.db.insert("catalogPrograms", { ...program });
    }
  }
}
