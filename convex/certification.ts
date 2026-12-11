import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { loadAccess, recordAudit, requirePermission } from "./lib/access";
import { ensureCatalog } from "./lib/catalog";
import {
  badgeFor,
  canConfirm,
  canReviewSource,
  canSign,
  confirmationComplete,
  contentHash,
  type ConfirmationAnswers,
} from "./lib/certification";
import { externalEffectsEnabled } from "./lib/effects";
import type { RoleKey } from "./lib/roles";
const SYNTHETIC_RETRIEVED_AT = Date.UTC(2026, 11, 9);

const answersValidator = v.object({
  wordingMatchesSource: v.boolean(),
  citationsAccurate: v.boolean(),
  trackScopeCorrect: v.boolean(),
  cycleDataAccurate: v.boolean(),
  staffAttestation: v.boolean(),
});

const badgeValidator = v.object({
  kind: v.union(
    v.literal("uncertified"),
    v.literal("source-reviewed"),
    v.literal("certified"),
    v.literal("invalidated"),
  ),
  label: v.string(),
  shield: v.boolean(),
  sourceReviewed: v.boolean(),
});

const denied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

type Ctx = QueryCtx | MutationCtx;

async function staffScope(ctx: Ctx): Promise<
  | { ok: true; user: Doc<"users">; roleKey: RoleKey; institutionId: Id<"institutions"> | null; founder: boolean }
  | { ok: false; reason: "unauthenticated" | "incomplete" | "permission-denied" }
> {
  const access = await loadAccess(ctx);
  if (access.status !== "ready") return { ok: false, reason: "unauthenticated" };
  if (access.user.status !== "active" || !access.membership || !access.roleKey) {
    return { ok: false, reason: "incomplete" };
  }
  return {
    ok: true,
    user: access.user,
    roleKey: access.roleKey,
    institutionId: access.membership.institutionId ?? null,
    founder: access.roleKey === "founder",
  };
}

function denyReason(reason: "unauthenticated" | "incomplete" | "permission-denied") {
  if (reason === "unauthenticated") return { status: "unauthenticated" as const };
  if (reason === "incomplete") return { status: "incomplete" as const };
  return { status: "permission-denied" as const };
}

async function currentPublished(
  ctx: Ctx,
  programId: Id<"programs">,
  trackId: Id<"programTracks"> | undefined,
  subjectKind: "page" | "track",
): Promise<Doc<"policyVersions"> | null> {
  const rows = await ctx.db
    .query("policyVersions")
    .withIndex("by_program", (q) => q.eq("programId", programId))
    .collect();
  const matches = rows.filter(
    (row) =>
      row.status === "published" &&
      row.subjectKind === subjectKind &&
      (trackId ? row.trackId === trackId : row.trackId === undefined),
  );
  matches.sort((a, b) => b.versionNumber - a.versionNumber);
  return matches[0] ?? null;
}

async function latestCertification(
  ctx: Ctx,
  programId: Id<"programs">,
  trackId: Id<"programTracks"> | undefined,
  subjectKind: "page" | "track",
): Promise<Doc<"certifications"> | null> {
  const rows = await ctx.db
    .query("certifications")
    .withIndex("by_program", (q) => q.eq("programId", programId))
    .collect();
  const matches = rows.filter(
    (row) =>
      row.subjectKind === subjectKind &&
      (trackId ? row.trackId === trackId : row.trackId === undefined),
  );
  matches.sort((a, b) => b.signedAt - a.signedAt);
  return matches[0] ?? null;
}

async function sourceReviewedFor(
  ctx: Ctx,
  programId: Id<"programs">,
  trackId: Id<"programTracks"> | undefined,
): Promise<boolean> {
  const sources = await ctx.db
    .query("policySources")
    .withIndex("by_program", (q) => q.eq("programId", programId))
    .collect();
  const relevant = sources.filter((source) =>
    trackId ? source.trackId === trackId || source.trackId === undefined : source.trackId === undefined,
  );
  return relevant.some((source) => source.reviewStatus === "source-reviewed");
}

