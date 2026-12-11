import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { ensureCatalog } from "./lib/catalog";
import { isInvitedRole, roleKey } from "./lib/roles";
import { recordAudit } from "./lib/access";

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Creates the first invitation when no staff or founder membership exists.
 * Run from the Convex CLI. Email is not sent.
 */
export const firstInvitation = internalMutation({
  args: {
    email: v.string(),
    role: roleKey,
  },
  returns: v.union(
    v.object({ status: v.literal("created"), token: v.string() }),
    v.object({ status: v.literal("error"), message: v.string() }),
  ),
  handler: async (ctx, args) => {
    if (!isInvitedRole(args.role)) {
      return { status: "error" as const, message: "The first invitation must be for staff or the founder." };
    }
    await ensureCatalog(ctx);
    const memberships = await ctx.db.query("memberships").collect();
    if (memberships.some((row) => row.status === "active" && row.roleKey !== "student")) {
      return { status: "error" as const, message: "A staff account already exists. Create later invitations from that account." };
    }

    const email = args.email.trim().toLowerCase();
    const harbor = await ctx.db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
      .unique();

    // The invitation needs a creator. Use a system user that cannot sign in.
    const systemId = await ctx.db.insert("users", {
      email: "bootstrap@continua.invalid",
      displayName: "Bootstrap",
      status: "active",
      createdAt: Date.now(),
    });

    const token = newToken();
    await ctx.db.insert("invitations", {
      email,
      roleKey: args.role,
      institutionId: args.role === "founder" ? undefined : harbor?._id,
      tokenHash: await hashToken(token),
      expiresAt: Date.now() + 14 * 24 * 60 * 60 * 1000,
      status: "pending",
      createdBy: systemId,
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "invitation.bootstrapped", email, systemId);
    return { status: "created" as const, token };
  },
});
