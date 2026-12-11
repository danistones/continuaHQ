import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { answerFromPublishedKnowledge, liveModelAllowed } from "./lib/guide";
import { recordSimulatedGuideUsage } from "./lib/metering";
import { publishedFacts } from "./programs";
import { isStaffRole } from "./lib/roles";

const citation = v.object({
  versionLabel: v.string(),
  locator: v.string(),
  excerpt: v.string(),
  heading: v.string(),
});

const messageView = v.object({
  id: v.id("chatMessages"),
  role: v.union(v.literal("user"), v.literal("assistant")),
  body: v.string(),
  citationState: v.union(
    v.literal("none"),
    v.literal("complete"),
    v.literal("incomplete"),
    v.literal("unknown"),
  ),
  policyVersionLabel: v.optional(v.string()),
  citations: v.array(citation),
  offerAskProgram: v.boolean(),
  createdAt: v.number(),
});

const accessDenied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

type Ctx = QueryCtx | MutationCtx;

async function ownedThread(
  ctx: Ctx,
  threadId: Id<"chatThreads">,
  userId: Id<"users">,
): Promise<Doc<"chatThreads"> | null> {
  const thread = await ctx.db.get("chatThreads", threadId);
  if (!thread || thread.ownerUserId !== userId) return null;
  return thread;
}

