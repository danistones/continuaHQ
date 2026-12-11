"use client";

import { useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { Tabs, type DemoRole } from "@ingot/axon/Tabs";
import { FieldInput } from "@ingot/axon/FieldInput";
import { CardHeader } from "@ingot/axon/CardHeader";
import { KPICard } from "@ingot/axon/KPICard";
import { ExceptionsTable } from "@ingot/axon/ExceptionsTable";
import { Icon } from "@ingot/icons";
import { StatusPanel } from "@/components/auth/status-panel";
import type { HistoryItem, IntakeItem, IntakeState, NoticeItem } from "./contract";
import "./intake.css";

const FILTERS: Array<{ tab: DemoRole; label: string; match: (item: IntakeItem) => boolean }> = [
  { tab: "admissions", label: "Exceptions", match: (item) => item.status !== "matched" },
  { tab: "counseling", label: "Incomplete identity", match: (item) => item.status === "incomplete-identity" },
  { tab: "director", label: "Matched", match: (item) => item.status === "matched" },
  { tab: "student", label: "All messages", match: () => true },
];

function kindLabel(item: IntakeItem): string {
  if (item.documentKind === "official" && item.officialProven) return "Official";
  if (item.documentKind === "unofficial") return "Unofficial";
  return "Unconfirmed";
}

export function TranscriptExceptionQueue({
  state,
  items = [],
  history = [],
  notifications = [],
  message,
  onReceive,
  onConfirm,
  onSeed,
}: {
  state: IntakeState;
  items?: IntakeItem[];
  history?: HistoryItem[];
  notifications?: NoticeItem[];
  message?: string;
  onReceive?: (scenario: string) => Promise<void> | void;
  onConfirm?: (messageId: string, studentEmail: string) => Promise<void> | void;
  onSeed?: () => Promise<void> | void;
}) {
  const [tab, setTab] = useState<DemoRole>("student");
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const [email, setEmail] = useState("");
  const filter = FILTERS.find((entry) => entry.tab === tab) ?? FILTERS[0];
  const visible = useMemo(() => items.filter(filter.match), [items, filter]);
  const selected = items.find((item) => item.id === selectedId) ?? visible[0] ?? null;

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading transcript intake">
        Reading the simulated transcript queue.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="Transcript review is closed to this account">
        Sign in with a staff account that can review transcripts.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel state="error" title="Transcript intake could not be loaded">
        {message ?? "Try again. Simulated messages stay in the queue."}
      </StatusPanel>
    );
  }
  if (state === "incomplete" && items.length === 0) {
    return (
      <StatusPanel state="incomplete" title="Identity match is incomplete">
        {message ?? "A claimed student identity matches only in part. The item stays quarantined until staff confirm the student."}
      </StatusPanel>
    );
  }

  const exceptionRows: Array<[string, string]> = items
    .filter((item) => item.status !== "matched")
    .slice(0, 6)
    .map((item) => [item.subject, item.status]);
  while (exceptionRows.length < 6) exceptionRows.push(["No further exception", "empty"]);

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    await onConfirm?.(selected.id, email.trim());
  }

  function onListKey(event: KeyboardEvent<HTMLUListElement>) {
    if (visible.length === 0) return;
    const index = Math.max(0, visible.findIndex((item) => item.id === selected?.id));
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedId(visible[Math.min(visible.length - 1, index + 1)].id);
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedId(visible[Math.max(0, index - 1)].id);
    }
  }

  return (
    <div className="intake-enter flex flex-col gap-5">
      <p className="text-sm leading-6 text-fu-body">
        Simulated inbound messages only. The designated mailbox and real provider are not configured.
        Sender address alone does not prove an official transcript.
      </p>

      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        <div className="max-w-full overflow-x-auto">
          <KPICard />
        </div>
        <div className="max-w-full overflow-x-auto">
          <CardHeader />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <FieldInput label="Queue" value={`${items.length} simulated messages`} />
        <FieldInput label="Exceptions" value={`${items.filter((item) => item.status !== "matched").length} need review`} />
        <FieldInput label="Channel" value="Simulated inbound, effects off" />
      </div>

      <div className="flex flex-col gap-2">
        <Tabs value={tab} onChange={setTab} />
        <p className="text-sm text-fu-muted">Showing {filter.label.toLowerCase()}.</p>
      </div>

      {state === "empty" || visible.length === 0 ? (
        <StatusPanel state="empty" title="The transcript queue is empty">
          No simulated transcript messages are waiting in this view.
        </StatusPanel>
      ) : null}

      {state === "success" ? (
        <StatusPanel state="success" title="Official transcript matched">
          The matched transcript was attached to the student, and an in-app notice was recorded.
        </StatusPanel>
      ) : null}

      {state === "incomplete" ? (
        <StatusPanel state="incomplete" title="Identity match is incomplete">
          {message ?? "A claimed student identity matches only in part. The item stays quarantined until staff confirm the student."}
        </StatusPanel>
      ) : null}

      {state === "quarantine" ? (
        <StatusPanel state="error" title="Unmatched transcript quarantined">
          The item stays out of student records until a student match is confirmed.
        </StatusPanel>
      ) : null}

      {state === "ready" && items.some((item) => item.status === "matched") ? (
        <StatusPanel state="success" title="Matched deliveries are on file">
          Official status is shown only when simulated delivery proof is present.
        </StatusPanel>
      ) : null}

      {visible.length > 0 ? (
        <ul
          className="flex flex-col gap-2"
          role="listbox"
          aria-label="Transcript messages"
          tabIndex={0}
          onKeyDown={onListKey}
        >
          {visible.map((item) => {
            const active = selected?.id === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => setSelectedId(item.id)}
                  className={`flex w-full flex-col gap-1 rounded-fu-lg border px-4 py-3 text-left ${
                    active ? "border-fu-accent bg-fu-accent-soft" : "border-fu-line bg-fu-surface"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-fu-ink">
                    <Icon name="mail" size={16} />
                    {item.subject}
                  </span>
                  <span className="text-sm text-fu-body">
                    {kindLabel(item)} · {item.status} · {item.institutionName}
                  </span>
                  <span className="text-sm text-fu-muted">From {item.fromAddress}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {selected ? (
        <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-4" aria-labelledby="intake-detail">
          <h2 id="intake-detail" className="text-base font-medium text-fu-ink">
            {selected.subject}
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <FieldInput label="Claimed student" value={selected.claimedStudentName || "Name missing"} />
            <FieldInput label="Claimed email" value={selected.claimedStudentEmail || "Email missing"} />
            <FieldInput label="Document kind" value={kindLabel(selected)} />
            <FieldInput
              label="Delivery proof"
              value={selected.deliveryProof === "simulated-channel-token" ? "Simulated channel token" : "No delivery proof"}
            />
          </div>
          {selected.quarantineReason ? <p className="mt-3 text-sm leading-6 text-fu-body">{selected.quarantineReason}</p> : null}
          {selected.status !== "matched" && selected.status !== "error" ? (
            <form className="mt-4 flex flex-col gap-3" onSubmit={confirm}>
              <label htmlFor="confirm-student-email" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
                Confirm student email
                <input
                  id="confirm-student-email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink"
              >
                Confirm student match
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      {history.length > 0 ? (
        <section aria-labelledby="intake-history">
          <h2 id="intake-history" className="text-base font-medium text-fu-ink">
            Provenance and correction history
          </h2>
          <ol className="mt-2 flex flex-col gap-2">
            {history.map((event) => (
              <li key={event.id} className="rounded-fu-md border border-fu-line bg-fu-surface px-3 py-2 text-sm text-fu-body">
                <span className="font-medium text-fu-ink">{event.action}</span>
                <span className="mt-1 block">{event.detail}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {notifications.length > 0 ? (
        <section aria-labelledby="intake-notices">
          <h2 id="intake-notices" className="text-base font-medium text-fu-ink">
            In-app notices
          </h2>
          <ul className="mt-2 flex flex-col gap-2">
            {notifications.map((notice) => (
              <li key={notice.id} className="flex items-start gap-2 text-sm text-fu-body">
                <Icon name="bell" size={16} />
                <span>
                  <span className="font-medium text-fu-ink">{notice.title}</span>
                  <span className="block">{notice.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {exceptionRows.length > 0 ? (
        <div className="max-w-full overflow-x-auto" tabIndex={0} aria-label="Exception table">
          <ExceptionsTable rows={exceptionRows} />
        </div>
      ) : null}

      {onReceive || onSeed ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {onSeed ? (
            <button
              type="button"
              onClick={() => void onSeed()}
              className="inline-flex h-11 items-center justify-center rounded-fu-md border border-fu-line-strong bg-fu-surface px-4 text-sm font-medium text-fu-ink"
            >
              Load synthetic students
            </button>
          ) : null}
          {onReceive
            ? [
                ["matchedOfficial", "Receive matched official"],
                ["senderOnlyOfficialClaim", "Receive sender-only claim"],
                ["unmatched", "Receive unmatched item"],
                ["incompleteIdentity", "Receive incomplete identity"],
                ["unofficialMatched", "Receive unofficial copy"],
                ["malformed", "Receive malformed message"],
              ].map(([scenario, label]) => (
                <button
                  key={scenario}
                  type="button"
                  onClick={() => void onReceive(scenario)}
                  className="inline-flex h-11 items-center justify-center rounded-fu-md border border-fu-line-strong bg-fu-surface px-4 text-sm font-medium text-fu-ink"
                >
                  {label}
                </button>
              ))
            : null}
        </div>
      ) : null}
    </div>
  );
}
