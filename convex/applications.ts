import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { ensureCatalog } from "./lib/catalog";
import { externalEffectsEnabled } from "./lib/effects";
import { evaluateCompleteness, type ChecklistItem } from "./lib/applications/completeness";
import { SYNTHETIC_PROGRAMS } from "./lib/applications/programs";
import { previewPack, buildZip, bytesToBase64 } from "./lib/applications/pack";
import { simulateApplicationAssistant } from "./lib/applications/assistant";
import { buildWatcherNotices } from "./lib/applications/watcher";
import { MAX_CONTENT_CHARS, ownsApplication, rejectDocument } from "./lib/applications/ownership";

type Ctx = QueryCtx | MutationCtx;

type Snapshot = {
  displayName: string;
  trackKey: string;
  programVersion: string;
  cycleKey: string;
  collegeStudentId: string;
  attested: boolean;
  submittedAt: number;
  receiptId: string;
  warnings: string[];
  documents: Array<{
    kind: string;
    originalName: string;
    contentHash: string;
    content: string;
    mimeType: string;
    size: number;
  }>;
};

async function hashContent(content: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function studentGate(ctx: Ctx, permission: "applications.readOwn" | "applications.manageOwn") {
  const access = await loadAccess(ctx);
  if (access.status !== "ready") return { ok: false as const, status: "unauthenticated" as const };
  if (access.user.status !== "active" || !access.membership || !access.roleKey) {
    return { ok: false as const, status: "incomplete" as const };
  }
  if (access.roleKey !== "student") return { ok: false as const, status: "permission-denied" as const };
  const check = await requirePermission(ctx, permission);
  if (!check.ok) {
    if (check.reason === "unauthenticated") return { ok: false as const, status: "unauthenticated" as const };
    if (check.reason === "incomplete") return { ok: false as const, status: "incomplete" as const };
    return { ok: false as const, status: "incomplete" as const, missingGrant: true as const };
  }
  return { ok: true as const, user: access.user, userId: access.user._id };
}

async function ownedApplication(ctx: Ctx, applicationId: Id<"applications">, userId: Id<"users">) {
  const application = await ctx.db.get("applications", applicationId);
  if (!application || !ownsApplication(application.studentUserId, userId)) return null;
  return application;
}

async function recordEvent(
  ctx: MutationCtx,
  application: Doc<"applications">,
  kind: string,
  message: string,
) {
  await ctx.db.insert("applicationEvents", {
    applicationId: application._id,
    studentUserId: application.studentUserId,
    kind,
    message,
    createdAt: Date.now(),
  });
}

async function documentsFor(ctx: Ctx, applicationId: Id<"applications">) {
  return await ctx.db
    .query("applicationDocuments")
    .withIndex("by_application", (q) => q.eq("applicationId", applicationId))
    .collect();
}

function parseSnapshot(raw: string | undefined): Snapshot | null {
  if (!raw) return null;
  return JSON.parse(raw) as Snapshot;
}

async function detailFor(ctx: Ctx, application: Doc<"applications">, displayName: string) {
  const program = await ctx.db.get("applicationPrograms", application.programId);
  if (!program) return null;
  const documents = await documentsFor(ctx, application._id);
  const events = await ctx.db
    .query("applicationEvents")
    .withIndex("by_application", (q) => q.eq("applicationId", application._id))
    .collect();
  const corrections = await ctx.db
    .query("correctionRequests")
    .withIndex("by_application", (q) => q.eq("applicationId", application._id))
    .collect();
  const notes = await ctx.db
    .query("applicationAssistantNotes")
    .withIndex("by_application", (q) => q.eq("applicationId", application._id))
    .collect();
  const snapshot = parseSnapshot(application.snapshot);
  const frozen = application.status !== "draft";
  const completeness = evaluateCompleteness({
    trackKey: snapshot?.trackKey ?? application.trackKey,
    checklist: program.checklist as ChecklistItem[],
    documentKinds: (snapshot?.documents ?? documents).map((document) => document.kind),
    attested: snapshot?.attested ?? application.attested,
    collegeStudentId: snapshot?.collegeStudentId ?? application.collegeStudentId,
    incompleteMode: program.incompleteMode,
    opensAt: program.opensAt,
    closesAt: program.closesAt,
    now: Date.now(),
    submitted: frozen,
  });
  const packName = snapshot?.displayName ?? displayName;
  const packDocs = snapshot
    ? snapshot.documents.map((document) => ({
        kind: document.kind,
        originalName: document.originalName,
        content: document.content,
        contentHash: document.contentHash,
      }))
    : documents.map((document) => ({
        kind: document.kind,
        originalName: document.originalName,
        content: document.content,
        contentHash: document.contentHash,
      }));
  const pack = previewPack({
    displayName: packName,
    documents: packDocs,
    template: program.filenameTemplate,
    caseStyle: program.filenameCase,
    bundleKind: program.bundleKind,
  });
  const latestNote = notes.sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;
  const track = program.tracks.find((item) => item.key === (snapshot?.trackKey ?? application.trackKey));
  return {
    id: application._id,
    programKey: program.key,
    institutionName: program.institutionName,
    programName: program.programName,
    programVersion: snapshot?.programVersion ?? program.programVersion,
    cycleLabel: program.cycleLabel,
    timezone: program.timezone,
    opensAt: program.opensAt,
    closesAt: program.closesAt,
    incompleteMode: program.incompleteMode,
    filenameTemplate: program.filenameTemplate,
    bundleKind: program.bundleKind,
    tracks: program.tracks,
    trackKey: snapshot?.trackKey ?? application.trackKey,
    trackLabel: track?.label ?? application.trackKey,
    status: application.status,
    attested: snapshot?.attested ?? application.attested,
    collegeStudentId: snapshot?.collegeStudentId ?? application.collegeStudentId,
    displayName: packName,
    frozen,
    receiptId: application.receiptId ?? null,
    submittedAt: application.submittedAt ?? null,
    snapshotName: snapshot?.displayName ?? null,
    documents: (snapshot?.documents ?? documents).map((document) => ({
      kind: document.kind,
      originalName: document.originalName,
      mimeType: document.mimeType,
      size: document.size,
      contentHash: document.contentHash,
    })),
    liveDocuments: documents.map((document) => ({
      id: document._id,
      kind: document.kind,
      originalName: document.originalName,
      contentHash: document.contentHash,
    })),
    events: events
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((event) => ({
        id: event._id,
        kind: event.kind,
        message: event.message,
        createdAt: event.createdAt,
      })),
    corrections: corrections.map((request) => ({
      id: request._id,
      message: request.message,
      requestedKind: request.requestedKind,
      status: request.status,
      createdAt: request.createdAt,
    })),
    completeness,
    pack:
      pack.ok
        ? {
            ok: true as const,
            bundleKind: pack.bundleKind,
            blocked: pack.blocked,
            entries: pack.entries.map((entry) => ({
              kind: entry.kind,
              originalName: entry.originalName,
              exportName: entry.exportName,
              contentHash: entry.contentHash,
            })),
          }
        : { ok: false as const, reason: pack.reason },
    assistant: latestNote
      ? {
          summary: latestNote.summary,
          gaps: latestNote.gaps,
          simulated: latestNote.simulated,
          modelCalled: latestNote.modelCalled,
        }
      : null,
  };
}

export const workspace = query({
  args: {
    applicationId: v.optional(v.id("applications")),
  },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.readOwn");
    if (!gate.ok) return { status: gate.status };
    const programs = await ctx.db.query("applicationPrograms").collect();
    const applications = await ctx.db
      .query("applications")
      .withIndex("by_student", (q) => q.eq("studentUserId", gate.userId))
      .collect();
    const notices = await ctx.db
      .query("studentNotices")
      .withIndex("by_student", (q) => q.eq("studentUserId", gate.userId))
      .collect();

    let selectedId = args.applicationId ?? applications[0]?._id;
    if (args.applicationId) {
      const owned = await ownedApplication(ctx, args.applicationId, gate.userId);
      if (!owned) return { status: "permission-denied" as const };
      selectedId = owned._id;
    }
    const selectedRow = selectedId ? applications.find((row) => row._id === selectedId) ?? null : null;
    const selected = selectedRow ? await detailFor(ctx, selectedRow, gate.user.displayName) : null;

    return {
      status: "ready" as const,
      displayName: gate.user.displayName,
      programs: programs
        .filter((program) => program.published)
        .map((program) => ({
          id: program._id,
          key: program.key,
          institutionName: program.institutionName,
          programName: program.programName,
          programVersion: program.programVersion,
          cycleLabel: program.cycleLabel,
          tracks: program.tracks,
          opensAt: program.opensAt,
          closesAt: program.closesAt,
          filenameTemplate: program.filenameTemplate,
        })),
      applications: applications.map((application) => ({
        id: application._id,
        programKey: application.programKey,
        trackKey: application.trackKey,
        status: application.status,
        receiptId: application.receiptId ?? null,
      })),
      selected,
      notices: notices
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((notice) => ({
          id: notice._id,
          title: notice.title,
          body: notice.body,
          read: notice.read,
          channel: notice.channel,
          externalSent: notice.externalSent,
        })),
      externalEffects: externalEffectsEnabled(),
    };
  },
});

