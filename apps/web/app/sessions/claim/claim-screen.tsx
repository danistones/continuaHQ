"use client";

import { useState } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { ClaimForm } from "@/components/sessions/claim-form";
import type { SessionViewState } from "@/components/sessions/session-state";

export function ClaimScreen() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const inspect = useMutation(api.sessions.inspectClaim);
  const claim = useMutation(api.sessions.claim);
  const [state, setState] = useState<SessionViewState>("ready");
  const [message, setMessage] = useState<string>();

  if (isLoading) return <ClaimForm state="loading" />;

  return (
    <ClaimForm
      state={state}
      message={message}
      onSubmit={async (token) => {
        setState("loading");
        try {
          const checked = await inspect({ token });
          if (checked.status !== "valid") {
            setMessage(checked.message);
            setState(checked.status === "expired" ? "expired" : checked.status === "reused" ? "reused" : "error");
            return;
          }
          if (!isAuthenticated) {
            setMessage("Sign in with the registration email, then claim this registration.");
            setState("error");
            return;
          }
          const result = await claim({ token });
          if (result.status === "claimed") {
            setMessage("Registration claimed on this account.");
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
          setMessage("The claim could not be completed.");
          setState("error");
        }
      }}
    />
  );
}