async function badgeForSubject(
  ctx: Ctx,
  program: Doc<"programs">,
  version: Doc<"policyVersions">,
) {
  const certification = await latestCertification(ctx, program._id, version.trackId, version.subjectKind);
  const sourceReviewed = await sourceReviewedFor(ctx, program._id, version.trackId);
  return badgeFor({
    programTitle: program.title,
    sourceReviewed,
    certificationStatus: certification?.status ?? null,
    signedContentHash: certification?.signedContentHash ?? null,
    currentContentHash: version.contentHash,
    certifiedVersionId: certification?.versionId ?? null,
    currentVersionId: version._id,
  });
}

async function insertPublishedVersion(
  ctx: MutationCtx,
  input: {
    institutionId: Id<"institutions">;
    programId: Id<"programs">;
    trackId?: Id<"programTracks">;
    subjectKind: "page" | "track";
    versionNumber: number;
    title: string;
    summary: string;
    requirementsText: string;
    publishedBy?: Id<"users">;
  },
): Promise<Id<"policyVersions">> {
  const hash = contentHash(input);
  return await ctx.db.insert("policyVersions", {
    institutionId: input.institutionId,
    programId: input.programId,
    trackId: input.trackId,
    subjectKind: input.subjectKind,
    versionNumber: input.versionNumber,
    status: "published",
    title: input.title,
    summary: input.summary,
    requirementsText: input.requirementsText,
    contentHash: hash,
    publishedAt: Date.now(),
    publishedBy: input.publishedBy,
    immutable: true,
    createdAt: Date.now(),
  });
}

async function seedInstitution(
  ctx: MutationCtx,
  slug: string,
  name: string,
): Promise<Id<"institutions">> {
  const existing = await ctx.db
    .query("institutions")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
  if (existing) return existing._id;
  return await ctx.db.insert("institutions", { name, slug, synthetic: true });
}

async function seedHarbor(ctx: MutationCtx): Promise<void> {
  const harborId = await seedInstitution(
    ctx,
    "harbor-college",
    "Harbor College",
  );
  const existing = await ctx.db
    .query("programs")
    .withIndex("by_slug", (q) => q.eq("slug", "harbor-adn"))
    .unique();
  if (existing) return;

  const programId = await ctx.db.insert("programs", {
    institutionId: harborId,
    slug: "harbor-adn",
    title: "Harbor College ADN",
    synthetic: true,
  });
  const adnTrack = await ctx.db.insert("programTracks", {
    programId,
    institutionId: harborId,
    key: "adn",
    label: "ADN",
  });
  const lvnTrack = await ctx.db.insert("programTracks", {
    programId,
    institutionId: harborId,
    key: "lvn-adn",
    label: "LVN to ADN",
  });

  const pageSource = await ctx.db.insert("policySources", {
    institutionId: harborId,
    programId,
    title: "ADN catalog page",
    locator: "https://example.test/harbor/adn/catalog",
    originalWording:
      "Harbor College ADN applicants complete the published prerequisites before the application window.",
    retrievedAt: SYNTHETIC_RETRIEVED_AT,
    reviewStatus: "source-reviewed",
    reviewedByRole: "founder",
    reviewedAt: SYNTHETIC_RETRIEVED_AT,
  });
  const adnSource = await ctx.db.insert("policySources", {
    institutionId: harborId,
    programId,
    trackId: adnTrack,
    title: "ADN track requirements",
    locator: "https://example.test/harbor/adn/track",
    originalWording: "The ADN track requires anatomy, physiology, and microbiology within five years.",
    retrievedAt: SYNTHETIC_RETRIEVED_AT,
    reviewStatus: "unreviewed",
  });
  const lvnSource = await ctx.db.insert("policySources", {
    institutionId: harborId,
    programId,
    trackId: lvnTrack,
    title: "LVN to ADN pathway",
    locator: "https://example.test/harbor/adn/lvn",
    originalWording: "The LVN to ADN pathway uses a seven-year science recency window.",
    retrievedAt: SYNTHETIC_RETRIEVED_AT,
    reviewStatus: "source-reviewed",
    reviewedByRole: "founder",
    reviewedAt: SYNTHETIC_RETRIEVED_AT,
  });

  const pageVersion = await insertPublishedVersion(ctx, {
    institutionId: harborId,
    programId,
    subjectKind: "page",
    versionNumber: 1,
    title: "Harbor College ADN program page",
    summary: "Published program page for the synthetic Harbor College ADN demonstration.",
    requirementsText:
      "Harbor College ADN applicants complete the published prerequisites before the application window.",
  });
  const adnVersion = await insertPublishedVersion(ctx, {
    institutionId: harborId,
    programId,
    trackId: adnTrack,
    subjectKind: "track",
    versionNumber: 1,
    title: "ADN track",
    summary: "Published ADN track requirements.",
    requirementsText: "The ADN track requires anatomy, physiology, and microbiology within five years.",
  });
  const lvnVersion = await insertPublishedVersion(ctx, {
    institutionId: harborId,
    programId,
    trackId: lvnTrack,
    subjectKind: "track",
    versionNumber: 1,
    title: "LVN to ADN track",
    summary: "Published LVN to ADN pathway requirements.",
    requirementsText: "The LVN to ADN pathway uses a seven-year science recency window.",
  });

  await ctx.db.insert("policyCitations", {
    versionId: pageVersion,
    sourceId: pageSource,
    claim: "Prerequisites are completed before the application window.",
    locator: "Catalog, ADN admissions",
    quote: "Harbor College ADN applicants complete the published prerequisites before the application window.",
  });
  await ctx.db.insert("policyCitations", {
    versionId: adnVersion,
    sourceId: adnSource,
    claim: "Science courses stay within five years.",
    locator: "ADN track, science recency",
    quote: "The ADN track requires anatomy, physiology, and microbiology within five years.",
  });
  await ctx.db.insert("policyCitations", {
    versionId: lvnVersion,
    sourceId: lvnSource,
    claim: "LVN to ADN science recency is seven years.",
    locator: "LVN to ADN pathway, science recency",
    quote: "The LVN to ADN pathway uses a seven-year science recency window.",
  });
}

