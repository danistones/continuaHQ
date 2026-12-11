"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { PublicBadge } from "@/components/certification/public-badge";

export function BadgeScreen({ slug, trackKey }: { slug: string; trackKey?: string }) {
  const badge = useQuery(api.certification.publicBadge, trackKey ? { slug, trackKey } : { slug });
  if (badge === undefined) return <PublicBadge state="loading" />;
  if (badge.status === "not-found") return <PublicBadge state="empty" />;
  return (
    <PublicBadge
      state="ready"
      programTitle={badge.programTitle}
      institutionName={badge.institutionName}
      title={badge.title}
      trackLabel={badge.trackLabel}
      versionNumber={badge.versionNumber}
      badge={badge.badge}
      citations={badge.citations.map((citation) => ({
        claim: citation.claim,
        locator: citation.locator,
        quote: citation.quote,
        sourceTitle: citation.sourceTitle,
        sourceLocator: citation.locator,
        originalWording: citation.originalWording,
        retrievedAt: 0,
        reviewStatus: citation.reviewStatus,
        reviewedByRole: citation.reviewedByRole,
      }))}
    />
  );
}
