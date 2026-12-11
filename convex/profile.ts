import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { ensureCatalog } from "./lib/catalog";
import { ensureProfileCatalog } from "./lib/profileCatalog";
import {
  CORRECTABLE_FIELDS,
  RETENTION_EXCEPTIONS,
  taskDedupeKey,
  type CorrectableField,
} from "./lib/profileDisplay";
import { externalEffectsEnabled } from "./lib/effects";

const denied = v.object({ status: v.literal("permission-denied") });
const unauthenticated = v.object({ status: v.literal("unauthenticated") });
const incomplete = v.object({ status: v.literal("incomplete") });
const failed = v.object({ status: v.literal("error"), message: v.string() });

type Gate =
  | { ok: true; userId: Id<"users"> }
  | { ok: false; reason: "unauthenticated" | "incomplete" | "permission-denied" };

async function requireOwnStudent(
  ctx: QueryCtx | MutationCtx,
  permission: "account.readOwn" | "account.manageOwn",
): Promise<Gate> {
  const check = await requirePermission(ctx, permission);
  if (!check.ok) return check;
  if (check.roleKey !== "student") return { ok: false, reason: "permission-denied" };
  return { ok: true, userId: check.userId };
}

function gateResult(gate: Extract<Gate, { ok: false }>) {
  if (gate.reason === "unauthenticated") return { status: "unauthenticated" as const };
  if (gate.reason === "incomplete") return { status: "incomplete" as const };
  return { status: "permission-denied" as const };
}

const requirementStatus = v.union(
  v.literal("met"),
  v.literal("unmet"),
  v.literal("unknown"),
  v.literal("needs_review"),
);

const eligibility = v.union(
  v.literal("meets_published_requirements"),
  v.literal("does_not_meet"),
  v.literal("unknown"),
  v.literal("needs_review"),
);

const provenance = v.union(
  v.literal("self_reported"),
  v.literal("transcript_parsed"),
  v.literal("student_confirmed"),
  v.literal("staff_verified"),
);

