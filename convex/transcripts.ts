import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { externalEffectsEnabled } from "./lib/effects";
import { matchTranscript, normalizeEmail, type InboundTranscript } from "./lib/transcriptMatch";
import { ensureCatalog } from "./lib/catalog";

const inboundArgs = {
  messageKey: v.string(),
  fromAddress: v.string(),
  subject: v.string(),
  claimedStudentEmail: v.string(),
  claimedStudentName: v.string(),
  claimedStudentIdentifier: v.string(),
  institutionName: v.string(),
  claimedKind: v.union(v.literal("official"), v.literal("unofficial")),
  deliveryProof: v.union(v.literal("simulated-channel-token"), v.literal("none")),
  attachmentName: v.string(),
};

const denied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

async function staffUserIds(ctx: QueryCtx | MutationCtx): Promise<Id<"users">[]> {
  const memberships = await ctx.db.query("memberships").collect();
  return memberships
    .filter((row) => row.status === "active" && row.roleKey !== "student")
    .map((row) => row.userId);
}

async function notify(
  ctx: MutationCtx,
  userId: Id<"users">,
  kind: string,
  title: string,
  body: string,
  relatedId: string,
): Promise<void> {
  await ctx.db.insert("inAppNotifications", {
    userId,
    kind,
    title,
    body,
    read: false,
    relatedId,
    createdAt: Date.now(),
  });
}

async function identities(ctx: QueryCtx | MutationCtx) {
  const profiles = await ctx.db.query("studentProfiles").collect();
  const rows = [];
  for (const profile of profiles) {
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", profile.userId))
      .collect();
    const activeStudent = memberships.some((row) => row.status === "active" && row.roleKey === "student");
    const user = await ctx.db.get("users", profile.userId);
    rows.push({
      userId: profile.userId,
      legalName: profile.legalName,
      email: profile.email,
      studentIdentifier: profile.studentIdentifier,
      activeStudent: activeStudent && user?.status === "active",
    });
  }
  return rows;
}

