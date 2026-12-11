"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { StaffSessions } from "@/components/sessions/staff-sessions";
import type { SessionViewState } from "@/components/sessions/session-state";

export function StaffSessionsScreen() {
  const dashboard = useQuery(api.sessions.staffDashboard);
  const [selectedId, setSelectedId] = useState<string>();
  const roster = useQuery(
    api.sessions.roster,
    selectedId ? { sessionId: selectedId as NonNullable<typeof dashboard>["sessions"][number]["id"] } : "skip",
  );
  const createSession = useMutation(api.sessions.createSession);
  const publishSession = useMutation(api.sessions.publishSession);
  const openCheckIn = useMutation(api.sessions.openCheckIn);
  const correctAttendance = useMutation(api.sessions.correctAttendance);
  const [state, setState] = useState<SessionViewState>("ready");
  const [message, setMessage] = useState<string>();
  const [qrPayload, setQrPayload] = useState<string | null>(null);

  if (dashboard === undefined) return <StaffSessions state="loading" sessions={[]} />;
  if (dashboard.status === "permission-denied" || dashboard.status === "unauthenticated" || dashboard.status === "incomplete") {
    return (
      <StaffSessions
        state="permission-denied"
        message={
          dashboard.status === "permission-denied"
            ? "You do not have access to manage sessions."
            : "Sign in with a staff account to manage sessions."
        }
        sessions={[]}
      />
    );
  }

  const sessions = dashboard.sessions.map((session) => ({
    id: session.id,
    title: session.title,
    programLabel: session.programLabel,
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    location: session.location,
    format: session.format,
    institutionName: session.institutionName,
    checkInOpen: session.checkInOpen,
    status: session.status,
    registered: session.registered,
    present: session.present,
  }));

  return (
    <StaffSessions
      state={state}
      message={message}
      sessions={sessions}
      selectedId={selectedId}
      qrPayload={qrPayload}
      roster={roster?.status === "ready" ? roster.rows : selectedId ? [] : undefined}
      onSelect={(sessionId) => setSelectedId(sessionId)}
      onCreate={async (input) => {
        setState("loading");
        const result = await createSession(input);
        if (result.status === "created") {
          setMessage("Draft session created.");
          setState("success");
          return;
        }
        setMessage(result.message);
        setState(result.status === "permission-denied" ? "permission-denied" : "error");
      }}
      onPublish={async (sessionId) => {
        const result = await publishSession({
          sessionId: sessionId as (typeof dashboard.sessions)[number]["id"],
        });
        if (result.status === "published") {
          setMessage("Session published.");
          setState("success");
          return;
        }
        setMessage(result.message);
        setState(result.status === "permission-denied" ? "permission-denied" : "error");
      }}
      onOpenCheckIn={async (sessionId) => {
        const result = await openCheckIn({
          sessionId: sessionId as (typeof dashboard.sessions)[number]["id"],
        });
        if (result.status === "open") {
          setQrPayload(result.payload);
          setSelectedId(sessionId);
          setMessage("Check-in is open. Show this QR at the end of the session.");
          setState("success");
          return;
        }
        setMessage(result.message);
        setState(result.status === "permission-denied" ? "permission-denied" : "error");
      }}
      onCorrect={async ({ registrationId, attendance, note }) => {
        const result = await correctAttendance({
          registrationId: registrationId as NonNullable<typeof roster>["rows"][number]["id"],
          attendance,
          note,
        });
        if (result.status === "corrected") {
          setMessage("Attendance corrected and the audit note was saved.");
          setState("success");
          return;
        }
        setMessage(result.message);
        setState(result.status === "permission-denied" ? "permission-denied" : "error");
      }}
    />
  );
}
