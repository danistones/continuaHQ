import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { ensureCatalog } from "./lib/catalog";
import { recordAudit } from "./lib/access";

export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    await ensureCatalog(ctx);
    const userId = await ctx.db.insert("users", {
      email: "",
      displayName: "",
      status: "incomplete",
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "account.created", userId, userId);
    return userId;
  },
});

export const onSignIn = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await recordAudit(ctx, "account.signedIn", args.userId, args.userId);
    return null;
  },
});