async function processInbound(
  ctx: MutationCtx,
  message: InboundTranscript,
  actorUserId?: Id<"users">,
) {
  const existing = await ctx.db
    .query("transcriptMessages")
    .withIndex("by_message_key", (q) => q.eq("messageKey", message.messageKey.trim()))
    .unique();
  if (existing) {
    return {
      status: existing.status,
      messageId: existing._id,
      documentKind: existing.documentKind,
      officialProven: existing.officialProven,
      reason: existing.quarantineReason ?? "This message was already received.",
      duplicate: true as const,
    };
  }

  const students = await identities(ctx);
  const decision = matchTranscript(
    { ...message, messageKey: message.messageKey.trim() },
    students.map((student) => ({ ...student, userId: student.userId })),
  );

  const messageId = await ctx.db.insert("transcriptMessages", {
    messageKey: message.messageKey.trim() || `missing-${Date.now()}`,
    fromAddress: message.fromAddress,
    subject: message.subject,
    claimedStudentEmail: message.claimedStudentEmail,
    claimedStudentName: message.claimedStudentName,
    claimedStudentIdentifier: message.claimedStudentIdentifier,
    institutionName: message.institutionName,
    claimedKind: message.claimedKind,
    deliveryProof: message.deliveryProof,
    attachmentName: message.attachmentName,
    status: decision.status,
    documentKind: decision.documentKind,
    officialProven: decision.officialProven,
    matchedUserId: decision.status === "matched" ? (decision.userId as Id<"users">) : undefined,
    quarantineReason: decision.status === "matched" ? undefined : decision.reason,
    senderTrustedAlone: false,
    receivedAt: Date.now(),
  });

  await ctx.db.insert("provenanceEvents", {
    messageId,
    actorUserId,
    action: "transcript.received",
    detail: `Simulated inbound message recorded. Sender ${normalizeEmail(message.fromAddress)} is not treated as official proof.`,
    nextKind: decision.documentKind,
    createdAt: Date.now(),
  });

  if (decision.status === "matched") {
    const userId = decision.userId as Id<"users">;
    const verified = await ctx.db
      .query("transcriptDocuments")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const locked = verified.find((doc) => doc.staffVerified && doc.institutionName === message.institutionName);

    const documentId = await ctx.db.insert("transcriptDocuments", {
      userId,
      messageId,
      kind: decision.documentKind,
      provenance: decision.documentKind === "official" ? "official_intake" : "unofficial_intake",
      institutionName: message.institutionName,
      attachmentName: message.attachmentName,
      staffVerified: false,
      createdAt: Date.now(),
    });
    await ctx.db.patch("transcriptMessages", messageId, { matchedDocumentId: documentId });
    await ctx.db.insert("provenanceEvents", {
      documentId,
      messageId,
      userId,
      actorUserId,
      action: locked ? "transcript.received-without-overwrite" : "transcript.attached",
      detail: locked
        ? "A staff-verified record was left unchanged. The new document was attached beside it."
        : decision.reason,
      previousKind: locked?.kind,
      nextKind: decision.documentKind,
      createdAt: Date.now(),
    });
    await notify(
      ctx,
      userId,
      "transcript.matched",
      decision.documentKind === "official" ? "Official transcript attached" : "Unofficial transcript attached",
      decision.documentKind === "official"
        ? "An official transcript was matched to your record."
        : "A transcript was matched to your record and remains unofficial.",
      messageId,
    );
  } else {
    const candidate =
      decision.status === "incomplete-identity"
        ? decision.candidateUserId
        : decision.status === "quarantined"
          ? decision.candidateUserId
          : undefined;
    await ctx.db.insert("provenanceEvents", {
      messageId,
      userId: candidate as Id<"users"> | undefined,
      actorUserId,
      action: decision.status === "error" ? "transcript.error" : "transcript.quarantined",
      detail: decision.reason,
      nextKind: "unconfirmed",
      createdAt: Date.now(),
    });
    for (const staffId of await staffUserIds(ctx)) {
      await notify(
        ctx,
        staffId,
        "transcript.exception",
        decision.status === "incomplete-identity" ? "Transcript identity is incomplete" : "Transcript quarantined",
        decision.reason,
        messageId,
      );
    }
  }

  await recordAudit(ctx, `transcript.${decision.status}`, messageId, actorUserId);
  return {
    status: decision.status,
    messageId,
    documentKind: decision.documentKind,
    officialProven: decision.officialProven,
    reason: decision.reason,
    duplicate: false as const,
    externalEffects: externalEffectsEnabled(),
  };
}