async function seedCedar(ctx: MutationCtx): Promise<void> {
  const cedarId = await seedInstitution(
    ctx,
    "cedar-ridge-college",
    "Cedar Ridge College",
  );
  const existing = await ctx.db
    .query("programs")
    .withIndex("by_slug", (q) => q.eq("slug", "cedar-ridge-vn"))
    .unique();
  if (existing) return;
  const programId = await ctx.db.insert("programs", {
    institutionId: cedarId,
    slug: "cedar-ridge-vn",
    title: "Cedar Ridge VN",
    synthetic: true,
  });
  const trackId = await ctx.db.insert("programTracks", {
    programId,
    institutionId: cedarId,
    key: "vn",
    label: "VN",
  });
  const sourceId = await ctx.db.insert("policySources", {
    institutionId: cedarId,
    programId,
    title: "VN program page",
    locator: "https://example.test/cedar-ridge/vn",
    originalWording: "Cedar Ridge VN uses a three-year science recency window, unlike Harbor College.",
    retrievedAt: SYNTHETIC_RETRIEVED_AT,
    reviewStatus: "needs-review",
  });
  const versionId = await insertPublishedVersion(ctx, {
    institutionId: cedarId,
    programId,
    subjectKind: "page",
    versionNumber: 1,
    title: "Cedar Ridge VN program page",
    summary: "Published program page for the synthetic Cedar Ridge VN demonstration.",
    requirementsText: "Cedar Ridge VN uses a three-year science recency window, unlike Harbor College.",
  });
  await insertPublishedVersion(ctx, {
    institutionId: cedarId,
    programId,
    trackId,
    subjectKind: "track",
    versionNumber: 1,
    title: "VN track",
    summary: "Published VN track requirements.",
    requirementsText: "Cedar Ridge VN track applicants complete the three-year science window.",
  });
  await ctx.db.insert("policyCitations", {
    versionId,
    sourceId,
    claim: "Science recency is three years.",
    locator: "VN admissions, science recency",
    quote: "Cedar Ridge VN uses a three-year science recency window, unlike Harbor College.",
  });
}

function sameSubject(
  version: Doc<"policyVersions">,
  programId: Id<"programs">,
  trackId: Id<"programTracks"> | undefined,
  subjectKind: "page" | "track",
): boolean {
  return (
    version.programId === programId &&
    version.subjectKind === subjectKind &&
    (trackId ? version.trackId === trackId : version.trackId === undefined)
  );
}