export const prepare = mutation({
  args: {},
  handler: async (ctx) => {
    const access = await loadAccess(ctx);
    if (access.status !== "ready") return { status: "unauthenticated" as const };
    if (access.user.status !== "active" || access.roleKey !== "student") {
      return { status: "permission-denied" as const };
    }
    await ensureCatalog(ctx);
    for (const program of SYNTHETIC_PROGRAMS) {
      const existing = await ctx.db
        .query("applicationPrograms")
        .withIndex("by_key", (q) => q.eq("key", program.key))
        .unique();
      if (!existing) {
        await ctx.db.insert("applicationPrograms", program);
      }
    }
    return { status: "ready" as const };
  },
});

export const startApplication = mutation({
  args: {
    programKey: v.string(),
    trackKey: v.string(),
  },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "This application cannot be started." };
    const program = await ctx.db
      .query("applicationPrograms")
      .withIndex("by_key", (q) => q.eq("key", args.programKey))
      .unique();
    if (!program) return { ok: false as const, status: "error" as const, message: "That program is not available." };
    if (!program.tracks.some((track) => track.key === args.trackKey)) {
      return { ok: false as const, status: "error" as const, message: "Choose a track this program offers." };
    }
    const existing = await ctx.db
      .query("applications")
      .withIndex("by_student_program", (q) => q.eq("studentUserId", gate.userId).eq("programId", program._id))
      .collect();
    const draft = existing.find((row) => row.status === "draft");
    if (draft) return { ok: true as const, applicationId: draft._id, reused: true };
    const now = Date.now();
    const applicationId = await ctx.db.insert("applications", {
      studentUserId: gate.userId,
      programId: program._id,
      programKey: program.key,
      trackKey: args.trackKey,
      status: "draft",
      attested: false,
      collegeStudentId: "",
      createdAt: now,
      updatedAt: now,
    });
    const created = await ctx.db.get("applications", applicationId);
    if (created) {
      await recordEvent(ctx, created, "started", `Started ${program.programName} on ${args.trackKey}.`);
    }
    await recordAudit(ctx, "applications.started", applicationId, gate.userId);
    return { ok: true as const, applicationId, reused: false };
  },
});

