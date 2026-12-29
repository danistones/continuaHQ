import { localIdentity } from "./accountSearch.ts";
import { closure } from "./accountGuard.ts";
import { initializeRules } from "./programRelease.ts";
import { ConvexError, v } from "convex/values";
import { api, internal } from "./_generated/api.js";
import type { Id } from "./_generated/dataModel";
import {
  type QueryCtx,
  type MutationCtx,
  internalQuery,
  env,
  internalMutation,
  internalAction,
} from "./_generated/server.js";
import { staffRole } from "./schema.ts";
import { configured } from "./ownerGate.ts";
import { activeProgram, departmentFor } from "./portals.ts";
import { byToken } from "./users.ts";
import { logStaff } from "./staffAccess.ts";
import { clerkKey } from "./clerkSync.ts";
import { roles } from "./staffChecks.ts";
import {
  inviteError,
  lifetime,
  normalizeInvite,
  validInviteEmail,
  type InviteCheck,
  type AccessRow,
} from "./staffIdentity.ts";
import { lbccId } from "./intake.ts";

import { staffEmail } from "./staffEmail.ts";
async function programGroup(ctx: QueryCtx, id: Id<"programs">) {
  const p = await activeProgram(ctx, id);
  const department = departmentFor(p);
  const school = (await ctx.db.get(p.institutionId))!.name;
  const paths = (
    await ctx.db
      .query("programs")
      .withIndex("by_institution_code", (q) =>
        q.eq("institutionId", p.institutionId),
      )
      .collect()
  ).filter((other) => other.active && departmentFor(other) === department);
  return { school, department, institutionId: p.institutionId, paths };
}
function mailConfig(key?: string) {
  const from = env.STAFF_EMAIL_FROM?.trim();
  const recipient = env.STAFF_EMAIL_TEST_TO?.trim().toLowerCase();
  const apiKey = env.RESEND_API_KEY?.trim();
  if (
    !key ||
    !apiKey?.startsWith("re_") ||
    !from ||
    (env.CONVEX_CLOUD_URL === "https://kindred-shark-107.convex.cloud" &&
      from !== "staff@mail.continua.sh") ||
    !/^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/.test(from) ||
    (key.startsWith("sk_test_") && !recipient)
  )
    return;
  return { from, recipient, apiKey };
}
function requireMatch(ids: string[], paths: { _id: string }[]) {
  if (ids.length !== paths.length || paths.some((p) => !ids.includes(p._id)))
    throw new ConvexError("Pathways changed. Review program access again.");
}
const details = {
  pathwayIds: v.array(v.id("programs")),
  firstName: v.string(),
  lastName: v.string(),
  email: v.string(),
  programId: v.id("programs"),
  role: staffRole,
};
const inviteId = v.id("staffInvitations");
export const directory = internalQuery({
  args: {},
  handler: async (ctx) => {
    const schools = await ctx.db.query("institutions").collect();
    const programs = (await ctx.db.query("programs").collect()).flatMap((p) => {
      const school = schools.find((c) => c._id === p.institutionId);
      return school?.active && p.active
        ? [
            {
              id: p._id,
              institutionId: p.institutionId,
              school: school.name,
              department: departmentFor(p),
              name: p.name,
              code: p.code,
              schoolCode: school.code,
            },
          ]
        : [];
    });
    const members = (await ctx.db.query("programMemberships").collect()).filter(
      (m) => m.userId && !m.retiredAt,
    );
    const accountIds = [...new Set(members.map((m) => m.userId!))];
    const accounts = new Map(
      await Promise.all(
        accountIds.map(async (id) => [id, await ctx.db.get(id)] as const),
      ),
    );
    const rows: AccessRow[] = await Promise.all(
      members
        .filter(
          (m) =>
            accounts.get(m.userId!) &&
            (!m.groupProgramId || m.programId === m.groupProgramId),
        )
        .map(async (m) => {
          const pathwayIds = m.groupProgramId
            ? members
                .filter(
                  (x) =>
                    x.userId === m.userId &&
                    x.groupProgramId === m.groupProgramId,
                )
                .map((x) => x.programId)
            : [m.programId];
          const user = accounts.get(m.userId!)!;
          return {
            id: m._id,
            accountId: user._id,
            pathwayIds,
            programId: m.programId,
            name: m.displayName || "Staff member",
            email: user?.email ?? "",
            role: m.role,
            state:
              user?.status !== "active" ||
              user.role !== "staff" ||
              !programs.some((p) => p.id === m.programId)
                ? ("blocked" as const)
                : m.paused
                  ? ("paused" as const)
                  : ("active" as const),
            revision: m.revision ?? 0,
            updatedAt: m.updatedAt,
          };
        }),
    );
    for (const i of await ctx.db.query("staffInvitations").collect()) {
      if (i.state === "accepted") continue;
      rows.push({
        id: i._id,
        pathwayIds: i.pathwayIds ?? [i.programId],
        programId: i.programId,
        name: i.firstName + " " + i.lastName,
        email: i.email,
        role: i.role,
        state: i.state,
        updatedAt: i.updatedAt,
        revision: 0,
        expiresAt: i.expiresAt,
        revocationPending: i.revocationPending ?? false,
      });
    }
    return {
      programs: programs.sort(
        (a, b) =>
          a.school.localeCompare(b.school) ||
          a.department.localeCompare(b.department) ||
          a.code.localeCompare(b.code),
      ),
      rows: rows.sort((a, b) => b.updatedAt - a.updatedAt),
      missingStaffLinks: members.filter((m) => !accounts.get(m.userId!)).length,
      canSend: !!mailConfig(clerkKey()),
      development:
        env.CONVEX_CLOUD_URL === "https://abundant-crocodile-963.convex.cloud",
    };
  },
});

