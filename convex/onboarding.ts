import { syncInterests, syncRecordShares } from "./poolInterests.ts";
import { matchHolder } from "./names.ts";
import { matchesIssuer } from "./documentIdentity.ts";
import { college, type Catalog } from "../program-review/transfer.ts";
import type { Doc } from "./_generated/dataModel";
import {
  supplementaryIndex,
  confirmedProviders,
  programChecks,
  missingEvidence,
  requirements,
} from "./evidence.ts";
import {
  qualify,
  selectedPlans,
  request,
  currentResponses,
  pathwayGap,
  offerings,
  type ProgramRules,
  type CohortChoice,
  type Plan,
  type Response,
  withSingleCohorts,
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
  if (!student?.userId)
    throw new ConvexError("Sign in again to load your student account.");
  return { ...student, userId: student.userId };
}

export async function originalDocuments(ctx: QueryCtx, s: Doc<"students">) {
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
  return { transcripts, teas, supplements };
}
export async function documentsFor(
  ctx: QueryCtx,
  s: Doc<"students">,
  version = true,
  withCorrections = false,
) {
  const { transcripts, teas, supplements } = await originalDocuments(ctx, s);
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
import { publishedProgram, planningProgram } from "./programRelease.ts";

type Release = NonNullable<Awaited<ReturnType<typeof publishedProgram>>> &
  Pick<ProgramRules[number], "cohort" | "cohorts">;
function intakeRule(id: string, release: Release): ProgramRules[number] {
  const { rules, revision, guide, name, window } = release;
  const selection = guide?.pathway.entries.find(
    (e) => e.value.kind === "selection",
  )?.value;
  const mode = selection?.kind === "selection" ? selection.method : undefined;
  const method =
    !guide && !rules.requirements.length && !rules.criteria.length
      ? "unconfirmed"
      : mode === "points" || mode === "hybrid" || mode === "lottery"
        ? mode
        : mode === "gpaPools" || (!mode && !rules.criteria.length)
          ? "gpa"
          : "unconfirmed";
  return {
    id,
    name,
    revision,
    method,
    ...rules,
    ...(release.cohort ? { cohort: release.cohort } : {}),
    ...(release.cohorts ? { cohorts: release.cohorts } : {}),
    ...(guide?.guidance.calculation
      ? { calculation: guide.guidance.calculation }
      : {}),
    ...(window ? { window } : {}),
    ...(guide?.guidance.scoring && (method === "points" || method === "hybrid")
      ? { guideSlug: guide.slug, digest: guide.pathway.digest }
      : {}),
  };
}
async function resolvePlans(
  ctx: QueryCtx,
  schools: string[],
  choices: CohortChoice[] = [],
) {
  const rows = await Promise.all(
    offerings(schools).map(async ({ id }) => {
      const [school, code] = id.split(":");
      const target = choices.find((c) => c.program === id)?.name;
      const release = await planningProgram(ctx, school, code, target);
      // A retired or inconsistent choice must never use a different rubric.
      // Keep the replacement dates visible so the student can choose again.
      if (target && !release) {
        const current = await planningProgram(ctx, school, code);
        if (current)
          return {
            id,
            release: {
              ...current,
              guide: null,
              window: undefined,
              rules: { criteria: [], requirements: [] },
            },
          };
      }
      return release ? { id, release } : null;
    }),
  );
  return rows.flatMap((r) => (r ? [r] : []));
}
export async function releasedPlans(
  ctx: QueryCtx,
  schools: string[],
  choices?: CohortChoice[],
): Promise<ProgramRules> {
  return (await resolvePlans(ctx, schools, choices)).map(({ id, release }) =>
    intakeRule(id, release),
  );
}
export async function validLink(ctx: QueryCtx, program: string, key: string) {
  const s = await currentStudent(ctx);
  const schools = s.schools ?? [];
  const pathways = qualify(schools, s.pathways ?? []);
  if (
    !requirements(
      { schools, pathways },
      s.documentRequests ?? [],
      [],
      await releasedPlans(ctx, schools, s.cohorts),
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
// Use the same answer IDs and source filters on resume and when changing
// terms. A choice outside the selected rubric cannot drive a document request.
function answersFor(r: Response, allowed: Plan[]) {
  const plan = allowed.find((p) => p.id === r.program);
  if (!plan?.questions.length) return [];
  const ids = new Set(
    plan.questions.flatMap((g) => g.options.map((o) => o.id)),
  );
  return [
    {
      ...r,
      choices: r.choices.filter((id) => ids.has(id)),
      ...(r.sources
        ? { sources: r.sources.filter((src) => ids.has(src.choice)) }
        : {}),
    },
  ];
}

export async function profileFor(
  ctx: QueryCtx,
  s: Doc<"students">,
  version?: 2,
  pinned?: { id: string; release: Release },
) {
  const schools = currentSchoolIds(s.schools ?? []);
  const paths = qualify(schools, s.pathways ?? []).filter(
    (id) => !pinned || pinned.id === id,
  );
  const [documents, user, releases] = await Promise.all([
    documentsFor(ctx, s, !!version),
    s.userId ? ctx.db.get(s.userId) : null,
    pinned ? [pinned] : resolvePlans(ctx, schools, s.cohorts),
  ]);
  const programRules = releases.map(({ id, release }) =>
    intakeRule(id, release),
  );
  const current = canonicalStep(s.currentStep);
  const allowed = selectedPlans({ schools, pathways: paths }, programRules);
  const selection = {
    schools,
    pathways: paths,
    responses: currentResponses(s.responses).flatMap((r) =>
      answersFor(r, allowed),
    ),
  };
  const catalogs = new Map<string, Catalog>();
  const evidenceByProgram = await Promise.all(
    releases
      .filter(({ id }) => paths.includes(id))
      .map(async ({ id, release }) => {
        const { guide } = release;
        // Read the receiving and actual issuing campuses only, from one pinned release.
        let catalog: Catalog | undefined;
        if (guide && version) {
          const names = new Set([
            guide.school,
            ...documents.flatMap(
              (d) =>
                d.file?.reading?.record?.courses.map((c) =>
                  college(c.campus),
                ) ?? [],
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
        if (catalog) catalogs.set(id, catalog);
        const degree = guide?.pathway.entries.find(
          (e) => e.key === "points-degree",
        )?.value;
        return {
          id,
          providers: confirmedProviders(guide?.guidance),
          courseIndex: supplementaryIndex(documents, guide?.guidance, catalog),
          awardScope: degree?.kind === "factor" ? degree.awardScope : undefined,
        };
      }),
  );
  const requests = version
    ? (s.documentRequests ?? []).filter((r) => paths.includes(r.program))
    : [];
  // Keep the original single-guide fields for older clients during rollout.
  const single =
    evidenceByProgram.length === 1 ? evidenceByProgram[0] : undefined;
  return {
    catalog: pinned
      ? catalogs.get(pinned.id)
      : single
        ? catalogs.get(single.id)
        : undefined,
    profile: {
      programRules,
      requests,
      evidenceByProgram,
      providers: single?.providers ?? [],
      courseIndex: single?.courseIndex ?? [],
      awardScope: single?.awardScope,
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
              ...(s.sciencePicks
                ? {
                    sciencePicks: s.sciencePicks.filter((p) =>
                      paths.includes(p.program),
                    ),
                  }
                : {}),
              ...(s.cohorts?.length
                ? {
                    cohorts: s.cohorts.filter((c) => paths.includes(c.program)),
                  }
                : {}),
            }
          : {}),
      },
      documents,
      requirements: requirements(selection, requests, [], programRules),
      checks: programChecks(
        selection,
        documents,
        programRules,
        evidenceByProgram,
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
    recordNotice: v.optional(v.union(v.literal(1), v.literal(2))),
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
  handler: async (
    ctx,
    { revision, draft, intent, revisit, collegeNotice, recordNotice },
  ) => {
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

    const advancing = intent === "next";
    if (
      (intent === "finish" && current !== "review") ||
      (advancing && current === "review")
    )
      throw new ConvexError("Review your setup before finishing.");
    const needsConsent = advancing || intent === "finish";
    // Preserve saved choices from clients that predate the cohort field.
    let cohorts =
      draft.cohorts ??
      s.cohorts?.filter((c) => draft.pathways.includes(c.program)) ??
      [];
    if (
      draft.sciencePicks &&
      (draft.sciencePicks.length > 128 ||
        new Set(
          draft.sciencePicks.map((p) => JSON.stringify([p.program, p.key])),
        ).size !== draft.sciencePicks.length ||
        draft.sciencePicks.some(
          (p) =>
            p.key.length > 180 ||
            p.program.length > 180 ||
            p.release.length > 512 ||
            (p.source &&
              (!Number.isSafeInteger(p.source.index) ||
                p.source.index < 0 ||
                !Number.isSafeInteger(p.source.uploadedAt))),
        ))
    )
      throw new ConvexError("Check the selected science courses.");
    let programRules = await releasedPlans(ctx, draft.schools, cohorts);
    const selecting =
      (current === "pathways" && advancing) ||
      (intent === "edit" && !!recordNotice);
    if (selecting) {
      const defaults = withSingleCohorts(draft.pathways, cohorts, programRules);
      if (defaults.length !== cohorts.length) {
        cohorts = defaults;
        programRules = await releasedPlans(ctx, draft.schools, cohorts);
      }
    }
    for (const choice of cohorts) {
      const rule = programRules.find((p) => p.id === choice.program);
      const saved = s.cohorts?.some(
        (c) => c.program === choice.program && c.name === choice.name,
      );
      if (
        (!saved || selecting || intent === "finish") &&
        (rule?.cohort !== choice.name ||
          (!saved && !rule.cohorts?.some((c) => c.name === choice.name)))
      )
        throw new ConvexError(
          "This cohort is unavailable. Choose a current term in Pathways.",
        );
    }
    if (
      selecting &&
      programRules.some(
        (r) => draft.pathways.includes(r.id) && r.cohorts?.length && !r.cohort,
      )
    )
      throw new ConvexError("Choose a cohort for each available pathway.");
    if (
      draft.responses &&
      (current === "pathways" || selecting) &&
      (cohorts.length || s.cohorts?.length)
    ) {
      // A prior autosave can have changed the term while the client still
      // holds answers from the previous checklist.
      const plans = selectedPlans(draft, programRules);
      draft.responses = draft.responses.flatMap((r) => answersFor(r, plans));
    }
    const error = validateDraft(
      draft,
      finished || needsConsent,
      new Date().toISOString().slice(0, 10),
      needsConsent,
      programRules,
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
        programRules,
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
      cohorts: cohorts.length ? cohorts : undefined,
      documentsDeferred: undefined,
      documentConsentAt: draft.documentConsent
        ? (s.documentConsentAt ?? Date.now())
        : undefined,
      ...(!draft.documentConsent ? { pendingName: undefined } : {}),
      contactConsentAt: draft.contactConsent
        ? (s.contactConsentAt ?? Date.now())
        : undefined,
      revision: revision + 1,
      // Account creation, QR prefill and manual entry never come through
      // this mutation. Only a student's first successful setup write counts.
      ...(!finished &&
      s.onboardingStartedAt === undefined &&
      current === "personal-information" &&
      !s.mailing &&
      !s.contactConsentAt &&
      !s.documentConsentAt
        ? { onboardingStartedAt: Date.now() }
        : {}),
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
    if (completedAt !== undefined)
      await syncRecordShares(ctx, s, draft, recordNotice);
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
    if (
      !s?.userId ||
      (await ctx.db.get(s.userId))?.status !== "active" ||
      requests.length > 25
    )
      throw new ConvexError("Check student and request count.");
    const schools = currentSchoolIds(s.schools ?? []);
    const plans = selectedPlans(
      {
        schools,
        pathways: qualify(schools, s.pathways ?? []),
      },
      await releasedPlans(ctx, schools, s.cohorts),
    );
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
