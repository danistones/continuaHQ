import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { loadAccess, recordAudit } from "./lib/access";
import { ensureCatalog } from "./lib/catalog";
import { externalEffectsEnabled } from "./lib/effects";
import {
  CHECKIN_OPENS_BEFORE_END_MS,
  CHECKIN_TTL_MS,
  CLAIM_TTL_MS,
  EMAIL,
  canManageSession,
  findPersonByEmail,
  findUserByEmail,
  hashToken,
  newToken,
  normalizeEmail,
  readQrToken,
  staffInstitutionId,
} from "./lib/sessions";

const format = v.union(v.literal("in_person"), v.literal("online"), v.literal("hybrid"));
const attendance = v.union(v.literal("unknown"), v.literal("present"), v.literal("absent"));

function publicSession(session: Doc<"infoSessions">, institutionName: string) {
  return {
    id: session._id,
    title: session.title,
    programLabel: session.programLabel,
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    location: session.location,
    format: session.format,
    capacity: session.capacity ?? null,
    status: session.status,
    checkInOpen: session.checkInOpen,
    institutionName,
    synthetic: session.synthetic,
  };
}

async function institutionName(ctx: MutationCtx | Parameters<typeof loadAccess>[0], id: Id<"institutions">) {
  const institution = await ctx.db.get("institutions", id);
  return institution?.name ?? "Unknown institution";
}

async function ensurePerson(
  ctx: MutationCtx,
  input: { email: string; displayName: string; userId?: Id<"users"> },
): Promise<{ person: Doc<"sessionPeople"> } | { error: string }> {
  const existing = await findPersonByEmail(ctx, input.email);
  const matchedUser = input.userId ? await ctx.db.get("users", input.userId) : await findUserByEmail(ctx, input.email);
  if (existing) {
    if (existing.userId && input.userId && existing.userId !== input.userId) {
      return { error: "This email already belongs to another account." };
    }
    if (existing.userId && matchedUser && existing.userId !== matchedUser._id) {
      return { error: "This email already belongs to another account." };
    }
    const patch: { displayName?: string; userId?: Id<"users"> } = {};
    if (!existing.displayName && input.displayName) patch.displayName = input.displayName;
    if (!existing.userId && matchedUser) patch.userId = matchedUser._id;
    if (!existing.userId && input.userId) patch.userId = input.userId;
    if (Object.keys(patch).length > 0) await ctx.db.patch("sessionPeople", existing._id, patch);
    const person = await ctx.db.get("sessionPeople", existing._id);
    if (!person) return { error: "The registration could not be saved." };
    return { person };
  }
  const userId = input.userId ?? matchedUser?._id;
  const personId = await ctx.db.insert("sessionPeople", {
    email: input.email,
    displayName: input.displayName,
    createdAt: Date.now(),
    ...(userId ? { userId } : {}),
  });
  const person = await ctx.db.get("sessionPeople", personId);
  if (!person) return { error: "The registration could not be saved." };
  return { person };
}

async function issueClaim(
  ctx: MutationCtx,
  registration: Doc<"sessionRegistrations">,
): Promise<{ token: string; expiresAt: number } | { reused: true; expiresAt: number } | { error: string }> {
  const existing = await ctx.db
    .query("sessionClaimTokens")
    .withIndex("by_registration", (q) => q.eq("registrationId", registration._id))
    .collect();
  const now = Date.now();
  for (const row of existing) {
    if (row.status === "pending" && row.expiresAt <= now) {
      await ctx.db.patch("sessionClaimTokens", row._id, { status: "expired" });
    }
  }
  const active = existing.find((row) => row.status === "pending" && row.expiresAt > now);
  if (active) return { reused: true, expiresAt: active.expiresAt };
  const claimed = existing.find((row) => row.status === "claimed");
  if (claimed || registration.claimStatus === "claimed") {
    return { error: "This registration is already claimed." };
  }
  const token = newToken();
  const expiresAt = now + CLAIM_TTL_MS;
  await ctx.db.insert("sessionClaimTokens", {
    registrationId: registration._id,
    personId: registration.personId,
    tokenHash: await hashToken(token),
    expiresAt,
    status: "pending",
    createdAt: now,
  });
  return { token, expiresAt };
}

