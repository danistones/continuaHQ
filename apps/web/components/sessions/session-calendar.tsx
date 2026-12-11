"use client";

import { useState } from "react";
import { Icon } from "@ingot/icons";
import { AuthButton, AuthField } from "@/components/auth/fields";
import { SessionStatus } from "./session-status";
import { formatLabel, formatWhen, type RegistrationCard, type SessionCard, type SessionViewState } from "./session-state";

export function SessionCalendar({
  state,
  message,
  sessions,
  registrations,
  signedIn,
  claimToken,
  onRegister,
}: {
  state: SessionViewState;
  message?: string;
  sessions: SessionCard[];
  registrations?: RegistrationCard[];
  signedIn?: boolean;
  claimToken?: string | null;
  onRegister?: (input: { sessionId: string; displayName: string; email: string }) => Promise<void> | void;
}) {
  const [selected, setSelected] = useState(sessions[0]?.id ?? "");
  const showForm = state === "ready" || state === "error" || state === "success";

  if (state === "loading" || state === "empty" || state === "permission-denied") {
    return <SessionStatus state={state} message={message} />;
  }

  return (
    <div className="session-motion flex flex-col gap-5">
      {state !== "ready" ? <SessionStatus state={state} message={message} /> : null}
      {state === "success" && claimToken ? (
        <p className="rounded-fu-md border border-fu-line bg-fu-page p-3 text-sm text-fu-ink" role="status">
          Registration email is not sent. Keep this claim token: <code>{claimToken}</code>
        </p>
      ) : null}
      {sessions.length === 0 ? (
        <SessionStatus state="empty" />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sessions.map((session) => (
            <li key={session.id}>
              <button
                type="button"
                aria-pressed={selected === session.id}
                onClick={() => setSelected(session.id)}
                className="session-motion flex h-full w-full flex-col rounded-fu-lg border border-fu-line bg-fu-page p-4 text-left"
              >
                <span className="flex items-center gap-2 text-fu-accent">
                  <Icon name="calendar-check" size={18} />
                  <span className="text-xs font-medium uppercase tracking-wide">{session.programLabel}</span>
                </span>
                <span className="mt-2 text-base font-medium text-fu-ink">{session.title}</span>
                <span className="mt-2 text-sm text-fu-body">{formatWhen(session.startsAt)} UTC</span>
                <span className="mt-1 text-sm text-fu-body">
                  {session.location}, {formatLabel(session.format)}
                </span>
                <span className="mt-1 text-sm text-fu-body">{session.institutionName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {showForm && sessions.length > 0 ? (
        <form
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            void onRegister?.({
              sessionId: String(data.get("sessionId") || selected),
              displayName: String(data.get("displayName") ?? ""),
              email: String(data.get("email") ?? ""),
            });
          }}
        >
          <input type="hidden" name="sessionId" value={selected} />
          {signedIn ? null : (
            <>
              <AuthField id="session-name" name="displayName" label="Name" autoComplete="name" required />
              <AuthField id="session-email" name="email" label="Email" type="email" autoComplete="email" required />
            </>
          )}
          <div className="md:col-span-2">
            <AuthButton>Register for the selected session</AuthButton>
          </div>
        </form>
      ) : null}
      {registrations && registrations.length > 0 ? (
        <section aria-labelledby="own-registrations">
          <h2 id="own-registrations" className="text-base font-medium text-fu-ink">
            Your registrations
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {registrations.map((row) => (
              <li key={row.id} className="rounded-fu-md border border-fu-line p-3 text-sm text-fu-body">
                <span className="font-medium text-fu-ink">{row.title}</span>
                <span className="mt-1 block">
                  {row.displayName}, attendance {row.attendance}, {row.claimStatus}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
