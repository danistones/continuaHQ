import { syncInterests } from "./poolInterests.ts";
import { matchHolder } from "./names.ts";
import { matchesIssuer } from "./documentIdentity.ts";
import { college, type Catalog } from "../program-review/transfer.ts";
import type { Doc } from "./_generated/dataModel";
import {
  supplementaryIndex,
  confirmedProviders,
  evidenceChecks,
  missingEvidence,
  requirements,
} from "./evidence.ts";
import {
  qualify,
  selectedPlans,
  request,
  currentResponses,
  pathwayGap,
  generic,
} from "./intake.ts";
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

export async function documentsFor(
  ctx: QueryCtx,
  s: Doc<"students">,
  version = true,
  withCorrections = false,
) {
  const transcripts = await ctx.db
    .query("transcripts")
    .withIndex("by_student_school", (q) => q.eq("studentId", s._id))
    .collect();
  const [teas, supplements] = await Promise.all([
    ctx.db
      .query("teasTranscripts")
      .withIndex("by_student", (q) => q.eq("studentId", s._id))
      .collect(),
    ctx.db
      .query("supplementalDocuments")
      .withIndex("by_student_label", (q) => q.eq("studentId", s._id))
      .collect(),
  ]);
  function metadata(file: NonNullable<(typeof transcripts)[number]["file"]>) {
    return {
      name: file.name,
      size: file.size,
      uploadedAt: file.uploadedAt,
      ...(version
        ? {
            ...(withCorrections ? { corrections: file.corrections } : {}),
            checkedKind: file.checkedKind,
            nameMatch: matchHolder(s, file.reading?.holder),
            reading: file.reading,
            confirmedAt: file.confirmedAt,
          }
        : {}),
    };
  }
  return [
    ...transcripts.map(
      ({ school, file, collegeId, awardExpected, fileKey }) => ({
        awardExpected,
        collegeId,
        target: {
          kind: "school" as const,
          school,
          ...(fileKey ? { fileKey } : {}),
        },
        file: file
          ? {
              ...metadata(file),
              ...(!file.reading || !matchesIssuer(school, file.reading)
                ? {
                    checkedKind: undefined,
                    nameMatch: undefined,
                    reading: undefined,
                    confirmedAt: undefined,
                  }
                : {}),
            }
          : null,
      }),
    ),
    ...teas.map(({ fileKey, file }) => ({
      target: { kind: "teas" as const, ...(fileKey ? { fileKey } : {}) },
      file: metadata(file),
    })),
    ...supplements.map(({ label, file, requirement, fileKey }) => ({
      requirement,
      target: {
        kind: "supplemental" as const,
        label,
        ...(fileKey ? { fileKey } : {}),
      },
      file: metadata(file),
    })),
  ];
}
import { effectiveGuide, programFor } from "./programRelease.ts";
import type { Snapshot } from "./cohorts.ts";
export async function releasedPlans(ctx: QueryCtx, schools: string[]) {
  if (!schools.includes("long-beach-city-college")) return [];
  const rows = await Promise.all(
    ["adn", "lvn-rn"].map((code) =>
      programFor(ctx, "long-beach-city-college", code),
    ),
  );
  return rows.flatMap((p) =>
    p?.activeRules
      ? [
          {
            id: "long-beach-city-college:" + p.code,
            revision: p.activeRevision ?? 0,
            ...(JSON.parse(p.activeRules) as Snapshot),
          },
        ]
      : [],
  );
}
export async function guideFor(ctx: QueryCtx, s: Doc<"students">) {
  if (!qualify(s.schools ?? [], s.pathways ?? []).includes(generic)) return;
  const row = await effectiveGuide(
    ctx,
    await ctx.db
      .query("programGuides")
      .withIndex("by_slug", (q) => q.eq("slug", "lbcc/adn"))
      .unique(),
  );
  if (row)
    return {
      awardScope: row.pathway.entries.flatMap((e) =>
        e.key === "points-degree" &&
        e.value.kind === "factor" &&
        e.value.awardScope
          ? [e.value.awardScope]
          : [],
      )[0],
      guidance: row.guidance,
      school: row.school,
      catalogVersion: row.catalogVersion,
      courses: row.pathway.entries
        .filter((e) => e.value.kind === "course")
        .map(({ key, title }) => ({ key, title })),
    };
}
export async function validLink(ctx: QueryCtx, program: string, key: string) {
  const s = await currentStudent(ctx);
  const schools = s.schools ?? [];
  const pathways = qualify(schools, s.pathways ?? []);
  const guide = await guideFor(ctx, s);
  if (
    !requirements(
      { schools, pathways },
      s.documentRequests ?? [],
      guide?.courses,
      await releasedPlans(ctx, schools),
    ).some((r) => r.program === program && r.key === key)
  )
    throw new ConvexError("Choose a current program requirement.");
}

