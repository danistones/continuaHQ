import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { ensureCatalog } from "./catalog";
import {
  CATALOG_CYCLES,
  CATALOG_PROGRAMS,
  CATALOG_REQUIREMENTS,
  CATALOG_VERSIONS,
} from "./engine/catalogData";

/** Idempotent synthetic program catalog. Published and superseded versions only. */
export async function ensurePlanCatalog(ctx: MutationCtx): Promise<Id<"programs">> {
  await ensureCatalog(ctx);

  const mesa = await ctx.db
    .query("institutions")
    .withIndex("by_slug", (q) => q.eq("slug", "mesa-ridge-college"))
    .unique();
  if (!mesa) {
    await ctx.db.insert("institutions", {
      name: "Mesa Ridge College",
      slug: "mesa-ridge-college",
      synthetic: true,
    });
  }

  for (const program of CATALOG_PROGRAMS) {
    const existing = await ctx.db
      .query("programs")
      .withIndex("by_slug", (q) => q.eq("slug", program.slug))
      .unique();
    if (existing) continue;
    const institution = await ctx.db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", program.institutionSlug))
      .unique();
    if (!institution) continue;
    const programId = await ctx.db.insert("programs", {
      institutionId: institution._id,
      slug: program.slug,
      name: program.name,
      track: program.track,
      synthetic: true,
    });

    for (const version of CATALOG_VERSIONS.filter((row) => row.programSlug === program.slug)) {
      const versionId = await ctx.db.insert("programVersions", {
        programId,
        versionKey: version.versionKey,
        status: version.status,
        title: version.title,
        minGrade: version.minGrade,
        requireInPersonLab: version.requireInPersonLab,
        rejectCombinedForDistinct: version.rejectCombinedForDistinct,
        combinedUnknownNeedsReview: version.combinedUnknownNeedsReview,
        scienceRecencyYears: version.scienceRecencyYears,
        cumulativeGpaMin: version.cumulativeGpaMin,
        scienceGpaMin: version.scienceGpaMin,
        prerequisiteGpaMin: version.prerequisiteGpaMin,
        completeByAnchor: version.completeByAnchor,
        acceptsPass: version.acceptsPass,
      });
      for (const requirement of CATALOG_REQUIREMENTS.filter(
        (row) => row.programSlug === program.slug && row.versionKey === version.versionKey,
      )) {
        await ctx.db.insert("requirements", {
          programVersionId: versionId,
          key: requirement.key,
          label: requirement.label,
          kind: requirement.kind,
          group: requirement.group,
          options: requirement.options,
          sequenceAfter: requirement.sequenceAfter,
          distinctFrom: requirement.distinctFrom,
        });
      }
    }

    for (const cycle of CATALOG_CYCLES.filter((row) => row.programSlug === program.slug)) {
      const version = await ctx.db
        .query("programVersions")
        .withIndex("by_version_key", (q) => q.eq("versionKey", cycle.programVersionKey))
        .unique();
      if (!version) continue;
      await ctx.db.insert("cycles", {
        programId,
        programVersionId: version._id,
        key: cycle.key,
        label: cycle.label,
        opensOn: cycle.opensOn,
        closesOn: cycle.closesOn,
        startsOn: cycle.startsOn,
        anchorOn: cycle.anchorOn,
        timeZone: cycle.timeZone,
      });
    }
  }

  const harbor = await ctx.db
    .query("programs")
    .withIndex("by_slug", (q) => q.eq("slug", "harbor-adn"))
    .unique();
  if (!harbor) throw new Error("Synthetic Harbor program was not created.");
  return harbor._id;
}
