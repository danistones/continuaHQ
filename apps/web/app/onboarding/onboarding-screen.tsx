"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { OnboardingModule } from "@/modules/student-onboarding/OnboardingModule";
import type { OnboardingSnapshot, OnboardingViewState } from "@/modules/student-onboarding/contract";

export function OnboardingScreen() {
  const snapshot = useQuery(api.onboarding.snapshot, {});
  const start = useMutation(api.onboarding.start);
  const acknowledgePrivacy = useMutation(api.onboarding.acknowledgePrivacy);
  const setStep = useMutation(api.onboarding.setStep);
  const skipStep = useMutation(api.onboarding.skipStep);
  const completeStep = useMutation(api.onboarding.completeStep);
  const saveTargets = useMutation(api.onboarding.saveTargets);
  const addCourse = useMutation(api.onboarding.addCourse);
  const correctCourse = useMutation(api.onboarding.correctCourse);
  const addExam = useMutation(api.onboarding.addExam);
  const generateUploadUrl = useMutation(api.onboarding.generateUploadUrl);
  const saveDocument = useMutation(api.onboarding.saveDocument);
  const finishPendingParse = useMutation(api.onboarding.finishPendingParse);
  const confirmParsedRows = useMutation(api.onboarding.confirmParsedRows);
  const resolveDiscrepancy = useMutation(api.onboarding.resolveDiscrepancy);
  const grantConsent = useMutation(api.onboarding.grantConsent);
  const revokeConsent = useMutation(api.onboarding.revokeConsent);

  const [forced, setForced] = useState<OnboardingViewState | null>(null);
  const [message, setMessage] = useState<string>();

  if (snapshot === undefined) {
    return <OnboardingModule state="loading" />;
  }
  if (snapshot.status === "unauthenticated") {
    return <OnboardingModule state="permission-denied" />;
  }
  if (snapshot.status === "permission-denied") {
    return <OnboardingModule state="permission-denied" />;
  }
  if (snapshot.status !== "ready") {
    return <OnboardingModule state="error" message="Finish account setup before onboarding." />;
  }

  const data = snapshot as OnboardingSnapshot;
  const derived: OnboardingViewState = forced
    ? forced
    : data.progress.finishedAt
      ? "success"
      : !data.progress.started
        ? "empty"
        : data.documents.some((doc) => doc.parseStatus === "pending")
          ? "parse-pending"
          : data.documents.some((doc) => doc.parseStatus === "failed")
            ? "parse-failed"
            : data.staged.length > 0
              ? "confirm"
              : data.progress.steps.some((step) => step.status === "skipped")
                ? "skipped"
                : "ready";

  async function note(result: { status: string; message?: string } | undefined) {
    if (!result) return;
    if (result.status === "permission-denied") {
      setForced("permission-denied");
      return;
    }
    if (result.status === "incomplete" && result.message?.toLowerCase().includes("consent")) {
      setForced("incomplete-consent");
      setMessage(result.message);
      return;
    }
    if (result.status === "incomplete") {
      setMessage(result.message ?? "This step is incomplete.");
      return;
    }
    if (result.status === "error") {
      setMessage(result.message ?? "The change could not be saved.");
      return;
    }
    if (result.status === "needs-confirmation") {
      setForced("confirm");
      return;
    }
    if (result.status === "failed") {
      setForced("parse-failed");
      setMessage(result.message);
      return;
    }
    if (result.status === "pending") {
      setForced("parse-pending");
      return;
    }
    if (result.status === "skipped") {
      setForced("skipped");
      return;
    }
    setForced(null);
    setMessage(undefined);
  }

  return (
    <OnboardingModule
      state={derived}
      snapshot={data}
      message={message}
      actions={{
        start: async () => {
          await note(await start({}));
        },
        acknowledgePrivacy: async (acknowledged) => {
          await note(await acknowledgePrivacy({ acknowledged }));
        },
        setStep: async (step) => {
          await note(await setStep({ step }));
        },
        skipStep: async (step) => {
          await note(await skipStep({ step }));
        },
        completeStep: async (step) => {
          await note(await completeStep({ step }));
        },
        saveTargets: async (selections) => {
          await note(
            await saveTargets({
              selections: selections.map((selection) => ({
                offeringId: selection.offeringId as Id<"programOfferings">,
                cycleKey: selection.cycleKey,
              })),
            }),
          );
        },
        addCourse: async (input) => {
          await note(await addCourse(input));
        },
        correctCourse: async (input) => {
          await note(
            await correctCourse({
              courseId: input.courseId as Id<"studentCourses">,
              grade: input.grade,
              title: input.title,
              reason: input.reason,
            }),
          );
        },
        addExam: async (input) => {
          await note(await addExam(input));
        },
        saveDocument: async (input) => {
          let storageId: Id<"_storage"> | undefined;
          if (input.file) {
            const upload = await generateUploadUrl({});
            if (upload.status === "ready") {
              const response = await fetch(upload.url, {
                method: "POST",
                headers: { "Content-Type": input.contentType },
                body: input.file,
              });
              if (response.ok) {
                const stored = (await response.json()) as { storageId: Id<"_storage"> };
                storageId = stored.storageId;
              }
            } else {
              await note(upload);
              return;
            }
          }
          const result = await saveDocument({
            kind: input.kind,
            officialKind: input.officialKind,
            institutionName: input.institutionName,
            fileName: input.fileName,
            contentType: input.contentType,
            byteSize: input.byteSize,
            storedText: input.storedText,
            storageId,
            replaceDocumentId: input.replaceDocumentId as Id<"studentDocuments"> | undefined,
            institutionSlug: input.institutionSlug,
          });
          await note(result);
          if (result.status === "saved" && result.parseStatus === "pending") setForced("parse-pending");
          if (result.status === "saved" && result.parseStatus === "failed") setForced("parse-failed");
          if (result.status === "saved" && result.parseStatus === "ready") setForced("confirm");
        },
        finishPendingParse: async (documentId) => {
          await note(await finishPendingParse({ documentId: documentId as Id<"studentDocuments"> }));
        },
        confirmParsedRows: async (documentId, confirmed) => {
          await note(
            await confirmParsedRows({
              documentId: documentId as Id<"studentDocuments">,
              confirmed,
            }),
          );
        },
        resolveDiscrepancy: async (discrepancyId, resolution) => {
          await note(
            await resolveDiscrepancy({
              discrepancyId: discrepancyId as Id<"transcriptDiscrepancies">,
              resolution,
            }),
          );
        },
        grantConsent: async (input) => {
          const result = await grantConsent(input);
          if (result.status === "incomplete") {
            setForced("incomplete-consent");
            setMessage("message" in result && result.message ? result.message : "Counselor consent is incomplete.");
            return;
          }
          await note(result);
        },
        revokeConsent: async (grantId) => {
          await note(await revokeConsent({ grantId: grantId as Id<"consentGrants"> }));
        },
      }}
    />
  );
}
