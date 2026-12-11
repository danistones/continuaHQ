"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ProgramChat } from "@/modules/program-chat/ProgramChat";
import type { ProgramChatState } from "@/modules/program-chat/contract";

export function ChatScreen({ audience }: { audience?: "student" | "counselor" | "staff" }) {
  const [threadId, setThreadId] = useState<Id<"chatThreads"> | undefined>(undefined);
  const [sharedSelection, setSharedSelection] = useState<{
    threadId: Id<"chatThreads">;
    studentUserId: Id<"users">;
  } | null>(null);
  const [foreignDenied, setForeignDenied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [searchText, setSearchText] = useState("");
  const ensure = useMutation(api.programs.ensureKnowledge);
  const startThread = useMutation(api.chat.startThread);
  const ask = useMutation(api.chat.ask);
  const saveCitation = useMutation(api.chat.saveCitation);
  const draftAsk = useMutation(api.chat.draftAskProgram);
  const confirmAsk = useMutation(api.chat.confirmAskProgram);
  const cancelAsk = useMutation(api.chat.cancelAskProgram);
  const shareThread = useMutation(api.chat.shareThread);
  const workspace = useQuery(api.chat.workspace, threadId ? { threadId } : {});
  const search = useQuery(api.chat.search, { text: searchText });
  const sharedThreads = useQuery(
    api.chat.listSharedThreads,
    audience === "counselor" ? {} : "skip",
  );
  const sharedThread = useQuery(
    api.chat.readStudentThread,
    sharedSelection
      ? { threadId: sharedSelection.threadId, studentUserId: sharedSelection.studentUserId }
      : "skip",
  );

  useEffect(() => {
    void ensure({});
  }, [ensure]);

  const state: ProgramChatState = useMemo(() => {
    if (foreignDenied) return "permission-denied";
    if (sharedSelection && sharedThread === undefined) return "loading";
    if (sharedSelection && sharedThread && sharedThread.status !== "ready") return "permission-denied";
    if (workspace === undefined) return "loading";
    if (workspace.status === "unauthenticated" || workspace.status === "permission-denied") {
      return "permission-denied";
    }
    if (workspace.status === "incomplete") return "incomplete";
    if (errorMessage) return "error";
    if (sharedSelection && sharedThread?.status === "ready" && sharedThread.messages.length === 0) {
      return "empty";
    }
    if (workspace.status === "ready" && workspace.messages.length === 0) return "empty";
    return "success";
  }, [workspace, foreignDenied, errorMessage, sharedSelection, sharedThread]);

  if (workspace && workspace.status === "ready" && !threadId && workspace.activeThreadId) {
    // Keep the selected thread in local state after the first load.
  }

  const ready = workspace && workspace.status === "ready" ? workspace : null;

  return (
    <ProgramChat
      state={state}
      audience={audience ?? ready?.audience ?? "student"}
      message={
        state === "permission-denied"
          ? "Program chat can open only your own thread and published program data."
          : errorMessage
      }
      programs={ready?.programs.map((program) => ({ ...program, id: program.id })) ?? []}
      threads={ready?.threads.map((thread) => ({ ...thread, id: thread.id, programId: thread.programId })) ?? []}
      sharedThreads={
        sharedThreads && sharedThreads.status === "ready"
          ? sharedThreads.threads.map((thread) => ({ ...thread }))
          : []
      }
      activeThreadId={sharedSelection?.threadId ?? threadId ?? ready?.activeThreadId ?? null}
      threadShared={ready?.activeThreadShared ?? false}
      viewingShared={sharedSelection !== null && sharedThread?.status === "ready"}
      messages={
        sharedSelection && sharedThread?.status === "ready"
          ? sharedThread.messages.map((row) => ({ ...row, id: row.id }))
          : (ready?.messages.map((row) => ({
              ...row,
              id: row.id,
            })) ?? [])
      }
      savedCitations={ready?.savedCitations.map((row) => ({ ...row, id: row.id })) ?? []}
      drafts={ready?.drafts.map((row) => ({ ...row, id: row.id, threadId: row.threadId })) ?? []}
      referrals={ready?.referrals.map((row) => ({ ...row, id: row.id })) ?? []}
      pending={pending}
      searchText={searchText}
      searchResults={
        search && search.status === "ready"
          ? [
              ...search.threads.map((thread) => ({ id: thread.id, label: thread.title })),
              ...search.citations.map((citation) => ({
                id: citation.id,
                label: `${citation.heading} · ${citation.versionLabel}`,
              })),
              ...search.messages.map((item) => ({ id: item.id, label: item.body })),
            ]
          : []
      }
      onSelectProgram={async (programId) => {
        setErrorMessage(undefined);
        setForeignDenied(false);
        const result = await startThread({ programId: programId as Id<"programs"> });
        if (result.status === "permission-denied") {
          setForeignDenied(true);
          return;
        }
        if (result.status === "ready") setThreadId(result.threadId);
        if (result.status === "error") setErrorMessage(result.message);
      }}
      onSelectThread={(id) => {
        setForeignDenied(false);
        setSharedSelection(null);
        setThreadId(id as Id<"chatThreads">);
      }}
      onSelectSharedThread={(id, studentUserId) => {
        setForeignDenied(false);
        setSharedSelection({
          threadId: id as Id<"chatThreads">,
          studentUserId: studentUserId as Id<"users">,
        });
      }}
      onShareThread={async (shared) => {
        const active = threadId ?? ready?.activeThreadId;
        if (!active) return;
        const result = await shareThread({ threadId: active, shared });
        if (result.status === "permission-denied") setForeignDenied(true);
      }}
      onAsk={async (question) => {
        const active = threadId ?? ready?.activeThreadId;
        if (!active) return;
        setPending(true);
        setErrorMessage(undefined);
        try {
          const result = await ask({ threadId: active, question });
          if (result.status === "permission-denied") setForeignDenied(true);
          if (result.status === "error") setErrorMessage(result.message);
        } finally {
          setPending(false);
        }
      }}
      onSaveCitation={async (messageId, citationIndex) => {
        await saveCitation({ messageId: messageId as Id<"chatMessages">, citationIndex });
      }}
      onSearch={(text) => setSearchText(text)}
      onDraftAsk={async (question) => {
        const active = threadId ?? ready?.activeThreadId;
        if (!active) return;
        const result = await draftAsk({ threadId: active, question });
        if (result.status === "ready") return result.draftId;
      }}
      onConfirmAsk={async (draftId) => {
        await confirmAsk({ draftId: draftId as Id<"staffQuestionDrafts">, confirmed: true });
      }}
      onCancelAsk={async (draftId) => {
        await cancelAsk({ draftId: draftId as Id<"staffQuestionDrafts"> });
      }}
      onRetry={() => setErrorMessage(undefined)}
    />
  );
}