async function invalidateSubject(
  ctx: MutationCtx,
  programId: Id<"programs">,
  trackId: Id<"programTracks"> | undefined,
  subjectKind: "page" | "track",
  reason: string,
): Promise<void> {
  const rows = await ctx.db
    .query("certifications")
    .withIndex("by_program", (q) => q.eq("programId", programId))
    .collect();
  for (const row of rows) {
    if (row.status !== "certified") continue;
    if (row.subjectKind !== subjectKind) continue;
    if (trackId ? row.trackId !== trackId : row.trackId !== undefined) continue;
    await ctx.db.patch("certifications", row._id, {
      status: "invalidated",
      invalidatedAt: Date.now(),
      invalidationReason: reason,
    });
  }
}

export const prepareSyntheticCatalog = mutation({
  args: {},
  returns: v.union(
    denied,
    v.object({ status: v.literal("ready"), externalEffects: v.boolean() }),
  ),
  handler: async (ctx) => {
    const check = await requirePermission(ctx, "policies.certify");
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (!check.ok && scope.roleKey !== "founder") {
      return denyReason(check.reason);
    }
    if (scope.roleKey === "student") return { status: "permission-denied" as const };
    await ensureCatalog(ctx);
    await seedHarbor(ctx);
    await seedCedar(ctx);
    return { status: "ready" as const, externalEffects: externalEffectsEnabled() };
  },
});

const queueItem = v.object({
  versionId: v.id("policyVersions"),
  programId: v.id("programs"),
  programTitle: v.string(),
  institutionName: v.string(),
  subjectKind: v.union(v.literal("page"), v.literal("track")),
  trackLabel: v.union(v.string(), v.null()),
  title: v.string(),
  versionNumber: v.number(),
  contentHash: v.string(),
  confirmationComplete: v.boolean(),
  badge: badgeValidator,
  canSign: v.boolean(),
  synthetic: v.boolean(),
});

export const queue = query({
  args: {},
  returns: v.union(
    denied,
    v.object({
      status: v.literal("ready"),
      roleKey: v.string(),
      canSign: v.boolean(),
      founderReviewOnly: v.boolean(),
      items: v.array(queueItem),
    }),
  ),
  handler: async (ctx) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (scope.roleKey === "student") return { status: "permission-denied" as const };
    const check = await requirePermission(ctx, "policies.certify");
    if (!check.ok && scope.roleKey !== "founder") return denyReason(check.ok ? "permission-denied" : check.reason);
    if (!scope.founder && !scope.institutionId) return { status: "permission-denied" as const };

    const programs = scope.founder
      ? await ctx.db.query("programs").collect()
      : await ctx.db
          .query("programs")
          .withIndex("by_institution", (q) => q.eq("institutionId", scope.institutionId!))
          .collect();

    const items = [];
    for (const program of programs) {
      const institution = await ctx.db.get("institutions", program.institutionId);
      const versions = await ctx.db
        .query("policyVersions")
        .withIndex("by_program", (q) => q.eq("programId", program._id))
        .collect();
      const published = versions.filter((row) => row.status === "published");
      const currentKeys = new Map<string, Doc<"policyVersions">>();
      for (const version of published) {
        const key = `${version.subjectKind}:${version.trackId ?? "page"}`;
        const prior = currentKeys.get(key);
        if (!prior || version.versionNumber > prior.versionNumber) currentKeys.set(key, version);
      }
      for (const version of currentKeys.values()) {
        const track = version.trackId ? await ctx.db.get("programTracks", version.trackId) : null;
        const confirmations = await ctx.db
          .query("certificationConfirmations")
          .withIndex("by_version", (q) => q.eq("versionId", version._id))
          .collect();
        const latest = confirmations.sort((a, b) => b.createdAt - a.createdAt)[0];
        items.push({
          versionId: version._id,
          programId: program._id,
          programTitle: program.title,
          institutionName: institution?.name ?? "Institution",
          subjectKind: version.subjectKind,
          trackLabel: track?.label ?? null,
          title: version.title,
          versionNumber: version.versionNumber,
          contentHash: version.contentHash,
          confirmationComplete: latest?.complete ?? false,
          badge: await badgeForSubject(ctx, program, version),
          canSign: canSign(scope.roleKey),
          synthetic: program.synthetic,
        });
      }
    }
    items.sort((a, b) => a.title.localeCompare(b.title));
    return {
      status: "ready" as const,
      roleKey: scope.roleKey,
      canSign: canSign(scope.roleKey),
      founderReviewOnly: scope.founder,
      items,
    };
  },
});

