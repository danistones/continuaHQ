import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { recordAudit } from "./lib/access";
import { externalEffectsEnabled } from "./lib/effects";
import {
  ensureMessengerCatalog,
  inboxForInstitution,
  loadMessengerActor,
  messageVisibleToStudent,
  normalizeTrack,
  trackAllowed,
  validateBody,
  validateSubject,
} from "./lib/messages";
import { isStaffRole } from "./lib/roles";

const queueValidator = v.union(
  v.literal("program"),
  v.literal("counselor"),
  v.literal("admissions"),
);

const denied = v.object({
  status: v.union(
    v.literal("unauthenticated"),
    v.literal("incomplete"),
    v.literal("permission-denied"),
  ),
});

const writeResult = v.union(
  denied,
  v.object({ status: v.literal("error"), message: v.string() }),
  v.object({ status: v.literal("missing-track"), message: v.string() }),
  v.object({
    status: v.literal("ok"),
    threadId: v.id("messageThreads"),
    messageId: v.optional(v.id("programMessages")),
  }),
);

function deny(reason: "unauthenticated" | "incomplete" | "permission-denied") {
  return { status: reason };
}

async function tracksFor(ctx: QueryCtx | MutationCtx, institutionId: Id<"institutions">) {
  const rows = await ctx.db
    .query("programTracks")
    .withIndex("by_institution", (q) => q.eq("institutionId", institutionId))
    .collect();
  return rows.map((row) => ({ key: row.key, label: row.label }));
}

function publicMessage(message: Doc<"programMessages">) {
  return {
    id: message._id,
    threadId: message.threadId,
    trackKey: message.trackKey,
    trackMissing: message.trackKey.trim().length === 0,
    authorKind: message.authorKind,
    authorName: message.authorName,
    body: message.body,
    status: message.status,
    createdAt: message.createdAt,
  };
}

function publicThread(thread: Doc<"messageThreads">, studentName: string, collegeName: string) {
  return {
    id: thread._id,
    institutionId: thread.institutionId,
    collegeName,
    studentName,
    trackKey: thread.trackKey,
    trackMissing: thread.trackKey.trim().length === 0,
    subject: thread.subject,
    queue: thread.queue,
    status: thread.status,
    referralTag: thread.referralTag ?? null,
    referralNote: thread.referralNote ?? null,
    explicitShare: thread.explicitShare ?? false,
    updatedAt: thread.updatedAt,
  };
}

export const prepare = mutation({
  args: {},
  returns: v.union(denied, v.object({ status: v.literal("ready") })),
  handler: async (ctx) => {
    const actor = await loadMessengerActor(ctx, "messages.read");
    if (!actor.ok) return deny(actor.reason);
    await ensureMessengerCatalog(ctx);
    return { status: "ready" as const };
  },
});

