import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { ensureCatalog } from "./lib/catalog";
import { requirePermission } from "./lib/access";

/** Idempotent catalog seed. Safe to call from an authorized staff session. */
export const ensure = mutation({
  args: {},
  returns: v.union(
    v.object({ status: v.literal("ready") }),
    v.object({ status: v.literal("unauthenticated") }),
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("permission-denied") }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "memberships.manage");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    await ensureCatalog(ctx);
    return { status: "ready" as const };
  },
});
