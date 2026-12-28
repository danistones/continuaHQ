import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { internalMutation, type MutationCtx } from "./_generated/server.js";

// Call AFTER dropping the reference in this same transaction. Check both
// packet fields independently so even an inconsistent legacy copy is safe.
export async function releaseUpload(ctx: MutationCtx, id: Id<"_storage">) {
  for (const table of [
    "applicationFiles",
    "transcripts",
    "teasTranscripts",
    "supplementalDocuments",
  ] as const) {
    if (
      await ctx.db
        .query(table)
        .withIndex("by_file", (q) => q.eq("file.storageId", id))
        .first()
    )
      return;
  }
  for (const table of ["applicationFiles", "courseSyllabi"] as const) {
    if (
      await ctx.db
        .query(table)
        .withIndex("by_storage", (q) => q.eq("storageId", id))
        .first()
    )
      return;
  }
  if (await ctx.db.system.get("_storage", id)) await ctx.storage.delete(id);
}

// A lost mutation acknowledgment can leave the new file already attached.
// Use the same reference check on the failed-upload path.
export const unattached = internalMutation({
  args: { id: v.id("_storage") },
  handler: async (ctx, { id }) => releaseUpload(ctx, id),
});
