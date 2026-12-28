import { closure } from "./accountGuard.ts";
import { staffRole } from "./schema.ts";
import { v } from "convex/values";
import { internal } from "./_generated/api.js";
import {
  env,
  action,
  internalQuery,
  internalMutation,
  internalAction,
} from "./_generated/server.js";
import { ensureProfile } from "./students.ts";
import { byToken, millis, updates, saveStudentIdentity } from "./users.ts";

// Refresh linked users independently of the public signup recovery job.
export const page = internalQuery({
  args: { cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { cursor }) => {
    const batch = await ctx.db
      .query("users")
      .paginate({ cursor, numItems: 50 });
    return {
      ids: batch.page
        .filter((u) => u.status !== "pending_deletion")
        .map((u) => u.clerkUserId)
        .filter(Boolean),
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
      if (
        !user ||
        user.status === "pending_deletion" ||
        user.clerkUserId !== clerkUserId ||
        (await closure(ctx, tokenIdentifier))
      )
        continue;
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
  created_at: number;
  banned?: boolean;
  locked?: boolean;
  deprovisioned?: boolean;
  private_metadata?: { role?: unknown };
  public_metadata?: { role?: unknown; continuaStaffInvite?: unknown };
  unsafe_metadata?: { registrationSource?: unknown };
  updated_at: number;
  last_sign_in_at: number | null;
  primary_email_address_id: string | null;
  email_addresses: {
    id: string;
    email_address: string;
    verification?: { status: string } | null;
  }[];
};
export function clerkKey() {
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
  return development || production ? key : undefined;
}
async function clerkUsers(key: string, url: URL) {
  const response = await fetch(url.toString(), {
    headers: { Authorization: "Bearer " + key },
    redirect: "error",
  });
  if (!response.ok)
    throw new Error("Clerk identity sync failed (" + response.status + ").");
  const results: ClerkUser[] = await response.json();
  return results;
}
function verifiedRecord(user: ClerkUser) {
  const primary = user.email_addresses.find(
    (address) => address.id === user.primary_email_address_id,
  );
  if (
    primary?.verification?.status !== "verified" ||
    !primary.email_address.trim() ||
    user.banned ||
    user.locked ||
    user.deprovisioned
  )
    return null;
  return {
    clerkUserId: user.id,
    email: primary.email_address,
    updated: user.updated_at,
    signedIn: user.last_sign_in_at,
  };
}
// Only after a one-time attendance code was redeemed. Never issue a
// student session to the owner's browser or adopt a staff invitation.
export async function attendanceIdentity(
  key: string,
  email: string,
  expected?: string,
) {
  const url = new URL("https://api.clerk.com/v1/users");
  url.searchParams.set("email_address", email);
  url.searchParams.set("limit", "2");
  const matches = await clerkUsers(key, url);
  if (matches.length > 1 || (expected && matches[0]?.id !== expected))
    return null;
  let user = matches[0];
  if (!user) {
    const reply = await fetch("https://api.clerk.com/v1/users", {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email_address: [email],
        unsafe_metadata: { registrationSource: "continua-student" },
      }),
    });
    if (!reply.ok) return null;
    user = await reply.json();
  }
  if (
    !user ||
    user.private_metadata?.role ||
    user.public_metadata?.role ||
    user.public_metadata?.continuaStaffInvite !== undefined ||
    (!expected &&
      user.unsafe_metadata?.registrationSource !== "continua-student")
  )
    return null;
  const record = verifiedRecord(user);
  if (
    !record ||
    record.email.trim().toLowerCase() !== email ||
    !/^user_[A-Za-z0-9]+$/.test(record.clerkUserId)
  )
    return null;
  return {
    clerkUserId: record.clerkUserId,
    email,
    created: user.created_at,
    updated: record.updated,
  };
}
// Confirm the current primary address before any external account email.
export async function verifiedStudentAddress(id: string) {
  const key = clerkKey();
  if (!key) return null;
  const url = new URL("https://api.clerk.com/v1/users");
  url.searchParams.set("user_id", id);
  const user = (await clerkUsers(key, url)).find((u) => u.id === id);
  if (!user || user.private_metadata?.role || user.public_metadata?.role)
    return null;
  return verifiedRecord(user)?.email.trim().toLowerCase() ?? null;
}
export const refresh = internalAction({
  args: { cursor: v.optional(v.string()) },
  handler: async (
    ctx,
    { cursor },
  ): Promise<{ checked: number; verified: number; changed: number } | null> => {
    const key = clerkKey();
    if (!key) return null;
    const { ids, next }: { ids: string[]; next: string | null } =
      await ctx.runQuery(internal.clerkSync.page, { cursor: cursor ?? null });
    let changed = 0,
      verified = 0;
    if (ids.length) {
      const url = new URL("https://api.clerk.com/v1/users");
      url.searchParams.set("limit", "50");
      for (const id of ids) url.searchParams.append("user_id", id);
      const results = await clerkUsers(key, url);
      const records = results.flatMap((user) => {
        if (!ids.includes(user.id)) return [];
        const record = verifiedRecord(user);
        return record ? [record] : [];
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

// This mutation is internal. Only the Clerk lookup below supplies the records.
// Recheck ownership inside the transaction to handle racing sign-ins and manual assignments.
export const provisionMissing = internalMutation({
  args: {
    records: v.array(
      v.object({
        clerkUserId: v.string(),
        email: v.string(),
        created: v.number(),
        updated: v.number(),
        signedIn: v.union(v.number(), v.null()),
      }),
    ),
  },
  handler: async (ctx, { records }) => {
    let created = 0;
    for (const r of records) {
      const tokenIdentifier = env.CLERK_JWT_ISSUER_DOMAIN + "|" + r.clerkUserId;
      if (await closure(ctx, tokenIdentifier)) continue;
      const existing = await byToken(ctx, tokenIdentifier);
      if (existing) {
        if (
          existing.role !== "student" ||
          existing.status !== "active" ||
          existing.clerkUserId !== r.clerkUserId
        )
          continue;
        const profile = await ctx.db
          .query("students")
          .withIndex("by_user", (q) => q.eq("userId", existing._id))
          .unique();
        if (profile) continue;
      }
      const userId = await saveStudentIdentity(
        ctx,
        {
          tokenIdentifier,
          clerkUserId: r.clerkUserId,
          email: r.email.trim().toLowerCase(),
          clerkUpdatedAt: millis(r.updated),
          lastSignInAt: millis(r.signedIn),
        },
        millis(r.created),
      );
      await ensureProfile(ctx, userId);
      created++;
    }
    return created;
  },
});

// If the tab closes before Convex connects, recover recent public registrations.
// The untrusted source tag can only request a student profile, never staff access.
// For older registrations an operator can select one confirmed signup by Clerk ID.
export const recoverSignups = internalAction({
  args: {
    legacySignupId: v.optional(v.string()),
    offset: v.optional(v.number()),
    since: v.optional(v.number()),
  },
  handler: async (
    ctx,
    { legacySignupId, offset = 0, since = Date.now() - 86400000 },
  ): Promise<{ checked: number; created: number } | null> => {
    const key = clerkKey();
    if (!key) return null;
    const url = new URL("https://api.clerk.com/v1/users");
    const limit = 50;
    if (legacySignupId) {
      if (!/^user_[a-zA-Z0-9]+$/.test(legacySignupId))
        throw new Error("Invalid Clerk ID.");
      url.searchParams.set("user_id", legacySignupId);
    } else {
      url.searchParams.set("created_at_after", String(since));
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("order_by", "created_at");
      url.searchParams.set("offset", String(offset));
    }
    const users = await clerkUsers(key, url);
    const records = users.flatMap((user) => {
      if (
        legacySignupId
          ? user.id !== legacySignupId || !user.last_sign_in_at
          : user.unsafe_metadata?.registrationSource !== "continua-student" ||
            user.created_at <= since
      )
        return [];
      if (
        user.private_metadata?.role ||
        user.public_metadata?.role ||
        user.public_metadata?.continuaStaffInvite
      )
        return [];
      const record = verifiedRecord(user);
      return record ? [{ ...record, created: user.created_at }] : [];
    });
    const created = records.length
      ? await ctx.runMutation(internal.clerkSync.provisionMissing, { records })
      : 0;
    if (!legacySignupId && users.length === limit)
      await ctx.scheduler.runAfter(0, internal.clerkSync.recoverSignups, {
        since,
        offset: offset + limit,
      });
    return { checked: users.length, created };
  },
});

// Resolve an invitation from Clerk before considering public student signup.
export const activateSignup = action({
  args: {},
  handler: async (ctx): Promise<boolean> => {
    const auth = await ctx.auth.getUserIdentity(),
      key = clerkKey();
    if (
      !key ||
      !auth?.subject ||
      auth.emailVerified !== true ||
      !auth.email ||
      auth.issuer !== env.CLERK_JWT_ISSUER_DOMAIN
    )
      return false;
    const url = new URL("https://api.clerk.com/v1/users");
    url.searchParams.set("user_id", auth.subject);
    const user = (await clerkUsers(key, url)).find(
      (u) => u.id === auth.subject,
    );
    if (!user) return false;
    const record = verifiedRecord(user);
    const email = record?.email.trim().toLowerCase();
    if (!record || !email || email !== auth.email.trim().toLowerCase())
      return false;
    const marker = user.public_metadata?.continuaStaffInvite;
    if (marker !== undefined) {
      if (
        typeof marker !== "string" ||
        user.unsafe_metadata?.registrationSource === "continua-student"
      )
        return false;
      return ctx.runMutation(internal.admin.accept, {
        marker,
        email,
        subject: auth.subject,
      });
    }
    if (
      user.private_metadata?.role ||
      user.public_metadata?.role ||
      user.unsafe_metadata?.registrationSource !== "continua-student"
    )
      return false;
    await ctx.runMutation(internal.clerkSync.provisionMissing, {
      records: [{ ...record, created: user.created_at }],
    });
    return true;
  },
});

// Used after an operator verifies a staff invitation in the Clerk dashboard.
// Neither the public signup tag nor an email match can provision a program.
export const linkInvitedStaff = internalAction({
  args: {
    clerkUserId: v.string(),
    expectedEmail: v.string(),
    programId: v.id("programs"),
    role: staffRole,
    displayName: v.string(),
  },
  handler: async (ctx, { expectedEmail, ...target }): Promise<void> => {
    const key = clerkKey();
    if (!key || !/^user_[a-zA-Z0-9]+$/.test(target.clerkUserId))
      throw Error("Check Clerk environment and user ID.");
    const url = new URL("https://api.clerk.com/v1/users");
    url.searchParams.set("user_id", target.clerkUserId);
    const user = (await clerkUsers(key, url)).find(
      (u) => u.id === target.clerkUserId,
    );
    const record = user && verifiedRecord(user);
    if (
      !user ||
      !record ||
      user.unsafe_metadata?.registrationSource === "continua-student" ||
      record.email.trim().toLowerCase() !== expectedEmail.trim().toLowerCase()
    )
      throw Error(
        "Confirm a separate active staff account and its verified primary email.",
      );
    await ctx.runMutation(internal.users.assignStaff, target);
  },
});