export const prepare = mutation({
  args: {},
  returns: v.object({ ready: v.boolean() }),
  handler: async (ctx) => {
    await ensureCatalog(ctx);
    const existing = await ctx.db.query("infoSessions").take(1);
    if (existing.length > 0) return { ready: true };
    const institution = await ctx.db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
      .unique();
    if (!institution) return { ready: false };
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    await ctx.db.insert("infoSessions", {
      institutionId: institution._id,
      title: "Harbor ADN information session",
      programLabel: "ADN",
      startsAt: now + 7 * day,
      endsAt: now + 7 * day + 60 * 60 * 1000,
      location: "Harbor Hall, room 12",
      format: "in_person",
      capacity: 40,
      status: "published",
      checkInOpen: false,
      synthetic: true,
      createdAt: now,
    });
    await ctx.db.insert("infoSessions", {
      institutionId: institution._id,
      title: "Harbor ADN evening information session",
      programLabel: "ADN",
      startsAt: now - 2 * 60 * 60 * 1000,
      endsAt: now - 30 * 60 * 1000,
      location: "Online",
      format: "online",
      capacity: 40,
      status: "published",
      checkInOpen: false,
      synthetic: true,
      createdAt: now,
    });
    return { ready: true };
  },
});

export const listPublished = query({
  args: {},
  returns: v.object({
    sessions: v.array(
      v.object({
        id: v.id("infoSessions"),
        title: v.string(),
        programLabel: v.string(),
        startsAt: v.number(),
        endsAt: v.number(),
        location: v.string(),
        format,
        capacity: v.union(v.number(), v.null()),
        status: v.string(),
        checkInOpen: v.boolean(),
        institutionName: v.string(),
        synthetic: v.boolean(),
      }),
    ),
  }),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("infoSessions")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();
    const sessions = [];
    for (const session of rows.sort((a, b) => a.startsAt - b.startsAt)) {
      sessions.push(publicSession(session, await institutionName(ctx, session.institutionId)));
    }
    return { sessions };
  },
});

export const mine = query({
  args: {},
  returns: v.object({
    status: v.union(
      v.literal("unauthenticated"),
      v.literal("incomplete"),
      v.literal("ready"),
    ),
    registrations: v.array(
      v.object({
        id: v.id("sessionRegistrations"),
        sessionId: v.id("infoSessions"),
        title: v.string(),
        startsAt: v.number(),
        endsAt: v.number(),
        attendance: v.string(),
        claimStatus: v.string(),
        displayName: v.string(),
      }),
    ),
  }),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const, registrations: [] };
    if (access.user.status !== "active") return { status: "incomplete" as const, registrations: [] };
    const person = await findPersonByEmail(ctx, normalizeEmail(access.user.email));
    const byUser = await ctx.db
      .query("sessionRegistrations")
      .withIndex("by_user", (q) => q.eq("userId", access.user._id))
      .collect();
    const byPerson = person
      ? await ctx.db
          .query("sessionRegistrations")
          .withIndex("by_person", (q) => q.eq("personId", person._id))
          .collect()
      : [];
    const seen = new Set<string>();
    const registrations = [];
    for (const row of [...byUser, ...byPerson]) {
      if (seen.has(row._id) || row.status !== "registered") continue;
      if (row.userId && row.userId !== access.user._id) continue;
      if (!row.userId && row.email !== normalizeEmail(access.user.email)) continue;
      seen.add(row._id);
      const session = await ctx.db.get("infoSessions", row.sessionId);
      registrations.push({
        id: row._id,
        sessionId: row.sessionId,
        title: session?.title ?? "Information session",
        startsAt: session?.startsAt ?? 0,
        endsAt: session?.endsAt ?? 0,
        attendance: row.attendance,
        claimStatus: row.claimStatus,
        displayName: row.displayName,
      });
    }
    return { status: "ready" as const, registrations };
  },
});

