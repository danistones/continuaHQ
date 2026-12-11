"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { FieldInput } from "@ingot/axon/FieldInput";
import { Icon } from "@ingot/icons";
import { StatusPanel } from "@/components/auth/status-panel";
import { AuthButton, AuthField } from "@/components/auth/fields";
import { authorLabel, queueLabel, trackLabel } from "./model";

export type MessengerState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "missing-track"
  | "permission-denied";

export type MessengerAudience = "student" | "staff" | "counselor";

export type MessengerTrack = { key: string; label: string };

export type MessengerCollege = {
  id: string;
  name: string;
  tracks: MessengerTrack[];
};

export type MessengerThread = {
  id: string;
  collegeName: string;
  studentName: string;
  subject: string;
  trackKey: string;
  trackMissing?: boolean;
  queue: "program" | "counselor" | "admissions";
  status: "open" | "referred" | "waiting";
  referralTag: string | null;
  referralNote: string | null;
  explicitShare: boolean;
  updatedAt: number;
};

export type MessengerMessage = {
  id: string;
  threadId: string;
  trackKey: string;
  trackMissing?: boolean;
  authorKind: "student" | "staff" | "counselor" | "agent";
  authorName: string;
  body: string;
  status: "sent" | "pending_approval" | "rejected";
  createdAt: number;
};

export type ProgramMessengerProps = {
  state: MessengerState;
  audience?: MessengerAudience;
  colleges?: MessengerCollege[];
  selectedCollegeId?: string;
  threads?: MessengerThread[];
  selectedThreadId?: string | null;
  messages?: MessengerMessage[];
  emailAliasesEnabled?: boolean;
  errorMessage?: string;
  notice?: string;
  onSelectCollege?: (id: string) => void;
  onSelectThread?: (id: string) => void;
  onStartThread?: (input: {
    institutionId: string;
    trackKey: string;
    subject: string;
    body: string;
    explicitSubmit: true;
  }) => Promise<void> | void;
  onReply?: (input: {
    threadId: string;
    trackKey: string;
    body: string;
    explicitSubmit: true;
  }) => Promise<void> | void;
  onDraftAgentReply?: (input: { threadId: string; trackKey: string; body: string }) => Promise<void> | void;
  onApproveAgentReply?: (messageId: string) => Promise<void> | void;
  onRejectAgentReply?: (messageId: string) => Promise<void> | void;
  onRouteThread?: (input: {
    threadId: string;
    queue: "program" | "counselor" | "admissions";
    referralTag: string;
  }) => Promise<void> | void;
  onHandoff?: (input: { threadId: string; note: string; explicitShare: true }) => Promise<void> | void;
  onRetry?: () => void;
};

function TrackBadge({ trackKey, missing, label }: { trackKey: string; missing?: boolean; label?: string }) {
  const track = trackLabel(missing ? "" : label || trackKey);
  return (
    <span
      className={
        track.missing
          ? "inline-flex items-center rounded-fu-sm bg-fu-warning-soft px-2 py-0.5 text-xs font-medium text-fu-warning-text"
          : "inline-flex items-center rounded-fu-sm bg-fu-accent-soft px-2 py-0.5 text-xs font-medium text-fu-accent-text"
      }
    >
      {track.label}
    </span>
  );
}

