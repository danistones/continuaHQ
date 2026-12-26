import {
  effectiveGuide,
  programFor,
  bridgeSource,
  publishedProgram,
  guideByProgram,
} from "./programRelease.ts";
import { lbccId } from "./intake.ts";
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server.js";
import { collegeFields, guideFields } from "./guideSchema.ts";

function distinct(values: string[]) {
  if (values.some((s) => !s.trim()) || new Set(values).size !== values.length)
    throw Error("Missing or duplicate key");
}

// A catalog is shared by all pathways. Only release tooling can stage rows.
// The content hash pins a release to its exact list of colleges and courses.
export const stageCatalog = internalMutation({
  args: { version: v.string(), colleges: v.array(v.object(collegeFields)) },
  handler: async (ctx, { version, colleges }) => {
    for (const item of colleges) {
      distinct(item.subjects.map((s) => s.descriptor));
      for (const { approvals } of item.subjects)
        for (const a of approvals) {
          if (
            !a.codes.length ||
            a.codes.length !== a.titles.length ||
            [...a.codes, ...a.titles].some((s) => !s.trim())
          )
            throw Error("Every course in a sequence needs a code and title");
        }
      const existing = await ctx.db
        .query("guideCatalogs")
        .withIndex("by_version_college", (q) =>
          q.eq("version", version).eq("college", item.college),
        )
        .unique();
      if (!existing) await ctx.db.insert("guideCatalogs", { version, ...item });
      else if (
        JSON.stringify(existing.subjects) !== JSON.stringify(item.subjects)
      )
        throw Error("Use a new catalog version");
    }
  },
});

export const publish = internalMutation({
  args: { ...guideFields, colleges: v.array(v.string()) },
  handler: async (ctx, { colleges, ...data }) => {
    const { pathway, slug, catalogVersion, guidance, sources } = data;
    const policy = guidance.scoring;
    if (policy) {
      distinct(policy.scienceKeys);
      distinct(policy.gradeScale.map((g) => g.grade));
      if (
        !policy.revision.trim() ||
        !policy.scienceKeys.length ||
        policy.scienceKeys.some(
          (key) =>
            !pathway.entries.some(
              (e) =>
                e.key === key &&
                e.value.kind === "course" &&
                e.value.due === "application",
            ),
        ) ||
        !(policy.quarterRatio > 0 && policy.quarterRatio <= 1) ||
        !policy.gradeScale.length ||
        policy.gradeScale.some(
          (g) =>
            !(/^[A-F][+-]?$/.test(g.grade) && g.points >= 0 && g.points <= 4),
        ) ||
        !Number.isInteger(policy.teasMonths) ||
        policy.teasMonths < 1 ||
        policy.teasMonths > 120
      )
        throw Error("Invalid scoring policy");
    }
    distinct(colleges);
    distinct(pathway.entries.map((e) => e.key));
    distinct(sources.map((s) => s.key));
    distinct(guidance.subjects.map((s) => s.title));
    if (
      !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(slug) ||
      !slug.endsWith("/" + pathway.code) ||
      (guidance.numberingUrl &&
        !guidance.numberingUrl.startsWith("https://")) ||
      !pathway.entries.length ||
      pathway.gaps.length ||
      !sources.length ||
      sources.some(
        (s) =>
          !s.url.startsWith("https://") ||
          !Number.isFinite(Date.parse(s.capturedAt)),
      ) ||
      pathway.entries.some(
        (e) =>
          !e.evidence.length ||
          e.evidence.some(
            (ref) =>
              !sources.some(
                (s) => s.key === ref.source && s.state === "Captured",
              ),
          ),
      )
    )
      throw Error("Incomplete or unreferenced guide");
    const rows = await ctx.db
      .query("guideCatalogs")
      .withIndex("by_version_college", (q) => q.eq("version", catalogVersion))
      .collect();
    if (
      !colleges.includes(data.school) ||
      !colleges.includes(guidance.defaultSender) ||
      rows.length !== colleges.length ||
      rows.some((r) => !colleges.includes(r.college))
    )
      throw Error("Incomplete catalog");
    const old = await ctx.db
      .query("programGuides")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (
      old?.guidance.scoring &&
      (!policy ||
        (policy.revision === old.guidance.scoring.revision &&
          JSON.stringify(old.guidance.scoring) !== JSON.stringify(policy)))
    )
      throw Error("Use a new scoring revision");
    const assigned = await guideByProgram(ctx, data.schoolCode, pathway.code);
    if (assigned && assigned.slug !== slug)
      throw Error("A guide already exists for this pathway.");
    if (old) {
      const program = await programFor(ctx, old.schoolCode, old.pathway.code);
      if (
        program?.activeRules &&
        (old.schoolCode !== data.schoolCode ||
          old.pathway.code !== data.pathway.code ||
          JSON.stringify(old.pathway.entries) !==
            JSON.stringify(data.pathway.entries))
      )
        throw Error(
          "Reconcile the proposed reference with the published program rules before replacing it.",
        );
    }
    const row = { ...data, publishedAt: Date.now() };
    if (old) await ctx.db.replace(old._id, row);
    else await ctx.db.insert("programGuides", row);
  },
});

// Only the public projection is readable. No applicant data, drafts or private reviews.
export const get = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const row = await effectiveGuide(
      ctx,
      await ctx.db
        .query("programGuides")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique(),
    );
    if (!row) return null;
    const {
      school,
      schoolCode,
      program,
      programCode,
      location,
      pathway,
      sources,
      guidance,
      catalogVersion,
    } = row;
    return {
      program: {
        school,
        schoolCode,
        program,
        programCode,
        location,
        paths: [pathway],
      },
      sources,
      guidance,
      catalogVersion,
    };
  },
});
export const bridge = query({
  args: {},
  handler: async (ctx) => {
    const program = await publishedProgram(ctx, lbccId, "lvn-rn");
    if (!program) return null;
    const snapshot = program.rules;
    return {
      name: program.name,
      revision: program.revision,
      window: program.window,
      source: bridgeSource,
      requirements: snapshot.requirements,
      criteria: snapshot.criteria,
    };
  },
});
export const catalog = query({
  args: { slug: v.string(), version: v.string() },
  handler: async (ctx, { slug, version }) => {
    const row = await ctx.db
      .query("programGuides")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    if (!row || row.catalogVersion !== version) return null;
    const colleges = await ctx.db
      .query("guideCatalogs")
      .withIndex("by_version_college", (q) => q.eq("version", version))
      .collect();
    return colleges.map(({ college, subjects }) => ({ college, subjects }));
  },
});
