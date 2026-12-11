import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";

import type { QueryCtx } from "./_generated/server";
import { seedProgramCatalog } from "./lib/programSeed";
import {
  certificationLabel,
  cycleStatus,
  loadPublishedProgram,
  programCycleStatus,
  publishedCycles,
} from "./lib/programView";
import { selectionMethod } from "./lib/programValidators";

const cycleStatusValue = v.union(
  v.literal("open"),
  v.literal("upcoming"),
  v.literal("closed"),
  v.literal("unknown"),
);

async function directoryItem(
  ctx: QueryCtx,
  program: Doc<"programs">,
  now: number,
) {
  if (!program.publishedVersionId) return null;
  const version = await ctx.db.get("policyVersions", program.publishedVersionId);
  if (!version || version.status !== "published") return null;
  const institution = await ctx.db.get("institutions", program.institutionId);
  if (!institution) return null;
  const cycles = await publishedCycles(ctx, version._id);
  const badge = certificationLabel({
    reviewStatus: version.reviewStatus,
    certificationStatus: version.certificationStatus,
    certificationSimulated: version.certificationSimulated,
    certifiedByLabel: version.certifiedByLabel,
    programName: program.name,
  });
  return {
    slug: program.slug,
    name: program.name,
    institutionName: institution.name,
    institutionSlug: institution.slug,
    field: program.field,
    credential: program.credential,
    region: program.region,
    summary: program.summary,
    lastVerifiedAt: version.lastVerifiedAt ?? null,
    selectionMethod: version.selectionMethod,
    cycleStatus: programCycleStatus(cycles, now),
    badgeLabel: badge.label,
    badgeTone: badge.tone,
    reviewStatus: version.reviewStatus,
    certificationStatus: version.certificationStatus,
    certificationSimulated: version.certificationSimulated,
  };
}

export const ensureSyntheticCatalog = mutation({
  args: {},
  returns: v.object({ inserted: v.number() }),
  handler: async (ctx) => {
    return await seedProgramCatalog(ctx);
  },
});

export const directory = query({
  args: {
    search: v.optional(v.string()),
    field: v.optional(v.string()),
    credential: v.optional(v.string()),
    region: v.optional(v.string()),
    cycleStatus: v.optional(cycleStatusValue),
    now: v.optional(v.number()),
  },
  returns: v.object({
    status: v.literal("ready"),
    programs: v.array(
      v.object({
        slug: v.string(),
        name: v.string(),
        institutionName: v.string(),
        institutionSlug: v.string(),
        field: v.string(),
        credential: v.string(),
        region: v.string(),
        summary: v.string(),
        lastVerifiedAt: v.union(v.number(), v.null()),
        selectionMethod,
        cycleStatus: cycleStatusValue,
        badgeLabel: v.string(),
        badgeTone: v.string(),
        reviewStatus: v.string(),
        certificationStatus: v.string(),
        certificationSimulated: v.boolean(),
      }),
    ),
    facets: v.object({
      fields: v.array(v.string()),
      credentials: v.array(v.string()),
      regions: v.array(v.string()),
    }),
  }),
  handler: async (ctx, args) => {
    const now = args.now ?? Date.now();
    const programs = await ctx.db.query("programs").collect();
    const items = [];
    for (const program of programs) {
      const item = await directoryItem(ctx, program, now);
      if (item) items.push(item);
    }
    const facets = {
      fields: [...new Set(items.map((item) => item.field))].sort(),
      credentials: [...new Set(items.map((item) => item.credential))].sort(),
      regions: [...new Set(items.map((item) => item.region))].sort(),
    };
    const search = args.search?.trim().toLowerCase() ?? "";
    const filtered = items.filter((item) => {
      if (args.field && item.field !== args.field) return false;
      if (args.credential && item.credential !== args.credential) return false;
      if (args.region && item.region !== args.region) return false;
      if (args.cycleStatus && item.cycleStatus !== args.cycleStatus) return false;
      if (!search) return true;
      const haystack = `${item.name} ${item.institutionName} ${item.field} ${item.credential} ${item.region}`.toLowerCase();
      return haystack.includes(search);
    });
    filtered.sort((a, b) => a.name.localeCompare(b.name));
    return { status: "ready" as const, programs: filtered, facets };
  },
});