export const receiveSimulated = mutation({
  args: inboundArgs,
  returns: v.union(
    denied,
    v.object({ status: v.literal("external-effects-blocked") }),
    v.object({
      status: v.union(
        v.literal("matched"),
        v.literal("quarantined"),
        v.literal("incomplete-identity"),
        v.literal("error"),
      ),
      messageId: v.id("transcriptMessages"),
      documentKind: v.union(v.literal("official"), v.literal("unofficial"), v.literal("unconfirmed")),
      officialProven: v.boolean(),
      reason: v.string(),
      duplicate: v.boolean(),
      externalEffects: v.optional(v.boolean()),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "transcripts.review");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    if (externalEffectsEnabled()) {
      return { status: "external-effects-blocked" as const };
    }
    await ensureCatalog(ctx);
    return await processInbound(ctx, args, check.userId);
  },
});

export const seedSyntheticDirectory = mutation({
  args: {},
  returns: v.union(denied, v.object({ status: v.literal("ready"), created: v.number() })),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "transcripts.review");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    await ensureCatalog(ctx);
    const seeds = [
      { email: "avery.chen@example.test", legalName: "Avery Chen", studentIdentifier: "HC-1001" },
      { email: "samira.patel@example.test", legalName: "Samira Patel", studentIdentifier: "HC-1002" },
    ];
    let created = 0;
    for (const seed of seeds) {
      const existing = await ctx.db
        .query("studentProfiles")
        .withIndex("by_email", (q) => q.eq("email", seed.email))
        .unique();
      if (existing) continue;
      const userId = await ctx.db.insert("users", {
        email: seed.email,
        displayName: seed.legalName,
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("memberships", {
        userId,
        roleKey: "student",
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("studentProfiles", {
        userId,
        legalName: seed.legalName,
        email: seed.email,
        studentIdentifier: seed.studentIdentifier,
        institutionSlug: "harbor-college",
        synthetic: true,
      });
      created += 1;
    }

    const access = await loadAccess(ctx);
    if (access.status === "ready" && access.roleKey === "student") {
      // Staff seed path only. Students do not create directory rows here.
    }
    return { status: "ready" as const, created };
  },
});

export const confirmMatch = mutation({
  args: {
    messageId: v.id("transcriptMessages"),
    studentEmail: v.string(),
  },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("matched"),
      documentKind: v.union(v.literal("official"), v.literal("unofficial")),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "transcripts.review");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const message = await ctx.db.get("transcriptMessages", args.messageId);
    if (!message) return { status: "error" as const, message: "That transcript message was not found." };
    if (message.status === "matched") return { status: "error" as const, message: "This message is already attached." };
    if (message.status === "error") return { status: "error" as const, message: "A malformed message cannot be attached." };

    const email = normalizeEmail(args.studentEmail);
    const profile = await ctx.db
      .query("studentProfiles")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (!profile) return { status: "error" as const, message: "No synthetic student uses that email." };

    const official = message.claimedKind === "official" && message.deliveryProof === "simulated-channel-token";
    const documentKind = official ? ("official" as const) : ("unofficial" as const);
    const documentId = await ctx.db.insert("transcriptDocuments", {
      userId: profile.userId,
      messageId: message._id,
      kind: documentKind,
      provenance: "staff_correction",
      institutionName: message.institutionName,
      attachmentName: message.attachmentName,
      staffVerified: false,
      createdAt: Date.now(),
    });
    await ctx.db.patch("transcriptMessages", message._id, {
      status: "matched",
      matchedUserId: profile.userId,
      matchedDocumentId: documentId,
      documentKind,
      officialProven: official,
      quarantineReason: undefined,
    });
    await ctx.db.insert("provenanceEvents", {
      documentId,
      messageId: message._id,
      userId: profile.userId,
      actorUserId: check.userId,
      action: "transcript.staff-confirmed",
      detail: official
        ? "Staff confirmed the student match. Official status still depends on delivery proof."
        : "Staff confirmed the student match. The document stays unofficial because delivery was not proven.",
      previousKind: message.documentKind,
      nextKind: documentKind,
      createdAt: Date.now(),
    });
    await notify(
      ctx,
      profile.userId,
      "transcript.matched",
      documentKind === "official" ? "Official transcript attached" : "Transcript attached as unofficial",
      "Staff confirmed the match for a quarantined transcript.",
      message._id,
    );
    await recordAudit(ctx, "transcript.staffConfirmed", message._id, check.userId);
    return { status: "matched" as const, documentKind };
  },
});

const queueItem = v.object({
  id: v.id("transcriptMessages"),
  messageKey: v.string(),
  fromAddress: v.string(),
  subject: v.string(),
  claimedStudentEmail: v.string(),
  claimedStudentName: v.string(),
  claimedStudentIdentifier: v.string(),
  institutionName: v.string(),
  claimedKind: v.union(v.literal("official"), v.literal("unofficial")),
  deliveryProof: v.union(v.literal("simulated-channel-token"), v.literal("none")),
  attachmentName: v.string(),
  status: v.union(
    v.literal("matched"),
    v.literal("quarantined"),
    v.literal("incomplete-identity"),
    v.literal("error"),
  ),
  documentKind: v.union(v.literal("official"), v.literal("unofficial"), v.literal("unconfirmed")),
  officialProven: v.boolean(),
  quarantineReason: v.union(v.string(), v.null()),
  receivedAt: v.number(),
});

export const exceptionQueue = query({
  args: {},
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      items: v.array(queueItem),
      notifications: v.array(
        v.object({
          id: v.id("inAppNotifications"),
          title: v.string(),
          body: v.string(),
          read: v.boolean(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    if (access.user.status !== "active") return { status: "incomplete" as const };
    const check = await requirePermission(ctx, "transcripts.review");
    if (!check.ok) {
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      return { status: "permission-denied" as const };
    }
    const items = await ctx.db.query("transcriptMessages").collect();
    items.sort((a, b) => b.receivedAt - a.receivedAt);
    const notes = await ctx.db
      .query("inAppNotifications")
      .withIndex("by_user", (q) => q.eq("userId", check.userId))
      .collect();
    return {
      status: "ready" as const,
      items: items.map((item) => ({
        id: item._id,
        messageKey: item.messageKey,
        fromAddress: item.fromAddress,
        subject: item.subject,
        claimedStudentEmail: item.claimedStudentEmail,
        claimedStudentName: item.claimedStudentName,
        claimedStudentIdentifier: item.claimedStudentIdentifier,
        institutionName: item.institutionName,
        claimedKind: item.claimedKind,
        deliveryProof: item.deliveryProof,
        attachmentName: item.attachmentName,
        status: item.status,
        documentKind: item.documentKind,
        officialProven: item.officialProven,
        quarantineReason: item.quarantineReason ?? null,
        receivedAt: item.receivedAt,
      })),
      notifications: notes.map((note) => ({
        id: note._id,
        title: note.title,
        body: note.body,
        read: note.read,
      })),
    };
  },
});

export const ownDeliveries = query({
  args: {},
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      deliveries: v.array(
        v.object({
          id: v.id("transcriptMessages"),
          subject: v.string(),
          institutionName: v.string(),
          status: v.string(),
          documentKind: v.string(),
          officialProven: v.boolean(),
          attachmentName: v.string(),
        }),
      ),
      documents: v.array(
        v.object({
          id: v.id("transcriptDocuments"),
          kind: v.union(v.literal("official"), v.literal("unofficial")),
          provenance: v.string(),
          institutionName: v.string(),
          attachmentName: v.string(),
          staffVerified: v.boolean(),
        }),
      ),
      history: v.array(
        v.object({
          id: v.id("provenanceEvents"),
          action: v.string(),
          detail: v.string(),
          createdAt: v.number(),
        }),
      ),
      notifications: v.array(
        v.object({
          id: v.id("inAppNotifications"),
          title: v.string(),
          body: v.string(),
          read: v.boolean(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    if (access.user.status !== "active") return { status: "incomplete" as const };
    if (access.roleKey !== "student") return { status: "permission-denied" as const };

    const deliveries = await ctx.db
      .query("transcriptMessages")
      .withIndex("by_matched_user", (q) => q.eq("matchedUserId", access.user._id))
      .collect();
    const documents = await ctx.db
      .query("transcriptDocuments")
      .withIndex("by_user", (q) => q.eq("userId", access.user._id))
      .collect();
    const history = await ctx.db
      .query("provenanceEvents")
      .withIndex("by_user", (q) => q.eq("userId", access.user._id))
      .collect();
    const notifications = await ctx.db
      .query("inAppNotifications")
      .withIndex("by_user", (q) => q.eq("userId", access.user._id))
      .collect();
    return {
      status: "ready" as const,
      deliveries: deliveries.map((item) => ({
        id: item._id,
        subject: item.subject,
        institutionName: item.institutionName,
        status: item.status,
        documentKind: item.documentKind,
        officialProven: item.officialProven,
        attachmentName: item.attachmentName,
      })),
      documents: documents.map((doc) => ({
        id: doc._id,
        kind: doc.kind,
        provenance: doc.provenance,
        institutionName: doc.institutionName,
        attachmentName: doc.attachmentName,
        staffVerified: doc.staffVerified,
      })),
      history: history
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((event) => ({
          id: event._id,
          action: event.action,
          detail: event.detail,
          createdAt: event.createdAt,
        })),
      notifications: notifications.map((note) => ({
        id: note._id,
        title: note.title,
        body: note.body,
        read: note.read,
      })),
    };
  },
});

export const messageHistory = query({
  args: { messageId: v.id("transcriptMessages") },
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      events: v.array(
        v.object({
          action: v.string(),
          detail: v.string(),
          createdAt: v.number(),
        }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "transcripts.review");
    if (!check.ok) {
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      return { status: "permission-denied" as const };
    }
    const events = await ctx.db
      .query("provenanceEvents")
      .withIndex("by_message", (q) => q.eq("messageId", args.messageId))
      .collect();
    return {
      status: "ready" as const,
      events: events.map((event) => ({
        action: event.action,
        detail: event.detail,
        createdAt: event.createdAt,
      })),
    };
  },
});
