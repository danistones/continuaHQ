import { v } from "convex/values";
import { internal } from "./_generated/api.js";
import {
  env,
  internalQuery,
  internalMutation,
  internalAction,
} from "./_generated/server.js";
import { byToken, millis, updates } from "./users.ts";

// Refresh provisioned identities only. The student entry point and the operator
// mutation are the only places that can create users or decide their roles.
export const page = internalQuery({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { cursor }) => {
    const batch = await ctx.db
      .query("users")
      .paginate({ cursor, numItems: 50 });
    return {
      ids: batch.page.map((u) => u.clerkUserId).filter(Boolean),
      next: batch.isDone ? null : batch.continueCursor,
    };
  },
});

export const applyVerified = internalMutation({
  args: {
    records: v.array(
      v.object({
        clerkUserId: v.string(),
        email: v.string(),
        updated: v.number(),
        signedIn: v.union(v.number(), v.null()),
      }),
    ),
  },
  handler: async (ctx, { records }) => {
    let changed = 0;
    for (const record of records) {
      const { clerkUserId } = record;
      const tokenIdentifier = env.CLERK_JWT_ISSUER_DOMAIN + "|" + clerkUserId;
      const user = await byToken(ctx, tokenIdentifier);
      if (!user || user.clerkUserId !== clerkUserId) continue;
      const patch = updates(user, {
        tokenIdentifier,
        clerkUserId,
        email: record.email.trim().toLowerCase(),
        clerkUpdatedAt: millis(record.updated),
        lastSignInAt: millis(record.signedIn),
      });
      if (patch) {
        await ctx.db.patch(user._id, { ...patch, updatedAt: Date.now() });
        changed++;
      }
    }
    return changed;
  },
});

type ClerkUser = {
  id: string;
  updated_at: number;
  last_sign_in_at: number | null;
  primary_email_address_id: string | null;
  email_addresses: {
    id: string;
    email_address: string;
    verification?: { status: string } | null;
  }[];
};
export const refresh = internalAction({
  args: { cursor: v.optional(v.string()) },
  handler: async (
    ctx,
    { cursor },
  ): Promise<{ checked: number; verified: number; changed: number } | null> => {
    const key = env.CLERK_SECRET_KEY?.trim();
    // A key can only be used with the matching deployment and Clerk issuer.
    const development =
      env.CONVEX_CLOUD_URL === "https://abundant-crocodile-963.convex.cloud" &&
      env.CLERK_JWT_ISSUER_DOMAIN ===
        "https://known-platypus-9562.clerk.accounts.dev" &&
      key?.startsWith("sk_test_");
    const production =
      env.CONVEX_CLOUD_URL === "https://kindred-shark-107.convex.cloud" &&
      env.CLERK_JWT_ISSUER_DOMAIN === "https://clerk.continua.sh" &&
      key?.startsWith("sk_live_");
    if (!development && !production) return null;
    const { ids, next }: { ids: string[]; next: string | null } =
      await ctx.runQuery(internal.clerkSync.page, { cursor: cursor ?? null });
    let changed = 0,
      verified = 0;
    if (ids.length) {
      const url = new URL("https://api.clerk.com/v1/users");
      url.searchParams.set("limit", "50");
      for (const id of ids) url.searchParams.append("user_id", id);
      const response = await fetch(url.toString(), {
        headers: { Authorization: "Bearer " + key },
        redirect: "error",
      });
      if (!response.ok)
        throw new Error(
          "Clerk identity sync failed (" + response.status + ").",
        );
      const results: ClerkUser[] = await response.json();
      const records = results.flatMap((user) => {
        if (!ids.includes(user.id)) return [];
        const primary = user.email_addresses.find(
          (address) => address.id === user.primary_email_address_id,
        );
        if (
          primary?.verification?.status !== "verified" ||
          !primary.email_address.trim()
        )
          return [];
        return [
          {
            clerkUserId: user.id,
            email: primary.email_address,
            updated: user.updated_at,
            signedIn: user.last_sign_in_at,
          },
        ];
      });
      verified = records.length;
      if (verified)
        changed = await ctx.runMutation(internal.clerkSync.applyVerified, {
          records,
        });
    }
    if (next)
      await ctx.scheduler.runAfter(0, internal.clerkSync.refresh, {
        cursor: next,
      });
    return { checked: ids.length, verified, changed };
  },
});
