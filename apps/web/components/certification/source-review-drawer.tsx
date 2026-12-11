"use client";

import { useEffect, useId, useRef } from "react";
import { CardHeader } from "@ingot/axon/CardHeader";
import { Icon } from "@ingot/icons";
import type { CitationView } from "./model";

export function SourceReviewDrawer({
  open,
  title,
  citations,
  onClose,
  onReview,
  reviewDisabled,
}: {
  open: boolean;
  title: string;
  citations: CitationView[];
  onClose: () => void;
  onReview?: () => void;
  reviewDisabled?: boolean;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab") return;
      const root = document.getElementById(titleId)?.closest("[role='dialog']");
      if (!(root instanceof HTMLElement)) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>("button, [href], input, textarea, select, [tabindex]:not([tabindex='-1'])"),
      ).filter((node) => !node.hasAttribute("disabled"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previousFocus.current?.focus();
    };
  }, [open, onClose, titleId]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-fu-ink/30">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="cert-drawer flex h-full w-full max-w-xl flex-col overflow-y-auto bg-fu-surface p-5 shadow-fu-card sm:max-w-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-lg font-medium text-fu-ink">
              Source review
            </h2>
            <p className="mt-1 text-sm text-fu-body">{title}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-fu-md border border-fu-line text-fu-ink"
            aria-label="Close source review"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <CardHeader />
        </div>
        {citations.length === 0 ? (
          <p className="mt-4 text-sm text-fu-body">No citations are on file for this version.</p>
        ) : null}
        <ul className="mt-4 flex flex-col gap-3">
          {citations.map((citation) => (
            <li key={`${citation.locator}-${citation.claim}`} className="rounded-fu-md border border-fu-line p-3">
              <p className="text-sm font-medium text-fu-ink">{citation.sourceTitle}</p>
              <p className="mt-1 text-sm text-fu-body">{citation.originalWording}</p>
              <p className="mt-1 text-sm text-fu-body">Locator: {citation.locator}</p>
              <p className="mt-1 text-sm text-fu-body">Source: {citation.sourceLocator}</p>
              <p className="mt-1 text-sm text-fu-body">
                Review: {citation.reviewStatus}
                {citation.reviewedByRole ? ` by ${citation.reviewedByRole}` : ""}
              </p>
              {citation.reviewedByRole === "founder" ? (
                <p className="mt-1 text-sm text-fu-body">Founder source review is not institutional certification.</p>
              ) : null}
            </li>
          ))}
        </ul>
        {onReview ? (
          <button
            type="button"
            disabled={reviewDisabled}
            onClick={onReview}
            className="mt-4 inline-flex h-11 items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink disabled:opacity-60"
          >
            Record source review
          </button>
        ) : null}
      </div>
    </div>
  );
}
