import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { recordAudit } from "./lib/access";
import { canAccessInstitution, requireProgramPermission } from "./lib/programAccess";
import { selectionMethod, restrictionSeverity, sourceKind } from "./lib/programValidators";

const denied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

function deny(reason: "unauthenticated" | "incomplete" | "permission-denied") {
  if (reason === "unauthenticated") return { status: "unauthenticated" as const };
  if (reason === "incomplete") return { status: "incomplete" as const };
  return { status: "permission-denied" as const };
}

async function copyChildren(
  ctx: MutationCtx,
  fromVersionId: Id<"policyVersions">,
  toVersionId: Id<"policyVersions">,
  programId: Id<"programs">,
  institutionId: Id<"institutions">,
) {
  const sources = await ctx.db
    .query("policySources")
    .withIndex("by_version", (q) => q.eq("policyVersionId", fromVersionId))
    .collect();
  const sourceMap = new Map<Id<"policySources">, Id<"policySources">>();
  for (const source of sources) {
    const id = await ctx.db.insert("policySources", {
      institutionId,
      programId,
      policyVersionId: toVersionId,
      title: source.title,
      kind: source.kind,
      url: source.url,
      locator: source.locator,
      retrievedAt: source.retrievedAt,
      originalWording: source.originalWording,
      reviewStatus: source.reviewStatus,
      importStatus: source.importStatus,
    });
    sourceMap.set(source._id, id);
  }
  const requirements = await ctx.db
    .query("requirements")
    .withIndex("by_version", (q) => q.eq("policyVersionId", fromVersionId))
    .collect();
  for (const requirement of requirements) {
    await ctx.db.insert("requirements", {
      policyVersionId: toVersionId,
      trackId: requirement.trackId,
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
      sourceId: requirement.sourceId ? sourceMap.get(requirement.sourceId) : undefined,
      sortOrder: requirement.sortOrder,
    });
  }
  const cycles = await ctx.db
    .query("cycles")
    .withIndex("by_version", (q) => q.eq("policyVersionId", fromVersionId))
    .collect();
  for (const cycle of cycles) {
    await ctx.db.insert("cycles", {
      programId,
      policyVersionId: toVersionId,
      name: cycle.name,
      timezone: cycle.timezone,
      opensAt: cycle.opensAt,
      closesAt: cycle.closesAt,
      startsAt: cycle.startsAt,
      capacity: cycle.capacity,
      publication: "draft",
    });
  }
  const info = await ctx.db
    .query("programInfo")
    .withIndex("by_version", (q) => q.eq("policyVersionId", fromVersionId))
    .collect();
  for (const item of info) {
    await ctx.db.insert("programInfo", {
      policyVersionId: toVersionId,
      kind: item.kind,
      title: item.title,
      body: item.body,
      amountLabel: item.amountLabel,
      sourceId: item.sourceId ? sourceMap.get(item.sourceId) : undefined,
      sortOrder: item.sortOrder,
    });
  }
  const restrictions = await ctx.db
    .query("restrictions")
    .withIndex("by_version", (q) => q.eq("policyVersionId", fromVersionId))
    .collect();
  for (const restriction of restrictions) {
    await ctx.db.insert("restrictions", {
      policyVersionId: toVersionId,
      key: restriction.key,
      ruleKind: restriction.ruleKind,
      summary: restriction.summary,
      severity: restriction.severity,
      sourceExcerpt: restriction.sourceExcerpt,
      namingTemplate: restriction.namingTemplate,
    });
  }
  const criteria = await ctx.db
    .query("selectionCriteria")
    .withIndex("by_version", (q) => q.eq("policyVersionId", fromVersionId))
    .collect();
  for (const criterion of criteria) {
    await ctx.db.insert("selectionCriteria", {
      policyVersionId: toVersionId,
      key: criterion.key,
      label: criterion.label,
      maxPoints: criterion.maxPoints,
      evidenceKind: criterion.evidenceKind,
      effectiveCycleName: criterion.effectiveCycleName,
    });
  }
}

async function loadStaffProgram(
  ctx: QueryCtx | MutationCtx,
  slug: string,
  permission: "policies.read" | "policies.write" | "programs.write",
) {
  const check = await requireProgramPermission(ctx, permission);
  if (!check.ok) return { ok: false as const, result: deny(check.reason) };
  const program = await ctx.db
    .query("programs")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
  if (!program) return { ok: false as const, result: { status: "not-found" as const } };
  if (!canAccessInstitution(check, program.institutionId)) {
    return { ok: false as const, result: { status: "permission-denied" as const } };
  }
  return { ok: true as const, check, program };
}

