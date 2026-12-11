"use client";

import { useState } from "react";
import { CertificationBadge } from "./certification-badge";
import { SourceReviewDrawer } from "./source-review-drawer";
import { StatusPanel } from "@/components/auth/status-panel";
import type { BadgeView, CitationView } from "./model";

export function PublicBadge({
  state,
  programTitle,
  institutionName,
  title,
  trackLabel,
  versionNumber,
  badge,
  citations = [],
}: {
  state: "loading" | "empty" | "error" | "ready";
  programTitle?: string;
  institutionName?: string;
  title?: string;
  trackLabel?: string | null;
  versionNumber?: number;
  badge?: BadgeView;
  citations?: CitationView[];
}) {
  const [open, setOpen] = useState(false);
  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading the program badge">
        Reading the published certification status.
      </StatusPanel>
    );
  }
  if (state === "empty") {
    return (
      <StatusPanel state="empty" title="No published program badge">
        This program page or track is not published.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel state="error" title="The program badge could not be loaded">
        Try again. Draft versions stay private.
      </StatusPanel>
    );
  }
  if (!badge) {
    return (
      <StatusPanel state="empty" title="No published program badge">
        This program page or track is not published.
      </StatusPanel>
    );
  }
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-medium text-fu-ink">{title}</h2>
        <p className="mt-1 text-sm text-fu-body">
          {institutionName} · {programTitle}
          {trackLabel ? ` · ${trackLabel}` : ""}
          {versionNumber ? ` · version ${versionNumber}` : ""}
        </p>
      </div>
      <CertificationBadge badge={badge} />
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 w-full items-center justify-center rounded-fu-md border border-fu-line px-4 text-sm font-medium text-fu-ink sm:w-auto"
      >
        Open source review
      </button>
      <SourceReviewDrawer
        open={open}
        title={title ?? "Source review"}
        citations={citations}
        onClose={() => setOpen(false)}
      />
    </section>
  );
}