const sourceView = v.object({
  title: v.string(),
  kind: v.string(),
  url: v.string(),
  locator: v.string(),
  retrievedAt: v.number(),
  originalWording: v.string(),
  reviewStatus: v.string(),
});

export const bySlug = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({ status: v.literal("not-found") }),
    v.object({
      status: v.literal("ready"),
      program: v.object({
        slug: v.string(),
        name: v.string(),
        field: v.string(),
        credential: v.string(),
        region: v.string(),
        summary: v.string(),
        institutionName: v.string(),
        institutionSlug: v.string(),
        institutionSynthetic: v.boolean(),
        timezone: v.union(v.string(), v.null()),
        versionNumber: v.number(),
        policySummary: v.string(),
        selectionMethod,
        selectionNotes: v.string(),
        lastVerifiedAt: v.union(v.number(), v.null()),
        publishedAt: v.union(v.number(), v.null()),
        badgeLabel: v.string(),
        badgeTone: v.string(),
        reviewStatus: v.string(),
        certificationStatus: v.string(),
        certificationSimulated: v.boolean(),
        tracks: v.array(
          v.object({
            slug: v.string(),
            name: v.string(),
            summary: v.string(),
          }),
        ),
        requirements: v.array(
          v.object({
            label: v.string(),
            kind: v.string(),
            originalWording: v.string(),
            trackName: v.union(v.string(), v.null()),
            minGrade: v.union(v.string(), v.null()),
            minUnits: v.union(v.number(), v.null()),
            recencyYears: v.union(v.number(), v.null()),
            labModality: v.union(v.string(), v.null()),
            completeBy: v.union(v.string(), v.null()),
            combinedCourseRejected: v.union(v.boolean(), v.null()),
            minGpa: v.union(v.number(), v.null()),
            examName: v.union(v.string(), v.null()),
            examMinimum: v.union(v.number(), v.null()),
            sourceTitle: v.union(v.string(), v.null()),
            sourceLocator: v.union(v.string(), v.null()),
          }),
        ),
        cycles: v.array(
          v.object({
            name: v.string(),
            timezone: v.string(),
            opensAt: v.union(v.number(), v.null()),
            closesAt: v.union(v.number(), v.null()),
            startsAt: v.union(v.number(), v.null()),
            capacity: v.union(v.number(), v.null()),
            status: cycleStatusValue,
          }),
        ),
        info: v.array(
          v.object({
            kind: v.string(),
            title: v.string(),
            body: v.string(),
            amountLabel: v.union(v.string(), v.null()),
            amountProvided: v.boolean(),
            sourceTitle: v.union(v.string(), v.null()),
            sourceLocator: v.union(v.string(), v.null()),
          }),
        ),
        sources: v.array(sourceView),
        restrictions: v.array(
          v.object({
            key: v.string(),
            summary: v.string(),
            severity: v.string(),
            namingTemplate: v.union(v.string(), v.null()),
            sourceExcerpt: v.string(),
          }),
        ),
        criteria: v.array(
          v.object({
            label: v.string(),
            maxPoints: v.union(v.number(), v.null()),
            evidenceKind: v.string(),
            effectiveCycleName: v.union(v.string(), v.null()),
          }),
        ),
      }),
    }),
  ),
  handler: async (ctx, args) => {
    const loaded = await loadPublishedProgram(ctx, args.slug);
    if (!loaded) return { status: "not-found" as const };
    const { program, version, institution } = loaded;
    const now = Date.now();
    const tracks = await ctx.db
      .query("tracks")
      .withIndex("by_program", (q) => q.eq("programId", program._id))
      .collect();
    const trackName = new Map(tracks.map((track) => [track._id, track.name]));
    const requirements = await ctx.db
      .query("requirements")
      .withIndex("by_version", (q) => q.eq("policyVersionId", version._id))
      .collect();
    requirements.sort((a, b) => a.sortOrder - b.sortOrder);
    const sources = await ctx.db
      .query("policySources")
      .withIndex("by_version", (q) => q.eq("policyVersionId", version._id))
      .collect();
    const sourceById = new Map(sources.map((source) => [source._id, source]));
    const cycles = await publishedCycles(ctx, version._id);
    const info = await ctx.db
      .query("programInfo")
      .withIndex("by_version", (q) => q.eq("policyVersionId", version._id))
      .collect();
    info.sort((a, b) => a.sortOrder - b.sortOrder);
    const restrictions = await ctx.db
      .query("restrictions")
      .withIndex("by_version", (q) => q.eq("policyVersionId", version._id))
      .collect();
    const criteria = await ctx.db
      .query("selectionCriteria")
      .withIndex("by_version", (q) => q.eq("policyVersionId", version._id))
      .collect();
    const badge = certificationLabel({
      reviewStatus: version.reviewStatus,
      certificationStatus: version.certificationStatus,
      certificationSimulated: version.certificationSimulated,
      certifiedByLabel: version.certifiedByLabel,
      programName: institution.name,
    });

    async function sourceBits(sourceId: Id<"policySources"> | undefined) {
      if (!sourceId) return { sourceTitle: null, sourceLocator: null };
      const source = sourceById.get(sourceId) ?? (await ctx.db.get("policySources", sourceId));
      if (!source) return { sourceTitle: null, sourceLocator: null };
      return { sourceTitle: source.title, sourceLocator: source.locator };
    }

    const requirementViews = [];
    for (const requirement of requirements) {
      const bits = await sourceBits(requirement.sourceId);
      requirementViews.push({
        label: requirement.label,
        kind: requirement.kind,
        originalWording: requirement.originalWording,
        trackName: requirement.trackId ? (trackName.get(requirement.trackId) ?? null) : null,
        minGrade: requirement.minGrade ?? null,
        minUnits: requirement.minUnits ?? null,
        recencyYears: requirement.recencyYears ?? null,
        labModality: requirement.labModality ?? null,
        completeBy: requirement.completeBy ?? null,
        combinedCourseRejected: requirement.combinedCourseRejected ?? null,
        minGpa: requirement.minGpa ?? null,
        examName: requirement.examName ?? null,
        examMinimum: requirement.examMinimum ?? null,
        ...bits,
      });
    }

    const infoViews = [];
    for (const item of info) {
      const bits = await sourceBits(item.sourceId);
      infoViews.push({
        kind: item.kind,
        title: item.title,
        body: item.body,
        amountLabel: item.amountLabel ?? null,
        amountProvided: item.kind !== "cost" || Boolean(item.amountLabel),
        ...bits,
      });
    }

    return {
      status: "ready" as const,
      program: {
        slug: program.slug,
        name: program.name,
        field: program.field,
        credential: program.credential,
        region: program.region,
        summary: program.summary,
        institutionName: institution.name,
        institutionSlug: institution.slug,
        institutionSynthetic: institution.synthetic,
        timezone: institution.timezone ?? null,
        versionNumber: version.versionNumber,
        policySummary: version.summary,
        selectionMethod: version.selectionMethod,
        selectionNotes: version.selectionNotes,
        lastVerifiedAt: version.lastVerifiedAt ?? null,
        publishedAt: version.publishedAt ?? null,
        badgeLabel: badge.label,
        badgeTone: badge.tone,
        reviewStatus: version.reviewStatus,
        certificationStatus: version.certificationStatus,
        certificationSimulated: version.certificationSimulated,
        tracks: tracks.map((track) => ({
          slug: track.slug,
          name: track.name,
          summary: track.summary,
        })),
        requirements: requirementViews,
        cycles: cycles.map((cycle) => ({
          name: cycle.name,
          timezone: cycle.timezone,
          opensAt: cycle.opensAt ?? null,
          closesAt: cycle.closesAt ?? null,
          startsAt: cycle.startsAt ?? null,
          capacity: cycle.capacity ?? null,
          status: cycleStatus(cycle, now),
        })),
        info: infoViews,
        sources: sources
          .filter((source) => source.importStatus === "accepted" || source.reviewStatus === "source_reviewed")
          .map((source) => ({
            title: source.title,
            kind: source.kind,
            url: source.url,
            locator: source.locator,
            retrievedAt: source.retrievedAt,
            originalWording: source.originalWording,
            reviewStatus: source.reviewStatus,
          })),
        restrictions: restrictions.map((restriction) => ({
          key: restriction.key,
          summary: restriction.summary,
          severity: restriction.severity,
          namingTemplate: restriction.namingTemplate ?? null,
          sourceExcerpt: restriction.sourceExcerpt,
        })),
        criteria: criteria.map((criterion) => ({
          label: criterion.label,
          maxPoints: criterion.maxPoints ?? null,
          evidenceKind: criterion.evidenceKind,
          effectiveCycleName: criterion.effectiveCycleName ?? null,
        })),
      },
    };
  },
});

