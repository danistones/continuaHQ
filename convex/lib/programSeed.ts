import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import {
  PROGRAM_CATALOG,
  PROGRAM_INSTITUTIONS,
  type FixtureProgram,
} from "../../fixtures/programs";
import { ensureCatalog } from "./catalog";

async function ensureInstitution(
  ctx: MutationCtx,
  spec: (typeof PROGRAM_INSTITUTIONS)[number],
): Promise<Id<"institutions">> {
  const existing = await ctx.db
    .query("institutions")
    .withIndex("by_slug", (q) => q.eq("slug", spec.slug))
    .unique();
  if (existing) {
    if (!existing.region || !existing.timezone) {
      await ctx.db.patch("institutions", existing._id, {
        region: spec.region,
        timezone: spec.timezone,
      });
    }
    return existing._id;
  }
  return await ctx.db.insert("institutions", {
    name: spec.name,
    slug: spec.slug,
    synthetic: spec.synthetic,
    region: spec.region,
    timezone: spec.timezone,
  });
}

async function insertVersion(
  ctx: MutationCtx,
  programId: Id<"programs">,
  institutionId: Id<"institutions">,
  spec: FixtureProgram,
  kind: "published" | "draft",
  trackIds: Map<string, Id<"tracks">>,
): Promise<Id<"policyVersions">> {
  const now = Date.now();
  const published = kind === "published" ? spec.published : undefined;
  const draft = kind === "draft" ? spec.draft : undefined;
  const body = published ?? draft;
  if (!body) throw new Error("Missing version body");

  const versionId = await ctx.db.insert("policyVersions", {
    programId,
    versionNumber: body.versionNumber,
    status: kind,
    summary: body.summary,
    selectionMethod: body.selectionMethod,
    selectionNotes: body.selectionNotes,
    reviewStatus: published?.reviewStatus ?? "needs_review",
    certificationStatus: published?.certificationStatus ?? "uncertified",
    certifiedByLabel: published?.certifiedByLabel,
    certificationSimulated: published?.certificationSimulated ?? false,
    publishedAt: published?.publishedAt,
    lastVerifiedAt: published?.lastVerifiedAt,
    createdAt: now,
    updatedAt: now,
  });

  const sourceIds = new Map<string, Id<"policySources">>();
  for (const source of body.sources) {
    const sourceId = await ctx.db.insert("policySources", {
      institutionId,
      programId,
      policyVersionId: versionId,
      title: source.title,
      kind: source.kind,
      url: source.url,
      locator: source.locator,
      retrievedAt: source.retrievedAt,
      originalWording: source.originalWording,
      reviewStatus: source.reviewStatus,
      importStatus: source.importStatus,
    });
    sourceIds.set(source.title, sourceId);
  }

  let order = 0;
  for (const requirement of body.requirements) {
    await ctx.db.insert("requirements", {
      policyVersionId: versionId,
      trackId: requirement.trackSlug ? trackIds.get(requirement.trackSlug) : undefined,
      compareKey: requirement.compareKey,
      label: requirement.label,
      kind: requirement.kind,
      originalWording: requirement.originalWording,
      minGrade: requirement.minGrade,
      minUnits: requirement.minUnits,
      recencyYears: requirement.recencyYears,
      labModality: requirement.labModality,
      completeBy: requirement.completeBy,
      anyOf: requirement.anyOf,
      combinedCourseRejected: requirement.combinedCourseRejected,
      minGpa: requirement.minGpa,
      examName: requirement.examName,
      examMinimum: requirement.examMinimum,
      sourceId: requirement.sourceTitle ? sourceIds.get(requirement.sourceTitle) : undefined,
      sortOrder: order++,
    });
  }

  for (const cycle of body.cycles) {
    await ctx.db.insert("cycles", {
      programId,
      policyVersionId: versionId,
      name: cycle.name,
      timezone: cycle.timezone,
      opensAt: cycle.opensAt,
      closesAt: cycle.closesAt,
      startsAt: cycle.startsAt,
      capacity: cycle.capacity,
      publication: kind === "published" ? cycle.publication : "draft",
    });
  }

  order = 0;
  for (const item of body.info) {
    await ctx.db.insert("programInfo", {
      policyVersionId: versionId,
      kind: item.kind,
      title: item.title,
      body: item.body,
      amountLabel: item.amountLabel,
      sourceId: item.sourceTitle ? sourceIds.get(item.sourceTitle) : undefined,
      sortOrder: order++,
    });
  }

  for (const restriction of body.restrictions) {
    await ctx.db.insert("restrictions", {
      policyVersionId: versionId,
      key: restriction.key,
      ruleKind: restriction.ruleKind,
      summary: restriction.summary,
      severity: restriction.severity,
      sourceExcerpt: restriction.sourceExcerpt,
      namingTemplate: restriction.namingTemplate,
    });
  }

  for (const criterion of body.criteria) {
    await ctx.db.insert("selectionCriteria", {
      policyVersionId: versionId,
      key: criterion.key,
      label: criterion.label,
      maxPoints: criterion.maxPoints,
      evidenceKind: criterion.evidenceKind,
      effectiveCycleName: criterion.effectiveCycleName,
    });
  }

  return versionId;
}

export async function seedProgramCatalog(ctx: MutationCtx): Promise<{ inserted: number }> {
  await ensureCatalog(ctx);
  const institutions = new Map<string, Id<"institutions">>();
  for (const spec of PROGRAM_INSTITUTIONS) {
    institutions.set(spec.slug, await ensureInstitution(ctx, spec));
  }

  let inserted = 0;
  for (const spec of PROGRAM_CATALOG) {
    const existing = await ctx.db
      .query("programs")
      .withIndex("by_slug", (q) => q.eq("slug", spec.slug))
      .unique();
    if (existing) continue;
    const institutionId = institutions.get(spec.institutionSlug);
    if (!institutionId) continue;

    const programId = await ctx.db.insert("programs", {
      institutionId,
      slug: spec.slug,
      name: spec.name,
      field: spec.field,
      credential: spec.credential,
      region: spec.region,
      summary: spec.summary,
    });
    const trackIds = new Map<string, Id<"tracks">>();
    for (const track of spec.tracks) {
      const trackId = await ctx.db.insert("tracks", {
        programId,
        slug: track.slug,
        name: track.name,
        summary: track.summary,
      });
      trackIds.set(track.slug, trackId);
    }

    let publishedVersionId: Id<"policyVersions"> | undefined;
    let draftVersionId: Id<"policyVersions"> | undefined;
    if (spec.published) {
      publishedVersionId = await insertVersion(
        ctx,
        programId,
        institutionId,
        spec,
        "published",
        trackIds,
      );
    }
    if (spec.draft) {
      draftVersionId = await insertVersion(ctx, programId, institutionId, spec, "draft", trackIds);
    }
    await ctx.db.patch("programs", programId, { publishedVersionId, draftVersionId });
    inserted += 1;
  }
  return { inserted };
}