export const item = query({
  args: { versionId: v.id("policyVersions") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("ready"),
      roleKey: v.string(),
      canConfirm: v.boolean(),
      canSign: v.boolean(),
      founderReviewOnly: v.boolean(),
      versionId: v.id("policyVersions"),
      programTitle: v.string(),
      institutionName: v.string(),
      subjectKind: v.union(v.literal("page"), v.literal("track")),
      trackLabel: v.union(v.string(), v.null()),
      title: v.string(),
      summary: v.string(),
      requirementsText: v.string(),
      versionNumber: v.number(),
      contentHash: v.string(),
      immutable: v.boolean(),
      published: v.boolean(),
      confirmationComplete: v.boolean(),
      confirmationNotes: v.string(),
      answers: v.union(answersValidator, v.null()),
      badge: badgeValidator,
      citations: v.array(
        v.object({
          claim: v.string(),
          locator: v.string(),
          quote: v.string(),
          sourceTitle: v.string(),
          sourceLocator: v.string(),
          originalWording: v.string(),
          retrievedAt: v.number(),
          reviewStatus: v.string(),
          reviewedByRole: v.union(v.string(), v.null()),
        }),
      ),
      signatureLabel: v.union(v.string(), v.null()),
      invalidationReason: v.union(v.string(), v.null()),
      synthetic: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (scope.roleKey === "student") return { status: "permission-denied" as const };
    const check = await requirePermission(ctx, "policies.read");
    if (!check.ok && scope.roleKey !== "founder") {
      return denyReason(check.reason);
    }
    const version = await ctx.db.get("policyVersions", args.versionId);
    if (!version) return { status: "error" as const, message: "That page or track version is not available." };
    if (!scope.founder && version.institutionId !== scope.institutionId) {
      return { status: "permission-denied" as const };
    }
    const program = await ctx.db.get("programs", version.programId);
    if (!program) return { status: "error" as const, message: "That program is not available." };
    const institution = await ctx.db.get("institutions", version.institutionId);
    const track = version.trackId ? await ctx.db.get("programTracks", version.trackId) : null;
    const citations = await ctx.db
      .query("policyCitations")
      .withIndex("by_version", (q) => q.eq("versionId", version._id))
      .collect();
    const citationViews = [];
    for (const citation of citations) {
      const source = await ctx.db.get("policySources", citation.sourceId);
      citationViews.push({
        claim: citation.claim,
        locator: citation.locator,
        quote: citation.quote,
        sourceTitle: source?.title ?? "Source",
        sourceLocator: source?.locator ?? citation.locator,
        originalWording: source?.originalWording ?? citation.quote,
        retrievedAt: source?.retrievedAt ?? 0,
        reviewStatus: source?.reviewStatus ?? "unreviewed",
        reviewedByRole: source?.reviewedByRole ?? null,
      });
    }
    const confirmations = await ctx.db
      .query("certificationConfirmations")
      .withIndex("by_version", (q) => q.eq("versionId", version._id))
      .collect();
    const latest = confirmations.sort((a, b) => b.createdAt - a.createdAt)[0];
    const certification = await latestCertification(ctx, program._id, version.trackId, version.subjectKind);
    return {
      status: "ready" as const,
      roleKey: scope.roleKey,
      canConfirm: canConfirm(scope.roleKey),
      canSign: canSign(scope.roleKey),
      founderReviewOnly: scope.founder,
      versionId: version._id,
      programTitle: program.title,
      institutionName: institution?.name ?? "Institution",
      subjectKind: version.subjectKind,
      trackLabel: track?.label ?? null,
      title: version.title,
      summary: version.summary,
      requirementsText: version.requirementsText,
      versionNumber: version.versionNumber,
      contentHash: version.contentHash,
      immutable: version.immutable,
      published: version.status === "published",
      confirmationComplete: latest?.complete ?? false,
      confirmationNotes: latest?.notes ?? "",
      answers: latest?.answers ?? null,
      badge: await badgeForSubject(ctx, program, version),
      citations: citationViews,
      signatureLabel: certification?.status === "certified" ? certification.signatureLabel : null,
      invalidationReason: certification?.status === "invalidated" ? (certification.invalidationReason ?? null) : null,
      synthetic: program.synthetic,
    };
  },
});

