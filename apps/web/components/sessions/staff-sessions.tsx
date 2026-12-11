"use client";

import { useState } from "react";
import { AuthButton, AuthField } from "@/components/auth/fields";
import { qrSvg } from "@/lib/qr";
import { SessionStatus } from "./session-status";
import { formatWhen, type RosterRow, type SessionViewState, type StaffSessionCard } from "./session-state";

export function StaffSessions({
  state,
  message,
  sessions,
  roster,
  qrPayload,
  selectedId,
  onCreate,
  onPublish,
  onOpenCheckIn,
  onSelect,
  onCorrect,
}: {
  state: SessionViewState;
  message?: string;
  sessions: StaffSessionCard[];
  roster?: RosterRow[];
  qrPayload?: string | null;
  selectedId?: string;
  onCreate?: (input: {
    title: string;
    programLabel: string;
    startsAt: number;
    endsAt: number;
    location: string;
    format: "in_person" | "online" | "hybrid";
  }) => Promise<void> | void;
  onPublish?: (sessionId: string) => Promise<void> | void;
  onOpenCheckIn?: (sessionId: string) => Promise<void> | void;
  onSelect?: (sessionId: string) => void;
  onCorrect?: (input: { registrationId: string; attendance: "present" | "absent" | "unknown"; note: string }) => Promise<void> | void;
}) {
  const [attendance, setAttendance] = useState<"present" | "absent" | "unknown">("present");

  if (state === "loading" || state === "permission-denied") {
    return <SessionStatus state={state} message={message} />;
  }

  return (
    <div className="session-motion flex flex-col gap-6">
      {state !== "ready" ? <SessionStatus state={state} message={message} /> : null}
      {sessions.length === 0 && state !== "success" ? <SessionStatus state="empty" message="No sessions are on this institution calendar." /> : null}
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {sessions.map((session) => (
          <li key={session.id} className="rounded-fu-lg border border-fu-line p-4">
            <button type="button" className="w-full text-left" onClick={() => onSelect?.(session.id)} aria-pressed={selectedId === session.id}>
              <span className="text-base font-medium text-fu-ink">{session.title}</span>
              <span className="mt-1 block text-sm text-fu-body">
                {formatWhen(session.startsAt)} UTC, {session.status}, {session.registered} registered, {session.present} present
              </span>
            </button>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              {session.status === "draft" ? (
                <AuthButton type="button" onClick={() => void onPublish?.(session.id)}>
                  Publish session
                </AuthButton>
              ) : null}
              <AuthButton type="button" onClick={() => void onOpenCheckIn?.(session.id)}>
                Open end-of-session QR
              </AuthButton>
            </div>
          </li>
        ))}
      </ul>
      {qrPayload ? (
        <figure className="session-motion flex flex-col items-start gap-3">
          <div
            className="rounded-fu-md border border-fu-line bg-white p-2"
            dangerouslySetInnerHTML={{ __html: qrSvg(qrPayload) }}
          />
          <figcaption className="text-sm text-fu-body">
            Check-in code for keyboard entry: <code>{qrPayload.replace(/^continua-session:/, "")}</code>
          </figcaption>
        </figure>
      ) : null}
      <form
        className="grid grid-cols-1 gap-3 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const startsAt = Date.parse(String(data.get("startsAt") ?? ""));
          const endsAt = Date.parse(String(data.get("endsAt") ?? ""));
          void onCreate?.({
            title: String(data.get("title") ?? ""),
            programLabel: String(data.get("programLabel") ?? ""),
            startsAt,
            endsAt,
            location: String(data.get("location") ?? ""),
            format: String(data.get("format") ?? "in_person") as "in_person" | "online" | "hybrid",
          });
        }}
      >
        <AuthField id="staff-title" name="title" label="Title" required />
        <AuthField id="staff-program" name="programLabel" label="Program" defaultValue="ADN" required />
        <AuthField id="staff-start" name="startsAt" label="Starts at" type="datetime-local" required />
        <AuthField id="staff-end" name="endsAt" label="Ends at" type="datetime-local" required />
        <AuthField id="staff-location" name="location" label="Location" required />
        <label htmlFor="staff-format" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
          Format
          <select id="staff-format" name="format" className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink" defaultValue="in_person">
            <option value="in_person">In person</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </label>
        <div className="md:col-span-2">
          <AuthButton>Create draft session</AuthButton>
        </div>
      </form>
      {roster ? (
        <section aria-labelledby="session-roster">
          <h2 id="session-roster" className="text-base font-medium text-fu-ink">
            Attendance roster
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-fu-line text-fu-ink">
                  <th className="py-2 pr-3 font-medium">Name</th>
                  <th className="py-2 pr-3 font-medium">Email</th>
                  <th className="py-2 pr-3 font-medium">Attendance</th>
                  <th className="py-2 font-medium">Claim</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((row) => (
                  <tr key={row.id} className="border-b border-fu-line text-fu-body">
                    <td className="py-2 pr-3">{row.displayName}</td>
                    <td className="py-2 pr-3">{row.email}</td>
                    <td className="py-2 pr-3">{row.attendance}</td>
                    <td className="py-2">{row.claimStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form
            className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              void onCorrect?.({
                registrationId: String(data.get("registrationId") ?? ""),
                attendance,
                note: String(data.get("note") ?? ""),
              });
            }}
          >
            <label htmlFor="correction-registration" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
              Registration
              <select
                id="correction-registration"
                name="registrationId"
                className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
                required
              >
                {roster.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.displayName}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="correction-attendance" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
              Attendance
              <select
                id="correction-attendance"
                value={attendance}
                onChange={(event) => setAttendance(event.target.value as "present" | "absent" | "unknown")}
                className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="unknown">Unknown</option>
              </select>
            </label>
            <div className="md:col-span-2">
              <AuthField id="correction-note" name="note" label="Audit note" required minLength={8} />
            </div>
            <div className="md:col-span-2">
              <AuthButton>Save attendance correction</AuthButton>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
