"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@ingot/icons";
import { SourcesTable } from "@ingot/axon/SourcesTable";
import { formatDate } from "./types";
import type { ProgramDetail } from "./types";

export function SourceDrawer({
  open,
  sources,
  onClose,
}: {
  open: boolean;
  sources: ProgramDetail["sources"];
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-20 flex justify-end bg-fu-scrim">
      <button type="button" className="h-full flex-1" aria-label="Close source review" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="source-drawer-title"
        className="program-enter flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-fu-line bg-fu-surface p-5 shadow-fu-overlay"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="source-drawer-title" className="text-lg font-medium text-fu-ink">
              Source review
            </h2>
            <p className="mt-1 text-sm text-fu-body">
              Original wording and location stay with each claim. Source review is separate from program certification.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-fu-md p-2 text-fu-ink hover:bg-fu-hover"
            aria-label="Close source review"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="mt-4 max-h-48 max-w-full overflow-auto" tabIndex={0} aria-hidden="true">
          <SourcesTable />
        </div>
        {sources.length === 0 ? (
          <p className="mt-4 text-sm text-fu-muted">No published sources are on file.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {sources.map((source) => (
              <li key={`${source.title}-${source.locator}`} className="rounded-fu-md border border-fu-line p-3">
                <p className="text-sm font-medium text-fu-ink">{source.title}</p>
                <p className="mt-1 text-xs text-fu-muted">
                  {source.locator}, Retrieved {formatDate(source.retrievedAt)}, {source.reviewStatus.replaceAll("_", " ")}
                </p>
                <blockquote className="mt-2 text-sm leading-6 text-fu-body">{source.originalWording}</blockquote>
                <a href={source.url} className="mt-2 inline-flex items-center gap-1 text-sm text-fu-accent-text">
                  Source location
                  <Icon name="arrow-up-right" size={14} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