export const submitConfirmation = mutation({
  args: {
    versionId: v.id("policyVersions"),
    answers: answersValidator,
    notes: v.string(),
  },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    v.object({ status: v.literal("confirmed"), complete: v.boolean() }),
  ),
  handler: async (ctx, args) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (!canConfirm(scope.roleKey)) return { status: "permission-denied" as const };
    const check = await requirePermission(ctx, "policies.certify");
    if (!check.ok) return denyReason(check.reason);
    const version = await ctx.db.get("policyVersions", args.versionId);
    if (!version || version.status !== "published") {
      return { status: "error" as const, message: "Confirm a published page or track version." };
    }
    if (version.institutionId !== scope.institutionId) {
      return { status: "permission-denied" as const };
    }
    const answers = args.answers as ConfirmationAnswers;
    const complete = confirmationComplete(answers);
    await ctx.db.insert("certificationConfirmations", {
      institutionId: version.institutionId,
      versionId: version._id,
      subjectKind: version.subjectKind,
      answers,
      notes: args.notes.trim(),
      complete,
      confirmedBy: scope.user._id,
      confirmedByRole: scope.roleKey,
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "certification.confirmed", version._id, scope.user._id);
    if (!complete) {
      return {
        status: "incomplete" as const,
        message: "Confirm every statement before an approver can sign this version.",
      };
    }
    return { status: "confirmed" as const, complete: true };
  },
});

export const signCertification = mutation({
  args: { versionId: v.id("policyVersions") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("incomplete"), message: v.string() }),
    v.object({
      status: v.literal("certified"),
      signatureLabel: v.string(),
      contentHash: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (scope.roleKey === "founder" || scope.roleKey === "student" || !canSign(scope.roleKey)) {
      return { status: "permission-denied" as const };
    }
    const check = await requirePermission(ctx, "policies.certify");
    if (!check.ok) return denyReason(check.reason);
    const version = await ctx.db.get("policyVersions", args.versionId);
    if (!version) return { status: "error" as const, message: "That version is not available." };
    if (version.institutionId !== scope.institutionId) {
      return { status: "permission-denied" as const };
    }
    if (version.status !== "published" || !version.immutable) {
      return { status: "error" as const, message: "Only a published immutable version can be signed." };
    }
    const expected = contentHash(version);
    if (expected !== version.contentHash) {
      return { status: "error" as const, message: "This version no longer matches the signed content." };
    }
    const confirmations = await ctx.db
      .query("certificationConfirmations")
      .withIndex("by_version", (q) => q.eq("versionId", version._id))
      .collect();
    const latest = confirmations.sort((a, b) => b.createdAt - a.createdAt)[0];
    if (!latest || !latest.complete || !confirmationComplete(latest.answers)) {
      return {
        status: "incomplete" as const,
        message: "Complete the confirmation questionnaire before signing.",
      };
    }
    const existing = await latestCertification(ctx, version.programId, version.trackId, version.subjectKind);
    if (
      existing &&
      existing.status === "certified" &&
      existing.versionId === version._id &&
      existing.signedContentHash === version.contentHash
    ) {
      return {
        status: "certified" as const,
        signatureLabel: existing.signatureLabel,
        contentHash: existing.signedContentHash,
      };
    }
    const program = await ctx.db.get("programs", version.programId);
    const signatureLabel = `Verified by ${program?.title ?? "program"}`;
    await ctx.db.insert("certifications", {
      institutionId: version.institutionId,
      programId: version.programId,
      trackId: version.trackId,
      versionId: version._id,
      confirmationId: latest._id,
      subjectKind: version.subjectKind,
      signedContentHash: version.contentHash,
      signedBy: scope.user._id,
      signedByRole: scope.roleKey,
      signedByName: scope.user.displayName,
      signedAt: Date.now(),
      status: "certified",
      signatureLabel,
    });
    await recordAudit(ctx, "certification.signed", version._id, scope.user._id);
    return { status: "certified" as const, signatureLabel, contentHash: version.contentHash };
  },
});

