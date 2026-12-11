"use client";

import { useEffect, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { SessionCalendar } from "@/components/sessions/session-calendar";
import { SessionStatus } from "@/components/sessions/session-status";
import type { SessionViewState } from "@/components/sessions/session-state";

export function SessionsScreen() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const prepare = useMutation(api.sessions.prepare);
  const register = useMutation(api.sessions.register);
  const sessions = useQuery(api.sessions.listPublished);
  const mine = useQuery(api.sessions.mine, isAuthenticated ? {} : "skip");
  const [state, setState] = useState<SessionViewState>("ready");
  const [message, setMessage] = useState<string>();
  const [claimToken, setClaimToken] = useState<string | null>(null);
  const [prepared, setPrepared] = useState(false);

  useEffect(() => {
    if (prepared) return;
    setPrepared(true);
    void prepare({}).catch(() => {
      setState("error");
      setMessage("The session calendar could not be prepared.");
    });
  }, [prepare, prepared]);

  if (isLoading || sessions === undefined) {
    return <SessionCalendar state="loading" sessions={[]} />;
  }

  const cards = sessions.sessions.map((session) => ({
    id: session.id,
    title: session.title,
    programLabel: session.programLabel,
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    location: session.location,
    format: session.format,
    institutionName: session.institutionName,
    checkInOpen: session.checkInOpen,
  }));

  if (cards.length === 0 && state === "ready") {
    return <SessionStatus state="empty" />;
  }

  return (
    <SessionCalendar
      state={state}
      message={message}
      sessions={cards}
      signedIn={isAuthenticated}
      claimToken={claimToken}
      registrations={mine?.registrations.map((row) => ({
        id: row.id,
        title: row.title,
        attendance: row.attendance,
        claimStatus: row.claimStatus,
        displayName: row.displayName,
      }))}
      onRegister={async ({ sessionId, displayName, email }) => {
        setState("loading");
        try {
          const result = await register({
            sessionId: sessionId as (typeof sessions.sessions)[number]["id"],
            displayName: displayName || undefined,
            email: email || undefined,
          });
          if (result.status === "registered") {
            setClaimToken(result.claimToken);
            setMessage(
              result.claimToken
                ? "Registration saved. Registration email was not sent."
                : result.alreadyRegistered
                  ? "This person is already registered for that session."
                  : "Registration saved.",
            );
            setState("success");
            return;
          }
          setMessage(result.message);
          setState(result.status === "permission-denied" ? "permission-denied" : result.status === "incomplete" ? "error" : "error");
        } catch {
          setMessage("The registration could not be saved.");
          setState("error");
        }
      }}
    />
  );
}