export const get = query({
  args: { version: v.optional(v.literal(2)) },
  handler: async (ctx, { version }) => {
    return (await profileFor(ctx, await currentStudent(ctx), version)).profile;
  },
});
export async function profileFor(
  ctx: QueryCtx,
  s: Doc<"students">,
  version?: 2,
) {
  const [documents, user, guide] = await Promise.all([
    documentsFor(ctx, s, !!version),
    ctx.db.get(s.userId),
    guideFor(ctx, s),
  ]);
  const schools = currentSchoolIds(s.schools ?? []);
  const paths = qualify(schools, s.pathways ?? []);
  const programRules = await releasedPlans(ctx, schools);
  const current = canonicalStep(s.currentStep);
  const selection = {
    schools,
    pathways: paths,
    responses: currentResponses(s.responses).filter((r) =>
      paths.includes(r.program),
    ),
  };
  // Read the receiving and actual issuing campuses only, from one pinned release.
  let catalog: Catalog | undefined;
  if (
    guide &&
    version &&
    documents.some(
      (d) =>
        d.target.kind === "school" && d.file?.reading?.record?.courses.length,
    )
  ) {
    const names = new Set([
      guide.school,
      ...documents.flatMap(
        (d) =>
          d.file?.reading?.record?.courses.map((c) => college(c.campus)) ?? [],
      ),
    ]);
    const colleges = await Promise.all(
      [...names].map((name) =>
        ctx.db
          .query("guideCatalogs")
          .withIndex("by_version_college", (q) =>
            q.eq("version", guide.catalogVersion).eq("college", name),
          )
          .unique(),
      ),
    );
    catalog = {
      school: guide.school,
      guidance: guide.guidance,
      index: Object.fromEntries(
        colleges.flatMap((c) =>
          c
            ? [
                [
                  c.college,
                  Object.fromEntries(
                    c.subjects.map((s) => [s.descriptor, s.approvals]),
                  ),
                ],
              ]
            : [],
        ),
      ),
    };
  }
  const requests = version
    ? (s.documentRequests ?? []).filter((r) => paths.includes(r.program))
    : [];
  const courseIndex = supplementaryIndex(documents, guide?.guidance, catalog);
  const providers = confirmedProviders(guide?.guidance);
  return {
    catalog,
    profile: {
      programRules,
      requests,
      providers,
      courseIndex,
      awardScope: guide?.awardScope,
      coverage: s.transcriptCoverage,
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
        ...(s.otherNames ? { otherNames: s.otherNames } : {}),
        dateOfBirth: s.dateOfBirth ?? "",
        phone: displayPhone(s.phone ?? ""),
        contactConsent: s.contactConsent,
        documentConsent: !!s.documentConsent && !!s.documentConsentAt,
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
              responses: selection.responses,
            }
          : {}),
      },
      documents,
      requirements: requirements(
        selection,
        requests,
        guide?.courses,
        programRules,
      ),
      checks: evidenceChecks(
        selection,
        documents,
        guide?.guidance,
        catalog,
        guide?.awardScope,
        courseIndex,
        providers,
        programRules,
      ),
    },
  };
}

// Only the server moves the checkpoint. Editing the finished profile cannot restart setup.
export const save = mutation({
  args: {
    revision: v.number(),
    draft: draftValidator,
    collegeNotice: v.optional(v.literal(1)),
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
      v.literal("finish"),
      v.literal("back"),
      v.literal("edit"),
    ),
  },
  handler: async (ctx, { revision, draft, intent, revisit, collegeNotice }) => {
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
    if (
      revisit &&
      (finished ||
        (current !== "review" && revisit !== "personal-information") ||
        intent !== "back")
    )
      throw new ConvexError("Review your setup first.");
    if (draft.pathways.some((id) => id === "lvn-rn" || id.endsWith(":lvn-rn")))
      throw new ConvexError(
        "LVN to RN is unavailable. Choose a different pathway.",
      );
    const advancing = intent === "next";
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
    if (needsConsent && current !== "personal-information") {
      if (!draft.schools.length)
        throw new ConvexError("Choose at least one college.");
      if (current !== "colleges" && pathwayGap(draft.schools, draft.pathways))
        throw new ConvexError("Choose a pathway for each college.");
    }
    if (needsConsent && (current === "documents" || current === "review")) {
      const rows = await documentsFor(ctx, s);
      const missing = missingEvidence(
        { ...draft, pathways: qualify(draft.schools, draft.pathways) },
        rows,
        s.documentRequests ?? [],
        s.transcriptCoverage,
        await releasedPlans(ctx, draft.schools),
      );
      if (missing.length) throw new ConvexError(missing[0].message);
    }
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
      documentsDeferred: undefined,
      documentConsentAt: draft.documentConsent
        ? (s.documentConsentAt ?? Date.now())
        : undefined,
      ...(!draft.documentConsent ? { pendingName: undefined } : {}),
      contactConsentAt: draft.contactConsent
        ? (s.contactConsentAt ?? Date.now())
        : undefined,
      revision: revision + 1,
      currentStep: completedAt === undefined ? next : undefined,
      completedAt,
    });
    const before = currentSchoolIds(s.schools ?? []);
    const selected = currentSchoolIds(draft.schools);
    await syncInterests(
      ctx,
      s._id,
      selected,
      collegeNotice ? selected.filter((code) => !before.includes(code)) : [],
    );
    if (finished) {
      const paths = qualify(draft.schools, draft.pathways);
      const shares = await ctx.db
        .query("recordShares")
        .withIndex("by_student_program", (q) => q.eq("studentId", s._id))
        .collect();
      for (const share of shares)
        if (!draft.documentConsent || !paths.includes(share.pathway))
          await ctx.db.delete(share._id);
    }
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

// A comparison deep link can reopen this step without bypassing the earlier steps or
// resubmitting an older tab's draft. Keep personal consent and completion intact.
export const openDocuments = mutation({
  args: { revision: v.number() },
  handler: async (ctx, { revision }) => {
    const s = await currentStudent(ctx);
    const current = canonicalStep(s.currentStep);
    if (s.completedAt !== undefined || current === "documents") return;
    if (s.revision !== revision || current !== "review" || !s.contactConsent)
      throw new ConvexError(
        "Resume your current setup before opening Documents.",
      );
    await ctx.db.patch(s._id, {
      currentStep: "documents",
      revision: revision + 1,
    });
  },
});
