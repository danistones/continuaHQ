import { qualify, selectedPlans, request } from "./intake.ts";
import { currentSchoolIds } from "./adnSchools.ts";
import { recordProgress } from "./emailQueue.ts";
import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server.js";
import { ownStudent } from "./students.ts";
import {
  steps,
  canonicalStep,
  cleanText,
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
  args: { version: v.optional(v.literal(2)) },
  handler: async (ctx, { version }) => {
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
      return {
        name: file.name,
        size: file.size,
        uploadedAt: file.uploadedAt,
        ...(version
          ? { reading: file.reading, confirmedAt: file.confirmedAt }
          : {}),
      };
    }
    const schools = currentSchoolIds(s.schools ?? []);
    const paths = qualify(schools, s.pathways ?? []);
    const current = canonicalStep(s.currentStep);
    return {
      requests: version
        ? (s.documentRequests ?? []).filter((r) => paths.includes(r.program))
        : [],
      deferred: s.documentsDeferred ?? false,
      email: user?.email,
      step:
        s.completedAt !== undefined
          ? ("home" as const)
          : version
            ? current
            : current === "personal-information"
              ? ("personal" as const)
              : current === "colleges"
                ? ("schools" as const)
                : current,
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
        schools,
        pathways: version
          ? paths
          : s.responses
            ? [...new Set(paths.map((p) => p.split(":")[1]))]
            : (s.pathways ?? []),
        ...(version
          ? {
              responses: (s.responses ?? []).filter((r) =>
                paths.includes(r.program),
              ),
            }
          : {}),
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
    revisit: v.optional(
      v.union(
        v.literal("personal-information"),
        v.literal("colleges"),
        v.literal("pathways"),
        v.literal("documents"),
      ),
    ),
    intent: v.union(
      v.literal("draft"),
      v.literal("next"),
      v.literal("skip"),
      v.literal("finish"),
      v.literal("back"),
      v.literal("edit"),
    ),
  },
  handler: async (ctx, { revision, draft, intent, revisit }) => {
    const s = await currentStudent(ctx);
    if (s.revision !== revision)
      throw new ConvexError(
        "Your profile changed in another tab. Reload to see the saved version.",
      );
    const finished = s.completedAt !== undefined;
    if (finished !== (intent === "edit"))
      throw new ConvexError("Reload to see the latest step.");
    const current = canonicalStep(s.currentStep);
    if (s.responses !== undefined && draft.responses === undefined)
      throw new ConvexError("Reload to use the updated setup.");
    if (revisit && (finished || current !== "review" || intent !== "back"))
      throw new ConvexError("Review your setup first.");
    const advancing = intent === "next" || intent === "skip";
    if (intent === "skip" && current === "personal-information")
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
    const next = revisit ?? steps[Math.max(index, 0)];
    await ctx.db.patch(s._id, {
      ...normalizeDraft(draft),
      ...(current === "documents" && advancing
        ? { documentsDeferred: intent === "skip" }
        : finished && draft.responses
          ? { documentsDeferred: false }
          : {}),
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

// Trusted operator entry until counselors have scoped caseload permissions.
// A student cannot add a request to another person's record.
export const setDocumentRequests = internalMutation({
  args: { studentId: v.id("students"), requests: v.array(request) },
  handler: async (ctx, { studentId, requests }) => {
    const s = await ctx.db.get(studentId);
    if (!s || requests.length > 25)
      throw new ConvexError("Check student and request count.");
    const schools = currentSchoolIds(s.schools ?? []);
    const plans = selectedPlans({
      schools,
      pathways: qualify(schools, s.pathways ?? []),
    });
    const seen = new Set<string>();
    const clean = requests.map(({ program, label }) => {
      label = cleanText(label);
      const key = program + ":" + label.toLowerCase();
      if (
        !plans.some((p) => p.id === program) ||
        !label ||
        label.length > 160 ||
        seen.has(key)
      )
        throw new ConvexError("Check program and document title.");
      seen.add(key);
      return { program, label };
    });
    await ctx.db.patch(studentId, { documentRequests: clean });
  },
});

// A comparison deep link can reopen this step without replaying Skip or
// resubmitting an older tab's draft. Keep personal consent and completion intact.
export const openDocuments = mutation({
  args: { revision: v.number() },
  handler: async (ctx, { revision }) => {
    const s = await currentStudent(ctx);
    const current = canonicalStep(s.currentStep);
    if (s.completedAt !== undefined || current === "documents") return;
    if (
      s.revision !== revision ||
      current === "personal-information" ||
      !s.contactConsent
    )
      throw new ConvexError(
        "Resume your current setup before opening Documents.",
      );
    await ctx.db.patch(s._id, {
      currentStep: "documents",
      revision: revision + 1,
    });
  },
});