export const listEditable = query({
  args: {},
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      programs: v.array(
        v.object({
          slug: v.string(),
          name: v.string(),
          institutionName: v.string(),
          hasDraft: v.boolean(),
          hasPublished: v.boolean(),
        }),
      ),
    }),
  ),
  handler: async (ctx) => {
    const check = await requireProgramPermission(ctx, "policies.read");
    if (!check.ok) return deny(check.reason);
    const programs = await ctx.db.query("programs").collect();
    const rows = [];
    for (const program of programs) {
      if (!canAccessInstitution(check, program.institutionId)) continue;
      const institution = await ctx.db.get("institutions", program.institutionId);
      rows.push({
        slug: program.slug,
        name: program.name,
        institutionName: institution?.name ?? "Unknown institution",
        hasDraft: Boolean(program.draftVersionId),
        hasPublished: Boolean(program.publishedVersionId),
      });
    }
    rows.sort((a, b) => a.name.localeCompare(b.name));
    return { status: "ready" as const, programs: rows };
  },
});

export const editor = query({
  args: { slug: v.string() },
  returns: v.union(
    denied,
    v.object({ status: v.literal("not-found") }),
    v.object({
      status: v.literal("ready"),
      program: v.object({
        slug: v.string(),
        name: v.string(),
        institutionName: v.string(),
        publishedSummary: v.union(v.string(), v.null()),
        publishedVersionNumber: v.union(v.number(), v.null()),
        draftSummary: v.union(v.string(), v.null()),
        draftVersionNumber: v.union(v.number(), v.null()),
        selectionMethod: v.union(selectionMethod, v.null()),
        selectionNotes: v.union(v.string(), v.null()),
        reviewStatus: v.union(v.string(), v.null()),
        certificationStatus: v.union(v.string(), v.null()),
        cycles: v.array(
          v.object({
            id: v.id("cycles"),
            name: v.string(),
            timezone: v.string(),
            opensAt: v.union(v.number(), v.null()),
            closesAt: v.union(v.number(), v.null()),
            capacity: v.union(v.number(), v.null()),
            publication: v.string(),
          }),
        ),
        sources: v.array(
          v.object({
            id: v.id("policySources"),
            title: v.string(),
            locator: v.string(),
            originalWording: v.string(),
            reviewStatus: v.string(),
            importStatus: v.string(),
          }),
        ),
        restrictions: v.array(
          v.object({
            id: v.id("restrictions"),
            key: v.string(),
            summary: v.string(),
            severity: v.string(),
            namingTemplate: v.union(v.string(), v.null()),
          }),
        ),
        criteria: v.array(
          v.object({
            id: v.id("selectionCriteria"),
            label: v.string(),
            maxPoints: v.union(v.number(), v.null()),
            evidenceKind: v.string(),
            effectiveCycleName: v.union(v.string(), v.null()),
          }),
        ),
        requirements: v.array(
          v.object({
            label: v.string(),
            originalWording: v.string(),
          }),
        ),
      }),
    }),
  ),
  handler: async (ctx, args) => {
    const loaded = await loadStaffProgram(ctx, args.slug, "policies.read");
    if (!loaded.ok) return loaded.result;
    const { program } = loaded;
    const institution = await ctx.db.get("institutions", program.institutionId);
    const workingId = program.draftVersionId ?? program.publishedVersionId;
    const draft = program.draftVersionId ? await ctx.db.get("policyVersions", program.draftVersionId) : null;
    const published = program.publishedVersionId
      ? await ctx.db.get("policyVersions", program.publishedVersionId)
      : null;
    const working = workingId ? await ctx.db.get("policyVersions", workingId) : null;
    const cycles = workingId
      ? await ctx.db
          .query("cycles")
          .withIndex("by_version", (q) => q.eq("policyVersionId", workingId))
          .collect()
      : [];
    const sources = await ctx.db
      .query("policySources")
      .withIndex("by_program", (q) => q.eq("programId", program._id))
      .collect();
    const restrictions = workingId
      ? await ctx.db
          .query("restrictions")
          .withIndex("by_version", (q) => q.eq("policyVersionId", workingId))
          .collect()
      : [];
    const criteria = workingId
      ? await ctx.db
          .query("selectionCriteria")
          .withIndex("by_version", (q) => q.eq("policyVersionId", workingId))
          .collect()
      : [];
    const requirements = workingId
      ? await ctx.db
          .query("requirements")
          .withIndex("by_version", (q) => q.eq("policyVersionId", workingId))
          .collect()
      : [];

    return {
      status: "ready" as const,
      program: {
        slug: program.slug,
        name: program.name,
        institutionName: institution?.name ?? "Unknown institution",
        publishedSummary: published?.summary ?? null,
        publishedVersionNumber: published?.versionNumber ?? null,
        draftSummary: draft?.summary ?? null,
        draftVersionNumber: draft?.versionNumber ?? null,
        selectionMethod: working?.selectionMethod ?? null,
        selectionNotes: working?.selectionNotes ?? null,
        reviewStatus: working?.reviewStatus ?? null,
        certificationStatus: working?.certificationStatus ?? null,
        cycles: cycles.map((cycle) => ({
          id: cycle._id,
          name: cycle.name,
          timezone: cycle.timezone,
          opensAt: cycle.opensAt ?? null,
          closesAt: cycle.closesAt ?? null,
          capacity: cycle.capacity ?? null,
          publication: cycle.publication,
        })),
        sources: sources.map((source) => ({
          id: source._id,
          title: source.title,
          locator: source.locator,
          originalWording: source.originalWording,
          reviewStatus: source.reviewStatus,
          importStatus: source.importStatus,
        })),
        restrictions: restrictions.map((restriction) => ({
          id: restriction._id,
          key: restriction.key,
          summary: restriction.summary,
          severity: restriction.severity,
          namingTemplate: restriction.namingTemplate ?? null,
        })),
        criteria: criteria.map((criterion) => ({
          id: criterion._id,
          label: criterion.label,
          maxPoints: criterion.maxPoints ?? null,
          evidenceKind: criterion.evidenceKind,
          effectiveCycleName: criterion.effectiveCycleName ?? null,
        })),
        requirements: requirements
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((requirement) => ({
            label: requirement.label,
            originalWording: requirement.originalWording,
          })),
      },
    };
  },
});