export const setTrack = mutation({
  args: { applicationId: v.id("applications"), trackKey: v.string() },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The track cannot be changed." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    if (application.status !== "draft") {
      return { ok: false as const, status: "error" as const, message: "The track is locked after submission." };
    }
    const program = await ctx.db.get("applicationPrograms", application.programId);
    if (!program || !program.tracks.some((track) => track.key === args.trackKey)) {
      return { ok: false as const, status: "error" as const, message: "Choose a track this program offers." };
    }
    await ctx.db.patch("applications", application._id, { trackKey: args.trackKey, updatedAt: Date.now() });
    await recordEvent(ctx, application, "track", `Track changed to ${args.trackKey}.`);
    return { ok: true as const };
  },
});

export const saveField = mutation({
  args: { applicationId: v.id("applications"), collegeStudentId: v.string() },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The field cannot be saved." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    if (application.status !== "draft") {
      return { ok: false as const, status: "error" as const, message: "A submitted application stays frozen." };
    }
    await ctx.db.patch("applications", application._id, {
      collegeStudentId: args.collegeStudentId.trim().slice(0, 40),
      updatedAt: Date.now(),
    });
    await recordEvent(ctx, application, "field", "College student ID saved.");
    return { ok: true as const };
  },
});

export const attest = mutation({
  args: { applicationId: v.id("applications"), attested: v.boolean() },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The attestation cannot be saved." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    if (application.status !== "draft" && application.status !== "correction_requested") {
      return { ok: false as const, status: "error" as const, message: "A submitted application stays frozen." };
    }
    if (application.status === "draft") {
      await ctx.db.patch("applications", application._id, { attested: args.attested, updatedAt: Date.now() });
    }
    await recordEvent(ctx, application, "attestation", args.attested ? "Truthfulness attested." : "Attestation cleared.");
    return { ok: true as const };
  },
});