export const compare = query({
  args: { slugs: v.array(v.string()) },
  returns: v.union(
    v.object({ status: v.literal("invalid"), message: v.string() }),
    v.object({
      status: v.literal("ready"),
      programs: v.array(
        v.object({
          slug: v.string(),
          name: v.string(),
          institutionName: v.string(),
          selectionMethod,
          selectionNotes: v.string(),
          badgeLabel: v.string(),
        }),
      ),
      rows: v.array(
        v.object({
          key: v.string(),
          label: v.string(),
          values: v.array(
            v.object({
              slug: v.string(),
              text: v.string(),
              known: v.boolean(),
            }),
          ),
        }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const slugs = [...new Set(args.slugs.map((slug) => slug.trim()).filter(Boolean))];
    if (slugs.length < 2 || slugs.length > 3) {
      return { status: "invalid" as const, message: "Compare two or three published programs." };
    }
    const loaded = [];
    for (const slug of slugs) {
      const item = await loadPublishedProgram(ctx, slug);
      if (!item) {
        return { status: "invalid" as const, message: "One of those programs is not published." };
      }
      loaded.push(item);
    }

    const compareKeys = [
      { key: "prerequisites", label: "Prerequisites" },
      { key: "recency", label: "Recency" },
      { key: "exam", label: "Exam" },
      { key: "selection", label: "Selection method" },
      { key: "cycles", label: "Cycles" },
    ];

    const details: Array<{
      item: NonNullable<Awaited<ReturnType<typeof loadPublishedProgram>>>;
      requirements: Doc<"requirements">[];
      cycles: Doc<"cycles">[];
    }> = [];
    for (const item of loaded) {
      const requirements = await ctx.db
        .query("requirements")
        .withIndex("by_version", (q) => q.eq("policyVersionId", item.version._id))
        .collect();
      const cycles = await publishedCycles(ctx, item.version._id);
      details.push({ item, requirements, cycles });
    }

    const rows = compareKeys.map((row) => ({
      key: row.key,
      label: row.label,
      values: details.map(({ item, requirements, cycles }) => {
        if (row.key === "selection") {
          return {
            slug: item.program.slug,
            text: `${item.version.selectionMethod.replaceAll("_", " ")}. ${item.version.selectionNotes}`,
            known: true,
          };
        }
        if (row.key === "cycles") {
          if (cycles.length === 0) {
            return { slug: item.program.slug, text: "Unknown", known: false };
          }
          return {
            slug: item.program.slug,
            text: cycles
              .map((cycle) => {
                const opens = cycle.opensAt === undefined ? "open date unknown" : new Date(cycle.opensAt).toISOString().slice(0, 10);
                const closes = cycle.closesAt === undefined ? "close date unknown" : new Date(cycle.closesAt).toISOString().slice(0, 10);
                return `${cycle.name} (${cycle.timezone}): ${opens} to ${closes}`;
              })
              .join("; "),
            known: true,
          };
        }
        if (row.key === "exam") {
          const exams = requirements.filter((requirement) => requirement.kind === "exam");
          if (exams.length === 0) {
            return { slug: item.program.slug, text: "Unknown", known: false };
          }
          return {
            slug: item.program.slug,
            text: exams
              .map((exam) => {
                if (!exam.examName && exam.examMinimum === undefined) return "Unknown";
                const minimum = exam.examMinimum === undefined ? "minimum unknown" : `${exam.examMinimum}`;
                return `${exam.examName ?? "Exam name unknown"}: ${minimum}`;
              })
              .join("; "),
            known: exams.every((exam) => Boolean(exam.examName) && exam.examMinimum !== undefined),
          };
        }
        if (row.key === "recency") {
          const withRecency = requirements.filter((requirement) => requirement.recencyYears !== undefined);
          if (withRecency.length === 0) {
            return { slug: item.program.slug, text: "Unknown", known: false };
          }
          const years = [...new Set(withRecency.map((requirement) => requirement.recencyYears))];
          return {
            slug: item.program.slug,
            text: withRecency
              .map((requirement) => `${requirement.label}: ${requirement.recencyYears} years`)
              .join("; "),
            known: years.length > 0,
          };
        }
        const courses = requirements.filter((requirement) => requirement.kind === "course" || requirement.kind === "gpa");
        if (courses.length === 0) {
          return { slug: item.program.slug, text: "Unknown", known: false };
        }
        return {
          slug: item.program.slug,
          text: courses
            .map((requirement) => {
              const gpa =
                requirement.kind === "gpa"
                  ? requirement.minGpa === undefined
                    ? "minimum GPA unknown"
                    : `minimum GPA ${requirement.minGpa}`
                  : "";
              const combined =
                requirement.combinedCourseRejected === true
                  ? "combined course not accepted"
                  : requirement.combinedCourseRejected === false
                    ? "combined course accepted"
                    : "";
              return [requirement.label, requirement.minGrade ? `grade ${requirement.minGrade}` : "", gpa, combined]
                .filter(Boolean)
                .join(", ");
            })
            .join("; "),
          known: true,
        };
      }),
    }));

    return {
      status: "ready" as const,
      programs: loaded.map(({ program, version, institution }) => {
        const badge = certificationLabel({
          reviewStatus: version.reviewStatus,
          certificationStatus: version.certificationStatus,
          certificationSimulated: version.certificationSimulated,
          certifiedByLabel: version.certifiedByLabel,
          programName: institution.name,
        });
        return {
          slug: program.slug,
          name: program.name,
          institutionName: institution.name,
          selectionMethod: version.selectionMethod,
          selectionNotes: version.selectionNotes,
          badgeLabel: badge.label,
        };
      }),
      rows,
    };
  },
});

export const institutionBySlug = query({
  args: { slug: v.string() },
  returns: v.union(
    v.object({ status: v.literal("not-found") }),
    v.object({
      status: v.literal("ready"),
      institution: v.object({
        name: v.string(),
        slug: v.string(),
        synthetic: v.boolean(),
        region: v.union(v.string(), v.null()),
        timezone: v.union(v.string(), v.null()),
        programs: v.array(
          v.object({
            slug: v.string(),
            name: v.string(),
            credential: v.string(),
          }),
        ),
      }),
    }),
  ),
  handler: async (ctx, args) => {
    const institution = await ctx.db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!institution) return { status: "not-found" as const };
    const programs = await ctx.db
      .query("programs")
      .withIndex("by_institution", (q) => q.eq("institutionId", institution._id))
      .collect();
    const published = [];
    for (const program of programs) {
      if (!program.publishedVersionId) continue;
      const version = await ctx.db.get("policyVersions", program.publishedVersionId);
      if (!version || version.status !== "published") continue;
      published.push({
        slug: program.slug,
        name: program.name,
        credential: program.credential,
      });
    }
    if (published.length === 0) return { status: "not-found" as const };
    return {
      status: "ready" as const,
      institution: {
        name: institution.name,
        slug: institution.slug,
        synthetic: institution.synthetic,
        region: institution.region ?? null,
        timezone: institution.timezone ?? null,
        programs: published,
      },
    };
  },
});
