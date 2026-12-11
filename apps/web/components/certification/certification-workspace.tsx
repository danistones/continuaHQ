"use client";

import { useEffect, useState } from "react";
import { Icon } from "@ingot/icons";
import { StatusPanel } from "@/components/auth/status-panel";
import { CertificationBadge } from "./certification-badge";
import { ConfirmationForm } from "./confirmation-form";
import { SourceReviewDrawer } from "./source-review-drawer";
import type { ConfirmationAnswers, ItemDetail, QueueItem, WorkspaceState } from "./model";

export function CertificationWorkspace({
  state,
  items = [],
  detail,
  message,
  successMessage,
  founderReviewOnly = false,
  onSelect,
  onConfirm,
  onSign,
  onReview,
  onPublish,
  onRetry,
}: {
  state: WorkspaceState;
  items?: QueueItem[];
  detail?: ItemDetail | null;
  message?: string;
  successMessage?: string;
  founderReviewOnly?: boolean;
  onSelect?: (versionId: string) => void;
  onConfirm?: (answers: ConfirmationAnswers, notes: string) => Promise<void> | void;
  onSign?: () => Promise<void> | void;
  onReview?: () => Promise<void> | void;
  onPublish?: (input: { title: string; summary: string; requirementsText: string }) => Promise<void> | void;
  onRetry?: () => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [title, setTitle] = useState(detail?.title ?? "");
  const [summary, setSummary] = useState(detail?.summary ?? "");
  const [requirementsText, setRequirementsText] = useState(detail?.requirementsText ?? "");

  useEffect(() => {
    setTitle(detail?.title ?? "");
    setSummary(detail?.summary ?? "");
    setRequirementsText(detail?.requirementsText ?? "");
  }, [detail?.versionId, detail?.title, detail?.summary, detail?.requirementsText]);

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading the certification queue">
        Reading published pages and tracks waiting for confirmation.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="Certification is limited to program staff">
        This account cannot confirm or certify program pages and tracks.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel
        state="error"
        title="The certification queue could not be loaded"
        action={
          onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex h-11 items-center justify-center rounded-fu-md border border-fu-line px-4 text-sm font-medium text-fu-ink"
            >
              Try again
            </button>
          ) : undefined
        }
      >
        {message ?? "Try again. Published versions stay unchanged."}
      </StatusPanel>
    );
  }
  if (state === "empty") {
    return (
      <StatusPanel state="empty" title="No pages or tracks are waiting">
        The certification queue is empty. Published versions appear here when they need confirmation.
      </StatusPanel>
    );
  }

  const showIncomplete = state === "incomplete";
  const showInvalidated = state === "invalidated" || detail?.badge.kind === "invalidated";

  return (
    <div className="cert-workspace flex flex-col gap-5">
      {state === "success" ? (
        <StatusPanel state="success" title="Certification saved">
          {successMessage ?? "The authorized approver signed this immutable version."}
        </StatusPanel>
      ) : null}
      {showIncomplete ? (
        <StatusPanel state="incomplete" title="Confirmation is incomplete">
          {message ?? "Confirm every statement before an approver can sign this version."}
        </StatusPanel>
      ) : null}
      {showInvalidated ? (
        <StatusPanel state="error" title="Certification invalidated">
          {detail?.invalidationReason ??
            message ??
            "A later change invalidated the relevant certification badge."}
        </StatusPanel>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <nav aria-label="Certification queue" className="rounded-fu-lg border border-fu-line bg-fu-surface p-3">
          <h2 className="px-2 text-sm font-medium text-fu-ink">Pages and tracks</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {items.map((item) => (
              <li key={item.versionId}>
                <button
                  type="button"
                  onClick={() => onSelect?.(item.versionId)}
                  aria-current={detail?.versionId === item.versionId ? "true" : undefined}
                  className="flex w-full flex-col items-start gap-1 rounded-fu-md border border-fu-line px-3 py-2 text-left"
                >
                  <span className="text-sm font-medium text-fu-ink">{item.title}</span>
                  <span className="text-xs text-fu-body">
                    {item.subjectKind === "track" ? item.trackLabel ?? "Track" : "Program page"} · version{" "}
                    {item.versionNumber}
                  </span>
                  <CertificationBadge badge={item.badge} />
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section className="min-w-0 rounded-fu-lg border border-fu-line bg-fu-surface p-4 sm:p-5">
          {detail ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-xl font-medium text-fu-ink">{detail.title}</h2>
                  <p className="mt-1 text-sm text-fu-body">
                    {detail.institutionName} · {detail.programTitle}
                    {detail.trackLabel ? ` · ${detail.trackLabel}` : ""}
                  </p>
                </div>
                <CertificationBadge badge={detail.badge} />
              </div>
              <p className="text-sm leading-6 text-fu-body">{detail.summary}</p>
              <p className="text-sm leading-6 text-fu-ink">{detail.requirementsText}</p>
              <p className="text-sm text-fu-body">
                Published version {detail.versionNumber}. Content hash {detail.contentHash}.
              </p>
              {detail.signatureLabel ? (
                <p className="flex items-center gap-2 text-sm text-fu-ink">
                  <Icon name="check" size={16} />
                  {detail.signatureLabel}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex h-11 w-full items-center justify-center rounded-fu-md border border-fu-line px-4 text-sm font-medium text-fu-ink sm:w-auto"
              >
                Open source review
              </button>
              {founderReviewOnly || !detail.canConfirm ? (
                <p className="text-sm leading-6 text-fu-body">
                  Founder source review is not institutional certification. An authorized program approver signs the
                  immutable version.
                </p>
              ) : (
                <ConfirmationForm
                  key={detail.versionId}
                  versionLabel={`${detail.title} · v${detail.versionNumber}`}
                  contentHash={detail.contentHash}
                  initialAnswers={detail.answers}
                  initialNotes={detail.confirmationNotes}
                  incomplete={showIncomplete}
                  onSubmit={onConfirm}
                />
              )}
              {detail.canSign ? (
                <button
                  type="button"
                  onClick={() => onSign?.()}
                  disabled={!detail.confirmationComplete}
                  className="inline-flex h-11 w-full items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink disabled:opacity-60 sm:w-auto"
                >
                  Sign immutable version
                </button>
              ) : (
                <p className="text-sm text-fu-body">
                  An authorized approver, a program director or program admin, signs the immutable version.
                </p>
              )}
              {detail.canConfirm ? (
                <form
                  className="flex flex-col gap-3 border-t border-fu-line pt-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void onPublish?.({ title, summary, requirementsText });
                  }}
                >
                  <h3 className="text-sm font-medium text-fu-ink">Publish a later change</h3>
                  <p className="text-sm text-fu-body">
                    Publishing a later version invalidates the certification badge for this page or track.
                  </p>
                  <label className="flex flex-col gap-1 text-sm font-medium text-fu-ink" htmlFor="change-title">
                    Title
                    <input
                      id="change-title"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-fu-ink" htmlFor="change-summary">
                    Summary
                    <input
                      id="change-summary"
                      value={summary}
                      onChange={(event) => setSummary(event.target.value)}
                      className="h-10 rounded-fu-md border border-fu-line-strong px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-fu-ink" htmlFor="change-requirements">
                    Requirements
                    <textarea
                      id="change-requirements"
                      value={requirementsText}
                      onChange={(event) => setRequirementsText(event.target.value)}
                      className="min-h-20 rounded-fu-md border border-fu-line-strong px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex h-11 w-full items-center justify-center rounded-fu-md border border-fu-line px-4 text-sm font-medium text-fu-ink sm:w-auto"
                  >
                    Publish changed version
                  </button>
                </form>
              ) : null}
            </div>
          ) : (
            <StatusPanel state="empty" title="Select a page or track">
              Choose a published version from the queue to confirm its data.
            </StatusPanel>
          )}
        </section>
      </div>

      <SourceReviewDrawer
        open={drawerOpen}
        title={detail?.title ?? "Source review"}
        citations={detail?.citations ?? []}
        onClose={() => setDrawerOpen(false)}
        onReview={onReview ? () => void onReview() : undefined}
      />
    </div>
  );
}