export const attachDocument = mutation({
  args: {
    applicationId: v.id("applications"),
    kind: v.string(),
    originalName: v.string(),
    mimeType: v.string(),
    size: v.number(),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The document cannot be attached." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    if (application.status !== "draft" && application.status !== "correction_requested") {
      return { ok: false as const, status: "error" as const, message: "Documents cannot change a frozen submission." };
    }
    const rejected = rejectDocument(args);
    if (rejected) return { ok: false as const, status: "error" as const, message: rejected };
    if (args.content.length > MAX_CONTENT_CHARS) {
      return { ok: false as const, status: "error" as const, message: "The file content is too large to store." };
    }
    const program = await ctx.db.get("applicationPrograms", application.programId);
    const kinds = new Set(
      (program?.checklist ?? [])
        .map((item) => item.documentKind)
        .filter((kind): kind is string => Boolean(kind)),
    );
    if (!kinds.has(args.kind)) {
      return { ok: false as const, status: "error" as const, message: "That document kind is not on this checklist." };
    }
    const contentHash = await hashContent(args.content);
    const previous = (await documentsFor(ctx, application._id)).filter((document) => document.kind === args.kind);
    for (const document of previous) {
      await ctx.db.delete("applicationDocuments", document._id);
    }
    await ctx.db.insert("applicationDocuments", {
      applicationId: application._id,
      studentUserId: gate.userId,
      kind: args.kind,
      originalName: args.originalName,
      mimeType: args.mimeType,
      size: args.size,
      contentHash,
      content: args.content,
      uploadedAt: Date.now(),
    });
    await ctx.db.patch("applications", application._id, { updatedAt: Date.now() });
    await recordEvent(ctx, application, "document", `${args.kind} uploaded as ${args.originalName}.`);
    return { ok: true as const, contentHash, originalName: args.originalName };
  },
});