export const recordSourceReview = mutation({
  args: { versionId: v.id("policyVersions") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("reviewed"), certified: v.boolean() }),
  ),
  handler: async (ctx, args) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (!canReviewSource(scope.roleKey)) return { status: "permission-denied" as const };
    if (scope.roleKey !== "founder") {
      const check = await requirePermission(ctx, "policies.write");
      if (!check.ok) return denyReason(check.reason);
    } else {
      const check = await requirePermission(ctx, "policies.read");
      if (!check.ok) return denyReason(check.reason);
    }
    const version = await ctx.db.get("policyVersions", args.versionId);
    if (!version) return { status: "error" as const, message: "That version is not available." };
    if (!scope.founder && version.institutionId !== scope.institutionId) {
      return { status: "permission-denied" as const };
    }
    const citations = await ctx.db
      .query("policyCitations")
      .withIndex("by_version", (q) => q.eq("versionId", version._id))
      .collect();
    for (const citation of citations) {
      const source = await ctx.db.get("policySources", citation.sourceId);
      if (!source) continue;
      await ctx.db.patch("policySources", source._id, {
        reviewStatus: "source-reviewed",
        reviewedBy: scope.user._id,
        reviewedByRole: scope.roleKey,
        reviewedAt: Date.now(),
      });
    }
    await recordAudit(ctx, "certification.sourceReviewed", version._id, scope.user._id);
    const program = await ctx.db.get("programs", version.programId);
    const badge = program ? await badgeForSubject(ctx, program, version) : null;
    return { status: "reviewed" as const, certified: badge?.kind === "certified" };
  },
});

export const publishChange = mutation({
  args: {
    versionId: v.id("policyVersions"),
    title: v.string(),
    summary: v.string(),
    requirementsText: v.string(),
  },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("published"),
      versionId: v.id("policyVersions"),
      invalidated: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (scope.roleKey === "student" || scope.roleKey === "founder") {
      return { status: "permission-denied" as const };
    }
    const check = await requirePermission(ctx, "policies.write");
    if (!check.ok) return denyReason(check.reason);
    const version = await ctx.db.get("policyVersions", args.versionId);
    if (!version) return { status: "error" as const, message: "That version is not available." };
    if (version.institutionId !== scope.institutionId) {
      return { status: "permission-denied" as const };
    }
    const title = args.title.trim();
    const summary = args.summary.trim();
    const requirementsText = args.requirementsText.trim();
    if (!title || !summary || !requirementsText) {
      return { status: "error" as const, message: "Enter the changed title, summary, and requirements." };
    }
    const siblings = await ctx.db
      .query("policyVersions")
      .withIndex("by_program", (q) => q.eq("programId", version.programId))
      .collect();
    const same = siblings.filter((row) =>
      sameSubject(row, version.programId, version.trackId, version.subjectKind),
    );
    const nextNumber = same.reduce((max, row) => Math.max(max, row.versionNumber), 0) + 1;
    for (const row of same) {
      if (row.status === "published") {
        await ctx.db.patch("policyVersions", row._id, { status: "superseded" });
      }
    }
    const nextId = await insertPublishedVersion(ctx, {
      institutionId: version.institutionId,
      programId: version.programId,
      trackId: version.trackId,
      subjectKind: version.subjectKind,
      versionNumber: nextNumber,
      title,
      summary,
      requirementsText,
      publishedBy: scope.user._id,
    });
    const priorCitations = await ctx.db
      .query("policyCitations")
      .withIndex("by_version", (q) => q.eq("versionId", version._id))
      .collect();
    for (const citation of priorCitations) {
      await ctx.db.insert("policyCitations", {
        versionId: nextId,
        sourceId: citation.sourceId,
        claim: citation.claim,
        locator: citation.locator,
        quote: citation.quote,
      });
    }
    await invalidateSubject(
      ctx,
      version.programId,
      version.trackId,
      version.subjectKind,
      "A later published change invalidated this certification.",
    );
    await recordAudit(ctx, "policy.published", nextId, scope.user._id);
    return { status: "published" as const, versionId: nextId, invalidated: true };
  },
});

export const recordStudentInput = mutation({
  args: {
    versionId: v.id("policyVersions"),
    note: v.string(),
  },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({ status: v.literal("recorded"), certified: v.literal(false), message: v.string() }),
  ),
  handler: async (ctx, args) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (scope.roleKey !== "student") return { status: "permission-denied" as const };
    const check = await requirePermission(ctx, "account.manageOwn");
    if (!check.ok) return denyReason(check.reason);
    const version = await ctx.db.get("policyVersions", args.versionId);
    if (!version || version.status !== "published") {
      return { status: "error" as const, message: "That published version is not available." };
    }
    const note = args.note.trim();
    if (!note) return { status: "error" as const, message: "Enter the note." };
    await ctx.db.insert("studentPolicyInputs", {
      versionId: version._id,
      userId: scope.user._id,
      note,
      createdAt: Date.now(),
    });
    await recordAudit(ctx, "certification.studentInput", version._id, scope.user._id);
    return {
      status: "recorded" as const,
      certified: false as const,
      message: "Student input does not certify a policy.",
    };
  },
});

