import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

export type CycleStatus = "open" | "upcoming" | "closed" | "unknown";

export function cycleStatus(
  cycle: { opensAt?: number; closesAt?: number },
  now: number,
): CycleStatus {
  if (cycle.opensAt === undefined && cycle.closesAt === undefined) return "unknown";
  if (cycle.opensAt !== undefined && now < cycle.opensAt) return "upcoming";
  if (cycle.closesAt !== undefined && now > cycle.closesAt) return "closed";
  if (cycle.opensAt !== undefined || cycle.closesAt !== undefined) return "open";
  return "unknown";
}

export function programCycleStatus(
  cycles: Array<{ opensAt?: number; closesAt?: number; publication: string }>,
  now: number,
): CycleStatus {
  const published = cycles.filter((cycle) => cycle.publication === "published");
  if (published.length === 0) return "unknown";
  const statuses = published.map((cycle) => cycleStatus(cycle, now));
  if (statuses.includes("open")) return "open";
  if (statuses.includes("upcoming")) return "upcoming";
  if (statuses.every((status) => status === "unknown")) return "unknown";
  if (statuses.includes("closed")) return "closed";
  return "unknown";
}

export function certificationLabel(input: {
  reviewStatus: string;
  certificationStatus: string;
  certificationSimulated: boolean;
  certifiedByLabel?: string;
  programName: string;
}): { label: string; tone: "source" | "certified" | "simulated" | "awaiting" } {
  if (input.certificationStatus === "institution_certified") {
    if (input.certificationSimulated) {
      return { label: "Simulated program confirmation", tone: "simulated" };
    }
    const who = input.certifiedByLabel ?? input.programName;
    return { label: `Verified by ${who}`, tone: "certified" };
  }
  if (input.reviewStatus === "source_reviewed") {
    return { label: "Source reviewed", tone: "source" };
  }
  if (input.reviewStatus === "awaiting_confirmation") {
    return { label: "Awaiting program confirmation", tone: "awaiting" };
  }
  return { label: "Needs review", tone: "awaiting" };
}

export async function loadPublishedProgram(ctx: QueryCtx, slug: string) {
  const program = await ctx.db
    .query("programs")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
  if (!program || !program.publishedVersionId) return null;
  const version = await ctx.db.get("policyVersions", program.publishedVersionId);
  if (!version || version.status !== "published") return null;
  const institution = await ctx.db.get("institutions", program.institutionId);
  if (!institution) return null;
  return { program, version, institution };
}

export async function publishedCycles(ctx: QueryCtx, versionId: Id<"policyVersions">) {
  const cycles = await ctx.db
    .query("cycles")
    .withIndex("by_version", (q) => q.eq("policyVersionId", versionId))
    .collect();
  return cycles.filter((cycle) => cycle.publication === "published");
}

export function knownText(value: string | undefined): string | null {
  if (value === undefined || value.trim() === "") return null;
  return value;
}

export function knownNumber(value: number | undefined): number | null {
  return value === undefined ? null : value;
}

export type RequirementDoc = Doc<"requirements">;