// The production release and the owner setup button use the same idempotent transaction.
async function seedPilot(ctx: MutationCtx) {
  const school = await ctx.db
    .query("institutions")
    .withIndex("by_code", (q) => q.eq("code", lbccId))
    .unique();
  if (school && !school.active)
    throw new ConvexError("This college is inactive.");
  const institutionId =
    school?._id ??
    (await ctx.db.insert("institutions", {
      name: "Long Beach City College",
      code: lbccId,
      active: true,
    }));
  const prior = await ctx.db
    .query("programs")
    .withIndex("by_institution_code", (q) =>
      q.eq("institutionId", institutionId).eq("code", "adn"),
    )
    .unique();
  if (prior && !prior.active)
    throw new ConvexError("This program is inactive.");
  const bridge = await ctx.db
    .query("programs")
    .withIndex("by_institution_code", (q) =>
      q.eq("institutionId", institutionId).eq("code", "lvn-rn"),
    )
    .unique();
  if (bridge && !bridge.active)
    throw new ConvexError("This pathway is inactive.");
  let bridgeId = bridge?._id;
  if (!bridge) {
    const id = await ctx.db.insert("programs", {
      institutionId,
      code: "lvn-rn",
      name: "LVN to RN",
      department: "Nursing",
      active: true,
    });
    bridgeId = id;
    await logStaff(ctx, {
      programId: id,
      actor: "owner",
      action: "Created the LVN to RN pathway",
    });
  }

  const programId =
    prior?._id ??
    (await ctx.db.insert("programs", {
      institutionId,
      code: "adn",
      department: "Nursing",
      name: "Generic ADN",
      active: true,
    }));
  for (const id of [programId, bridgeId!]) {
    const path = await activeProgram(ctx, id);
    if (!path.activeRules) {
      await initializeRules(ctx, path);
      await logStaff(ctx, {
        programId: id,
        actor: "owner",
        action: "Loaded predefined requirements · " + path.name,
      });
    }
  }
  return programId;
}
export const setupPilot = internalMutation({
  args: {},
  handler: async (ctx) => {
    return seedPilot(ctx);
  },
});
export const initializePrograms = internalMutation({
  args: {},
  handler: async (ctx) => {
    await seedPilot(ctx);
    return { ready: true };
  },
});