export const workspace = query({
  args: {
    institutionId: v.optional(v.id("institutions")),
    threadId: v.optional(v.id("messageThreads")),
    trackKey: v.optional(v.string()),
    queue: v.optional(queueValidator),
  },
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      audience: v.union(v.literal("student"), v.literal("staff"), v.literal("counselor")),
      roleKey: v.string(),
      emailAliasesEnabled: v.boolean(),
      externalEffectsEnabled: v.boolean(),
      colleges: v.array(
        v.object({
          id: v.id("institutions"),
          name: v.string(),
          slug: v.string(),
          inboxId: v.union(v.id("programInboxes"), v.null()),
          tracks: v.array(v.object({ key: v.string(), label: v.string() })),
        }),
      ),
      selectedInstitutionId: v.union(v.id("institutions"), v.null()),
      inboxCount: v.number(),
      threads: v.array(
        v.object({
          id: v.id("messageThreads"),
          institutionId: v.id("institutions"),
          collegeName: v.string(),
          studentName: v.string(),
          trackKey: v.string(),
          trackMissing: v.boolean(),
          subject: v.string(),
          queue: queueValidator,
          status: v.union(v.literal("open"), v.literal("referred"), v.literal("waiting")),
          referralTag: v.union(v.string(), v.null()),
          referralNote: v.union(v.string(), v.null()),
          explicitShare: v.boolean(),
          updatedAt: v.number(),
        }),
      ),
      selectedThreadId: v.union(v.id("messageThreads"), v.null()),
      messages: v.array(
        v.object({
          id: v.id("programMessages"),
          threadId: v.id("messageThreads"),
          trackKey: v.string(),
          trackMissing: v.boolean(),
          authorKind: v.union(
            v.literal("student"),
            v.literal("staff"),
            v.literal("counselor"),
            v.literal("agent"),
          ),
          authorName: v.string(),
          body: v.string(),
          status: v.union(v.literal("sent"), v.literal("pending_approval"), v.literal("rejected")),
          createdAt: v.number(),
        }),
      ),
      missingTrack: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.read");
    if (!actor.ok) return deny(actor.reason);

    const institutions = (await ctx.db.query("institutions").collect()).filter((row) => row.synthetic);
    const colleges = [];
    for (const institution of institutions) {
      if (actor.audience !== "student" && actor.institutionId !== institution._id) continue;
      const inbox = await inboxForInstitution(ctx, institution._id);
      colleges.push({
        id: institution._id,
        name: institution.name,
        slug: institution.slug,
        inboxId: inbox?._id ?? null,
        tracks: await tracksFor(ctx, institution._id),
      });
    }

    const selectedInstitutionId =
      actor.audience === "student"
        ? (args.institutionId ?? colleges[0]?.id ?? null)
        : (actor.institutionId ?? null);

    let threads: Doc<"messageThreads">[] = [];
    if (actor.audience === "student") {
      const own = await ctx.db
        .query("messageThreads")
        .withIndex("by_student", (q) => q.eq("studentUserId", actor.user._id))
        .collect();
      threads = selectedInstitutionId
        ? own.filter((thread) => thread.institutionId === selectedInstitutionId)
        : own;
    } else if (selectedInstitutionId) {
      const inbox = await inboxForInstitution(ctx, selectedInstitutionId);
      if (inbox) {
        threads = await ctx.db
          .query("messageThreads")
          .withIndex("by_inbox", (q) => q.eq("inboxId", inbox._id))
          .collect();
      }
      if (actor.audience === "counselor") {
        threads = threads.filter(
          (thread) => thread.queue === "counselor" || thread.referredBy === actor.user._id,
        );
      }
    }

    const trackFilter = normalizeTrack(args.trackKey);
    if (trackFilter) threads = threads.filter((thread) => thread.trackKey === trackFilter);
    if (args.queue) threads = threads.filter((thread) => thread.queue === args.queue);
    threads.sort((a, b) => b.updatedAt - a.updatedAt);

    const collegeName = async (institutionId: Id<"institutions">) => {
      const institution = await ctx.db.get("institutions", institutionId);
      return institution?.name ?? "College";
    };
    const studentName = async (userId: Id<"users">) => {
      const user = await ctx.db.get("users", userId);
      return user?.displayName || "Student";
    };

    const threadViews = [];
    for (const thread of threads) {
      const view = publicThread(
        thread,
        await studentName(thread.studentUserId),
        await collegeName(thread.institutionId),
      );
      if (actor.audience === "student") {
        threadViews.push({ ...view, referralNote: null });
      } else {
        threadViews.push(view);
      }
    }

    const selected =
      (args.threadId ? threads.find((thread) => thread._id === args.threadId) : threads[0]) ?? null;

    let messages: ReturnType<typeof publicMessage>[] = [];
    if (selected) {
      const allowed =
        actor.audience === "student"
          ? selected.studentUserId === actor.user._id
          : selected.institutionId === actor.institutionId;
      if (allowed) {
        const rows = await ctx.db
          .query("programMessages")
          .withIndex("by_thread", (q) => q.eq("threadId", selected._id))
          .collect();
        rows.sort((a, b) => a.createdAt - b.createdAt);
        messages = rows
          .filter((message) => (actor.audience === "student" ? messageVisibleToStudent(message) : message.status !== "rejected"))
          .map(publicMessage);
      }
    }

    const missingTrack =
      threadViews.some((thread) => thread.trackMissing) || messages.some((message) => message.trackMissing);

    const inboxCount = selectedInstitutionId
      ? (await ctx.db
          .query("programInboxes")
          .withIndex("by_institution", (q) => q.eq("institutionId", selectedInstitutionId))
          .collect()).length
      : 0;

    const inbox = selectedInstitutionId ? await inboxForInstitution(ctx, selectedInstitutionId) : null;

    return {
      status: "ready" as const,
      audience: actor.audience,
      roleKey: actor.roleKey,
      emailAliasesEnabled: inbox?.emailAliasesEnabled ?? false,
      externalEffectsEnabled: externalEffectsEnabled(),
      colleges,
      selectedInstitutionId,
      inboxCount,
      threads: threadViews,
      selectedThreadId: selected?._id ?? null,
      messages,
      missingTrack,
    };
  },
});