export const submit = mutation({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The application cannot be submitted." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    if (application.status !== "draft" && application.receiptId) {
      return { ok: true as const, receiptId: application.receiptId, repeated: true };
    }
    if (application.status !== "draft") {
      return { ok: false as const, status: "error" as const, message: "This application is already submitted." };
    }
    const program = await ctx.db.get("applicationPrograms", application.programId);
    if (!program) return { ok: false as const, status: "error" as const, message: "The program record is missing." };
    const documents = await documentsFor(ctx, application._id);
    const completeness = evaluateCompleteness({
      trackKey: application.trackKey,
      checklist: program.checklist as ChecklistItem[],
      documentKinds: documents.map((document) => document.kind),
      attested: application.attested,
      collegeStudentId: application.collegeStudentId,
      incompleteMode: program.incompleteMode,
      opensAt: program.opensAt,
      closesAt: program.closesAt,
      now: Date.now(),
      submitted: false,
    });
    if (completeness.cycleReason) {
      return { ok: false as const, status: "error" as const, message: completeness.cycleReason };
    }
    if (completeness.blocking.length > 0) {
      return {
        ok: false as const,
        status: "incomplete" as const,
        message: completeness.blocking.map((gap) => gap.reason).join(" "),
      };
    }
    const submittedAt = Date.now();
    const receiptId = `RCP-${application._id.slice(-6).toUpperCase()}-${submittedAt.toString(36).toUpperCase()}`;
    const snapshot: Snapshot = {
      displayName: gate.user.displayName,
      trackKey: application.trackKey,
      programVersion: program.programVersion,
      cycleKey: program.cycleKey,
      collegeStudentId: application.collegeStudentId,
      attested: application.attested,
      submittedAt,
      receiptId,
      warnings: completeness.warnings.map((gap) => gap.reason),
      documents: documents.map((document) => ({
        kind: document.kind,
        originalName: document.originalName,
        contentHash: document.contentHash,
        content: document.content,
        mimeType: document.mimeType,
        size: document.size,
      })),
    };
    await ctx.db.patch("applications", application._id, {
      status: "submitted",
      submittedAt,
      receiptId,
      snapshot: JSON.stringify(snapshot),
      updatedAt: submittedAt,
    });
    await recordEvent(ctx, application, "submitted", `Submitted. Receipt ${receiptId}.`);
    await recordAudit(ctx, "applications.submitted", application._id, gate.userId);
    return { ok: true as const, receiptId, repeated: false, warnings: snapshot.warnings };
  },
});

export const requestCorrection = mutation({
  args: {
    applicationId: v.id("applications"),
    message: v.string(),
    requestedKind: v.string(),
  },
  handler: async (ctx, args) => {
    const check = await requirePermission(ctx, "staff.access");
    if (!check.ok) {
      return { ok: false as const, status: "permission-denied" as const, message: "Only staff can request a correction." };
    }
    const application = await ctx.db.get("applications", args.applicationId);
    if (!application || application.status === "draft") {
      return { ok: false as const, status: "error" as const, message: "A submitted application is required." };
    }
    await ctx.db.insert("correctionRequests", {
      applicationId: application._id,
      studentUserId: application.studentUserId,
      message: args.message.trim().slice(0, 400),
      requestedKind: args.requestedKind,
      status: "open",
      createdAt: Date.now(),
    });
    await ctx.db.patch("applications", application._id, { status: "correction_requested", updatedAt: Date.now() });
    await recordEvent(ctx, application, "correction_requested", args.message.trim().slice(0, 400));
    return { ok: true as const, externalSent: false };
  },
});

export const requestExampleCorrection = mutation({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "A correction cannot be opened." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    if (application.status !== "submitted" && application.status !== "correction_submitted") {
      return { ok: false as const, status: "error" as const, message: "Submit the application before a correction example." };
    }
    const message = "Synthetic correction: upload a clearer transcript. The submitted snapshot stays unchanged.";
    await ctx.db.insert("correctionRequests", {
      applicationId: application._id,
      studentUserId: gate.userId,
      message,
      requestedKind: "Transcript",
      status: "open",
      createdAt: Date.now(),
    });
    await ctx.db.patch("applications", application._id, { status: "correction_requested", updatedAt: Date.now() });
    await recordEvent(ctx, application, "correction_requested", message);
    return { ok: true as const, externalSent: false };
  },
});

