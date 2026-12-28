import type { MutationCtx, QueryCtx } from "./_generated/server.js";
import { ConvexError } from "convex/values";
import { qualify } from "./intake.ts";
import type { Draft } from "./setup.ts";
import type { Doc, Id } from "./_generated/dataModel";
// Never use this index to grant access to a student record. An interest is
// separate from a program share. Historical selections are anonymous.
export async function syncInterests(
  ctx: MutationCtx,
  studentId: Id<"students">,
  schools: string[],
  disclosed: string[] = [],
) {
  const rows = await ctx.db
    .query("collegeInterests")
    .withIndex("by_interest_student", (q) => q.eq("studentId", studentId))
    .collect();
  // One college index entry covers planning, submitted applications and QR
  // prospects. Attendance never changes live record sharing or enrollment.
  const selected = new Set(schools);
  const ids = new Set(selected);
  const [packets, visits] = await Promise.all([
    ctx.db
      .query("applicationPackets")
      .withIndex("by_student", (q) => q.eq("studentId", studentId))
      .collect(),
    ctx.db
      .query("programAttendance")
      .withIndex("by_attendance", (q) => q.eq("studentId", studentId))
      .collect(),
  ]);
  for (const packet of packets) ids.add(packet.packet.pathway.split(":")[0]);
  for (const id of new Set(visits.map((v) => v.programId))) {
    const program = await ctx.db.get(id);
    const school = program && (await ctx.db.get(program.institutionId));
    if (school) ids.add(school.code);
  }
  for (const row of rows) {
    if (!ids.has(row.schoolCode)) await ctx.db.delete(row._id);
    else {
      const listed =
        selected.has(row.schoolCode) &&
        (row.listed || disclosed.includes(row.schoolCode));
      if (listed !== row.listed) await ctx.db.patch(row._id, { listed });
    }
  }
  for (const schoolCode of ids)
    if (!rows.some((r) => r.schoolCode === schoolCode))
      await ctx.db.insert("collegeInterests", {
        studentId,
        schoolCode,
        listed: selected.has(schoolCode) && disclosed.includes(schoolCode),
      });
}
// Directory pathway IDs must match both active workspace codes exactly.
export async function workspaces(ctx: QueryCtx, pathways: string[]) {
  const list = await Promise.all(
    pathways.map(async (pathway) => {
      const [institutionCode, code] = pathway.split(":");
      const inst = await ctx.db
        .query("institutions")
        .withIndex("by_code", (q) => q.eq("code", institutionCode))
        .unique();
      if (!inst?.active) return null;
      const program = await ctx.db
        .query("programs")
        .withIndex("by_institution_code", (q) =>
          q.eq("institutionId", inst._id).eq("code", code),
        )
        .unique();
      return program?.active
        ? {
            pathway,
            programId: program._id,
            label: inst.name + " · " + program.name,
          }
        : null;
    }),
  );
  return list.filter((w) => w !== null);
}

// Only completion and saved pathway additions with the record disclosure
// can create grants. Listing a prospect, backfills and ordinary edits cannot.
export async function syncRecordShares(
  ctx: MutationCtx,
  previous: Doc<"students">,
  draft: Draft,
  recordNotice?: 1 | 2,
) {
  const paths = qualify(draft.schools, draft.pathways);
  const shares = await ctx.db
    .query("recordShares")
    .withIndex("by_student_program", (q) => q.eq("studentId", previous._id))
    .collect();
  // No per-program or per-file opt-out while an automatically shared
  // pathway stays selected. Only guard a withdrawal of existing permission.
  if (
    (previous.documentConsent && !draft.documentConsent) ||
    (previous.contactConsent && !draft.contactConsent)
  ) {
    const retained = shares.filter(
      (g) => g.recordNotice === 2 && paths.includes(g.pathway),
    );
    if (retained.length) {
      const active = await workspaces(
        ctx,
        retained.map((g) => g.pathway),
      );
      if (active.some((w) => retained.some((g) => g.programId === w.programId)))
        throw new ConvexError(
          "Remove the selected pathways with full access before changing these permissions.",
        );
    }
  }
  for (const share of shares) {
    if (!draft.documentConsent || !paths.includes(share.pathway))
      await revokeGrant(ctx, share);
  }
  if (!draft.documentConsent || !recordNotice) return;

  // Never infer a grant from an older global "adn" choice, or re-enable
  // access for a previously private selection during an unrelated edit.
  const existing =
    previous.completedAt === undefined
      ? []
      : qualify(previous.schools ?? [], previous.pathways ?? []);
  const added = paths.filter(
    (id) => draft.pathways.includes(id) && !existing.includes(id),
  );
  for (const { programId, pathway } of await workspaces(ctx, added)) {
    if (shares.some((g) => g.programId === programId && g.pathway === pathway))
      continue;
    await ctx.db.insert("recordShares", {
      studentId: previous._id,
      programId,
      pathway,
      sharedAt: Date.now(),
      recordNotice,
    });
  }
}

// Display identity is stable across colleges, tied to the student row and
// independent of Clerk identifiers, owner analytics and college-issued SIDs.
export async function continuaId(id: Id<"students">) {
  const hash = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode("continua-student-v1:" + id),
    ),
  );
  const hex = Array.from(hash.slice(0, 8), (b) =>
    b.toString(16).padStart(2, "0"),
  )
    .join("")
    .toUpperCase();
  return "C-" + hex.match(/.{4}/g)!.join("-");
}
export async function sessionReceipts(
  ctx: QueryCtx,
  studentId: Id<"students">,
  programId?: Id<"programs">,
) {
  const events = await ctx.db
    .query("programAttendance")
    .withIndex("by_attendance", (q) => {
      const entries = q.eq("studentId", studentId);
      return programId ? entries.eq("programId", programId) : entries;
    })
    .collect();
  return Promise.all(
    events
      .filter((e) => e.confirmation && e.sessionId)
      .sort(
        (a, b) =>
          b.attendedOn.localeCompare(a.attendedOn) ||
          (b.checkedInAt ?? 0) - (a.checkedInAt ?? 0),
      )
      .map(async (event) => {
        const p = await ctx.db.get(event.programId);
        const school =
          p && !programId ? await ctx.db.get(p.institutionId) : null;
        return {
          program: [school?.name, p?.name].filter(Boolean).join(" · "),
          date: event.attendedOn,
          code: event.confirmation!.match(/.{1,4}/g)!.join("-"),
        };
      }),
  );
}

// Remember ownership only when there is history to reconcile. Never
// re-use an old grant on re-selection, even for the same school.
export async function revokeGrant(
  ctx: MutationCtx,
  grant: Doc<"recordShares">,
) {
  const shareId = grant._id;
  if (
    (await ctx.db
      .query("applicantReviews")
      .withIndex("by_record", (q) => q.eq("share", shareId))
      .first()) ||
    (await ctx.db
      .query("applicantDownloads")
      .withIndex("by_share", (q) => q.eq("shareId", shareId))
      .first())
  ) {
    await ctx.db.insert("revokedGrants", {
      shareId,
      studentId: grant.studentId,
    });
  }
  await ctx.db.delete(shareId);
}
