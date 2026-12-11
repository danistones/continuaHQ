import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { requirePermission } from "./lib/access";
import { ensureCatalog } from "./lib/catalog";
import { PROGRAM_SEEDS } from "./lib/knowledge";

const denied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

async function seedKnowledge(ctx: MutationCtx): Promise<void> {
  await ensureCatalog(ctx);

  const cedar = await ctx.db
    .query("institutions")
    .withIndex("by_slug", (q) => q.eq("slug", "cedar-ridge"))
    .unique();
  let cedarId = cedar?._id;
  if (!cedarId) {
    cedarId = await ctx.db.insert("institutions", {
      name: "Cedar Ridge College",
      slug: "cedar-ridge",
      synthetic: true,
    });
  }

  for (const seed of PROGRAM_SEEDS) {
    const existing = await ctx.db
      .query("programs")
      .withIndex("by_slug", (q) => q.eq("slug", seed.slug))
      .unique();
    if (existing) continue;

    const institution = await ctx.db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", seed.institutionSlug))
      .unique();
    const institutionId = institution?._id ?? cedarId;
    if (!institutionId) continue;

    const programId = await ctx.db.insert("programs", {
      institutionId,
      slug: seed.slug,
      name: seed.name,
      track: seed.track,
      synthetic: true,
    });

    const publishedId = await ctx.db.insert("policyVersions", {
      programId,
      versionLabel: seed.publishedVersion,
      status: "published",
      sourceTitle: seed.sourceTitle,
      publishedAt: Date.now(),
    });
    await ctx.db.patch("programs", programId, { publishedPolicyVersionId: publishedId });

    for (const fact of seed.facts) {
      await ctx.db.insert("programKnowledge", {
        policyVersionId: publishedId,
        topicKey: fact.topicKey,
        heading: fact.heading,
        body: fact.body,
        sourceLocator: fact.sourceLocator,
        keywords: fact.keywords,
        citationComplete: fact.citationComplete,
      });
    }

    if (seed.draftFacts.length > 0) {
      const draftId = await ctx.db.insert("policyVersions", {
        programId,
        versionLabel: `${seed.publishedVersion}-draft`,
        status: "draft",
        sourceTitle: `${seed.sourceTitle} draft`,
      });
      for (const fact of seed.draftFacts) {
        await ctx.db.insert("programKnowledge", {
          policyVersionId: draftId,
          topicKey: fact.topicKey,
          heading: fact.heading,
          body: fact.body,
          sourceLocator: fact.sourceLocator,
          keywords: fact.keywords,
          citationComplete: fact.citationComplete,
        });
      }
    }
  }

  const unpublished = await ctx.db
    .query("programs")
    .withIndex("by_slug", (q) => q.eq("slug", "harbor-adn-draft"))
    .unique();
  if (!unpublished) {
    const harbor = await ctx.db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
      .unique();
    if (harbor) {
      const programId = await ctx.db.insert("programs", {
        institutionId: harbor._id,
        slug: "harbor-adn-draft",
        name: "Harbor College ADN draft",
        track: "ADN",
        synthetic: true,
      });
      await ctx.db.insert("policyVersions", {
        programId,
        versionLabel: "harbor-adn-unpublished",
        status: "draft",
        sourceTitle: "Unpublished Harbor ADN draft",
      });
    }
  }
}

export const ensureKnowledge = mutation({
  args: {},
  returns: v.union(denied, v.object({ status: v.literal("ready") })),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }
    await seedKnowledge(ctx);
    return { status: "ready" as const };
  },
});

export const listPublished = query({
  args: {},
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      programs: v.array(
        v.object({
          id: v.id("programs"),
          slug: v.string(),
          name: v.string(),
          track: v.string(),
          versionLabel: v.string(),
          institutionName: v.string(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "chat.use");
    if (!check.ok) {
      if (check.reason === "unauthenticated") return { status: "unauthenticated" as const };
      if (check.reason === "incomplete") return { status: "incomplete" as const };
      return { status: "permission-denied" as const };
    }

    const programs = await ctx.db.query("programs").collect();
    const published = [];
    for (const program of programs) {
      if (!program.publishedPolicyVersionId) continue;
      const version = await ctx.db.get("policyVersions", program.publishedPolicyVersionId);
      if (!version || version.status !== "published") continue;
      const institution = await ctx.db.get("institutions", program.institutionId);
      published.push({
        id: program._id,
        slug: program.slug,
        name: program.name,
        track: program.track,
        versionLabel: version.versionLabel,
        institutionName: institution?.name ?? "Institution",
      });
    }
    return { status: "ready" as const, programs: published };
  },
});

export async function publishedFacts(
  ctx: { db: MutationCtx["db"] },
  programId: Id<"programs">,
): Promise<
  | { ok: true; versionLabel: string; facts: Array<{
      topicKey: string;
      heading: string;
      body: string;
      sourceLocator: string;
      keywords: string[];
      citationComplete: boolean;
    }> }
  | { ok: false }
> {
  const program = await ctx.db.get("programs", programId);
  if (!program?.publishedPolicyVersionId) return { ok: false };
  const version = await ctx.db.get("policyVersions", program.publishedPolicyVersionId);
  if (!version || version.status !== "published") return { ok: false };
  const facts = await ctx.db
    .query("programKnowledge")
    .withIndex("by_version", (q) => q.eq("policyVersionId", version._id))
    .collect();
  return {
    ok: true,
    versionLabel: version.versionLabel,
    facts: facts.map((fact) => ({
      topicKey: fact.topicKey,
      heading: fact.heading,
      body: fact.body,
      sourceLocator: fact.sourceLocator,
      keywords: fact.keywords,
      citationComplete: fact.citationComplete,
    })),
  };
}