export const saveDraft = mutation({
  args: {
    slug: v.string(),
    summary: v.string(),
    selectionMethod,
    selectionNotes: v.string(),
  },
  returns: v.union(denied, v.object({ status: v.literal("not-found") }), v.object({ status: v.literal("saved") })),
  handler: async (ctx, args) => {
    const loaded = await loadStaffProgram(ctx, args.slug, "policies.write");
    if (!loaded.ok) return loaded.result;
    const { program, check } = loaded;
    const now = Date.now();
    let draftId = program.draftVersionId;
    if (!draftId) {
      const published = program.publishedVersionId
        ? await ctx.db.get("policyVersions", program.publishedVersionId)
        : null;
      const versions = await ctx.db
        .query("policyVersions")
        .withIndex("by_program", (q) => q.eq("programId", program._id))
        .collect();
      const nextNumber = versions.reduce((max, version) => Math.max(max, version.versionNumber), 0) + 1;
      draftId = await ctx.db.insert("policyVersions", {
        programId: program._id,
        versionNumber: nextNumber,
        status: "draft",
        summary: args.summary,
        selectionMethod: args.selectionMethod,
        selectionNotes: args.selectionNotes,
        reviewStatus: published?.reviewStatus ?? "needs_review",
        certificationStatus: "uncertified",
        certificationSimulated: false,
        createdAt: now,
        updatedAt: now,
      });
      if (published) {
        await copyChildren(ctx, published._id, draftId, program._id, program.institutionId);
      }
      await ctx.db.patch("programs", program._id, { draftVersionId: draftId });
    }
    const draft = await ctx.db.get("policyVersions", draftId);
    if (!draft || draft.status !== "draft") return { status: "not-found" as const };
    const changed =
      draft.selectionMethod !== args.selectionMethod || draft.selectionNotes !== args.selectionNotes;
    await ctx.db.patch("policyVersions", draftId, {
      summary: args.summary,
      selectionMethod: args.selectionMethod,
      selectionNotes: args.selectionNotes,
      certificationStatus: changed ? "uncertified" : draft.certificationStatus,
      certificationSimulated: changed ? false : draft.certificationSimulated,
      updatedAt: now,
    });
    await recordAudit(ctx, "policy.draftSaved", program.slug, check.userId);
    return { status: "saved" as const };
  },
});