// The early lookup is advisory. Repeat the same indexed reads inside the
// reservation transaction so two owners cannot invite the same address.
async function invitationStatus(
  ctx: QueryCtx,
  email: string,
  now: number,
): Promise<InviteCheck> {
  const users = await ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", email))
    .take(2);
  if (users.length > 1) return { kind: "ambiguous" };
  const user = users[0];
  if (user) {
    if (
      !localIdentity(user) ||
      user.status !== "active" ||
      (await closure(ctx, user.tokenIdentifier))
    )
      return { kind: "blocked" };
    if (user.role !== "staff") return { kind: "student" };
    const memberships = await ctx.db
      .query("programMemberships")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    // The access editor needs a primary assignment. Prefer an active one
    // so adding a program is available if any assignment allows it.
    for (const m of memberships.sort(
      (a, b) => Number(!!a.paused) - Number(!!b.paused),
    )) {
      if (m.retiredAt || (m.groupProgramId && m.groupProgramId !== m.programId))
        continue;
      const p = await ctx.db.get(m.programId);
      if (p?.active && (await ctx.db.get(p.institutionId))?.active)
        return {
          kind: "staff",
          id: m._id,
          name: m.displayName || "Staff member",
        };
    }
    return { kind: "blocked" };
  }
  const prior = await ctx.db
    .query("staffInvitations")
    .withIndex("by_invitee", (q) => q.eq("email", email))
    .collect();
  let retryAfter = 0;
  for (const i of prior) {
    if (i.revocationPending && i.expiresAt > now) return { kind: "revoking" };
    if (i.state === "pending" && i.expiresAt > now)
      return { kind: "pending", expiresAt: i.expiresAt };
    if (i.state === "creating" && now - i.createdAt < 120000)
      return { kind: "sending" };
    retryAfter = Math.max(retryAfter, i.createdAt + 30000 - now);
  }
  return retryAfter ? { kind: "cooldown", retryAfter } : { kind: "available" };
}

export const checkInvite = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!validInviteEmail(email))
      throw new ConvexError("Enter a valid work email address.");
    return invitationStatus(ctx, email, Date.now());
  },
});

export const reserve = internalMutation({
  args: details,
  handler: async (ctx, fields) => {
    const a = normalizeInvite(fields),
      error = inviteError(a);
    if (error) throw new ConvexError(error);
    const { paths, school, department, institutionId } = await programGroup(
      ctx,
      a.programId,
    );
    requireMatch(a.pathwayIds, paths);
    for (const path of paths) await initializeRules(ctx, path);
    const pathwayIds = paths.map((p) => p._id);
    if (
      a.email ===
      (await ctx.auth.getUserIdentity())?.email?.trim().toLowerCase()
    )
      throw new ConvexError("Use a separate work address for staff.");
    if (a.programId !== pathwayIds[0])
      throw new ConvexError("Review program access again.");
    const now = Date.now();
    const status = await invitationStatus(ctx, a.email, now);
    switch (status.kind) {
      case "available":
        break;
      case "staff":
        throw new ConvexError(
          "Already on staff. Manage their existing access to add a program.",
        );
      case "student":
        throw new ConvexError("Use a separate staff email.");
      case "cooldown":
        throw new ConvexError(
          "Please wait 30 seconds before sending another invitation.",
        );
      case "blocked":
      case "ambiguous":
        throw new ConvexError(
          "Check the existing account before inviting this address.",
        );
      default:
        throw new ConvexError(
          "This address has an outstanding invitation. Cancel it before sending another.",
        );
    }
    if (
      (await ctx.db.query("staffInvitations").order("desc").take(20)).filter(
        (i) => now - i.createdAt < 60000,
      ).length >= 20
    )
      throw new ConvexError(
        "Please wait a minute before sending more invitations.",
      );
    const id = await ctx.db.insert("staffInvitations", {
      ...a,
      pathwayIds,
      department,
      institutionId,
      state: "creating",
      createdAt: now,
      updatedAt: now,
      expiresAt: now + lifetime,
    });
    return { id, school, department, pathways: paths.map((p) => p.name) };
  },
});