export const workspace = query({
  args: {
    threadId: v.optional(v.id("chatThreads")),
    foreignThreadId: v.optional(v.id("chatThreads")),
  },
  returns: v.union(
    accessDenied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("ready"),
      roleKey: v.string(),
      audience: v.union(v.literal("student"), v.literal("counselor"), v.literal("staff")),
      programs: v.array(
        v.object({
          id: v.id("programs"),
          slug: v.string(),
          name: v.string(),
          track: v.string(),
          versionLabel: v.string(),
        }),
      ),
      threads: v.array(
        v.object({
          id: v.id("chatThreads"),
          title: v.string(),
          programId: v.id("programs"),
          updatedAt: v.number(),
        }),
      ),
      activeThreadId: v.union(v.id("chatThreads"), v.null()),
      activeThreadShared: v.boolean(),
      messages: v.array(messageView),
      savedCitations: v.array(
        v.object({
          id: v.id("savedCitations"),
          versionLabel: v.string(),
          locator: v.string(),
          excerpt: v.string(),
          heading: v.string(),
          programName: v.string(),
        }),
      ),
      drafts: v.array(
        v.object({
          id: v.id("staffQuestionDrafts"),
          question: v.string(),
          status: v.string(),
          threadId: v.id("chatThreads"),
        }),
      ),
      referrals: v.array(
        v.object({
          id: v.id("staffReferrals"),
          question: v.string(),
          route: v.string(),
          status: v.string(),
        }),
      ),
      grantedStudents: v.array(
        v.object({
          studentUserId: v.id("users"),
          displayName: v.string(),
        }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const access = await loadAccess(ctx);
    if (access.status !== "ready" || !access.roleKey) return { status: "permission-denied" as const };

    if (args.foreignThreadId) {
      const foreign = await ctx.db.get("chatThreads", args.foreignThreadId);
      if (!foreign || foreign.ownerUserId !== check.userId) {
        return { status: "permission-denied" as const };
      }
    }

    const audience: "student" | "counselor" | "staff" =
      access.roleKey === "student" ? "student" : access.roleKey === "counselor" ? "counselor" : "staff";

    const programs = [];
    for (const program of await ctx.db.query("programs").collect()) {
      if (!program.publishedPolicyVersionId) continue;
      const version = await ctx.db.get("policyVersions", program.publishedPolicyVersionId);
      if (!version || version.status !== "published") continue;
      programs.push({
        id: program._id,
        slug: program.slug,
        name: program.name,
        track: program.track,
        versionLabel: version.versionLabel,
      });
    }

    const threads = (
      await ctx.db
        .query("chatThreads")
        .withIndex("by_owner", (q) => q.eq("ownerUserId", check.userId))
        .collect()
    )
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((thread) => ({
        id: thread._id,
        title: thread.title,
        programId: thread.programId,
        updatedAt: thread.updatedAt,
      }));

    let activeThreadId: Id<"chatThreads"> | null = null;
    let activeThreadShared = false;
    if (args.threadId) {
      const thread = await ownedThread(ctx, args.threadId, check.userId);
      if (!thread) return { status: "permission-denied" as const };
      activeThreadId = thread._id;
      activeThreadShared = thread.sharedWithCounselor === true;
    } else if (threads[0]) {
      activeThreadId = threads[0].id;
      const thread = await ctx.db.get("chatThreads", activeThreadId);
      activeThreadShared = thread?.sharedWithCounselor === true;
    }

    const messages = activeThreadId
      ? (
          await ctx.db
            .query("chatMessages")
            .withIndex("by_thread", (q) => q.eq("threadId", activeThreadId!))
            .collect()
        )
          .filter((row) => row.ownerUserId === check.userId)
          .sort((a, b) => a.createdAt - b.createdAt)
          .map((row) => ({
            id: row._id,
            role: row.role,
            body: row.body,
            citationState: row.citationState,
            policyVersionLabel: row.policyVersionLabel,
            citations: row.citations,
            offerAskProgram: row.offerAskProgram,
            createdAt: row.createdAt,
          }))
      : [];

    const savedCitations = (
      await ctx.db
        .query("savedCitations")
        .withIndex("by_user", (q) => q.eq("userId", check.userId))
        .collect()
    ).map((row) => ({
      id: row._id,
      versionLabel: row.versionLabel,
      locator: row.locator,
      excerpt: row.excerpt,
      heading: row.heading,
      programName: row.programName,
    }));

    const drafts = (
      await ctx.db
        .query("staffQuestionDrafts")
        .withIndex("by_owner", (q) => q.eq("ownerUserId", check.userId))
        .collect()
    ).map((row) => ({
      id: row._id,
      question: row.question,
      status: row.status,
      threadId: row.threadId,
    }));

    const referrals = (
      await ctx.db
        .query("staffReferrals")
        .withIndex("by_from", (q) => q.eq("fromUserId", check.userId))
        .collect()
    ).map((row) => ({
      id: row._id,
      question: row.question,
      route: row.route,
      status: row.status,
    }));

    const grantedStudents: Array<{ studentUserId: Id<"users">; displayName: string }> = [];
    if (access.roleKey === "counselor" || isStaffRole(access.roleKey)) {
      const grants = await ctx.db
        .query("counselorGrants")
        .withIndex("by_counselor", (q) => q.eq("counselorUserId", check.userId))
        .collect();
      for (const grant of grants) {
        if (grant.status !== "active") continue;
        const student = await ctx.db.get("users", grant.studentUserId);
        if (!student) continue;
        grantedStudents.push({ studentUserId: student._id, displayName: student.displayName });
      }
    }

    return {
      status: "ready" as const,
      roleKey: access.roleKey,
      audience,
      programs,
      threads,
      activeThreadId,
      activeThreadShared,
      messages,
      savedCitations,
      drafts,
      referrals,
      grantedStudents,
    };
  },
});

export const startThread = mutation({
  args: { programId: v.id("programs") },
  returns: v.union(
    accessDenied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("ready"), threadId: v.id("chatThreads") }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const access = await loadAccess(ctx);
    if (access.status !== "ready" || !access.roleKey) return { status: "permission-denied" as const };

    const program = await ctx.db.get("programs", args.programId);
    if (!program?.publishedPolicyVersionId) {
      return { status: "error" as const, message: "This program has no published policy." };
    }
    const version = await ctx.db.get("policyVersions", program.publishedPolicyVersionId);
    if (!version || version.status !== "published") {
      return { status: "error" as const, message: "This program has no published policy." };
    }

    const existing = await ctx.db
      .query("chatThreads")
      .withIndex("by_owner_program", (q) => q.eq("ownerUserId", check.userId).eq("programId", program._id))
      .collect();
    if (existing[0]) return { status: "ready" as const, threadId: existing[0]._id };

    const audience: "student" | "counselor" | "staff" =
      access.roleKey === "student" ? "student" : access.roleKey === "counselor" ? "counselor" : "staff";
    const now = Date.now();
    const threadId = await ctx.db.insert("chatThreads", {
      ownerUserId: check.userId,
      programId: program._id,
      title: program.name,
      audience,
      createdAt: now,
      updatedAt: now,
    });
    await recordAudit(ctx, "chat.threadStarted", threadId, check.userId);
    return { status: "ready" as const, threadId };
  },
});

export const ask = mutation({
  args: {
    threadId: v.id("chatThreads"),
    question: v.string(),
    studentUserId: v.optional(v.id("users")),
  },
  returns: v.union(
    accessDenied,
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("ready"),
      citationState: v.string(),
      body: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }

    if (args.studentUserId && args.studentUserId !== check.userId) {
      const access = await loadAccess(ctx);
      if (access.status !== "ready" || access.roleKey === "student") {
        return { status: "permission-denied" as const };
      }
      const grants = await ctx.db
        .query("counselorGrants")
        .withIndex("by_student_counselor", (q) =>
          q.eq("studentUserId", args.studentUserId!).eq("counselorUserId", check.userId),
        )
        .collect();
      if (!grants.some((grant) => grant.status === "active")) {
        return { status: "permission-denied" as const };
      }
    }

    const question = args.question.trim();
    if (!question) return { status: "incomplete" as const };

    const thread = await ownedThread(ctx, args.threadId, check.userId);
    if (!thread) return { status: "permission-denied" as const };

    if (question === "__simulate_error__") {
      return { status: "error" as const, message: "The program guide could not answer. Try again." };
    }

    if (liveModelAllowed()) {
      return {
        status: "error" as const,
        message: "Live model calls stay off. The simulated guide is the default.",
      };
    }

    const published = await publishedFacts(ctx, thread.programId);
    if (!published.ok) {
      return { status: "error" as const, message: "Published program data is not available." };
    }

    const answer = answerFromPublishedKnowledge(question, published.versionLabel, published.facts);
    const now = Date.now();
    await ctx.db.insert("chatMessages", {
      threadId: thread._id,
      ownerUserId: check.userId,
      role: "user",
      body: question,
      citationState: "none",
      citations: [],
      offerAskProgram: false,
      createdAt: now,
    });
    await ctx.db.insert("chatMessages", {
      threadId: thread._id,
      ownerUserId: check.userId,
      role: "assistant",
      body: answer.body,
      citationState: answer.citationState,
      policyVersionLabel: answer.policyVersionLabel,
      citations: answer.citations,
      offerAskProgram: answer.offerAskProgram,
      createdAt: now + 1,
    });
    await ctx.db.patch("chatThreads", thread._id, { updatedAt: now + 1 });
    await recordSimulatedGuideUsage(ctx, {
      actorUserId: check.userId,
      beneficiaryUserId: check.userId,
      featureId: "AG-001",
      inputText: question,
      outputText: answer.body,
    });
    return { status: "ready" as const, citationState: answer.citationState, body: answer.body };
  },
});

