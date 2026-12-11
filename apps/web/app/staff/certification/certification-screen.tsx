"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { CertificationWorkspace } from "@/components/certification/certification-workspace";
import type { ConfirmationAnswers, ItemDetail, QueueItem, WorkspaceState } from "@/components/certification/model";

export function CertificationScreen() {
  const prepare = useMutation(api.certification.prepareSyntheticCatalog);
  const queue = useQuery(api.certification.queue);
  const [selected, setSelected] = useState<string | null>(null);
  const [prepared, setPrepared] = useState(false);
  const [prepareError, setPrepareError] = useState<string>();
  const [actionState, setActionState] = useState<WorkspaceState | null>(null);
  const [message, setMessage] = useState<string>();
  const [successMessage, setSuccessMessage] = useState<string>();
  const versionId = (selected ?? (queue && queue.status === "ready" ? queue.items[0]?.versionId : null)) as
    | Id<"policyVersions">
    | null;
  const detail = useQuery(api.certification.item, versionId ? { versionId } : "skip");
  const confirm = useMutation(api.certification.submitConfirmation);
  const sign = useMutation(api.certification.signCertification);
  const review = useMutation(api.certification.recordSourceReview);
  const publish = useMutation(api.certification.publishChange);

  useEffect(() => {
    if (prepared || !queue || queue.status !== "ready") return;
    setPrepared(true);
    void prepare({})
      .then((result) => {
        if (result.status !== "ready") setPrepareError("The synthetic catalog could not be prepared.");
      })
      .catch(() => setPrepareError("The synthetic catalog could not be prepared."));
  }, [prepared, prepare, queue]);

  const items: QueueItem[] = useMemo(() => {
    if (!queue || queue.status !== "ready") return [];
    return queue.items.map((item) => ({
      versionId: item.versionId,
      programTitle: item.programTitle,
      institutionName: item.institutionName,
      subjectKind: item.subjectKind,
      trackLabel: item.trackLabel,
      title: item.title,
      versionNumber: item.versionNumber,
      contentHash: item.contentHash,
      confirmationComplete: item.confirmationComplete,
      badge: item.badge,
      canSign: item.canSign,
      synthetic: item.synthetic,
    }));
  }, [queue]);

  if (queue === undefined || (versionId && detail === undefined)) {
    return <CertificationWorkspace state="loading" />;
  }
  if (queue.status === "permission-denied" || queue.status === "unauthenticated") {
    return <CertificationWorkspace state="permission-denied" />;
  }
  if (queue.status === "incomplete") {
    return <CertificationWorkspace state="permission-denied" />;
  }
  if (queue.status !== "ready") {
    return <CertificationWorkspace state="error" message={prepareError} />;
  }
  if (prepareError) {
    return <CertificationWorkspace state="error" message={prepareError} onRetry={() => setPrepared(false)} />;
  }
  if (queue.items.length === 0) {
    return <CertificationWorkspace state="empty" />;
  }
  if (detail && detail.status === "permission-denied") {
    return <CertificationWorkspace state="permission-denied" />;
  }
  if (detail && detail.status === "error") {
    return <CertificationWorkspace state="error" message={detail.message} />;
  }
  if (detail && (detail.status === "unauthenticated" || detail.status === "incomplete")) {
    return <CertificationWorkspace state="permission-denied" />;
  }

  const readyDetail: ItemDetail | null =
    detail && detail.status === "ready"
      ? {
          versionId: detail.versionId,
          programTitle: detail.programTitle,
          institutionName: detail.institutionName,
          subjectKind: detail.subjectKind,
          trackLabel: detail.trackLabel,
          title: detail.title,
          summary: detail.summary,
          requirementsText: detail.requirementsText,
          versionNumber: detail.versionNumber,
          contentHash: detail.contentHash,
          confirmationComplete: detail.confirmationComplete,
          confirmationNotes: detail.confirmationNotes,
          answers: detail.answers,
          badge: detail.badge,
          citations: detail.citations,
          signatureLabel: detail.signatureLabel,
          invalidationReason: detail.invalidationReason,
          canConfirm: detail.canConfirm,
          canSign: detail.canSign,
          founderReviewOnly: detail.founderReviewOnly,
          roleKey: detail.roleKey,
        }
      : null;

  const derived: WorkspaceState =
    actionState ??
    (readyDetail?.badge.kind === "invalidated"
      ? "invalidated"
      : readyDetail?.badge.kind === "certified"
        ? "success"
        : "ready");

  return (
    <CertificationWorkspace
      state={derived}
      items={items}
      detail={readyDetail}
      message={message}
      successMessage={successMessage}
      founderReviewOnly={queue.founderReviewOnly}
      onSelect={(id) => {
        setSelected(id);
        setActionState(null);
        setMessage(undefined);
      }}
      onConfirm={async (answers: ConfirmationAnswers, notes: string) => {
        if (!readyDetail) return;
        try {
          const result = await confirm({
            versionId: readyDetail.versionId as Id<"policyVersions">,
            answers,
            notes,
          });
          if (result.status === "incomplete") {
            setActionState("incomplete");
            setMessage("message" in result ? result.message : "Finish the account first.");
            return;
          }
          if (result.status === "permission-denied") {
            setActionState("permission-denied");
            return;
          }
          if (result.status === "error") {
            setActionState("error");
            setMessage(result.message);
            return;
          }
          if (result.status === "confirmed") {
            setActionState("ready");
            setMessage(undefined);
          }
        } catch {
          setActionState("error");
          setMessage("The confirmation could not be saved.");
        }
      }}
      onSign={async () => {
        if (!readyDetail) return;
        try {
          const result = await sign({ versionId: readyDetail.versionId as Id<"policyVersions"> });
          if (result.status === "incomplete") {
            setActionState("incomplete");
            setMessage("message" in result ? result.message : "Finish the account first.");
            return;
          }
          if (result.status === "permission-denied" || result.status === "unauthenticated") {
            setActionState("permission-denied");
            return;
          }
          if (result.status === "error") {
            setActionState("error");
            setMessage(result.message);
            return;
          }
          if (result.status === "certified") {
            setActionState("success");
            setSuccessMessage(`${result.signatureLabel} signed content ${result.contentHash}.`);
          }
        } catch {
          setActionState("error");
          setMessage("The certification could not be signed.");
        }
      }}
      onReview={async () => {
        if (!readyDetail) return;
        try {
          const result = await review({ versionId: readyDetail.versionId as Id<"policyVersions"> });
          if (result.status === "permission-denied") {
            setActionState("permission-denied");
            return;
          }
          if (result.status === "error") {
            setActionState("error");
            setMessage(result.message);
          }
        } catch {
          setActionState("error");
          setMessage("The source review could not be saved.");
        }
      }}
      onPublish={async (input) => {
        if (!readyDetail) return;
        try {
          const result = await publish({
            versionId: readyDetail.versionId as Id<"policyVersions">,
            title: input.title,
            summary: input.summary,
            requirementsText: input.requirementsText,
          });
          if (result.status === "permission-denied") {
            setActionState("permission-denied");
            return;
          }
          if (result.status === "error") {
            setActionState("error");
            setMessage(result.message);
            return;
          }
          if (result.status === "published") {
            setSelected(result.versionId);
            setActionState("invalidated");
            setMessage("A later change invalidated the relevant certification badge.");
          }
        } catch {
          setActionState("error");
          setMessage("The changed version could not be published.");
        }
      }}
    />
  );
}