export const thread = query({
  args: { threadId: v.id("messageThreads") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("missing"), message: v.string() }),
    v.object({
      status: v.literal("ready"),
      thread: v.object({
        id: v.id("messageThreads"),
        subject: v.string(),
        trackKey: v.string(),
        queue: queueValidator,
      }),
      messages: v.array(
        v.object({
          id: v.id("programMessages"),
          trackKey: v.string(),
          body: v.string(),
          status: v.string(),
        }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.read");
    if (!actor.ok) return deny(actor.reason);
    const row = await ctx.db.get("messageThreads", args.threadId);
    if (!row) return { status: "missing" as const, message: "This thread is not available." };
    if (actor.audience === "student" && row.studentUserId !== actor.user._id) {
      return deny("permission-denied");
    }
    if (actor.audience !== "student" && row.institutionId !== actor.institutionId) {
      return deny("permission-denied");
    }
    const messages = await ctx.db
      .query("programMessages")
      .withIndex("by_thread", (q) => q.eq("threadId", row._id))
      .collect();
    return {
      status: "ready" as const,
      thread: { id: row._id, subject: row.subject, trackKey: row.trackKey, queue: row.queue },
      messages: messages
        .filter((message) => (actor.audience === "student" ? messageVisibleToStudent(message) : true))
        .map((message) => ({
          id: message._id,
          trackKey: message.trackKey,
          body: message.body,
          status: message.status,
        })),
    };
  },
});

async function requireTrack(
  ctx: MutationCtx,
  institutionId: Id<"institutions">,
  trackKey: string | undefined,
) {
  const normalized = normalizeTrack(trackKey);
  if (!normalized) {
    return { ok: false as const, result: { status: "missing-track" as const, message: "Choose a track label for this message." } };
  }
  if (!(await trackAllowed(ctx, institutionId, normalized))) {
    return { ok: false as const, result: { status: "missing-track" as const, message: "Choose a track label for this message." } };
  }
  return { ok: true as const, trackKey: normalized };
}

export const startThread = mutation({
  args: {
    institutionId: v.id("institutions"),
    trackKey: v.string(),
    subject: v.string(),
    body: v.string(),
    explicitSubmit: v.boolean(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (actor.audience !== "student") return deny("permission-denied");
    if (!args.explicitSubmit) {
      return { status: "error" as const, message: "Send the question with the submit action." };
    }
    await ensureMessengerCatalog(ctx);
    const institution = await ctx.db.get("institutions", args.institutionId);
    if (!institution) return { status: "error" as const, message: "Choose a college for this question." };
    const track = await requireTrack(ctx, institution._id, args.trackKey);
    if (!track.ok) return track.result;
    const subjectError = validateSubject(args.subject);
    if (subjectError) return { status: "error" as const, message: subjectError };
    const bodyError = validateBody(args.body);
    if (bodyError) return { status: "error" as const, message: bodyError };

    const inbox = await inboxForInstitution(ctx, institution._id);
    if (!inbox) return { status: "error" as const, message: "This college inbox is not ready yet." };

    const now = Date.now();
    const threadId = await ctx.db.insert("messageThreads", {
      inboxId: inbox._id,
      institutionId: institution._id,
      studentUserId: actor.user._id,
      trackKey: track.trackKey,
      subject: args.subject.trim(),
      queue: "program",
      status: "open",
      createdAt: now,
      updatedAt: now,
    });
    const messageId = await ctx.db.insert("programMessages", {
      threadId,
      institutionId: institution._id,
      trackKey: track.trackKey,
      authorUserId: actor.user._id,
      authorKind: "student",
      authorName: actor.user.displayName || "Student",
      body: args.body.trim(),
      status: "sent",
      createdAt: now,
    });
    await recordAudit(ctx, "message.studentSubmitted", threadId, actor.user._id);
    return { status: "ok" as const, threadId, messageId };
  },
});

export const reply = mutation({
  args: {
    threadId: v.id("messageThreads"),
    trackKey: v.string(),
    body: v.string(),
    explicitSubmit: v.boolean(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (!args.explicitSubmit) {
      return { status: "error" as const, message: "Send the reply with the submit action." };
    }
    const thread = await ctx.db.get("messageThreads", args.threadId);
    if (!thread) return { status: "error" as const, message: "This thread is not available." };

    if (actor.audience === "student") {
      if (thread.studentUserId !== actor.user._id) return deny("permission-denied");
    } else if (thread.institutionId !== actor.institutionId) {
      return deny("permission-denied");
    }

    const track = await requireTrack(ctx, thread.institutionId, args.trackKey);
    if (!track.ok) return track.result;
    const bodyError = validateBody(args.body);
    if (bodyError) return { status: "error" as const, message: bodyError };

    const now = Date.now();
    const messageId = await ctx.db.insert("programMessages", {
      threadId: thread._id,
      institutionId: thread.institutionId,
      trackKey: track.trackKey,
      authorUserId: actor.user._id,
      authorKind: actor.audience === "student" ? "student" : actor.audience === "counselor" ? "counselor" : "staff",
      authorName: actor.user.displayName || (actor.audience === "student" ? "Student" : "Program staff"),
      body: args.body.trim(),
      status: "sent",
      createdAt: now,
    });
    await ctx.db.patch("messageThreads", thread._id, {
      updatedAt: now,
      status: actor.audience === "student" ? "open" : "waiting",
    });
    await recordAudit(ctx, "message.replied", messageId, actor.user._id);
    return { status: "ok" as const, threadId: thread._id, messageId };
  },
});

export const draftAgentReply = mutation({
  args: {
    threadId: v.id("messageThreads"),
    trackKey: v.string(),
    body: v.string(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (actor.audience === "student" || !isStaffRole(actor.roleKey)) return deny("permission-denied");
    const thread = await ctx.db.get("messageThreads", args.threadId);
    if (!thread) return { status: "error" as const, message: "This thread is not available." };
    if (thread.institutionId !== actor.institutionId) return deny("permission-denied");
    const track = await requireTrack(ctx, thread.institutionId, args.trackKey);
    if (!track.ok) return track.result;
    const bodyError = validateBody(args.body);
    if (bodyError) return { status: "error" as const, message: bodyError };

    const now = Date.now();
    const messageId = await ctx.db.insert("programMessages", {
      threadId: thread._id,
      institutionId: thread.institutionId,
      trackKey: track.trackKey,
      authorUserId: actor.user._id,
      authorKind: "agent",
      authorName: "Program draft",
      body: args.body.trim(),
      status: "pending_approval",
      createdAt: now,
    });
    await ctx.db.patch("messageThreads", thread._id, { updatedAt: now });
    await recordAudit(ctx, "message.agentDrafted", messageId, actor.user._id);
    return { status: "ok" as const, threadId: thread._id, messageId };
  },
});

export const approveAgentReply = mutation({
  args: { messageId: v.id("programMessages") },
  returns: writeResult,
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (actor.audience === "student") return deny("permission-denied");
    const message = await ctx.db.get("programMessages", args.messageId);
    if (!message) return { status: "error" as const, message: "This draft is not available." };
    if (message.institutionId !== actor.institutionId) return deny("permission-denied");
    if (message.authorKind !== "agent" || message.status !== "pending_approval") {
      return { status: "error" as const, message: "This draft is not waiting for approval." };
    }
    if (!normalizeTrack(message.trackKey)) {
      return { status: "missing-track" as const, message: "Add a track label before approving this reply." };
    }
    const now = Date.now();
    await ctx.db.patch("programMessages", message._id, {
      status: "sent",
      approvedBy: actor.user._id,
      approvedAt: now,
    });
    await ctx.db.patch("messageThreads", message.threadId, { updatedAt: now, status: "waiting" });
    await recordAudit(ctx, "message.agentApproved", message._id, actor.user._id);
    return { status: "ok" as const, threadId: message.threadId, messageId: message._id };
  },
});

export const rejectAgentReply = mutation({
  args: { messageId: v.id("programMessages") },
  returns: writeResult,
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (actor.audience === "student") return deny("permission-denied");
    const message = await ctx.db.get("programMessages", args.messageId);
    if (!message) return { status: "error" as const, message: "This draft is not available." };
    if (message.institutionId !== actor.institutionId) return deny("permission-denied");
    if (message.authorKind !== "agent" || message.status !== "pending_approval") {
      return { status: "error" as const, message: "This draft is not waiting for approval." };
    }
    await ctx.db.patch("programMessages", message._id, { status: "rejected" });
    await recordAudit(ctx, "message.agentRejected", message._id, actor.user._id);
    return { status: "ok" as const, threadId: message.threadId, messageId: message._id };
  },
});

export const routeThread = mutation({
  args: {
    threadId: v.id("messageThreads"),
    queue: queueValidator,
    referralTag: v.string(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (actor.audience === "student") return deny("permission-denied");
    const thread = await ctx.db.get("messageThreads", args.threadId);
    if (!thread) return { status: "error" as const, message: "This thread is not available." };
    if (thread.institutionId !== actor.institutionId) return deny("permission-denied");
    const tag = args.referralTag.trim();
    if (tag.length < 1) return { status: "error" as const, message: "Add a referral tag." };
    await ctx.db.patch("messageThreads", thread._id, {
      queue: args.queue,
      status: "referred",
      referralTag: tag,
      referredBy: actor.user._id,
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, "message.routed", thread._id, actor.user._id);
    return { status: "ok" as const, threadId: thread._id };
  },
});

export const handoffToAdmissions = mutation({
  args: {
    threadId: v.id("messageThreads"),
    note: v.string(),
    explicitShare: v.boolean(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (actor.roleKey !== "counselor") return deny("permission-denied");
    if (!args.explicitShare) {
      return { status: "error" as const, message: "Confirm the admissions handoff before sharing this thread." };
    }
    const thread = await ctx.db.get("messageThreads", args.threadId);
    if (!thread) return { status: "error" as const, message: "This thread is not available." };
    if (thread.institutionId !== actor.institutionId) return deny("permission-denied");
    const note = args.note.trim();
    if (note.length < 1) return { status: "error" as const, message: "Add a handoff note for admissions." };
    await ctx.db.patch("messageThreads", thread._id, {
      queue: "admissions",
      status: "referred",
      referralTag: "admissions-handoff",
      referralNote: note,
      referredBy: actor.user._id,
      explicitShare: true,
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, "message.counselorHandoff", thread._id, actor.user._id);
    return { status: "ok" as const, threadId: thread._id };
  },
});

export const setEmailAliases = mutation({
  args: { institutionId: v.id("institutions"), enabled: v.boolean() },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
  ),
  handler: async (ctx, args) => {
    const actor = await loadMessengerActor(ctx, "messages.write");
    if (!actor.ok) return deny(actor.reason);
    if (actor.audience === "student" || actor.institutionId !== args.institutionId) {
      return deny("permission-denied");
    }
    const inbox = await inboxForInstitution(ctx, args.institutionId);
    if (inbox) {
      await ctx.db.patch("programInboxes", inbox._id, { emailAliasesEnabled: false });
    }
    return {
      status: "error" as const,
      message: "Email aliases stay off until the mail vendor and domain are approved.",
    };
  },
});