export const respondToCorrection = mutation({
  args: { applicationId: v.id("applications"), note: v.string() },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The correction cannot be sent." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    if (application.status !== "correction_requested") {
      return { ok: false as const, status: "error" as const, message: "There is no open correction request." };
    }
    const requests = await ctx.db
      .query("correctionRequests")
      .withIndex("by_application", (q) => q.eq("applicationId", application._id))
      .collect();
    const open = requests.filter((request) => request.status === "open");
    if (open.length === 0) {
      return { ok: false as const, status: "error" as const, message: "There is no open correction request." };
    }
    const kinds = new Set((await documentsFor(ctx, application._id)).map((document) => document.kind));
    const missing = open.find((request) => !kinds.has(request.requestedKind));
    if (missing) {
      return { ok: false as const, status: "incomplete" as const, message: `Upload ${missing.requestedKind} before sending the correction.` };
    }
    for (const request of open) {
      await ctx.db.patch("correctionRequests", request._id, { status: "responded", respondedAt: Date.now() });
    }
    await ctx.db.patch("applications", application._id, { status: "correction_submitted", updatedAt: Date.now() });
    await recordEvent(
      ctx,
      application,
      "correction_submitted",
      args.note.trim() ? args.note.trim().slice(0, 400) : "Correction submitted. The original snapshot stays frozen.",
    );
    return { ok: true as const };
  },
});

export const requestAssistant = mutation({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The assistant cannot review this application." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    const program = await ctx.db.get("applicationPrograms", application.programId);
    if (!program) return { ok: false as const, status: "error" as const, message: "The program record is missing." };
    const documents = await documentsFor(ctx, application._id);
    const completeness = evaluateCompleteness({
      trackKey: application.trackKey,
      checklist: program.checklist as ChecklistItem[],
      documentKinds: documents.map((document) => document.kind),
      attested: application.attested,
      collegeStudentId: application.collegeStudentId,
      incompleteMode: program.incompleteMode,
      opensAt: program.opensAt,
      closesAt: program.closesAt,
      now: Date.now(),
      submitted: application.status !== "draft",
    });
    const track = program.tracks.find((item) => item.key === application.trackKey);
    const note = simulateApplicationAssistant({
      programName: program.programName,
      trackLabel: track?.label ?? application.trackKey,
      completeness,
      frozen: application.status !== "draft",
    });
    await ctx.db.insert("applicationAssistantNotes", {
      applicationId: application._id,
      studentUserId: gate.userId,
      summary: note.summary,
      gaps: note.gaps,
      simulated: true,
      modelCalled: false,
      createdAt: Date.now(),
    });
    await recordEvent(ctx, application, "assistant", "Simulated assistant note saved. No model was called.");
    return { ok: true as const, ...note };
  },
});

export const refreshWatcher = mutation({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "Notices cannot be refreshed." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    const program = await ctx.db.get("applicationPrograms", application.programId);
    if (!program) return { ok: false as const, status: "error" as const, message: "The program record is missing." };
    const documents = await documentsFor(ctx, application._id);
    const completeness = evaluateCompleteness({
      trackKey: application.trackKey,
      checklist: program.checklist as ChecklistItem[],
      documentKinds: documents.map((document) => document.kind),
      attested: application.attested,
      collegeStudentId: application.collegeStudentId,
      incompleteMode: program.incompleteMode,
      opensAt: program.opensAt,
      closesAt: program.closesAt,
      now: Date.now(),
      submitted: application.status !== "draft",
    });
    const corrections = await ctx.db
      .query("correctionRequests")
      .withIndex("by_application", (q) => q.eq("applicationId", application._id))
      .collect();
    const drafts = buildWatcherNotices({
      applicationId: application._id,
      programName: program.programName,
      closesAt: program.closesAt,
      now: Date.now(),
      missingLabels: completeness.gaps.map((gap) => gap.label),
      openCorrection: corrections.some((request) => request.status === "open"),
      submitted: application.status !== "draft",
    });
    let created = 0;
    for (const draft of drafts) {
      const existing = await ctx.db
        .query("studentNotices")
        .withIndex("by_student_dedupe", (q) => q.eq("studentUserId", gate.userId).eq("dedupeKey", draft.dedupeKey))
        .unique();
      if (existing) {
        if (draft.dedupeKey.endsWith(":missing")) {
          await ctx.db.patch("studentNotices", existing._id, { body: draft.body, title: draft.title });
        }
        continue;
      }
      await ctx.db.insert("studentNotices", {
        studentUserId: gate.userId,
        applicationId: application._id,
        dedupeKey: draft.dedupeKey,
        title: draft.title,
        body: draft.body,
        read: false,
        channel: "in-app",
        externalSent: false,
        createdAt: Date.now(),
      });
      created += 1;
    }
    return { ok: true as const, created, externalSent: false, externalEffects: externalEffectsEnabled() };
  },
});