export function ProgramMessenger({
  state,
  audience = "student",
  colleges = [],
  selectedCollegeId,
  threads = [],
  selectedThreadId,
  messages = [],
  emailAliasesEnabled = false,
  errorMessage,
  notice,
  onSelectCollege,
  onSelectThread,
  onStartThread,
  onReply,
  onDraftAgentReply,
  onApproveAgentReply,
  onRejectAgentReply,
  onRouteThread,
  onHandoff,
  onRetry,
}: ProgramMessengerProps) {
  const headingId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [collegeId, setCollegeId] = useState(selectedCollegeId ?? colleges[0]?.id ?? "");
  const [threadId, setThreadId] = useState(selectedThreadId ?? threads[0]?.id ?? null);
  const [mobileThread, setMobileThread] = useState(false);
  const [trackKey, setTrackKey] = useState("");
  const alertRef = useRef<HTMLDivElement>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [handoffNote, setHandoffNote] = useState("");
  const [shareConfirmed, setShareConfirmed] = useState(false);
  const [localNotice, setLocalNotice] = useState(notice ?? "");
  const [trackError, setTrackError] = useState(state === "missing-track");
  const [queueFilter, setQueueFilter] = useState<"all" | "program" | "counselor" | "admissions" | "approval">("all");
  const [trackFilter, setTrackFilter] = useState("all");

  useEffect(() => {
    setCollegeId(selectedCollegeId ?? colleges[0]?.id ?? "");
  }, [selectedCollegeId, colleges]);

  useEffect(() => {
    setThreadId(selectedThreadId ?? threads[0]?.id ?? null);
  }, [selectedThreadId, threads]);

  useEffect(() => {
    if (!trackError && !localNotice) return;
    alertRef.current?.scrollIntoView({ block: "nearest" });
    alertRef.current?.focus();
  }, [trackError, localNotice]);

  const college = colleges.find((item) => item.id === collegeId) ?? colleges[0];
  const visibleThreads = useMemo(() => {
    let rows = threads;
    if (queueFilter !== "all" && queueFilter !== "approval") {
      rows = rows.filter((thread) => thread.queue === queueFilter);
    }
    if (trackFilter !== "all") rows = rows.filter((thread) => thread.trackKey === trackFilter);
    if (queueFilter === "approval") {
      rows = rows.filter((thread) =>
        messages.some((message) => message.threadId === thread.id && message.status === "pending_approval"),
      );
    }
    return rows;
  }, [queueFilter, threads, trackFilter, messages]);
  const selected = visibleThreads.find((thread) => thread.id === threadId) ?? visibleThreads[0] ?? null;
  const shownMessages = messages.filter((message) => !selected || message.threadId === selected.id);

  function displayTrack(key: string, missing?: boolean) {
    if (missing || !key.trim()) return "";
    return college?.tracks.find((track) => track.key === key)?.label ?? key;
  }

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading the program inbox">
        Reading messages for this college.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="This inbox is closed to this account">
        Sign in with an account that can read these program messages.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel
        state="error"
        title="Messages could not be loaded"
        action={
          onRetry ? (
            <AuthButton type="button" onClick={onRetry}>
              Try again
            </AuthButton>
          ) : undefined
        }
      >
        {errorMessage ?? "Try again. Messages stay in the program inbox."}
      </StatusPanel>
    );
  }

  function chooseThread(id: string) {
    setThreadId(id);
    setMobileThread(true);
    onSelectThread?.(id);
  }

  function onListKey(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-thread]") ?? []);
    const index = buttons.findIndex((button) => button === document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      buttons[Math.min(buttons.length - 1, index + 1)]?.focus();
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      buttons[Math.max(0, index - 1)]?.focus();
    }
    if (event.key === "Home") {
      event.preventDefault();
      buttons[0]?.focus();
    }
    if (event.key === "End") {
      event.preventDefault();
      buttons[buttons.length - 1]?.focus();
    }
  }

  async function submitQuestion(event: FormEvent) {
    event.preventDefault();
    if (!trackKey.trim()) {
      setTrackError(true);
      setLocalNotice("");
      return;
    }
    if (!subject.trim() || !body.trim()) {
      setLocalNotice("Enter a subject and a question before sending.");
      return;
    }
    setTrackError(false);
    await onStartThread?.({
      institutionId: collegeId,
      trackKey,
      subject,
      body,
      explicitSubmit: true,
    });
    setLocalNotice("Question sent to the program inbox.");
    setSubject("");
    setBody("");
  }

  async function submitReply(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const label = selected.trackKey;
    if (!label.trim()) {
      setTrackError(true);
      return;
    }
    if (!replyBody.trim()) {
      setLocalNotice("Enter a reply before sending.");
      return;
    }
    await onReply?.({
      threadId: selected.id,
      trackKey: label,
      body: replyBody,
      explicitSubmit: true,
    });
    setReplyBody("");
    setLocalNotice("Reply sent.");
  }

  const empty = state === "empty" || (state === "success" && threads.length === 0);

  return (
    <section aria-labelledby={headingId} className="messenger-shell flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 id={headingId} className="text-xl font-medium tracking-tight text-fu-ink">
            {audience === "student" ? "Program messages" : "College inbox"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-fu-body">
            One inbox for this college. Each message is labeled by track.
          </p>
        </div>
        <p className="inline-flex items-center gap-2 text-sm text-fu-muted">
          <Icon name="mail" size={16} />
          {emailAliasesEnabled ? "Email aliases are on" : "Email aliases stay off"}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <FieldInput label="College inbox" value={college?.name ?? "College inbox"} />
        <FieldInput
          label="Track label"
          value={displayTrack(selected?.trackKey || trackKey, selected?.trackMissing) || "Track label missing"}
        />
      </div>

      {audience === "student" && colleges.length > 1 ? (
        <label className="flex max-w-sm flex-col gap-1.5 text-sm font-medium text-fu-ink">
          College
          <select
            className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
            value={collegeId}
            onChange={(event) => {
              setCollegeId(event.target.value);
              onSelectCollege?.(event.target.value);
            }}
          >
            {colleges.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {audience !== "student" ? (
        <label className="flex max-w-sm flex-col gap-1.5 text-sm font-medium text-fu-ink">
          Track
          <select
            className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
            value={trackFilter}
            onChange={(event) => setTrackFilter(event.target.value)}
          >
            <option value="all">All tracks</option>
            {(college?.tracks ?? []).map((track) => (
              <option key={track.key} value={track.key}>
                {track.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {audience !== "student" ? (
        <div role="tablist" aria-label="Question queue" className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["program", "Program"],
              ["counselor", "Counseling"],
              ["admissions", "Admissions"],
              ["approval", "Needs approval"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={queueFilter === id}
              className={
                queueFilter === id
                  ? "rounded-fu-sm bg-fu-accent px-3 py-1.5 text-sm font-medium text-fu-accent-ink"
                  : "rounded-fu-sm border border-fu-line bg-fu-surface px-3 py-1.5 text-sm text-fu-ink"
              }
              onClick={() => setQueueFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div ref={alertRef} tabIndex={-1}>
        {state === "missing-track" || trackError ? (
          <StatusPanel state="incomplete" title="Track label missing">
            Choose a track, such as ADN or LVN-ADN, before sending this message.
          </StatusPanel>
        ) : null}

        {localNotice ? (
          <p
            role={localNotice.startsWith("Enter ") || localNotice.startsWith("Confirm ") ? "alert" : "status"}
            className={
              localNotice.startsWith("Enter ") || localNotice.startsWith("Confirm ")
                ? "messenger-enter rounded-fu-md border border-fu-line bg-fu-warning-soft px-3 py-2 text-sm text-fu-warning-text"
                : "messenger-enter text-sm text-fu-positive-text"
            }
          >
            {localNotice}
          </p>
        ) : null}
      </div>

      {empty ? (
        <StatusPanel state="empty" title="No messages in this inbox">
          {audience === "student"
            ? "Ask this program a question. It is sent only when you submit it."
            : "New student questions will appear in this college inbox."}
        </StatusPanel>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div
          ref={listRef}
          role="listbox"
          aria-label="Message threads"
          tabIndex={0}
          onKeyDown={onListKey}
          className={`flex flex-col gap-2 ${mobileThread ? "hidden lg:flex" : "flex"}`}
        >
          {visibleThreads
            .map((thread) => {
              const selectedRow = selected?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  role="option"
                  data-thread={thread.id}
                  aria-selected={selectedRow}
                  onClick={() => chooseThread(thread.id)}
                  className={`messenger-enter rounded-fu-lg border px-3 py-3 text-left ${
                    selectedRow ? "border-fu-accent bg-fu-accent-soft" : "border-fu-line bg-fu-surface"
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0 break-words text-sm font-medium text-fu-ink">{thread.subject}</span>
                    <TrackBadge
                      trackKey={thread.trackKey}
                      missing={thread.trackMissing}
                      label={displayTrack(thread.trackKey, thread.trackMissing)}
                    />
                  </span>
                  <span className="mt-1 block text-xs text-fu-muted">
                    {thread.collegeName}, {queueLabel(thread.queue)}
                    {thread.referralTag ? `, ${thread.referralTag}` : ""}
                  </span>
                  {audience !== "student" ? (
                    <span className="mt-1 block text-xs text-fu-body">{thread.studentName}</span>
                  ) : null}
                </button>
              );
            })}
        </div>

        <div className={`min-w-0 rounded-fu-lg border border-fu-line bg-fu-surface p-4 ${mobileThread ? "block" : "hidden lg:block"}`}>
          <button
            type="button"
            className="mb-3 text-sm font-medium text-fu-accent lg:hidden"
            onClick={() => setMobileThread(false)}
          >
            Back to threads
          </button>
          {selected ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="min-w-0 break-words text-base font-medium text-fu-ink">{selected.subject}</h3>
                <TrackBadge
                  trackKey={selected.trackKey}
                  missing={selected.trackMissing}
                  label={displayTrack(selected.trackKey, selected.trackMissing)}
                />
              </div>
              <p className="text-sm text-fu-muted">
                {selected.collegeName}, {queueLabel(selected.queue)}
                {selected.explicitShare ? ", shared with admissions" : ""}
              </p>
              {audience !== "student" && selected.referralNote ? (
                <p className="text-sm text-fu-body">Handoff note: {selected.referralNote}</p>
              ) : null}
              <ol className="flex flex-col gap-3">
                {(shownMessages.length > 0 ? shownMessages : messages).map((message) => (
                  <li
                    key={message.id}
                    className="messenger-enter rounded-fu-md border border-fu-line bg-fu-sunken px-3 py-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-fu-ink">{message.authorName}</span>
                      <span className="text-xs text-fu-muted">{authorLabel(message.authorKind)}</span>
                      <TrackBadge
                        trackKey={message.trackKey}
                        missing={message.trackMissing}
                        label={displayTrack(message.trackKey, message.trackMissing)}
                      />
                      {message.status === "pending_approval" ? (
                        <span className="text-xs font-medium text-fu-warning-text">Waiting for approval</span>
                      ) : null}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-fu-body">{message.body}</p>
                    {audience !== "student" && message.status === "pending_approval" ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <AuthButton type="button" onClick={() => void onApproveAgentReply?.(message.id)}>
                          Approve reply
                        </AuthButton>
                        <AuthButton type="button" onClick={() => void onRejectAgentReply?.(message.id)}>
                          Reject reply
                        </AuthButton>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>

              <form className="flex flex-col gap-3" method="post" onSubmit={submitReply}>
                <label htmlFor="messenger-reply" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
                  Reply
                  <textarea
                    id="messenger-reply"
                    className="min-h-24 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm font-normal text-fu-ink"
                    value={replyBody}
                    onChange={(event) => setReplyBody(event.target.value)}
                  />
                </label>
                <AuthButton>Send reply</AuthButton>
              </form>

              {audience !== "student" ? (
                <form
                  className="flex flex-col gap-3"
                  method="post"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!selected.trackKey.trim()) {
                      setTrackError(true);
                      return;
                    }
                    if (!draftBody.trim()) {
                      setLocalNotice("Enter a draft reply before saving it for approval.");
                      return;
                    }
                    await onDraftAgentReply?.({
                      threadId: selected.id,
                      trackKey: selected.trackKey,
                      body: draftBody,
                    });
                    setDraftBody("");
                    setLocalNotice("Draft saved. It waits for approval before the student can see it.");
                  }}
                >
                  <label htmlFor="messenger-draft" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
                    Draft reply for approval
                    <textarea
                      id="messenger-draft"
                      className="min-h-20 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm font-normal text-fu-ink"
                      value={draftBody}
                      onChange={(event) => setDraftBody(event.target.value)}
                    />
                  </label>
                  <AuthButton>Save draft for approval</AuthButton>
                </form>
              ) : null}

              {audience === "staff" ? (
                <div className="flex flex-wrap gap-2">
                  <AuthButton
                    type="button"
                    onClick={() =>
                      void onRouteThread?.({
                        threadId: selected.id,
                        queue: "counselor",
                        referralTag: "counseling",
                      })
                    }
                  >
                    Refer to counseling
                  </AuthButton>
                  <AuthButton
                    type="button"
                    onClick={() =>
                      void onRouteThread?.({
                        threadId: selected.id,
                        queue: "admissions",
                        referralTag: "admissions",
                      })
                    }
                  >
                    Refer to admissions
                  </AuthButton>
                </div>
              ) : null}

              {audience === "counselor" ? (
                <form
                  className="flex flex-col gap-3"
                  method="post"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    if (!shareConfirmed) {
                      setLocalNotice("Confirm the admissions handoff before sharing this thread.");
                      return;
                    }
                    await onHandoff?.({ threadId: selected.id, note: handoffNote, explicitShare: true });
                    setLocalNotice("Thread handed off to admissions.");
                  }}
                >
                  <label htmlFor="messenger-handoff" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
                    Admissions handoff note
                    <textarea
                      id="messenger-handoff"
                      className="min-h-20 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm font-normal text-fu-ink"
                      value={handoffNote}
                      onChange={(event) => setHandoffNote(event.target.value)}
                    />
                  </label>
                  <label className="flex items-start gap-2 text-sm text-fu-ink">
                    <input
                      type="checkbox"
                      checked={shareConfirmed}
                      onChange={(event) => setShareConfirmed(event.target.checked)}
                    />
                    Share this thread with admissions
                  </label>
                  <AuthButton>Hand off to admissions</AuthButton>
                </form>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-fu-body">Select a thread to read its messages.</p>
          )}
        </div>
      </div>

      {audience === "student" ? (
        <form className="flex flex-col gap-3 rounded-fu-lg border border-fu-line bg-fu-surface p-4" method="post" onSubmit={submitQuestion}>
          <h3 className="text-base font-medium text-fu-ink">Ask this program</h3>
          <label className="flex max-w-sm flex-col gap-1.5 text-sm font-medium text-fu-ink">
            Track
            <select
              className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
              value={trackKey}
              onChange={(event) => {
                setTrackKey(event.target.value);
                setTrackError(false);
              }}
            >
              <option value="">Choose a track</option>
              {(college?.tracks ?? []).map((track) => (
                <option key={track.key} value={track.key}>
                  {track.label}
                </option>
              ))}
            </select>
          </label>
          <AuthField
            id="messenger-subject"
            label="Subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
          <label htmlFor="messenger-body" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
            Question
            <textarea
              id="messenger-body"
              className="min-h-24 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm font-normal text-fu-ink"
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </label>
          <AuthButton>Send question</AuthButton>
        </form>
      ) : null}
    </section>
  );
}