export const delivered = internalMutation({
  args: { id: inviteId, providerId: v.optional(v.string()), sent: v.boolean() },
  handler: async (ctx, { id, providerId, sent }) => {
    const i = await ctx.db.get(id);
    if (!i) return false;
    // A cancellation can race the provider response. Keep enough information
    // to retry revocation, even if the invitation never reached an inbox.
    if (i.state === "revoked" && providerId)
      await ctx.db.patch(id, {
        providerId,
        revocationPending: true,
        updatedAt: Date.now(),
      });
    if (i.state !== "creating") return false;
    const state = sent && providerId ? "pending" : "failed";
    await ctx.db.patch(id, {
      state,
      providerId,
      revocationPending: state === "failed" && !!providerId,
      updatedAt: Date.now(),
    });
    await logStaff(ctx, {
      programId: i.programId,
      actor: "owner",
      action: sent
        ? "Invited " + roles[i.role]
        : "Staff invitation delivery failed",
    });
    return state === "pending";
  },
});

const base = "https://api.clerk.com/v1/invitations";
async function revokeAtClerk(key: string, providerId: string) {
  try {
    const response = await fetch(
      base + "/" + encodeURIComponent(providerId) + "/revoke",
      {
        method: "POST",
        redirect: "error",
        headers: { Authorization: "Bearer " + key },
      },
    );
    return response.ok;
  } catch {
    return false;
  }
}
export const invite = internalAction({
  args: details,
  handler: async (ctx, fields): Promise<void> => {
    const key = clerkKey();
    const mail = mailConfig(key);
    if (!key || !mail)
      throw new ConvexError(
        "Staff invitations are unavailable. Check Clerk, Resend and the development recipient.",
      );
    const a = normalizeInvite(fields);
    if (mail.recipient && a.email !== mail.recipient)
      throw new ConvexError("Use the configured test recipient.");
    const {
      id,
      school,
      department,
      pathways,
    }: {
      id: Id<"staffInvitations">;
      school: string;
      department: string;
      pathways: string[];
    } = await ctx.runMutation(internal.admin.reserve, a);
    let providerId: string | undefined;
    let sent = false;
    let stage = "Clerk invitation";
    try {
      const result = await fetch(base, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email_address: a.email,
          notify: false,
          expires_in_days: lifetime / 86400000,
          redirect_url: key.startsWith("sk_test_")
            ? "http://localhost:3000/sign-up"
            : "https://continua.sh/sign-up",
          public_metadata: { continuaStaffInvite: id },
        }),
      });
      if (result.ok) {
        const entry = await result.json();
        if (
          typeof entry.id === "string" &&
          entry.id &&
          entry.status === "pending"
        ) {
          providerId = entry.id;
          if (
            entry.email_address?.toLowerCase() === a.email &&
            typeof entry.url === "string"
          ) {
            stage = "Clerk link validation";
            const url = new URL(entry.url);
            const allowed = key.startsWith("sk_test_")
              ? [
                  "known-platypus-9562.clerk.accounts.dev",
                  "known-platypus-9562.accounts.dev",
                ]
              : ["accounts.continua.sh", "clerk.continua.sh"];
            if (
              url.protocol === "https:" &&
              !url.username &&
              !url.password &&
              !url.port &&
              allowed.includes(url.hostname)
            ) {
              stage = "Resend delivery";
              const message = staffEmail(
                {
                  firstName: a.firstName,
                  role: a.role,
                  school,
                  department,
                  pathways,
                  development: key.startsWith("sk_test_"),
                },
                entry.url,
              );
              const response = await fetch("https://api.resend.com/emails", {
                method: "POST",
                redirect: "error",
                headers: {
                  Authorization: "Bearer " + mail.apiKey,
                  "Content-Type": "application/json",
                  "Idempotency-Key": "staff-invite/" + id,
                },
                body: JSON.stringify({
                  from: "Continua <" + mail.from + ">",
                  to: [a.email],
                  ...message,
                }),
              });
              if (response.ok) {
                const body = await response.json();
                sent = typeof body.id === "string" && !!body.id;
              }
            }
          }
        }
      }
    } catch {
      /* Provider failures must never expose tickets, request data or keys. */
    }
    const ok: boolean = await ctx.runMutation(internal.admin.delivered, {
      id,
      providerId,
      sent,
    });
    if (!ok) {
      if (providerId && (await revokeAtClerk(key, providerId)))
        await ctx.runMutation(internal.admin.cancelled, { id });
      throw new ConvexError(
        "Invitation delivery could not be confirmed. Check " +
          stage +
          " and the directory before retrying.",
      );
    }
  },
});

