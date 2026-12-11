"use client";

import { AuthButton, AuthField } from "@/components/auth/fields";
import { SessionStatus } from "./session-status";
import type { SessionViewState } from "./session-state";

export function ClaimForm({
  state,
  message,
  defaultToken,
  onSubmit,
}: {
  state: SessionViewState;
  message?: string;
  defaultToken?: string;
  onSubmit?: (token: string) => Promise<void> | void;
}) {
  if (state === "loading" || state === "permission-denied") {
    return <SessionStatus state={state} message={message} />;
  }

  return (
    <div className="session-motion flex flex-col gap-4">
      {state !== "ready" ? <SessionStatus state={state} message={message} /> : null}
      <form
        className="flex max-w-lg flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          void onSubmit?.(String(data.get("token") ?? ""));
        }}
      >
        <AuthField
          id="claim-token"
          name="token"
          label="Claim token"
          defaultValue={defaultToken}
          autoComplete="one-time-code"
          required
        />
        <AuthButton>Claim this registration</AuthButton>
      </form>
      <p className="text-sm leading-6 text-fu-body">
        Sign in with the email used at registration. A claim keeps that registration on the same person.
      </p>
    </div>
  );
}