export const saveCitation = mutation({
  args: {
    messageId: v.id("chatMessages"),
    citationIndex: v.number(),
  },
  returns: v.union(
    accessDenied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("ready"), citationId: v.id("savedCitations") }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const message = await ctx.db.get("chatMessages", args.messageId);
    if (!message || message.ownerUserId !== check.userId) {
      return { status: "permission-denied" as const };
    }
    const item = message.citations[args.citationIndex];
    if (!item) return { status: "error" as const, message: "That citation is not on this message." };

    const existing = await ctx.db
      .query("savedCitations")
      .withIndex("by_user_message", (q) => q.eq("userId", check.userId).eq("messageId", message._id))
      .collect();
    const match = existing.find((row) => row.locator === item.locator && row.heading === item.heading);
    if (match) return { status: "ready" as const, citationId: match._id };

    const thread = await ctx.db.get("chatThreads", message.threadId);
    const program = thread ? await ctx.db.get("programs", thread.programId) : null;
    const citationId = await ctx.db.insert("savedCitations", {
      userId: check.userId,
      threadId: message.threadId,
      messageId: message._id,
      versionLabel: item.versionLabel,
      locator: item.locator,
      excerpt: item.excerpt,
      heading: item.heading,
      programName: program?.name ?? "Program",
      createdAt: Date.now(),
    });
    return { status: "ready" as const, citationId };
  },
});