export const markNoticeRead = mutation({
  args: { noticeId: v.id("studentNotices") },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.manageOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The notice cannot be updated." };
    const notice = await ctx.db.get("studentNotices", args.noticeId);
    if (!notice || !ownsApplication(notice.studentUserId, gate.userId)) {
      return { ok: false as const, status: "permission-denied" as const, message: "This notice is not yours." };
    }
    await ctx.db.patch("studentNotices", notice._id, { read: true });
    return { ok: true as const };
  },
});

export const downloadPack = mutation({
  args: { applicationId: v.id("applications") },
  handler: async (ctx, args) => {
    const gate = await studentGate(ctx, "applications.readOwn");
    if (!gate.ok) return { ok: false as const, status: gate.status, message: "The pack cannot be downloaded." };
    const application = await ownedApplication(ctx, args.applicationId, gate.userId);
    if (!application) return { ok: false as const, status: "permission-denied" as const, message: "This application is not yours." };
    const program = await ctx.db.get("applicationPrograms", application.programId);
    if (!program) return { ok: false as const, status: "error" as const, message: "The program record is missing." };
    const snapshot = parseSnapshot(application.snapshot);
    const documents = snapshot
      ? snapshot.documents
      : (await documentsFor(ctx, application._id)).map((document) => ({
          kind: document.kind,
          originalName: document.originalName,
          content: document.content,
          contentHash: document.contentHash,
        }));
    const pack = previewPack({
      displayName: snapshot?.displayName ?? gate.user.displayName,
      documents,
      template: program.filenameTemplate,
      caseStyle: program.filenameCase,
      bundleKind: program.bundleKind,
    });
    if (!pack.ok) return { ok: false as const, status: "error" as const, message: pack.reason };
    if (pack.blocked.length > 0) {
      return { ok: false as const, status: "error" as const, message: pack.blocked.join(" ") };
    }
    if (pack.entries.length === 0) {
      return { ok: false as const, status: "incomplete" as const, message: "Upload a document before downloading the pack." };
    }
    const originals = await documentsFor(ctx, application._id);
    await recordEvent(ctx, application, "pack", "Application pack prepared. Original uploads were not changed.");
    if (program.bundleKind === "zip") {
      const zip = buildZip(pack.entries);
      return {
        ok: true as const,
        bundleKind: "zip" as const,
        filename: `${program.institutionSlug}-${program.cycleKey}-application.zip`,
        mimeType: "application/zip",
        base64: bytesToBase64(zip),
        files: pack.entries.map((entry) => ({ name: entry.exportName, content: entry.content })),
        originalsUnchanged: originals.every((document) => document.originalName.length > 0),
      };
    }
    return {
      ok: true as const,
      bundleKind: "separate" as const,
      filename: `${program.institutionSlug}-${program.cycleKey}-application`,
      mimeType: "text/plain",
      base64: null,
      files: pack.entries.map((entry) => ({ name: entry.exportName, content: entry.content })),
      originalsUnchanged: true,
    };
  },
});