export const publishDraft = mutation({
  args: { slug: v.string() },
  returns: v.union(
    denied,
    v.object({ status: v.literal("not-found") }),
    v.object({ status: v.literal("published"), versionNumber: v.number() }),
  ),
  handler: async (ctx, args) => {
    const loaded = await loadStaffProgram(ctx, args.slug, "policies.write");
    if (!loaded.ok) return loaded.result;
    const { program, check } = loaded;
    if (!program.draftVersionId) return { status: "not-found" as const };
    const draft = await ctx.db.get("policyVersions", program.draftVersionId);
    if (!draft || draft.status !== "draft") return { status: "not-found" as const };
    const now = Date.now();
    if (program.publishedVersionId) {
      await ctx.db.patch("policyVersions", program.publishedVersionId, { status: "superseded", updatedAt: now });
      const previousCycles = await ctx.db
        .query("cycles")
        .withIndex("by_version", (q) => q.eq("policyVersionId", program.publishedVersionId!))
        .collect();
      for (const cycle of previousCycles) {
        await ctx.db.patch("cycles", cycle._id, { publication: "draft" });
      }
    }
    await ctx.db.patch("policyVersions", draft._id, {
      status: "published",
      publishedAt: now,
      publishedBy: check.userId,
      lastVerifiedAt: now,
      updatedAt: now,
    });
    const draftCycles = await ctx.db
      .query("cycles")
      .withIndex("by_version", (q) => q.eq("policyVersionId", draft._id))
      .collect();
    for (const cycle of draftCycles) {
      await ctx.db.patch("cycles", cycle._id, { publication: "published" });
    }
    await ctx.db.patch("programs", program._id, {
      publishedVersionId: draft._id,
      draftVersionId: undefined,
    });
    await recordAudit(ctx, "policy.published", `${program.slug}@${draft.versionNumber}`, check.userId);
    return { status: "published" as const, versionNumber: draft.versionNumber };
  },
});

export const saveCycle = mutation({
  args: {
    slug: v.string(),
    cycleId: v.optional(v.id("cycles")),
    name: v.string(),
    timezone: v.string(),
    opensAt: v.optional(v.number()),
    closesAt: v.optional(v.number()),
    capacity: v.optional(v.number()),
  },
  returns: v.union(denied, v.object({ status: v.literal("not-found") }), v.object({ status: v.literal("saved") })),
  handler: async (ctx, args) => {
    const loaded = await loadStaffProgram(ctx, args.slug, "programs.write");
    if (!loaded.ok) return loaded.result;
    const versionId = loaded.program.draftVersionId;
    if (!versionId) return { status: "not-found" as const };
    if (args.cycleId) {
      const cycle = await ctx.db.get("cycles", args.cycleId);
      if (!cycle || cycle.policyVersionId !== versionId) return { status: "not-found" as const };
      await ctx.db.patch("cycles", args.cycleId, {
        name: args.name,
        timezone: args.timezone,
        opensAt: args.opensAt,
        closesAt: args.closesAt,
        capacity: args.capacity,
        publication: "draft",
      });
    } else {
      await ctx.db.insert("cycles", {
        programId: loaded.program._id,
        policyVersionId: versionId,
        name: args.name,
        timezone: args.timezone,
        opensAt: args.opensAt,
        closesAt: args.closesAt,
        capacity: args.capacity,
        publication: "draft",
      });
    }
    await recordAudit(ctx, "cycle.saved", loaded.program.slug, loaded.check.userId);
    return { status: "saved" as const };
  },
});

export const registerSource = mutation({
  args: {
    slug: v.string(),
    title: v.string(),
    kind: sourceKind,
    url: v.string(),
    locator: v.string(),
    originalWording: v.string(),
  },
  returns: v.union(denied, v.object({ status: v.literal("not-found") }), v.object({ status: v.literal("registered") })),
  handler: async (ctx, args) => {
    const loaded = await loadStaffProgram(ctx, args.slug, "policies.write");
    if (!loaded.ok) return loaded.result;
    await ctx.db.insert("policySources", {
      institutionId: loaded.program.institutionId,
      programId: loaded.program._id,
      policyVersionId: loaded.program.draftVersionId,
      title: args.title,
      kind: args.kind,
      url: args.url,
      locator: args.locator,
      retrievedAt: Date.now(),
      originalWording: args.originalWording,
      reviewStatus: "needs_review",
      importStatus: "pending_review",
    });
    await recordAudit(ctx, "source.registered", loaded.program.slug, loaded.check.userId);
    return { status: "registered" as const };
  },
});

