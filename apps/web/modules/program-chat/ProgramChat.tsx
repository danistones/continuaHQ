"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Copilot } from "@ingot/axon/Copilot";
import { FieldInput } from "@ingot/axon/FieldInput";
import { Search } from "@ingot/axon/Search";
import { TriggerCopilot } from "@ingot/axon/TriggerCopilot";
import { Icon } from "@ingot/icons";
import type { ChatMessage, ProgramChatProps } from "./contract";

function CitationBlock({
  message,
  onSaveCitation,
}: {
  message: ChatMessage;
  onSaveCitation?: (messageId: string, citationIndex: number) => Promise<void> | void;
}) {
  if (message.role !== "assistant") return null;
  if (message.citationState === "none") return null;

  return (
    <div className="mt-3 flex flex-col gap-2">
      {message.policyVersionLabel ? (
        <p className="text-xs font-medium text-fu-muted">Policy version {message.policyVersionLabel}</p>
      ) : null}
      {message.citationState === "incomplete" ? (
        <p className="rounded-fu-md border border-fu-line bg-fu-warning-soft px-3 py-2 text-sm text-fu-warning-text">
          Citation incomplete. The published locator or version is missing, so this claim is not fully sourced.
        </p>
      ) : null}
      {message.citationState === "unknown" ? (
        <p className="text-sm text-fu-body">This answer stays not in the published data.</p>
      ) : null}
      {message.citations.map((citation, index) => (
        <div
          key={`${message.id}-${citation.heading}-${index}`}
          className="rounded-fu-md border border-fu-line bg-fu-sunken px-3 py-2"
        >
          <p className="text-sm font-medium text-fu-ink">{citation.heading}</p>
          <p className="mt-1 text-sm text-fu-body">{citation.excerpt}</p>
          <p className="mt-1 text-xs text-fu-muted">
            {citation.locator ? citation.locator : "Locator not in the published citation"} · {citation.versionLabel}
          </p>
          {onSaveCitation && message.citationState !== "unknown" ? (
            <button
              type="button"
              className="mt-2 text-sm font-medium text-fu-accent"
              onClick={() => void onSaveCitation(message.id, index)}
            >
              Save citation
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function ProgramChat({
  state,
  audience = "student",
  message,
  programs = [],
  threads = [],
  sharedThreads = [],
  activeThreadId = null,
  threadShared = false,
  viewingShared = false,
  messages = [],
  savedCitations = [],
  drafts = [],
  referrals = [],
  pending = false,
  searchText = "",
  searchResults = [],
  onSelectProgram,
  onSelectThread,
  onSelectSharedThread,
  onShareThread,
  onAsk,
  onSaveCitation,
  onSearch,
  onDraftAsk,
  onConfirmAsk,
  onCancelAsk,
  onRetry,
}: ProgramChatProps) {
  const composerId = useId();
  const searchId = useId();
  const [question, setQuestion] = useState("");
  const [search, setSearch] = useState(searchText);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffQuestion, setHandoffQuestion] = useState("");
  const [draftId, setDraftId] = useState<string | null>(null);
  const [localIncomplete, setLocalIncomplete] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const activeProgram = programs.find((program) => program.id === threads.find((thread) => thread.id === activeThreadId)?.programId) ?? programs[0];
  const openDraft = drafts.find((draft) => draft.status === "draft");

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [messages.length, state]);

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") {
        setHandoffOpen(false);
        setSuggestionsOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed) {
      setLocalIncomplete(true);
      return;
    }
    setLocalIncomplete(false);
    setQuestion("");
    await onAsk?.(trimmed);
  }

  async function onComposerSubmit(event: FormEvent) {
    event.preventDefault();
    await submitQuestion(question);
  }

  function onComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitQuestion(question);
    }
  }

  async function beginAskProgram(text: string) {
    setHandoffQuestion(text);
    const created = await onDraftAsk?.(text);
    if (typeof created === "string") setDraftId(created);
    else if (openDraft) setDraftId(openDraft.id);
    setHandoffOpen(true);
  }

  const view = localIncomplete && state === "success" ? "incomplete" : state;
  const busy = pending || view === "loading";

  return (
    <div className="flex min-h-[100dvh] flex-col bg-fu-page text-fu-body md:flex-row">
      <aside className="flex w-full flex-col border-b border-fu-line bg-fu-surface md:w-72 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 px-4 py-4">
          <Icon name="chat" size={20} />
          <div>
            <p className="text-sm font-medium text-fu-ink">Program chat</p>
            <p className="text-xs text-fu-muted">
              {audience === "counselor" ? "Counselor program guide" : "Published program knowledge"}
            </p>
          </div>
        </div>
        <div className="px-4 pb-3">
          <div className="mb-2 overflow-hidden">
            <Search />
          </div>
          <label htmlFor={searchId} className="sr-only">
            Search saved chats and citations
          </label>
          <input
            ref={searchRef}
            id={searchId}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              void onSearch?.(event.target.value);
            }}
            placeholder="Search saved chats"
            className="h-10 w-full rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm text-fu-ink"
          />
          <p className="mt-1 text-xs text-fu-muted">Press Control or Command and K to search.</p>
        </div>
        <div className="flex flex-col gap-2 px-4 pb-4">
          <p className="text-xs font-medium text-fu-muted">Programs</p>
          {programs.map((program) => (
            <button
              key={program.id}
              type="button"
              className="rounded-fu-md border border-fu-line bg-fu-surface px-3 py-2 text-left text-sm text-fu-ink hover:bg-fu-hover"
              onClick={() => void onSelectProgram?.(program.id)}
            >
              <span className="block font-medium">{program.name}</span>
              <span className="block text-xs text-fu-muted">
                {program.track} · {program.versionLabel}
              </span>
            </button>
          ))}
        </div>
        {audience === "counselor" ? (
          <nav aria-label="Shared student threads" className="flex flex-col gap-1 px-4 pb-4">
            <p className="text-xs font-medium text-fu-muted">Shared student threads</p>
            {sharedThreads.length === 0 ? (
              <p className="text-sm text-fu-muted">No student thread is shared with this account.</p>
            ) : (
              sharedThreads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  className={`rounded-fu-md px-3 py-2 text-left text-sm ${
                    thread.id === activeThreadId ? "bg-fu-selected text-fu-ink" : "text-fu-body hover:bg-fu-hover"
                  }`}
                  onClick={() => void onSelectSharedThread?.(thread.id, thread.studentUserId)}
                >
                  <span className="block">{thread.title}</span>
                  <span className="block text-xs text-fu-muted">{thread.studentName}</span>
                </button>
              ))
            )}
          </nav>
        ) : null}
        <nav aria-label="Saved chats" className="flex flex-1 flex-col gap-1 overflow-auto px-4 pb-4">
          <p className="text-xs font-medium text-fu-muted">Threads</p>
          {threads.length === 0 ? (
            <p className="text-sm text-fu-muted">No saved chats yet.</p>
          ) : (
            threads.map((thread) => (
              <button
                key={thread.id}
                type="button"
                className={`rounded-fu-md px-3 py-2 text-left text-sm ${
                  thread.id === activeThreadId ? "bg-fu-selected text-fu-ink" : "text-fu-body hover:bg-fu-hover"
                }`}
                onClick={() => void onSelectThread?.(thread.id)}
              >
                {thread.title}
              </button>
            ))
          )}
        </nav>
        {savedCitations.length > 0 ? (
          <div className="border-t border-fu-line px-4 py-3">
            <p className="text-xs font-medium text-fu-muted">Saved citations</p>
            {savedCitations.map((citation) => (
              <p key={citation.id} className="mt-2 text-xs text-fu-body">
                {citation.heading} · {citation.versionLabel}
              </p>
            ))}
          </div>
        ) : null}
      </aside>

      <main className="flex min-h-0 flex-1 flex-col">
        <header className="border-b border-fu-line bg-fu-surface px-4 py-4 md:px-8">
          <h1 className="text-xl font-medium tracking-tight text-fu-ink">
            {activeProgram?.name ?? "Ask about a program"}
          </h1>
          <p className="mt-1 text-sm text-fu-muted">
            Answers use published program data and cite a policy version. Simulated guide. External side effects are off.
          </p>
          {activeProgram ? (
            <div className="mt-3 max-w-sm">
              <FieldInput label="Published policy" value={`${activeProgram.versionLabel} · ${activeProgram.track}`} />
            </div>
          ) : null}
          {audience === "student" && activeThreadId && view !== "permission-denied" ? (
            <button
              type="button"
              className="mt-3 text-sm font-medium text-fu-accent"
              onClick={() => void onShareThread?.(!threadShared)}
            >
              {threadShared ? "Stop sharing this thread with a counselor" : "Share this thread with a granted counselor"}
            </button>
          ) : null}
          {viewingShared ? (
            <p className="mt-3 text-sm text-fu-body">
              This student thread is open because the student shared it and a counselor grant is active. Student records stay closed.
            </p>
          ) : null}
        </header>

        <section className="flex-1 overflow-auto px-4 py-6 md:px-8" aria-live="polite">
          {view === "loading" ? (
            <div role="status" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
              <p className="text-sm font-medium text-fu-ink">Loading program chat</p>
              <p className="mt-2 text-sm text-fu-body">Reading the published program thread.</p>
            </div>
          ) : null}

          {view === "permission-denied" ? (
            <div role="alert" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
              <div className="flex items-start gap-3">
                <Icon name="lock" size={20} />
                <div>
                  <p className="text-sm font-medium text-fu-ink">This chat is closed to this account</p>
                  <p className="mt-2 text-sm text-fu-body">
                    {message ?? "Program chat can open only your own thread and published program data."}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {view === "error" ? (
            <div role="alert" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
              <p className="text-sm font-medium text-fu-ink">The program guide could not answer</p>
              <p className="mt-2 text-sm text-fu-body">{message ?? "Try the question again."}</p>
              {onRetry ? (
                <button
                  type="button"
                  className="mt-4 inline-flex h-10 items-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink"
                  onClick={() => void onRetry()}
                >
                  Try again
                </button>
              ) : null}
            </div>
          ) : null}

          {view === "incomplete" ? (
            <div role="status" className="mb-4 rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
              <p className="text-sm font-medium text-fu-ink">A question is required</p>
              <p className="mt-2 text-sm text-fu-body">
                {message ?? "Enter a question about this program, then send it."}
              </p>
            </div>
          ) : null}

          {view !== "loading" && view !== "permission-denied" && messages.some((row) => row.citationState === "incomplete") ? (
            <div role="status" className="mb-4 rounded-fu-lg border border-fu-line bg-fu-warning-soft p-4">
              <p className="text-sm font-medium text-fu-ink">Incomplete citation</p>
              <p className="mt-1 text-sm text-fu-body">
                One answer is missing a published locator or version. It is shown as incomplete.
              </p>
            </div>
          ) : null}

          {view === "empty" || ((view === "success" || view === "incomplete") && messages.length === 0) ? (
            <div className="mx-auto flex max-w-xl flex-col gap-4">
              <div role="status" className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card">
                <p className="text-sm font-medium text-fu-ink">No messages in this thread</p>
                <p className="mt-2 text-sm text-fu-body">
                  Ask about prerequisites, exams, costs, or selection. Unknown answers stay not in the published data.
                </p>
              </div>
              <Copilot
                title="Program guide"
                badge="Simulated"
                body="Ask about this program. Answers cite the published policy version."
                chips={["Published data", "Policy version", "Ask after confirm"]}
                prompt="What are the ADN prerequisites?"
                discardLabel="Hide suggestions"
                applyLabel="Use this question"
                onDiscard={() => setSuggestionsOpen(false)}
                onApply={() => {
                  setQuestion("What are the ADN prerequisites?");
                  composerRef.current?.focus();
                }}
              />
            </div>
          ) : null}

          {view !== "loading" && view !== "permission-denied" && messages.length > 0 ? (
            <ol className="mx-auto flex max-w-3xl flex-col gap-4">
              {messages.map((row) => (
                <li
                  key={row.id}
                  className={`chat-enter rounded-fu-lg border border-fu-line p-4 shadow-fu-card ${
                    row.role === "user" ? "ml-8 bg-fu-accent-soft" : "mr-8 bg-fu-surface"
                  }`}
                >
                  <p className="text-xs font-medium text-fu-muted">{row.role === "user" ? "You" : "Program guide"}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-fu-ink">{row.body}</p>
                  <CitationBlock message={row} onSaveCitation={onSaveCitation} />
                  {row.offerAskProgram ? (
                    <button
                      type="button"
                      className="mt-3 text-sm font-medium text-fu-accent"
                      onClick={() => void beginAskProgram(row.body)}
                    >
                      Ask the program
                    </button>
                  ) : null}
                </li>
              ))}
              <div ref={endRef} />
            </ol>
          ) : null}

          {searchResults.length > 0 ? (
            <div className="mx-auto mt-6 max-w-3xl rounded-fu-lg border border-fu-line bg-fu-surface p-4">
              <p className="text-sm font-medium text-fu-ink">Search results</p>
              {searchResults.map((result) => (
                <p key={result.id} className="mt-2 text-sm text-fu-body">
                  {result.label}
                </p>
              ))}
            </div>
          ) : null}

          {referrals.length > 0 ? (
            <div className="mx-auto mt-6 max-w-3xl rounded-fu-lg border border-fu-line bg-fu-surface p-4">
              <p className="text-sm font-medium text-fu-ink">Draft referrals</p>
              {referrals.map((referral) => (
                <p key={referral.id} className="mt-2 text-sm text-fu-body">
                  {referral.route} · {referral.status} · {referral.question}
                </p>
              ))}
            </div>
          ) : null}
        </section>

        {view !== "permission-denied" && !viewingShared ? (
          <form
            className="border-t border-fu-line bg-fu-surface px-4 py-4 md:px-8"
            onSubmit={(event) => void onComposerSubmit(event)}
          >
            <div className="mx-auto flex max-w-3xl flex-col gap-3">
              <button
                type="button"
                className="self-start"
                onClick={() => setSuggestionsOpen((open) => !open)}
                aria-expanded={suggestionsOpen}
              >
                <TriggerCopilot label="Ask about this program" />
              </button>
              {suggestionsOpen ? (
                <div className="flex flex-wrap gap-2">
                  {["What are the ADN prerequisites?", "What is the TEAS score?", "When is the application deadline?"].map(
                    (prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="rounded-fu-md border border-fu-line px-3 py-1.5 text-sm text-fu-ink"
                        onClick={() => {
                          setQuestion(prompt);
                          composerRef.current?.focus();
                        }}
                      >
                        {prompt}
                      </button>
                    ),
                  )}
                </div>
              ) : null}
              <label htmlFor={composerId} className="text-sm font-medium text-fu-ink">
                Question about this program
              </label>
              <textarea
                ref={composerRef}
                id={composerId}
                value={question}
                disabled={busy || !activeThreadId}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={onComposerKey}
                rows={3}
                placeholder="Ask about published requirements"
                className="w-full rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 py-2 text-sm text-fu-ink"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={busy || !activeThreadId}
                  className="inline-flex h-11 items-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink disabled:opacity-60"
                >
                  {busy ? "Answering…" : "Send question"}
                </button>
                <p className="text-xs text-fu-muted">Enter sends. Shift and Enter add a new line.</p>
              </div>
            </div>
          </form>
        ) : null}
      </main>

      {handoffOpen ? (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-fu-scrim p-4 md:items-center" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="handoff-title"
            className="w-full max-w-lg rounded-fu-xl border border-fu-line bg-fu-surface p-5 shadow-fu-overlay"
          >
            <h2 id="handoff-title" className="text-lg font-medium text-fu-ink">
              Confirm the question for staff
            </h2>
            <p className="mt-2 text-sm text-fu-body">
              Nothing is sent to staff until you confirm. A confirmed question is recorded as a draft referral.
            </p>
            <p className="mt-3 rounded-fu-md bg-fu-sunken px-3 py-2 text-sm text-fu-ink">{handoffQuestion}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex h-10 items-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink"
                onClick={() => {
                  const id = draftId ?? openDraft?.id;
                  if (id) void onConfirmAsk?.(id);
                  setHandoffOpen(false);
                }}
              >
                Confirm and record draft referral
              </button>
              <button
                type="button"
                className="inline-flex h-10 items-center rounded-fu-md border border-fu-line px-4 text-sm text-fu-ink"
                onClick={() => {
                  const id = draftId ?? openDraft?.id;
                  if (id) void onCancelAsk?.(id);
                  setHandoffOpen(false);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
