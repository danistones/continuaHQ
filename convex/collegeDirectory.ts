import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server.js";

// IPEDS UnitID is independent of the ADN program picker and of display spelling.
export const search = query({
  args: { text: v.string() },
  handler: async (ctx, { text }) => {
    const term = text.replace(/\s+/g, " ").trim().slice(0, 100);
    const directory = ctx.db.query("collegeDirectory");
    const rows = term
      ? await directory
          .withSearchIndex("by_text", (q) => q.search("search", term))
          .take(30)
      : await directory.withIndex("by_name").take(30);
    return rows.map(({ name, unit }) => ({ name, id: unit }));
  },
});
export const seed = internalMutation({
  args: {
    rows: v.array(
      v.object({
        name: v.string(),
        unit: v.string(),
        search: v.string(),
        campusName: v.optional(v.string()),
      }),
    ),
  },
  handler: async (ctx, { rows }) => {
    if (rows.length > 250) throw Error("Import in batches");
    for (const row of rows) {
      if (
        !/^\d{6}$/.test(row.unit) ||
        !row.name.trim() ||
        row.name.length > 160 ||
        row.search.length > 300
      )
        throw Error("Invalid college");
      const old = await ctx.db
        .query("collegeDirectory")
        .withIndex("by_unit", (q) => q.eq("unit", row.unit))
        .unique();
      if (!old) await ctx.db.insert("collegeDirectory", row);
      else if (
        old.name !== row.name ||
        old.search !== row.search ||
        old.campusName !== row.campusName
      )
        await ctx.db.replace(old._id, row);
    }
  },
});
