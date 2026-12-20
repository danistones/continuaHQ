import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server.js";
import { ownAccount } from "./accounts.ts";
import { byAccount } from "./students.ts";
import { steps, draftValidator, blankAddress, validateDraft } from "./setup.ts";

export async function currentStudent(ctx: QueryCtx) {
  const { account } = await ownAccount(ctx);
  const student = account && (await byAccount(ctx, account._id));
  if (!student)
    throw new ConvexError("Sign in again to load your student account.");
  return student;
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    const s = await currentStudent(ctx);
    const transcripts = await ctx.db
      .query("transcripts")
      .withIndex("by_student_school", (q) => q.eq("studentId", s._id))
      .collect();
    return {
      step:
        s.completedAt !== undefined
          ? ("home" as const)
          : (s.currentStep ?? "personal"),
      revision: s.revision ?? 0,
      draft: {
        givenName: s.givenName ?? "",
        familyName: s.familyName ?? "",
        preferredName: s.preferredName ?? "",
        dateOfBirth: s.dateOfBirth ?? "",
        phone: s.phone ?? "",
        mailing: s.mailing ?? blankAddress(),
        physical: s.physical ?? null,
        schools: s.schools ?? [],
        pathways: s.pathways ?? [],
      },
      documents: transcripts.map(({ school, file }) => ({
        school,
        file: file
          ? { name: file.name, size: file.size, uploadedAt: file.uploadedAt }
          : null,
      })),
    };
  },
});

// Only the server moves the checkpoint. Editing the finished profile cannot restart setup.
export const save = mutation({
  args: {
    revision: v.number(),
    draft: draftValidator,
    intent: v.union(
      v.literal("draft"),
      v.literal("next"),
      v.literal("back"),
      v.literal("edit"),
    ),
  },
  handler: async (ctx, { revision, draft, intent }) => {
    const s = await currentStudent(ctx);
    if ((s.revision ?? 0) !== revision)
      throw new ConvexError(
        "Your profile changed in another tab. Reload to see the saved version.",
      );
    const finished = s.completedAt !== undefined;
    if (finished !== (intent === "edit"))
      throw new ConvexError("Reload to see the latest step.");
    const current = s.currentStep ?? "personal";
    const error = validateDraft(
      draft,
      finished || intent === "next",
      new Date().toISOString().slice(0, 10),
    );
    if (error) throw new ConvexError(error);
    const index =
      steps.indexOf(current) +
      (intent === "next" ? 1 : intent === "back" ? -1 : 0);
    const completedAt = finished
      ? s.completedAt
      : index === steps.length
        ? Date.now()
        : undefined;
    const next = steps[Math.max(index, 0)];
    await ctx.db.patch(s._id, {
      ...draft,
      revision: revision + 1,
      currentStep: completedAt === undefined ? next : undefined,
      completedAt,
    });
    return revision + 1;
  },
});
