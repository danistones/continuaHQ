"use client";

import { useState, type FormEvent } from "react";
import { FieldInput } from "@ingot/axon/FieldInput";
import { AuthButton, AuthField } from "./fields";
import { StatusPanel, type AuthState } from "./status-panel";

export type InvitePreview = {
  roleLabel: string;
  institutionName: string | null;
  expiresAt: number;
};

export function InviteForm({
  state = "idle",
  message,
  pending = false,
  needsAccount = true,
  preview,
  acceptedRole,
  onSubmit,
  onPreview,
}: {
  state?: AuthState;
  message?: string;
  pending?: boolean;
  needsAccount?: boolean;
  preview?: InvitePreview | null;
  acceptedRole?: string;
  onSubmit?: (input: {
    name: string;
    email: string;
    password: string;
    token: string;
  }) => Promise<void> | void;
  onPreview?: (token: string) => Promise<void> | void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [localState, setLocalState] = useState<AuthState>("idle");
  const view =
    localState === "incomplete" && (state === "idle" || state === "empty")
      ? "incomplete"
      : state === "idle"
        ? localState
        : state;
  const busy = pending || view === "loading";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !token.trim() || (needsAccount && (!email.trim() || !password))) {
      setLocalState("incomplete");
      return;
    }
    setLocalState("loading");
    await onSubmit?.({ name: name.trim(), email: email.trim(), password, token: token.trim() });
  }

  return (
    <div className="flex flex-col gap-4">
      {view === "loading" ? (
        <StatusPanel state="loading" title="Accepting the invitation">
          Checking the invitation and assigning the invited role.
        </StatusPanel>
      ) : null}
      {view === "empty" ? (
        <StatusPanel state="empty" title="No invitation entered">
          Enter the invitation code from program staff.
        </StatusPanel>
      ) : null}
      {view === "error" ? (
        <StatusPanel state="error" title="The invitation was not accepted">
          {message ?? "Check the invitation code and try again."}
        </StatusPanel>
      ) : null}
      {view === "expired" ? (
        <StatusPanel state="expired" title="This invitation has expired">
          {message ?? "Ask program staff for a new invitation. The expired code cannot be used."}
        </StatusPanel>
      ) : null}
      {view === "incomplete" ? (
        <StatusPanel state="incomplete" title="Invitation details are incomplete">
          Enter the invited email, a password, your name, and the invitation code.
        </StatusPanel>
      ) : null}
      {view === "permission-denied" ? (
        <StatusPanel state="permission-denied" title="This invitation cannot be used">
          {message ?? "Use the email address the invitation was issued for."}
        </StatusPanel>
      ) : null}
      {view === "success" ? (
        <StatusPanel state="success" title="Invitation accepted">
          {acceptedRole
            ? `This account is now ${acceptedRole}.`
            : "The invited role is now on this account."}
        </StatusPanel>
      ) : null}

      {preview ? (
        <div className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
          <FieldInput label="Invited role" value={preview.roleLabel} />
          <p className="mt-2 text-sm leading-6 text-fu-body">
            {preview.institutionName ?? "Platform invitation"}
            {" · "}
            Expires {new Date(preview.expiresAt).toLocaleDateString("en-US", { timeZone: "UTC" })}
          </p>
        </div>
      ) : null}

      <form className="flex flex-col gap-4" method="post" onSubmit={submit} noValidate>
        <AuthField
          id="invite-name"
          label="Name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={busy}
          required
        />
        {needsAccount ? (
          <>
            <AuthField
              id="invite-email"
              label="Invited email"
              name="username"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={busy}
              required
            />
            <AuthField
              id="invite-password"
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
              required
            />
          </>
        ) : null}
        <AuthField
          id="invite-token"
          label="Invitation code"
          name="token"
          autoComplete="one-time-code"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          onBlur={() => {
            if (token.trim().length >= 8) void onPreview?.(token.trim());
          }}
          disabled={busy}
          required
        />
        <AuthButton disabled={busy}>{busy ? "Accepting…" : "Accept invitation"}</AuthButton>
      </form>
    </div>
  );
}