// Invalidate locally first. A provider outage must never keep access valid.
export const invalidate = internalMutation({
  args: { id: inviteId },
  handler: async (ctx, { id }) => {
    const i = await ctx.db.get(id);
    if (!i || i.state === "accepted")
      throw new ConvexError(
        "This invitation is unavailable. Check the staff member’s active access.",
      );
    if (i.state !== "revoked") {
      await ctx.db.patch(id, {
        state: "revoked",
        revocationPending: !!i.providerId,
        updatedAt: Date.now(),
      });
      await logStaff(ctx, {
        actor: "owner",
        programId: i.programId,
        action: "Revoked staff invitation",
      });
    }
    return i.state === "revoked" && !i.revocationPending
      ? null
      : (i.providerId ?? null);
  },
});
export const cancelled = internalMutation({
  args: { id: inviteId },
  handler: async (ctx, { id }) => {
    const i = await ctx.db.get(id);
    if (i?.state === "revoked" || i?.state === "failed")
      await ctx.db.patch(id, { revocationPending: false });
  },
});
export const cancel = internalAction({
  args: { id: inviteId },
  handler: async (ctx, { id }): Promise<boolean> => {
    const providerId: string | null = await ctx.runMutation(
      internal.admin.invalidate,
      { id },
    );
    if (!providerId) return true;
    const key = clerkKey();
    if (!key || !(await revokeAtClerk(key, providerId))) return false;
    await ctx.runMutation(internal.admin.cancelled, { id });
    return true;
  },
});

// The Clerk Backend API supplies the invitation marker, never the browser.
// Recheck claims and consume the grant in the same transaction as membership.
export const accept = internalMutation({
  args: { marker: v.string(), email: v.string(), subject: v.string() },
  handler: async (ctx, a) => {
    const auth = await ctx.auth.getUserIdentity();
    if (
      !auth ||
      auth.issuer !== env.CLERK_JWT_ISSUER_DOMAIN ||
      auth.subject !== a.subject ||
      auth.tokenIdentifier !== auth.issuer + "|" + a.subject ||
      auth.emailVerified !== true ||
      auth.email?.trim().toLowerCase() !== a.email
    )
      return false;
    if (await closure(ctx, auth.tokenIdentifier)) return false;
    const id = ctx.db.normalizeId("staffInvitations", a.marker);
    const i = id && (await ctx.db.get(id));
    if (!i || !id || i.email !== a.email || !i.providerId) return false;
    const prior = await byToken(ctx, auth.tokenIdentifier);
    if (i.state === "accepted")
      return (
        !!prior &&
        prior.role === "staff" &&
        prior.status === "active" &&
        prior.clerkUserId === a.subject &&
        !!i.member &&
        (await ctx.db.get(i.member))?.userId === prior._id
      );
    if (i.state !== "pending" || i.expiresAt <= Date.now() || prior)
      return false;
    if (
      await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", a.email))
        .first()
    )
      return false;
    const pathwayIds = i.pathwayIds ?? [i.programId];
    if (!pathwayIds.length || pathwayIds[0] !== i.programId) return false;
    for (const path of pathwayIds) {
      const p = await activeProgram(ctx, path);
      await initializeRules(ctx, p);
      if (
        i.pathwayIds &&
        (p.institutionId !== i.institutionId ||
          departmentFor(p) !== i.department)
      )
        return false;
    }
    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      tokenIdentifier: auth.tokenIdentifier,
      clerkUserId: a.subject,
      email: a.email,
      role: "staff",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    let member: Id<"programMemberships"> | undefined;
    for (const programId of pathwayIds) {
      const granted = await ctx.db.insert("programMemberships", {
        userId,
        programId,
        groupProgramId: i.programId,
        role: i.role,
        displayName: i.firstName + " " + i.lastName,
        revision: 1,
        updatedAt: now,
      });
      member ??= granted;
      await logStaff(ctx, {
        programId,
        member: granted,
        action: "Accepted staff invitation · " + roles[i.role],
      });
    }
    await ctx.db.patch(id, { state: "accepted", member, updatedAt: now });
    return true;
  },
});