export const reviewSource = mutation({
  args: {
    sourceId: v.id("policySources"),
    decision: v.union(v.literal("accepted"), v.literal("rejected")),
  },
  returns: v.union(denied, v.object({ status: v.literal("not-found") }), v.object({ status: v.literal("reviewed") })),
  handler: async (ctx, args) => {
    const check = await requireProgramPermission(ctx, "policies.write");
    if (!check.ok) return deny(check.reason);
    const source = await ctx.db.get("policySources", args.sourceId);
    if (!source) return { status: "not-found" as const };
    if (!canAccessInstitution(check, source.institutionId)) {
      return { status: "permission-denied" as const };
    }
    await ctx.db.patch("policySources", source._id, {
      importStatus: args.decision,
      reviewStatus: args.decision === "accepted" ? "source_reviewed" : "needs_review",
    });
    await recordAudit(ctx, "source.reviewed", source.title, check.userId);
    return { status: "reviewed" as const };
  },
});

export const saveRestriction = mutation({
  args: {
    slug: v.string(),
    key: v.string(),
    summary: v.string(),
    severity: restrictionSeverity,
    sourceExcerpt: v.string(),
    namingTemplate: v.optional(v.string()),
    ruleKind: v.string(),
  },
  returns: v.union(denied, v.object({ status: v.literal("not-found") }), v.object({ status: v.literal("saved") })),
  handler: async (ctx, args) => {
    const loaded = await loadStaffProgram(ctx, args.slug, "policies.write");
    if (!loaded.ok) return loaded.result;
    const versionId = loaded.program.draftVersionId;
    if (!versionId) return { status: "not-found" as const };
    const existing = (
      await ctx.db
        .query("restrictions")
        .withIndex("by_version", (q) => q.eq("policyVersionId", versionId))
        .collect()
    ).find((row) => row.key === args.key);
    if (existing) {
      await ctx.db.patch("restrictions", existing._id, {
        summary: args.summary,
        severity: args.severity,
        sourceExcerpt: args.sourceExcerpt,
        namingTemplate: args.namingTemplate,
        ruleKind: args.ruleKind,
      });
    } else {
      await ctx.db.insert("restrictions", {
        policyVersionId: versionId,
        key: args.key,
        ruleKind: args.ruleKind,
        summary: args.summary,
        severity: args.severity,
        sourceExcerpt: args.sourceExcerpt,
        namingTemplate: args.namingTemplate,
      });
    }
    await ctx.db.patch("policyVersions", versionId, {
      certificationStatus: "uncertified",
      certificationSimulated: false,
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, "restriction.saved", `${loaded.program.slug}:${args.key}`, loaded.check.userId);
    return { status: "saved" as const };
  },
});

export const saveCriterion = mutation({
  args: {
    slug: v.string(),
    key: v.string(),
    label: v.string(),
    maxPoints: v.optional(v.number()),
    evidenceKind: v.string(),
    effectiveCycleName: v.optional(v.string()),
  },
  returns: v.union(denied, v.object({ status: v.literal("not-found") }), v.object({ status: v.literal("saved") })),
  handler: async (ctx, args) => {
    const loaded = await loadStaffProgram(ctx, args.slug, "policies.write");
    if (!loaded.ok) return loaded.result;
    const versionId = loaded.program.draftVersionId;
    if (!versionId) return { status: "not-found" as const };
    const existing = (
      await ctx.db
        .query("selectionCriteria")
        .withIndex("by_version", (q) => q.eq("policyVersionId", versionId))
        .collect()
    ).find((row) => row.key === args.key);
    if (existing) {
      await ctx.db.patch("selectionCriteria", existing._id, {
        label: args.label,
        maxPoints: args.maxPoints,
        evidenceKind: args.evidenceKind,
        effectiveCycleName: args.effectiveCycleName,
      });
    } else {
      await ctx.db.insert("selectionCriteria", {
        policyVersionId: versionId,
        key: args.key,
        label: args.label,
        maxPoints: args.maxPoints,
        evidenceKind: args.evidenceKind,
        effectiveCycleName: args.effectiveCycleName,
      });
    }
    await recordAudit(ctx, "criterion.saved", `${loaded.program.slug}:${args.key}`, loaded.check.userId);
    return { status: "saved" as const };
  },
});
