import { v } from "convex/values";
import { internalMutation } from "./_generated/server.js";
import { provisionUser } from "./users.ts";

// One bounded, restartable page per call. Never expose identities to clients or logs.
export const migrate = internalMutation({
  args: { cursor: v.union(v.string(), v.null()) },
  returns: v.object({
    scanned: v.number(),
    created: v.number(),
    linked: v.number(),
    nextCursor: v.union(v.string(), v.null()),
  }),
  handler: async (ctx, { cursor }) => {
    const result = await ctx.db
      .query("accounts")
      .paginate({ cursor, numItems: 50 });
    let created = 0;
    let linked = 0;
    for (const account of result.page) {
      const change = await provisionUser(ctx, account.identity);
      if (change.created) created++;
      if (change.linked) linked++;
    }
    return {
      scanned: result.page.length,
      created,
      linked,
      nextCursor: result.isDone ? null : result.continueCursor,
    };
  },
});