export const manage = internalMutation({
  args: {
    id: v.id("programMemberships"),
    revision: v.number(),
    operation: v.union(
      v.literal("pause"),
      v.literal("resume"),
      v.literal("role"),
      v.literal("add"),
    ),
    role: staffRole,
    programId: v.id("programs"),
  },
  handler: async (ctx, a) => {
    const m = await ctx.db.get(a.id);
    if (!m?.userId || (m.revision ?? 0) !== a.revision)
      throw new ConvexError(
        "Access changed. Reopen the staff member and try again.",
      );
    const user = await ctx.db.get(m.userId);
    if (!user || user.role !== "staff" || user.status !== "active")
      throw new ConvexError("This staff account is unavailable.");
    const memberships = await ctx.db
      .query("programMemberships")
      .withIndex("by_user", (q) => q.eq("userId", m.userId))
      .collect();
    if (a.operation === "add") {
      if (m.paused) throw new ConvexError("Choose an active staff membership.");
      await activeProgram(ctx, m.programId);
      const { paths } = await programGroup(ctx, a.programId);
      for (const path of paths) await initializeRules(ctx, path);
      if (paths.some((p) => memberships.some((x) => x.programId === p._id)))
        throw new ConvexError(
          "Access already exists. Edit that program’s entry instead.",
        );
      for (const p of paths) {
        const member = await ctx.db.insert("programMemberships", {
          userId: m.userId,
          programId: p._id,
          groupProgramId: a.programId,
          displayName: m.displayName,
          role: a.role,
          revision: 1,
          updatedAt: Date.now(),
        });
        await logStaff(ctx, {
          programId: p._id,
          actor: "owner",
          member,
          action: "Granted program access · " + roles[a.role],
        });
      }
      return;
    }
    if (m.programId !== a.programId)
      throw new ConvexError("Choose the correct staff entry.");
    const group = m.groupProgramId
      ? memberships.filter((x) => x.groupProgramId === m.groupProgramId)
      : [m];
    const paused =
      a.operation === "role" ? !!m.paused : a.operation === "pause";
    const role = a.operation === "role" ? a.role : m.role;
    const action =
      a.operation === "role"
        ? "Changed role to " + roles[role]
        : paused
          ? "Revoked program access"
          : "Restored program access";
    for (const entry of group) {
      if (!paused) await activeProgram(ctx, entry.programId);
      if ((entry.revision ?? 0) !== a.revision && a.operation !== "pause")
        throw new ConvexError("Access changed. Reopen the staff member.");
      if (!!entry.paused === paused && entry.role === role) continue;
      await ctx.db.patch(entry._id, {
        role,
        paused,
        revision: (entry.revision ?? 0) + 1,
        updatedAt: Date.now(),
      });
      await logStaff(ctx, {
        programId: entry.programId,
        actor: "owner",
        member: entry._id,
        action,
      });
    }
  },
});

// Diagnostic for a signed-in deployment operator. The owner has no Clerk profile dependency.
export const developmentStatus = internalAction({
  args: {},
  handler: async () => {
    if (env.CONVEX_CLOUD_URL !== "https://abundant-crocodile-963.convex.cloud")
      throw new ConvexError("Only available in Continua development.");
    return verifyOwner();
  },
});
function verifyOwner() {
  if (!configured()) throw new ConvexError("Configure a generated admin code.");
  return { ownerVerified: true, mailConfigured: !!mailConfig(clerkKey()) };
}
export const prepareProduction = internalAction({
  args: {},
  handler: async (ctx): Promise<{ ready: boolean }> => {
    if (
      env.CONVEX_CLOUD_URL !== "https://kindred-shark-107.convex.cloud" ||
      env.CLERK_JWT_ISSUER_DOMAIN !== "https://clerk.continua.sh" ||
      env.STAFF_EMAIL_TEST_TO?.trim()
    )
      throw new ConvexError(
        "Expected the Continua production deployment and sender.",
      );
    const { mailConfigured } = await verifyOwner();
    if (!mailConfigured)
      throw new ConvexError("Check the production sender and mail provider.");
    const guide = await ctx.runQuery(api.guides.get, { slug: "lbcc/adn" });
    if (!guide?.guidance.scoring || guide.program.schoolCode !== lbccId)
      throw new ConvexError(
        "Load the published LBCC guide and scoring policy before production initialization.",
      );
    return await ctx.runMutation(internal.admin.initializePrograms, {});
  },
});
