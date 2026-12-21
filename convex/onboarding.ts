import { currentSchoolIds } from "./adnSchools.ts";
import { recordProgress } from "./emailQueue.ts";
import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server.js";
import { ownStudent } from "./students.ts";
import {
  steps,
  draftValidator,
  blankAddress,
  validateDraft,
  normalizeDraft,
  displayPhone,
} from "./setup.ts";

export async function currentStudent(ctx: QueryCtx) {
  const student = await ownStudent(ctx);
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
    const [teas, supplements, user] = await Promise.all([
      ctx.db
        .query("teasTranscripts")
        .withIndex("by_student", (q) => q.eq("studentId", s._id))
        .unique(),
      ctx.db
        .query("supplementalDocuments")
        .withIndex("by_student_label", (q) => q.eq("studentId", s._id))
        .collect(),
      ctx.db.get(s.userId),
    ]);
    function metadata(file: NonNullable<(typeof transcripts)[number]["file"]>) {
      return { name: file.name, size: file.size, uploadedAt: file.uploadedAt };
    }
    return {
      email: user?.email,
      step:
        s.completedAt !== undefined
          ? ("home" as const)
          : (s.currentStep ?? "personal"),
      revision: s.revision,
      draft: {
        firstName: s.firstName ?? "",
        lastName: s.lastName ?? "",
        preferredFirstName: s.preferredFirstName ?? "",
        dateOfBirth: s.dateOfBirth ?? "",
        phone: displayPhone(s.phone ?? ""),
        contactConsent: s.contactConsent,
        mailing: s.mailing ?? blankAddress(),
        physical: s.physical ?? null,
        schools: currentSchoolIds(s.schools ?? []),
        pathways: s.pathways ?? [],
      },
      documents: [
        ...transcripts.map(({ school, file }) => ({
          target: { kind: "school" as const, school },
          file: file ? metadata(file) : null,
        })),
        ...(teas
          ? [{ target: { kind: "teas" as const }, file: metadata(teas.file) }]
          : []),
        ...supplements.map(({ label, file }) => ({
          target: { kind: "supplemental" as const, label },
          file: metadata(file),
        })),
      ],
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
      v.literal("skip"),
      v.literal("finish"),
      v.literal("back"),
      v.literal("edit"),
    ),
  },
  handler: async (ctx, { revision, draft, intent }) => {
    const s = await currentStudent(ctx);
    if (s.revision !== revision)
      throw new ConvexError(
        "Your profile changed in another tab. Reload to see the saved version.",
      );
    const finished = s.completedAt !== undefined;
    if (finished !== (intent === "edit"))
      throw new ConvexError("Reload to see the latest step.");
    const current = s.currentStep ?? "personal";
    const advancing = intent === "next" || intent === "skip";
    if (intent === "skip" && current === "personal")
      throw new ConvexError("Complete your personal information first.");
    if (
      (intent === "finish" && current !== "review") ||
      (advancing && current === "review")
    )
      throw new ConvexError("Review your setup before finishing.");
    const needsConsent = advancing || intent === "finish";
    const error = validateDraft(
      draft,
      finished || needsConsent,
      new Date().toISOString().slice(0, 10),
      needsConsent,
    );
    if (error) throw new ConvexError(error);
    const index =
      steps.indexOf(current) + (advancing ? 1 : intent === "back" ? -1 : 0);
    const completedAt = finished
      ? s.completedAt
      : intent === "finish"
        ? Date.now()
        : undefined;
    const next = steps[Math.max(index, 0)];
    await ctx.db.patch(s._id, {
      ...normalizeDraft(draft),
      contactConsentAt: draft.contactConsent
        ? (s.contactConsentAt ?? Date.now())
        : undefined,
      revision: revision + 1,
      currentStep: completedAt === undefined ? next : undefined,
      completedAt,
    });
    if (!finished) await recordProgress(ctx, s._id, completedAt !== undefined);
    return revision + 1;
  },
});