export const search = query({
  args: { text: v.string() },
  returns: v.union(
    accessDenied,
    v.object({
      status: v.literal("ready"),
      threads: v.array(v.object({ id: v.id("chatThreads"), title: v.string() })),
      citations: v.array(
        v.object({
          id: v.id("savedCitations"),
          heading: v.string(),
          excerpt: v.string(),
          versionLabel: v.string(),
        }),
      ),
      messages: v.array(v.object({ id: v.id("chatMessages"), body: v.string(), threadId: v.id("chatThreads") })),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const needle = args.text.trim().toLowerCase();
    const threads = (
      await ctx.db
        .query("chatThreads")
        .withIndex("by_owner", (q) => q.eq("ownerUserId", check.userId))
        .collect()
    )
      .filter((thread) => !needle || thread.title.toLowerCase().includes(needle))
      .map((thread) => ({ id: thread._id, title: thread.title }));

    const citations = (
      await ctx.db
        .query("savedCitations")
        .withIndex("by_user", (q) => q.eq("userId", check.userId))
        .collect()
    )
      .filter(
        (row) =>
          !needle ||
          row.heading.toLowerCase().includes(needle) ||
          row.excerpt.toLowerCase().includes(needle) ||
          row.versionLabel.toLowerCase().includes(needle),
      )
      .map((row) => ({
        id: row._id,
        heading: row.heading,
        excerpt: row.excerpt,
        versionLabel: row.versionLabel,
      }));

    const ownedThreads = await ctx.db
      .query("chatThreads")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", check.userId))
      .collect();
    const messages = [];
    for (const thread of ownedThreads) {
      const rows = await ctx.db
        .query("chatMessages")
        .withIndex("by_thread", (q) => q.eq("threadId", thread._id))
        .collect();
      for (const row of rows) {
        if (row.ownerUserId !== check.userId) continue;
        if (needle && !row.body.toLowerCase().includes(needle)) continue;
        messages.push({ id: row._id, body: row.body, threadId: thread._id });
      }
    }

    return { status: "ready" as const, threads, citations, messages };
  },
});

export const draftAskProgram = mutation({
  args: {
    threadId: v.id("chatThreads"),
    question: v.string(),
  },
  returns: v.union(
    accessDenied,
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("ready"), draftId: v.id("staffQuestionDrafts") }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.handoff");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const question = args.question.trim();
    if (!question) return { status: "incomplete" as const };
    const thread = await ownedThread(ctx, args.threadId, check.userId);
    if (!thread) return { status: "permission-denied" as const };
    const draftId = await ctx.db.insert("staffQuestionDrafts", {
      ownerUserId: check.userId,
      threadId: thread._id,
      programId: thread.programId,
      question,
      status: "draft",
      createdAt: Date.now(),
    });
    return { status: "ready" as const, draftId };
  },
});

export const confirmAskProgram = mutation({
  args: {
    draftId: v.id("staffQuestionDrafts"),
    confirmed: v.boolean(),
    route: v.optional(v.union(v.literal("program"), v.literal("admissions"), v.literal("counselor"))),
  },
  returns: v.union(
    accessDenied,
    v.object({ status: v.literal("incomplete") }),
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("ready"), referralId: v.id("staffReferrals") }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.handoff");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    if (!args.confirmed) return { status: "incomplete" as const };
    const draft = await ctx.db.get("staffQuestionDrafts", args.draftId);
    if (!draft || draft.ownerUserId !== check.userId) {
      return { status: "permission-denied" as const };
    }
    if (draft.status === "cancelled") {
      return { status: "error" as const, message: "This question draft was cancelled." };
    }
    const existing = (
      await ctx.db
        .query("staffReferrals")
        .withIndex("by_from", (q) => q.eq("fromUserId", check.userId))
        .collect()
    ).find((row) => row.draftId === draft._id);
    if (existing) return { status: "ready" as const, referralId: existing._id };

    const access = await loadAccess(ctx);
    const route =
      args.route ?? (access.status === "ready" && access.roleKey === "counselor" ? "admissions" : "program");

    await ctx.db.patch("staffQuestionDrafts", draft._id, {
      status: "confirmed",
      confirmedAt: Date.now(),
    });
    const referralId = await ctx.db.insert("staffReferrals", {
      fromUserId: check.userId,
      studentUserId: access.status === "ready" && access.roleKey === "student" ? check.userId : undefined,
      programId: draft.programId,
      threadId: draft.threadId,
      draftId: draft._id,
      question: draft.question,
      route,
      status: "draft",
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "chat.referralDrafted", referralId, check.userId);
    return { status: "ready" as const, referralId };
  },
});

export const cancelAskProgram = mutation({
  args: { draftId: v.id("staffQuestionDrafts") },
  returns: v.union(accessDenied, v.object({ status: v.literal("ready") })),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.handoff");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const draft = await ctx.db.get("staffQuestionDrafts", args.draftId);
    if (!draft || draft.ownerUserId !== check.userId) return { status: "permission-denied" as const };
    if (draft.status === "draft") {
      await ctx.db.patch("staffQuestionDrafts", draft._id, { status: "cancelled" });
    }
    return { status: "ready" as const };
  },
});