export const register = mutation({
  args: {
    sessionId: v.id("infoSessions"),
    displayName: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  returns: v.union(
    v.object({
      status: v.literal("registered"),
      registrationId: v.id("sessionRegistrations"),
      claimToken: v.union(v.string(), v.null()),
      claimExpiresAt: v.union(v.number(), v.null()),
      emailSent: v.literal(false),
      alreadyRegistered: v.boolean(),
    }),
    v.object({
      status: v.union(
        v.literal("error"),
        v.literal("incomplete"),
        v.literal("permission-denied"),
        v.literal("unauthenticated"),
      ),
      message: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const session = await ctx.db.get("infoSessions", args.sessionId);
    if (!session || session.status !== "published") {
      return { status: "error" as const, message: "That information session is not open for registration." };
    }
    const access = await loadAccess(ctx);
    let email = "";
    let displayName = args.displayName?.trim() ?? "";
    let userId: Id<"users"> | undefined;
    let accountClaim = false;

    if (access.status === "ready") {
      if (access.user.status !== "active") {
        return { status: "incomplete" as const, message: "Finish creating the account before registering." };
      }
      if (access.permissions.includes("staff.access")) {
        return { status: "permission-denied" as const, message: "Staff accounts register people from the session dashboard." };
      }
      email = normalizeEmail(access.user.email);
      if (args.email && normalizeEmail(args.email) !== email) {
        return { status: "error" as const, message: "Register with the email on this account." };
      }
      displayName = displayName || access.user.displayName || email;
      userId = access.user._id;
      accountClaim = true;
    } else {
      email = normalizeEmail(args.email ?? "");
      if (!EMAIL.test(email)) return { status: "error" as const, message: "Enter a valid email address." };
      if (displayName.length < 2) return { status: "error" as const, message: "Enter the name to register." };
    }

    if (session.capacity !== undefined) {
      const registered = await ctx.db
        .query("sessionRegistrations")
        .withIndex("by_session", (q) => q.eq("sessionId", session._id))
        .collect();
      const active = registered.filter((row) => row.status === "registered");
      const already = active.find((row) => row.email === email);
      if (!already && active.length >= session.capacity) {
        return { status: "error" as const, message: "This session is full." };
      }
    }

    const personResult = await ensurePerson(ctx, { email, displayName, userId });
    if ("error" in personResult) return { status: "permission-denied" as const, message: personResult.error };
    const person = personResult.person;

    const prior = await ctx.db
      .query("sessionRegistrations")
      .withIndex("by_session_person", (q) => q.eq("sessionId", session._id).eq("personId", person._id))
      .unique();

    let registration = prior;
    let alreadyRegistered = false;
    if (prior && prior.status === "registered") {
      alreadyRegistered = true;
      if (userId && !prior.userId) {
        await ctx.db.patch("sessionRegistrations", prior._id, {
          userId,
          claimStatus: "account",
        });
      }
      registration = await ctx.db.get("sessionRegistrations", prior._id);
    } else if (prior) {
      await ctx.db.patch("sessionRegistrations", prior._id, {
        status: "registered",
        displayName,
        ...(userId ? { userId, claimStatus: "account" as const } : {}),
      });
      registration = await ctx.db.get("sessionRegistrations", prior._id);
    } else {
      const registrationId = await ctx.db.insert("sessionRegistrations", {
        sessionId: session._id,
        personId: person._id,
        email,
        displayName,
        status: "registered",
        attendance: "unknown",
        claimStatus: accountClaim ? "account" : person.userId ? "account" : "unclaimed",
        createdAt: Date.now(),
        ...(userId ? { userId } : person.userId ? { userId: person.userId } : {}),
      });
      registration = await ctx.db.get("sessionRegistrations", registrationId);
    }
    if (!registration) return { status: "error" as const, message: "The registration could not be saved." };

    await recordAudit(ctx, "session.registered", `sessionRegistrations:${registration._id}`, userId);

    if (accountClaim || registration.claimStatus !== "unclaimed") {
      return {
        status: "registered" as const,
        registrationId: registration._id,
        claimToken: null,
        claimExpiresAt: null,
        emailSent: false as const,
        alreadyRegistered,
      };
    }

    const claim = await issueClaim(ctx, registration);
    if ("error" in claim) return { status: "error" as const, message: claim.error };
    if ("reused" in claim) {
      return {
        status: "registered" as const,
        registrationId: registration._id,
        claimToken: null,
        claimExpiresAt: claim.expiresAt,
        emailSent: false as const,
        alreadyRegistered: true,
      };
    }
    // Registration email stays unsent. The claim token is returned once so the guest can keep it.
    void externalEffectsEnabled();
    return {
      status: "registered" as const,
      registrationId: registration._id,
      claimToken: claim.token,
      claimExpiresAt: claim.expiresAt,
      emailSent: false as const,
      alreadyRegistered,
    };
  },
});

export const inspectClaim = mutation({
  args: { token: v.string() },
  returns: v.object({
    status: v.union(
      v.literal("valid"),
      v.literal("expired"),
      v.literal("reused"),
      v.literal("error"),
    ),
    message: v.string(),
    email: v.union(v.string(), v.null()),
  }),
  handler: async (ctx, args) => {
    const token = args.token.trim();
    if (!token) return { status: "error" as const, message: "Enter the claim token.", email: null };
    const tokenHash = await hashToken(token);
    const row = await ctx.db
      .query("sessionClaimTokens")
      .withIndex("by_token", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!row) return { status: "error" as const, message: "That claim token is not valid.", email: null };
    if (row.status === "claimed") {
      return { status: "reused" as const, message: "That claim token has already been used.", email: null };
    }
    if (row.status !== "pending" || row.expiresAt <= Date.now()) {
      if (row.status === "pending") await ctx.db.patch("sessionClaimTokens", row._id, { status: "expired" });
      return { status: "expired" as const, message: "That claim token has expired.", email: null };
    }
    const registration = await ctx.db.get("sessionRegistrations", row.registrationId);
    return {
      status: "valid" as const,
      message: "This claim token is ready.",
      email: registration?.email ?? null,
    };
  },
});

export const claim = mutation({
  args: { token: v.string() },
  returns: v.union(
    v.object({
      status: v.literal("claimed"),
      registrationId: v.id("sessionRegistrations"),
      personId: v.id("sessionPeople"),
    }),
    v.object({
      status: v.union(
        v.literal("expired"),
        v.literal("reused"),
        v.literal("error"),
        v.literal("unauthenticated"),
        v.literal("incomplete"),
        v.literal("permission-denied"),
      ),
      message: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") {
      return { status: "unauthenticated" as const, message: "Sign in with the registration email to claim it." };
    }
    if (access.user.status !== "active") {
      return { status: "incomplete" as const, message: "Finish creating the account before claiming this registration." };
    }
    const token = args.token.trim();
    const tokenHash = await hashToken(token);
    const row = await ctx.db
      .query("sessionClaimTokens")
      .withIndex("by_token", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!row) return { status: "error" as const, message: "That claim token is not valid." };
    if (row.status === "claimed") {
      return { status: "reused" as const, message: "That claim token has already been used." };
    }
    if (row.status !== "pending" || row.expiresAt <= Date.now()) {
      if (row.status === "pending") await ctx.db.patch("sessionClaimTokens", row._id, { status: "expired" });
      return { status: "expired" as const, message: "That claim token has expired." };
    }
    const registration = await ctx.db.get("sessionRegistrations", row.registrationId);
    const person = await ctx.db.get("sessionPeople", row.personId);
    if (!registration || !person) return { status: "error" as const, message: "That registration is no longer available." };
    const email = normalizeEmail(access.user.email);
    if (registration.email !== email || person.email !== email) {
      return { status: "permission-denied" as const, message: "Sign in with the email used for this registration." };
    }
    if (person.userId && person.userId !== access.user._id) {
      return { status: "permission-denied" as const, message: "This registration already belongs to another account." };
    }
    const sameEmailUser = await findUserByEmail(ctx, email);
    if (sameEmailUser && sameEmailUser._id !== access.user._id) {
      return { status: "permission-denied" as const, message: "This email already belongs to another account." };
    }

    await ctx.db.patch("sessionPeople", person._id, { userId: access.user._id });
    const registrations = await ctx.db
      .query("sessionRegistrations")
      .withIndex("by_person", (q) => q.eq("personId", person._id))
      .collect();
    for (const item of registrations) {
      if (item.userId && item.userId !== access.user._id) continue;
      await ctx.db.patch("sessionRegistrations", item._id, {
        userId: access.user._id,
        claimStatus: "claimed",
      });
    }
    await ctx.db.patch("sessionClaimTokens", row._id, {
      status: "claimed",
      claimedBy: access.user._id,
      claimedAt: Date.now(),
    });
    const others = await ctx.db
      .query("sessionClaimTokens")
      .withIndex("by_person", (q) => q.eq("personId", person._id))
      .collect();
    for (const other of others) {
      if (other._id !== row._id && other.status === "pending") {
        await ctx.db.patch("sessionClaimTokens", other._id, { status: "revoked" });
      }
    }
    await recordAudit(ctx, "session.claimed", `sessionPeople:${person._id}`, access.user._id);
    return { status: "claimed" as const, registrationId: registration._id, personId: person._id };
  },
});

export const markAttendance = mutation({
  args: {
    code: v.string(),
    claimToken: v.optional(v.string()),
  },
  returns: v.union(
    v.object({
      status: v.literal("present"),
      registrationId: v.id("sessionRegistrations"),
      attendance: v.literal("present"),
    }),
    v.object({
      status: v.union(
        v.literal("expired"),
        v.literal("reused"),
        v.literal("error"),
        v.literal("unauthenticated"),
        v.literal("incomplete"),
        v.literal("permission-denied"),
      ),
      message: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const code = readQrToken(args.code);
    if (!code) return { status: "error" as const, message: "Enter the check-in code." };
    const tokenHash = await hashToken(code);
    const session = await ctx.db
      .query("infoSessions")
      .withIndex("by_checkin_token", (q) => q.eq("checkInTokenHash", tokenHash))
      .unique();
    if (!session) {
      const previous = await ctx.db.query("sessionAttendanceUses").collect();
      const used = previous.find((row) => row.tokenHash === tokenHash);
      if (used) return { status: "expired" as const, message: "That check-in code is no longer active." };
      return { status: "error" as const, message: "That check-in code is not valid." };
    }
    if (!session.checkInOpen || !session.checkInExpiresAt || session.checkInExpiresAt <= Date.now()) {
      return { status: "expired" as const, message: "That check-in code has expired." };
    }
    if (Date.now() < session.endsAt - CHECKIN_OPENS_BEFORE_END_MS) {
      return { status: "error" as const, message: "Attendance opens at the end of the session." };
    }

    let registration: Doc<"sessionRegistrations"> | null = null;
    const access = await loadAccess(ctx);
    if (args.claimToken?.trim()) {
      const claimHash = await hashToken(args.claimToken.trim());
      const claim = await ctx.db
        .query("sessionClaimTokens")
        .withIndex("by_token", (q) => q.eq("tokenHash", claimHash))
        .unique();
      if (!claim) return { status: "error" as const, message: "That claim token is not valid." };
      if (claim.status === "claimed") {
        return { status: "reused" as const, message: "That claim token has already been used." };
      }
      if (claim.status !== "pending" || claim.expiresAt <= Date.now()) {
        return { status: "expired" as const, message: "That claim token has expired." };
      }
      registration = await ctx.db.get("sessionRegistrations", claim.registrationId);
    } else if (access.status === "ready") {
      if (access.user.status !== "active") {
        return { status: "incomplete" as const, message: "Finish creating the account before checking in." };
      }
      const email = normalizeEmail(access.user.email);
      const rows = await ctx.db
        .query("sessionRegistrations")
        .withIndex("by_session", (q) => q.eq("sessionId", session._id))
        .collect();
      registration =
        rows.find((row) => row.status === "registered" && (row.userId === access.user._id || row.email === email)) ?? null;
      if (registration?.userId && registration.userId !== access.user._id) {
        return { status: "permission-denied" as const, message: "This registration belongs to another account." };
      }
    } else {
      return { status: "unauthenticated" as const, message: "Sign in, or enter the claim token from registration." };
    }

    if (!registration || registration.sessionId !== session._id || registration.status !== "registered") {
      return { status: "error" as const, message: "No registration for this session matches that person." };
    }

    const used = await ctx.db
      .query("sessionAttendanceUses")
      .withIndex("by_registration_token", (q) =>
        q.eq("registrationId", registration!._id).eq("tokenHash", tokenHash),
      )
      .unique();
    if (used || registration.attendance === "present") {
      if (!used) {
        await ctx.db.insert("sessionAttendanceUses", {
          sessionId: session._id,
          registrationId: registration._id,
          tokenHash,
          usedAt: Date.now(),
        });
      }
      return { status: "reused" as const, message: "Attendance is already marked for this check-in code." };
    }

    await ctx.db.insert("sessionAttendanceUses", {
      sessionId: session._id,
      registrationId: registration._id,
      tokenHash,
      usedAt: Date.now(),
    });
    await ctx.db.patch("sessionRegistrations", registration._id, {
      attendance: "present",
      attendanceMarkedAt: Date.now(),
      attendanceMethod: "qr",
    });
    await recordAudit(
      ctx,
      "session.attendance",
      `sessionRegistrations:${registration._id}`,
      access.status === "ready" ? access.user._id : undefined,
    );
    return { status: "present" as const, registrationId: registration._id, attendance: "present" as const };
  },
});

export const staffDashboard = query({
  args: {},
  returns: v.object({
    status: v.union(
      v.literal("unauthenticated"),
      v.literal("incomplete"),
      v.literal("permission-denied"),
      v.literal("ready"),
    ),
    sessions: v.array(
      v.object({
        id: v.id("infoSessions"),
        title: v.string(),
        programLabel: v.string(),
        startsAt: v.number(),
        endsAt: v.number(),
        location: v.string(),
        format,
        status: v.string(),
        checkInOpen: v.boolean(),
        institutionName: v.string(),
        registered: v.number(),
        present: v.number(),
      }),
    ),
  }),
  handler: async (ctx) => {
    const staff = await staffInstitutionId(ctx);
    if (!staff.ok) return { status: staff.reason, sessions: [] };
    const rows = staff.founder
      ? await ctx.db.query("infoSessions").collect()
      : staff.institutionId
        ? await ctx.db
            .query("infoSessions")
            .withIndex("by_institution", (q) => q.eq("institutionId", staff.institutionId!))
            .collect()
        : [];
    const sessions = [];
    for (const session of rows.sort((a, b) => a.startsAt - b.startsAt)) {
      const registrations = await ctx.db
        .query("sessionRegistrations")
        .withIndex("by_session", (q) => q.eq("sessionId", session._id))
        .collect();
      const active = registrations.filter((row) => row.status === "registered");
      sessions.push({
        id: session._id,
        title: session.title,
        programLabel: session.programLabel,
        startsAt: session.startsAt,
        endsAt: session.endsAt,
        location: session.location,
        format: session.format,
        status: session.status,
        checkInOpen: session.checkInOpen,
        institutionName: await institutionName(ctx, session.institutionId),
        registered: active.length,
        present: active.filter((row) => row.attendance === "present").length,
      });
    }
    return { status: "ready" as const, sessions };
  },
});

export const roster = query({
  args: { sessionId: v.id("infoSessions") },
  returns: v.object({
    status: v.union(
      v.literal("unauthenticated"),
      v.literal("incomplete"),
      v.literal("permission-denied"),
      v.literal("ready"),
      v.literal("error"),
    ),
    rows: v.array(
      v.object({
        id: v.id("sessionRegistrations"),
        displayName: v.string(),
        email: v.string(),
        attendance: v.string(),
        claimStatus: v.string(),
        attendanceMethod: v.union(v.string(), v.null()),
      }),
    ),
    corrections: v.array(
      v.object({
        id: v.id("sessionAttendanceCorrections"),
        registrationId: v.id("sessionRegistrations"),
        previous: v.string(),
        next: v.string(),
        note: v.string(),
        createdAt: v.number(),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const staff = await staffInstitutionId(ctx);
    if (!staff.ok) return { status: staff.reason, rows: [], corrections: [] };
    const session = await ctx.db.get("infoSessions", args.sessionId);
    if (!session) return { status: "error" as const, rows: [], corrections: [] };
    if (!canManageSession(staff, session)) return { status: "permission-denied" as const, rows: [], corrections: [] };
    const registrations = await ctx.db
      .query("sessionRegistrations")
      .withIndex("by_session", (q) => q.eq("sessionId", session._id))
      .collect();
    const corrections = await ctx.db
      .query("sessionAttendanceCorrections")
      .withIndex("by_session", (q) => q.eq("sessionId", session._id))
      .collect();
    return {
      status: "ready" as const,
      rows: registrations
        .filter((row) => row.status === "registered")
        .map((row) => ({
          id: row._id,
          displayName: row.displayName,
          email: row.email,
          attendance: row.attendance,
          claimStatus: row.claimStatus,
          attendanceMethod: row.attendanceMethod ?? null,
        })),
      corrections: corrections.map((row) => ({
        id: row._id,
        registrationId: row.registrationId,
        previous: row.previous,
        next: row.next,
        note: row.note,
        createdAt: row.createdAt,
      })),
    };
  },
});

export const createSession = mutation({
  args: {
    title: v.string(),
    programLabel: v.string(),
    startsAt: v.number(),
    endsAt: v.number(),
    location: v.string(),
    format,
    capacity: v.optional(v.number()),
    institutionId: v.optional(v.id("institutions")),
  },
  returns: v.union(
    v.object({ status: v.literal("created"), sessionId: v.id("infoSessions") }),
    v.object({
      status: v.union(v.literal("error"), v.literal("unauthenticated"), v.literal("incomplete"), v.literal("permission-denied")),
      message: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const staff = await staffInstitutionId(ctx);
    if (!staff.ok) {
      return {
        status: staff.reason,
        message: staff.reason === "permission-denied" ? "You do not have access to manage sessions." : "Sign in to continue.",
      };
    }
    const title = args.title.trim();
    if (title.length < 2) return { status: "error" as const, message: "Enter a session title." };
    if (!(args.endsAt > args.startsAt)) return { status: "error" as const, message: "The session must end after it starts." };
    let institutionId = staff.institutionId;
    if (staff.founder && args.institutionId) institutionId = args.institutionId;
    if (!institutionId) {
      const harbor = await ctx.db
        .query("institutions")
        .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
        .unique();
      institutionId = harbor?._id ?? null;
    }
    if (!institutionId) return { status: "error" as const, message: "No institution is available for this session." };
    if (!staff.founder && staff.institutionId !== institutionId) {
      return { status: "permission-denied" as const, message: "You can manage sessions for your institution only." };
    }
    const sessionId = await ctx.db.insert("infoSessions", {
      institutionId,
      title,
      programLabel: args.programLabel.trim() || "Program",
      startsAt: args.startsAt,
      endsAt: args.endsAt,
      location: args.location.trim() || "To be announced",
      format: args.format,
      status: "draft",
      checkInOpen: false,
      synthetic: true,
      createdBy: staff.userId,
      createdAt: Date.now(),
      ...(args.capacity !== undefined ? { capacity: args.capacity } : {}),
    });
    await recordAudit(ctx, "session.created", `infoSessions:${sessionId}`, staff.userId);
    return { status: "created" as const, sessionId };
  },
});

export const publishSession = mutation({
  args: { sessionId: v.id("infoSessions") },
  returns: v.union(
    v.object({ status: v.literal("published") }),
    v.object({
      status: v.union(v.literal("error"), v.literal("unauthenticated"), v.literal("incomplete"), v.literal("permission-denied")),
      message: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const staff = await staffInstitutionId(ctx);
    if (!staff.ok) {
      return {
        status: staff.reason,
        message: staff.reason === "permission-denied" ? "You do not have access to manage sessions." : "Sign in to continue.",
      };
    }
    const session = await ctx.db.get("infoSessions", args.sessionId);
    if (!session) return { status: "error" as const, message: "That session was not found." };
    if (!canManageSession(staff, session)) {
      return { status: "permission-denied" as const, message: "You can manage sessions for your institution only." };
    }
    await ctx.db.patch("infoSessions", session._id, { status: "published" });
    await recordAudit(ctx, "session.published", `infoSessions:${session._id}`, staff.userId);
    return { status: "published" as const };
  },
});

export const openCheckIn = mutation({
  args: { sessionId: v.id("infoSessions") },
  returns: v.union(
    v.object({
      status: v.literal("open"),
      token: v.string(),
      expiresAt: v.number(),
      payload: v.string(),
    }),
    v.object({
      status: v.union(v.literal("error"), v.literal("unauthenticated"), v.literal("incomplete"), v.literal("permission-denied")),
      message: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const staff = await staffInstitutionId(ctx);
    if (!staff.ok) {
      return {
        status: staff.reason,
        message: staff.reason === "permission-denied" ? "You do not have access to manage sessions." : "Sign in to continue.",
      };
    }
    const session = await ctx.db.get("infoSessions", args.sessionId);
    if (!session) return { status: "error" as const, message: "That session was not found." };
    if (!canManageSession(staff, session)) {
      return { status: "permission-denied" as const, message: "You can manage sessions for your institution only." };
    }
    if (session.status !== "published") return { status: "error" as const, message: "Publish the session before opening attendance." };
    if (Date.now() < session.endsAt - CHECKIN_OPENS_BEFORE_END_MS) {
      return { status: "error" as const, message: "Attendance opens at the end of the session." };
    }
    const token = newToken();
    const expiresAt = Date.now() + CHECKIN_TTL_MS;
    await ctx.db.patch("infoSessions", session._id, {
      checkInOpen: true,
      checkInTokenHash: await hashToken(token),
      checkInExpiresAt: expiresAt,
    });
    await recordAudit(ctx, "session.checkin_opened", `infoSessions:${session._id}`, staff.userId);
    return {
      status: "open" as const,
      token,
      expiresAt,
      payload: `continua-session:${token}`,
    };
  },
});

export const correctAttendance = mutation({
  args: {
    registrationId: v.id("sessionRegistrations"),
    attendance,
    note: v.string(),
  },
  returns: v.union(
    v.object({ status: v.literal("corrected"), attendance }),
    v.object({
      status: v.union(
        v.literal("error"),
        v.literal("unauthenticated"),
        v.literal("incomplete"),
        v.literal("permission-denied"),
      ),
      message: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const staff = await staffInstitutionId(ctx);
    if (!staff.ok) {
      return {
        status: staff.reason,
        message:
          staff.reason === "permission-denied"
            ? "You do not have access to correct attendance."
            : "Sign in to continue.",
      };
    }
    const note = args.note.trim();
    if (note.length < 8) return { status: "error" as const, message: "Write an audit note of at least 8 characters." };
    const registration = await ctx.db.get("sessionRegistrations", args.registrationId);
    if (!registration) return { status: "error" as const, message: "That registration was not found." };
    const session = await ctx.db.get("infoSessions", registration.sessionId);
    if (!session) return { status: "error" as const, message: "That session was not found." };
    if (!canManageSession(staff, session)) {
      return { status: "permission-denied" as const, message: "You can correct attendance for your institution only." };
    }
    await ctx.db.insert("sessionAttendanceCorrections", {
      registrationId: registration._id,
      sessionId: session._id,
      actorUserId: staff.userId,
      previous: registration.attendance,
      next: args.attendance,
      note,
      createdAt: Date.now(),
    });
    await ctx.db.patch("sessionRegistrations", registration._id, {
      attendance: args.attendance,
      attendanceMarkedAt: Date.now(),
      attendanceMethod: "staff",
    });
    await recordAudit(ctx, "session.attendance_corrected", `sessionRegistrations:${registration._id}`, staff.userId);
    return { status: "corrected" as const, attendance: args.attendance };
  },
});
