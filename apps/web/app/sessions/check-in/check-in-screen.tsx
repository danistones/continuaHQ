"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { CheckInForm } from "@/components/sessions/check-in-form";
import type { SessionViewState } from "@/components/sessions/session-state";

export function CheckInScreen() {
  const params = useSearchParams();
  const mark = useMutation(api.sessions.markAttendance);
  const [state, setState] = useState<SessionViewState>("ready");
  const [message, setMessage] = useState<string>();

  return (
    <CheckInForm
      state={state}
      message={message}
      defaultCode={params.get("token") ?? ""}
      onSubmit={async ({ code, claimToken }) => {
        setState("loading");
        try {
          const result = await mark({
            code,
            claimToken: claimToken.trim() || undefined,
          });
          if (result.status === "present") {
            setMessage("Attendance marked present.");
            setState("success");
            return;
          }
          setMessage(result.message);
          setState(
            result.status === "expired"
              ? "expired"
              : result.status === "reused"
                ? "reused"
                : result.status === "permission-denied"
                  ? "permission-denied"
                  : "error",
          );
        } catch {
          setMessage("Attendance could not be marked.");
          setState("error");
        }
      }}
    />
  );
}
