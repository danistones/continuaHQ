"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ProgramMessenger, type MessengerState } from "@/modules/communications/program-messenger/ProgramMessenger";

export function MessagesScreen() {
  const prepare = useMutation(api.messages.prepare);
  const startThread = useMutation(api.messages.startThread);
  const reply = useMutation(api.messages.reply);
  const draftAgentReply = useMutation(api.messages.draftAgentReply);
  const approveAgentReply = useMutation(api.messages.approveAgentReply);
  const rejectAgentReply = useMutation(api.messages.rejectAgentReply);
  const routeThread = useMutation(api.messages.routeThread);
  const handoffToAdmissions = useMutation(api.messages.handoffToAdmissions);

  const [prepared, setPrepared] = useState(false);
  const [denied, setDenied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [missingTrack, setMissingTrack] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();
  const [institutionId, setInstitutionId] = useState<Id<"institutions"> | undefined>();
  const [threadId, setThreadId] = useState<Id<"messageThreads"> | undefined>();
  const [prepareAttempt, setPrepareAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    prepare({})
      .then((result) => {
        if (cancelled) return;
        if (result.status !== "ready") {
          setDenied(true);
          setPrepared(false);
          return;
        }
        setDenied(false);
        setPrepared(true);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Messages could not be loaded.");
      });
    return () => {
      cancelled = true;
    };
  }, [prepare, prepareAttempt]);

  const workspace = useQuery(
    api.messages.workspace,
    prepared ? { institutionId, threadId } : "skip",
  );

  function applyWrite(result: { status: string; message?: string; threadId?: Id<"messageThreads"> }) {
    if (result.status === "missing-track") {
      setMissingTrack(true);
      setActionError(null);
      return;
    }
    if (result.status === "permission-denied" || result.status === "unauthenticated" || result.status === "incomplete") {
      setDenied(true);
      return;
    }
    if (result.status === "error") {
      setActionError(result.message ?? "The message could not be saved.");
      return;
    }
    if (result.status === "ok" && result.threadId) {
      setThreadId(result.threadId);
      setMissingTrack(false);
      setActionError(null);
    }
  }

  if (denied || workspace?.status === "permission-denied" || workspace?.status === "unauthenticated") {
    return <ProgramMessenger state="permission-denied" />;
  }
  if (workspace?.status === "incomplete") {
    return <ProgramMessenger state="permission-denied" />;
  }
  if (loadError || actionError) {
    return (
      <ProgramMessenger
        state="error"
        errorMessage={loadError ?? actionError ?? undefined}
        onRetry={() => {
          setLoadError(null);
          setActionError(null);
          setPrepareAttempt((value) => value + 1);
        }}
      />
    );
  }
  if (!prepared || workspace === undefined || workspace.status !== "ready") {
    return <ProgramMessenger state="loading" />;
  }

  const state: MessengerState = missingTrack || workspace.missingTrack
    ? "missing-track"
    : workspace.threads.length === 0
      ? "empty"
      : "success";

  return (
    <ProgramMessenger
      state={state}
      audience={workspace.audience}
      colleges={workspace.colleges.map((college) => ({
        id: college.id,
        name: college.name,
        tracks: college.tracks,
      }))}
      selectedCollegeId={institutionId ?? workspace.selectedInstitutionId ?? undefined}
      threads={workspace.threads}
      selectedThreadId={threadId ?? workspace.selectedThreadId}
      messages={workspace.messages}
      emailAliasesEnabled={workspace.emailAliasesEnabled}
      notice={notice}
      onSelectCollege={(id) => {
        setInstitutionId(id as Id<"institutions">);
        setThreadId(undefined);
      }}
      onSelectThread={(id) => setThreadId(id as Id<"messageThreads">)}
      onStartThread={async (input) => {
        const result = await startThread({
          institutionId: input.institutionId as Id<"institutions">,
          trackKey: input.trackKey,
          subject: input.subject,
          body: input.body,
          explicitSubmit: true,
        });
        applyWrite(result);
        if (result.status === "ok") setNotice("Question sent to the program inbox.");
      }}
      onReply={async (input) => {
        const result = await reply({
          threadId: input.threadId as Id<"messageThreads">,
          trackKey: input.trackKey,
          body: input.body,
          explicitSubmit: true,
        });
        applyWrite(result);
      }}
      onDraftAgentReply={async (input) => {
        const result = await draftAgentReply({
          threadId: input.threadId as Id<"messageThreads">,
          trackKey: input.trackKey,
          body: input.body,
        });
        applyWrite(result);
      }}
      onApproveAgentReply={async (messageId) => {
        const result = await approveAgentReply({ messageId: messageId as Id<"programMessages"> });
        applyWrite(result);
      }}
      onRejectAgentReply={async (messageId) => {
        const result = await rejectAgentReply({ messageId: messageId as Id<"programMessages"> });
        applyWrite(result);
      }}
      onRouteThread={async (input) => {
        const result = await routeThread({
          threadId: input.threadId as Id<"messageThreads">,
          queue: input.queue,
          referralTag: input.referralTag,
        });
        applyWrite(result);
      }}
      onHandoff={async (input) => {
        const result = await handoffToAdmissions({
          threadId: input.threadId as Id<"messageThreads">,
          note: input.note,
          explicitShare: input.explicitShare,
        });
        applyWrite(result);
      }}
    />
  );
}