export const readStudentThread = query({
  args: {
    studentUserId: v.id("users"),
    threadId: v.id("chatThreads"),
  },
  returns: v.union(
    accessDenied,
    v.object({
      status: v.literal("ready"),
      title: v.string(),
      messages: v.array(messageView),
    }),
  ),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const access = await loadAccess(ctx);
    if (access.status !== "ready" || !access.roleKey || access.roleKey === "student") {
      return { status: "permission-denied" as const };
    }
    const grants = await ctx.db
      .query("counselorGrants")
      .withIndex("by_student_counselor", (q) =>
        q.eq("studentUserId", args.studentUserId).eq("counselorUserId", check.userId),
      )
      .collect();
    if (!grants.some((grant) => grant.status === "active")) {
      return { status: "permission-denied" as const };
    }
    const thread = await ctx.db.get("chatThreads", args.threadId);
    if (!thread || thread.ownerUserId !== args.studentUserId || thread.sharedWithCounselor !== true) {
      return { status: "permission-denied" as const };
    }
    const messages = (
      await ctx.db
        .query("chatMessages")
        .withIndex("by_thread", (q) => q.eq("threadId", thread._id))
        .collect()
    )
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((row) => ({
        id: row._id,
        role: row.role,
        body: row.body,
        citationState: row.citationState,
        policyVersionLabel: row.policyVersionLabel,
        citations: row.citations,
        offerAskProgram: row.offerAskProgram,
        createdAt: row.createdAt,
      }));
    return { status: "ready" as const, title: thread.title, messages };
  },
});

export const shareThread = mutation({
  args: {
    threadId: v.id("chatThreads"),
    shared: v.boolean(),
  },
  returns: v.union(accessDenied, v.object({ status: v.literal("ready"), shared: v.boolean() })),
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const access = await loadAccess(ctx);
    if (access.status !== "ready" || access.roleKey !== "student") {
      return { status: "permission-denied" as const };
    }
    const thread = await ownedThread(ctx, args.threadId, check.userId);
    if (!thread) return { status: "permission-denied" as const };
    await ctx.db.patch("chatThreads", thread._id, { sharedWithCounselor: args.shared });
    await recordAudit(ctx, args.shared ? "chat.threadShared" : "chat.threadUnshared", thread._id, check.userId);
    return { status: "ready" as const, shared: args.shared };
  },
});

export const listSharedThreads = query({
  args: {},
  returns: v.union(
    accessDenied,
    v.object({
      status: v.literal("ready"),
      threads: v.array(
        v.object({
          id: v.id("chatThreads"),
          title: v.string(),
          studentUserId: v.id("users"),
          studentName: v.string(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    const access = await loadAccess(ctx);
    if (access.status !== "ready" || !access.roleKey || access.roleKey === "student") {
      return { status: "permission-denied" as const };
    }
    const grants = await ctx.db
      .query("counselorGrants")
      .withIndex("by_counselor", (q) => q.eq("counselorUserId", check.userId))
      .collect();
    const threads = [];
    for (const grant of grants) {
      if (grant.status !== "active") continue;
      const student = await ctx.db.get("users", grant.studentUserId);
      const owned = await ctx.db
        .query("chatThreads")
        .withIndex("by_owner", (q) => q.eq("ownerUserId", grant.studentUserId))
        .collect();
      for (const thread of owned) {
        if (thread.sharedWithCounselor !== true) continue;
        threads.push({
          id: thread._id,
          title: thread.title,
          studentUserId: grant.studentUserId,
          studentName: student?.displayName ?? "Student",
        });
      }
    }
    return { status: "ready" as const, threads };
  },
});

export const readStudentRecord = query({
  args: { studentUserId: v.id("users") },
  returns: v.union(accessDenied, v.object({ status: v.literal("permission-denied") })),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    return { status: "permission-denied" as const };
  },
});
