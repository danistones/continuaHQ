import { StatusPanel } from "@/components/auth/status-panel";
import type { SessionViewState } from "./session-state";

const TITLES: Partial<Record<SessionViewState, string>> = {
  loading: "Loading sessions",
  empty: "No sessions scheduled",
  success: "Saved",
  error: "Could not complete that request",
  expired: "Token expired",
  reused: "Token already used",
  "permission-denied": "You do not have access",
};

export function SessionStatus({
  state,
  message,
}: {
  state: SessionViewState;
  message?: string;
}) {
  if (state === "ready") return null;
  const panelState = state === "expired" || state === "reused" ? "error" : state;
  return (
    <div className="session-motion">
      <StatusPanel state={panelState} title={TITLES[state]}>
        {message ??
          (state === "loading"
            ? "Loading the session calendar."
            : state === "empty"
              ? "No published information sessions are on the calendar."
              : state === "expired"
                ? "This token has expired. Ask for a new code."
                : state === "reused"
                  ? "This token has already been used."
                  : state === "permission-denied"
                    ? "This account cannot perform that session action."
                    : state === "success"
                      ? "The session record was saved."
                      : "The session request could not be completed.")}
      </StatusPanel>
    </div>
  );
}
