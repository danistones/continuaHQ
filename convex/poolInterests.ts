import type { MutationCtx, QueryCtx } from "./_generated/server.js";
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
  const ids = new Set(schools);
  const removed = rows.filter((row) => !ids.has(row.schoolCode));
  if (removed.length) {
    // The roster also indexes submitted applications. Withdrawing a planning
    // interest must not withdraw an application or preserve a prospect listing.
    const packets = await ctx.db
      .query("applicationPackets")
      .withIndex("by_student", (q) => q.eq("studentId", studentId))
      .collect();
    for (const row of removed) {
      if (
        packets.some((a) => a.packet.pathway.startsWith(row.schoolCode + ":"))
      ) {
        if (row.listed) await ctx.db.patch(row._id, { listed: false });
      } else await ctx.db.delete(row._id);
    }
  }
  for (const schoolCode of ids)
    if (!rows.some((r) => r.schoolCode === schoolCode))
      await ctx.db.insert("collegeInterests", {
        studentId,
        schoolCode,
        listed: disclosed.includes(schoolCode),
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
  recordNotice?: 1,
) {
  const paths = qualify(draft.schools, draft.pathways);
  const shares = await ctx.db
    .query("recordShares")
    .withIndex("by_student_program", (q) => q.eq("studentId", previous._id))
    .collect();
  for (const share of shares) {
    if (!draft.documentConsent || !paths.includes(share.pathway))
      await ctx.db.delete(share._id);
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
