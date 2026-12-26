import type { Doc } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server.js";

export async function logStaff(
  ctx: MutationCtx,
  values: Omit<Doc<"staffEvents">, "_id" | "_creationTime" | "at">,
) {
  await ctx.db.insert("staffEvents", { ...values, at: Date.now() });
}