export const mine = query({
  args: {},
  returns: v.union(
    unauthenticated,
    incomplete,
    denied,
    v.object({
      status: v.literal("ready"),
      email: v.string(),
      displayName: v.string(),
      preferredName: v.union(v.string(), v.null()),
      phone: v.union(v.string(), v.null()),
      timezone: v.union(v.string(), v.null()),
      reducedMotion: v.boolean(),
      largerText: v.boolean(),
      empty: v.boolean(),
      notifications: v.object({
        inAppTasks: v.boolean(),
        inAppDeadlines: v.boolean(),
        inAppPolicyChanges: v.boolean(),
        emailTasks: v.boolean(),
        emailDeadlines: v.boolean(),
        emailDelivery: v.literal("off"),
      }),
      tasks: v.array(
        v.object({
          id: v.id("studentTasks"),
          title: v.string(),
          detail: v.string(),
          dueAt: v.union(v.number(), v.null()),
          status: v.union(v.literal("open"), v.literal("done"), v.literal("dismissed")),
        }),
      ),
      receipts: v.array(
        v.object({
          id: v.id("consentReceipts"),
          purpose: v.string(),
          recipient: v.string(),
          status: v.union(v.literal("granted"), v.literal("revoked")),
          grantedAt: v.number(),
          revokedAt: v.union(v.number(), v.null()),
          retentionNote: v.string(),
        }),
      ),
      deletion: v.union(
        v.null(),
        v.object({
          status: v.union(v.literal("pending"), v.literal("cancelled")),
          reason: v.union(v.string(), v.null()),
          requestedAt: v.number(),
          retentionExceptions: v.array(v.string()),
        }),
      ),
      catalog: v.array(
        v.object({
          slug: v.string(),
          name: v.string(),
          institutionName: v.string(),
          track: v.string(),
          cycleLabel: v.union(v.string(), v.null()),
        }),
      ),
      savedPrograms: v.array(
        v.object({
          slug: v.string(),
          name: v.string(),
          institutionName: v.string(),
          track: v.string(),
          cycleLabel: v.union(v.string(), v.null()),
          publication: v.union(v.literal("published"), v.literal("unpublished"), v.literal("unknown")),
          advisingReadiness: v.union(v.number(), v.null()),
          admissionEligibility: eligibility,
          selectionNote: v.union(v.string(), v.null()),
          points: v.union(v.number(), v.null()),
          criteria: v.array(
            v.object({
              key: v.string(),
              label: v.string(),
              points: v.union(v.number(), v.null()),
              reason: v.string(),
            }),
          ),
          requirements: v.array(
            v.object({
              key: v.string(),
              label: v.string(),
              status: requirementStatus,
              reason: v.string(),
              cycleLabel: v.union(v.string(), v.null()),
            }),
          ),
        }),
      ),
      courses: v.array(
        v.object({
          id: v.id("studentCourses"),
          institutionName: v.string(),
          code: v.string(),
          title: v.string(),
          units: v.union(v.number(), v.null()),
          grade: v.union(v.string(), v.null()),
          term: v.union(v.string(), v.null()),
          provenance,
          correctionPending: v.boolean(),
        }),
      ),
      corrections: v.array(
        v.object({
          id: v.id("courseCorrections"),
          courseId: v.id("studentCourses"),
          field: v.string(),
          previousValue: v.string(),
          nextValue: v.string(),
          reason: v.string(),
          applied: v.boolean(),
          createdAt: v.number(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    if (access.user.status !== "active" || !access.membership) {
      return { status: "incomplete" as const };
    }
    const gate = await requireOwnStudent(ctx, "account.readOwn");
    if (!gate.ok) return gateResult(gate);

    const userId = gate.userId;
    const profile = await ctx.db
      .query("studentProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    const prefs = await ctx.db
      .query("notificationPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    const tasks = await ctx.db
      .query("studentTasks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const receipts = await ctx.db
      .query("consentReceipts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const deletions = await ctx.db
      .query("deletionRequests")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const saved = await ctx.db
      .query("savedPrograms")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const courses = await ctx.db
      .query("studentCourses")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const corrections = await ctx.db
      .query("courseCorrections")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const requirements = await ctx.db
      .query("requirementSnapshots")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const readiness = await ctx.db
      .query("readinessSnapshots")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const catalogRows = await ctx.db.query("catalogPrograms").collect();

    const latestDeletion = deletions.sort((a, b) => b.requestedAt - a.requestedAt)[0] ?? null;

    const savedPrograms = [];
    for (const row of saved) {
      const program = catalogRows.find((item) => item.slug === row.programSlug);
      const snapshot = readiness.find((item) => item.programSlug === row.programSlug);
      const publication = !program ? "unknown" : program.published ? "published" : "unpublished";
      savedPrograms.push({
        slug: row.programSlug,
        name: program?.name ?? "Unknown",
        institutionName: program?.institutionName ?? "Unknown",
        track: program?.track ?? "Unknown",
        cycleLabel: snapshot?.cycleLabel ?? program?.cycleLabel ?? null,
        publication: publication as "published" | "unpublished" | "unknown",
        advisingReadiness: snapshot?.advisingReadiness ?? null,
        admissionEligibility: snapshot?.admissionEligibility ?? ("unknown" as const),
        selectionNote: snapshot?.selectionNote ?? null,
        points: snapshot?.points ?? null,
        criteria: snapshot?.criteria ?? [],
        requirements: requirements
          .filter((item) => item.programSlug === row.programSlug)
          .map((item) => ({
            key: item.requirementKey,
            label: item.label,
            status: item.status === "unknown" ? ("unknown" as const) : item.status,
            reason: item.reason,
            cycleLabel: item.cycleLabel,
          })),
      });
    }

    return {
      status: "ready" as const,
      email: access.user.email,
      displayName: access.user.displayName,
      preferredName: profile?.preferredName ?? null,
      phone: profile?.phone ?? null,
      timezone: profile?.timezone ?? null,
      reducedMotion: profile?.reducedMotion ?? false,
      largerText: profile?.largerText ?? false,
      empty: saved.length === 0 && courses.length === 0 && tasks.length === 0,
      notifications: {
        inAppTasks: prefs?.inAppTasks ?? true,
        inAppDeadlines: prefs?.inAppDeadlines ?? true,
        inAppPolicyChanges: prefs?.inAppPolicyChanges ?? true,
        emailTasks: prefs?.emailTasks ?? false,
        emailDeadlines: prefs?.emailDeadlines ?? false,
        emailDelivery: "off" as const,
      },
      tasks: tasks.map((task) => ({
        id: task._id,
        title: task.title,
        detail: task.detail,
        dueAt: task.dueAt,
        status: task.status,
      })),
      receipts: receipts.map((receipt) => ({
        id: receipt._id,
        purpose: receipt.purpose,
        recipient: receipt.recipient,
        status: receipt.status,
        grantedAt: receipt.grantedAt,
        revokedAt: receipt.revokedAt ?? null,
        retentionNote: receipt.retentionNote,
      })),
      deletion: latestDeletion
        ? {
            status: latestDeletion.status,
            reason: latestDeletion.reason ?? null,
            requestedAt: latestDeletion.requestedAt,
            retentionExceptions: latestDeletion.retentionExceptions,
          }
        : null,
      catalog: catalogRows
        .filter((program) => program.published)
        .map((program) => ({
          slug: program.slug,
          name: program.name,
          institutionName: program.institutionName,
          track: program.track,
          cycleLabel: program.cycleLabel ?? null,
        })),
      savedPrograms,
      courses: courses.map((course) => ({
        id: course._id,
        institutionName: course.institutionName,
        code: course.code,
        title: course.title,
        units: course.units,
        grade: course.grade,
        term: course.term,
        provenance: course.provenance,
        correctionPending: course.correctionPending,
      })),
      corrections: corrections
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((correction) => ({
          id: correction._id,
          courseId: correction.courseId,
          field: correction.field,
          previousValue: correction.previousValue,
          nextValue: correction.nextValue,
          reason: correction.reason,
          applied: correction.applied,
          createdAt: correction.createdAt,
        })),
    };
  },
});

async function profileRow(ctx: MutationCtx, userId: Id<"users">) {
  const existing = await ctx.db
    .query("studentProfiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
  if (existing) return existing;
  const id = await ctx.db.insert("studentProfiles", {
    userId,
    reducedMotion: false,
    largerText: false,
    updatedAt: Date.now(),
  });
  const created = await ctx.db.get("studentProfiles", id);
  if (!created) throw new Error("Profile could not be created.");
  return created;
}

const writeResult = v.union(
  unauthenticated,
  incomplete,
  denied,
  failed,
  v.object({ status: v.literal("saved") }),
);

export const updateProfile = mutation({
  args: {
    preferredName: v.string(),
    phone: v.string(),
    timezone: v.string(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const preferredName = args.preferredName.trim();
    const phone = args.phone.trim();
    const timezone = args.timezone.trim();
    if (preferredName.length > 80) {
      return { status: "error" as const, message: "Use a shorter preferred name." };
    }
    if (phone && !/^[0-9+()\-\s]{7,24}$/.test(phone)) {
      return { status: "error" as const, message: "Enter a phone number using digits and common separators." };
    }
    if (timezone.length > 64) {
      return { status: "error" as const, message: "Use a shorter time zone name." };
    }
    const row = await profileRow(ctx, gate.userId);
    await ctx.db.patch("studentProfiles", row._id, {
      preferredName: preferredName || undefined,
      phone: phone || undefined,
      timezone: timezone || undefined,
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, "profile.updated", gate.userId, gate.userId);
    return { status: "saved" as const };
  },
});

export const updateSettings = mutation({
  args: {
    reducedMotion: v.boolean(),
    largerText: v.boolean(),
    timezone: v.string(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const timezone = args.timezone.trim();
    if (timezone.length > 64) {
      return { status: "error" as const, message: "Use a shorter time zone name." };
    }
    const row = await profileRow(ctx, gate.userId);
    await ctx.db.patch("studentProfiles", row._id, {
      reducedMotion: args.reducedMotion,
      largerText: args.largerText,
      timezone: timezone || undefined,
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, "profile.settingsUpdated", gate.userId, gate.userId);
    return { status: "saved" as const };
  },
});

export const updateNotifications = mutation({
  args: {
    inAppTasks: v.boolean(),
    inAppDeadlines: v.boolean(),
    inAppPolicyChanges: v.boolean(),
    emailTasks: v.boolean(),
    emailDeadlines: v.boolean(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const existing = await ctx.db
      .query("notificationPreferences")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .unique();
    const next = {
      inAppTasks: args.inAppTasks,
      inAppDeadlines: args.inAppDeadlines,
      inAppPolicyChanges: args.inAppPolicyChanges,
      emailTasks: args.emailTasks,
      emailDeadlines: args.emailDeadlines,
    };
    if (existing) await ctx.db.patch("notificationPreferences", existing._id, next);
    else await ctx.db.insert("notificationPreferences", { userId: gate.userId, ...next });
    // Email stays off. Preferences are stored and no message is sent.
    void externalEffectsEnabled();
    await recordAudit(ctx, "profile.notificationsUpdated", gate.userId, gate.userId);
    return { status: "saved" as const };
  },
});

export const addTask = mutation({
  args: {
    title: v.string(),
    detail: v.string(),
    dueAt: v.union(v.number(), v.null()),
  },
  returns: v.union(unauthenticated, incomplete, denied, failed, v.object({ status: v.literal("saved"), duplicate: v.boolean() })),
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const title = args.title.trim();
    if (title.length < 1) return { status: "error" as const, message: "Enter a task title." };
    if (title.length > 120) return { status: "error" as const, message: "Use a shorter task title." };
    const dedupeKey = taskDedupeKey(title);
    const existing = await ctx.db
      .query("studentTasks")
      .withIndex("by_user_dedupe", (q) => q.eq("userId", gate.userId).eq("dedupeKey", dedupeKey))
      .unique();
    if (existing) return { status: "saved" as const, duplicate: true };
    await ctx.db.insert("studentTasks", {
      userId: gate.userId,
      dedupeKey,
      title,
      detail: args.detail.trim(),
      dueAt: args.dueAt,
      status: "open",
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "profile.taskAdded", gate.userId, gate.userId);
    return { status: "saved" as const, duplicate: false };
  },
});

export const setTaskStatus = mutation({
  args: {
    taskId: v.id("studentTasks"),
    status: v.union(v.literal("open"), v.literal("done"), v.literal("dismissed")),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const task = await ctx.db.get("studentTasks", args.taskId);
    if (!task || task.userId !== gate.userId) return { status: "permission-denied" as const };
    await ctx.db.patch("studentTasks", task._id, { status: args.status });
    await recordAudit(ctx, "profile.taskUpdated", gate.userId, gate.userId);
    return { status: "saved" as const };
  },
});

export const prepareCatalog = mutation({
  args: {},
  returns: v.union(unauthenticated, incomplete, denied, v.object({ status: v.literal("ready") })),
  handler: async (ctx) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    await ensureCatalog(ctx);
    await ensureProfileCatalog(ctx);
    return { status: "ready" as const };
  },
});

export const saveProgram = mutation({
  args: { slug: v.string() },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    await ensureProfileCatalog(ctx);
    const slug = args.slug.trim();
    const program = await ctx.db
      .query("catalogPrograms")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (!program || !program.published) {
      return { status: "error" as const, message: "That program is not available to save." };
    }
    const existing = await ctx.db
      .query("savedPrograms")
      .withIndex("by_user_program", (q) => q.eq("userId", gate.userId).eq("programSlug", slug))
      .unique();
    if (!existing) {
      await ctx.db.insert("savedPrograms", {
        userId: gate.userId,
        programSlug: slug,
        savedAt: Date.now(),
      });
      await recordAudit(ctx, "profile.programSaved", slug, gate.userId);
    }
    return { status: "saved" as const };
  },
});

export const unsaveProgram = mutation({
  args: { slug: v.string() },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const existing = await ctx.db
      .query("savedPrograms")
      .withIndex("by_user_program", (q) => q.eq("userId", gate.userId).eq("programSlug", args.slug))
      .unique();
    if (existing) await ctx.db.delete("savedPrograms", existing._id);
    await recordAudit(ctx, "profile.programRemoved", args.slug, gate.userId);
    return { status: "saved" as const };
  },
});

export const revokeConsent = mutation({
  args: { receiptId: v.id("consentReceipts") },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const receipt = await ctx.db.get("consentReceipts", args.receiptId);
    if (!receipt || receipt.userId !== gate.userId) return { status: "permission-denied" as const };
    if (receipt.status !== "revoked") {
      await ctx.db.patch("consentReceipts", receipt._id, {
        status: "revoked",
        revokedAt: Date.now(),
      });
      await recordAudit(ctx, "profile.consentRevoked", receipt._id, gate.userId);
    }
    return { status: "saved" as const };
  },
});

export const requestDeletion = mutation({
  args: { reason: v.string() },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const reason = args.reason.trim();
    if (reason.length > 240) return { status: "error" as const, message: "Use a shorter reason." };
    const existing = await ctx.db
      .query("deletionRequests")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    if (existing.some((row) => row.status === "pending")) {
      return { status: "error" as const, message: "A deletion request is already pending." };
    }
    await ctx.db.insert("deletionRequests", {
      userId: gate.userId,
      status: "pending",
      reason: reason || undefined,
      requestedAt: Date.now(),
      retentionExceptions: [...RETENTION_EXCEPTIONS],
    });
    await recordAudit(ctx, "profile.deletionRequested", gate.userId, gate.userId);
    return { status: "saved" as const };
  },
});

export const cancelDeletion = mutation({
  args: {},
  returns: writeResult,
  handler: async (ctx) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    const rows = await ctx.db
      .query("deletionRequests")
      .withIndex("by_user", (q) => q.eq("userId", gate.userId))
      .collect();
    const pending = rows.find((row) => row.status === "pending");
    if (!pending) return { status: "error" as const, message: "There is no pending deletion request." };
    await ctx.db.patch("deletionRequests", pending._id, {
      status: "cancelled",
      cancelledAt: Date.now(),
    });
    await recordAudit(ctx, "profile.deletionCancelled", gate.userId, gate.userId);
    return { status: "saved" as const };
  },
});

function fieldValue(
  course: {
    institutionName: string;
    code: string;
    title: string;
    units: number | null;
    grade: string | null;
    term: string | null;
  },
  field: CorrectableField,
): string {
  if (field === "units") return course.units === null ? "" : String(course.units);
  if (field === "grade") return course.grade ?? "";
  if (field === "term") return course.term ?? "";
  return course[field];
}

export const correctCourse = mutation({
  args: {
    courseId: v.id("studentCourses"),
    field: v.string(),
    nextValue: v.string(),
    reason: v.string(),
  },
  returns: writeResult,
  handler: async (ctx, args) => {
    const gate = await requireOwnStudent(ctx, "account.manageOwn");
    if (!gate.ok) return gateResult(gate);
    if (!CORRECTABLE_FIELDS.includes(args.field as CorrectableField)) {
      return { status: "error" as const, message: "Choose a field that can be corrected." };
    }
    const field = args.field as CorrectableField;
    const reason = args.reason.trim();
    if (reason.length < 1) return { status: "error" as const, message: "Enter a reason for this correction." };
    const course = await ctx.db.get("studentCourses", args.courseId);
    if (!course || course.userId !== gate.userId) return { status: "permission-denied" as const };

    const nextValue = args.nextValue.trim();
    const previousValue = fieldValue(course, field);
    const verified = course.provenance === "staff_verified";

    if (!verified) {
      if (field === "units") {
        if (nextValue === "") await ctx.db.patch("studentCourses", course._id, { units: null });
        else {
          const units = Number(nextValue);
          if (!Number.isFinite(units)) {
            return { status: "error" as const, message: "Enter units as a number, or leave units blank if unknown." };
          }
          await ctx.db.patch("studentCourses", course._id, { units });
        }
      } else if (field === "grade") {
        await ctx.db.patch("studentCourses", course._id, { grade: nextValue || null });
      } else if (field === "term") {
        await ctx.db.patch("studentCourses", course._id, { term: nextValue || null });
      } else if (field === "institutionName") {
        if (!nextValue) return { status: "error" as const, message: "Enter the institution name." };
        await ctx.db.patch("studentCourses", course._id, { institutionName: nextValue });
      } else if (field === "code") {
        if (!nextValue) return { status: "error" as const, message: "Enter the course code." };
        await ctx.db.patch("studentCourses", course._id, { code: nextValue });
      } else {
        if (!nextValue) return { status: "error" as const, message: "Enter the course title." };
        await ctx.db.patch("studentCourses", course._id, { title: nextValue });
      }
      if (course.provenance !== "student_confirmed") {
        await ctx.db.patch("studentCourses", course._id, { provenance: "student_confirmed" });
      }
    } else {
      await ctx.db.patch("studentCourses", course._id, { correctionPending: true });
    }

    await ctx.db.insert("courseCorrections", {
      userId: gate.userId,
      courseId: course._id,
      field,
      previousValue,
      nextValue,
      reason,
      applied: !verified,
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "profile.courseCorrected", course._id, gate.userId);
    return { status: "saved" as const };
  },
});