export const publicBadge = query({
  args: {
    slug: v.string(),
    trackKey: v.optional(v.string()),
  },
  returns: v.union(
    v.object({ status: v.literal("not-found") }),
    v.object({
      status: v.literal("ready"),
      programTitle: v.string(),
      institutionName: v.string(),
      subjectKind: v.union(v.literal("page"), v.literal("track")),
      trackLabel: v.union(v.string(), v.null()),
      title: v.string(),
      versionNumber: v.number(),
      badge: badgeValidator,
      citations: v.array(
        v.object({
          claim: v.string(),
          locator: v.string(),
          quote: v.string(),
          sourceTitle: v.string(),
          originalWording: v.string(),
          reviewStatus: v.string(),
          reviewedByRole: v.union(v.string(), v.null()),
        }),
      ),
      synthetic: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    const program = await ctx.db
      .query("programs")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!program) return { status: "not-found" as const };
    let track: Doc<"programTracks"> | null = null;
    if (args.trackKey) {
      const tracks = await ctx.db
        .query("programTracks")
        .withIndex("by_program", (q) => q.eq("programId", program._id))
        .collect();
      track = tracks.find((row) => row.key === args.trackKey) ?? null;
      if (!track) return { status: "not-found" as const };
    }
    const version = await currentPublished(
      ctx,
      program._id,
      track?._id,
      track ? "track" : "page",
    );
    if (!version) return { status: "not-found" as const };
    const institution = await ctx.db.get("institutions", program.institutionId);
    const citations = await ctx.db
      .query("policyCitations")
      .withIndex("by_version", (q) => q.eq("versionId", version._id))
      .collect();
    const citationViews = [];
    for (const citation of citations) {
      const source = await ctx.db.get("policySources", citation.sourceId);
      citationViews.push({
        claim: citation.claim,
        locator: citation.locator,
        quote: citation.quote,
        sourceTitle: source?.title ?? "Source",
        originalWording: source?.originalWording ?? citation.quote,
        reviewStatus: source?.reviewStatus ?? "unreviewed",
        reviewedByRole: source?.reviewedByRole ?? null,
      });
    }
    return {
      status: "ready" as const,
      programTitle: program.title,
      institutionName: institution?.name ?? "Institution",
      subjectKind: version.subjectKind,
      trackLabel: track?.label ?? null,
      title: version.title,
      versionNumber: version.versionNumber,
      badge: await badgeForSubject(ctx, program, version),
      citations: citationViews,
      synthetic: program.synthetic,
    };
  },
});

export const sourceReview = query({
  args: { versionId: v.id("policyVersions") },
  returns: v.union(
    denied,
    v.object({ status: v.literal("error"), message: v.string() }),
    v.object({
      status: v.literal("ready"),
      title: v.string(),
      sources: v.array(
        v.object({
          title: v.string(),
          locator: v.string(),
          originalWording: v.string(),
          retrievedAt: v.number(),
          reviewStatus: v.string(),
          reviewedByRole: v.union(v.string(), v.null()),
        }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const scope = await staffScope(ctx);
    if (!scope.ok) return denyReason(scope.reason);
    if (scope.roleKey === "student") return { status: "permission-denied" as const };
    const version = await ctx.db.get("policyVersions", args.versionId);
    if (!version) return { status: "error" as const, message: "That version is not available." };
    if (!scope.founder && version.institutionId !== scope.institutionId) {
      return { status: "permission-denied" as const };
    }
    const citations = await ctx.db
      .query("policyCitations")
      .withIndex("by_version", (q) => q.eq("versionId", version._id))
      .collect();
    const sources = [];
    for (const citation of citations) {
      const source = await ctx.db.get("policySources", citation.sourceId);
      if (!source) continue;
      sources.push({
        title: source.title,
        locator: source.locator,
        originalWording: source.originalWording,
        retrievedAt: source.retrievedAt,
        reviewStatus: source.reviewStatus,
        reviewedByRole: source.reviewedByRole ?? null,
      });
    }
    return { status: "ready" as const, title: version.title, sources };
  },
});
