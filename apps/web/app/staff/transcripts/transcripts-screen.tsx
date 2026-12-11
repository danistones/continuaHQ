"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import { TranscriptExceptionQueue } from "@/modules/admissions/transcript-intake/TranscriptExceptionQueue";
import { SIMULATED_INBOUND } from "../../../../../fixtures/transcripts";
import type { IntakeItem } from "@/modules/admissions/transcript-intake/contract";

export function TranscriptsScreen() {
  const queue = useQuery(api.transcripts.exceptionQueue);
  const receive = useMutation(api.transcripts.receiveSimulated);
  const confirm = useMutation(api.transcripts.confirmMatch);
  const seed = useMutation(api.transcripts.seedSyntheticDirectory);
  const [actionError, setActionError] = useState<string | null>(null);

  if (queue === undefined) return <TranscriptExceptionQueue state="loading" />;
  if (queue.status === "unauthenticated") return <TranscriptExceptionQueue state="permission-denied" />;
  if (queue.status === "incomplete") return <TranscriptExceptionQueue state="incomplete" />;
  if (queue.status === "permission-denied") return <TranscriptExceptionQueue state="permission-denied" />;

  const items = queue.items as IntakeItem[];
  const state =
    actionError
      ? "error"
      : items.length === 0
        ? "empty"
        : items.some((item) => item.status === "incomplete-identity")
          ? "ready"
          : "ready";

  return (
    <TranscriptExceptionQueue
      state={state}
      items={items}
      notifications={queue.notifications}
      message={actionError ?? undefined}
      onSeed={async () => {
        setActionError(null);
        const result = await seed({});
        if (result.status !== "ready") setActionError("Synthetic students could not be loaded.");
      }}
      onReceive={async (scenario) => {
        setActionError(null);
        const payload = SIMULATED_INBOUND[scenario as keyof typeof SIMULATED_INBOUND];
        if (!payload) {
          setActionError("That simulated message is not available.");
          return;
        }
        const result = await receive({
          ...payload,
          messageKey: `${payload.messageKey}-${Date.now()}`,
        });
        if (result.status === "permission-denied" || result.status === "unauthenticated") {
          setActionError("This account cannot receive transcript messages.");
        } else if (result.status === "external-effects-blocked") {
          setActionError("External effects are blocked. Simulated intake stays local.");
        } else if (result.status === "error") {
          setActionError(result.reason);
        }
      }}
      onConfirm={async (messageId, studentEmail) => {
        setActionError(null);
        const result = await confirm({
          messageId: messageId as never,
          studentEmail,
        });
        if (result.status === "error") setActionError(result.message);
        if (result.status === "permission-denied") setActionError("This account cannot confirm a match.");
      }}
    />
  );
}
