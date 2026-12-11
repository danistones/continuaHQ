"use client";

import { useState, type FormEvent } from "react";
import { AuthButton, AuthField } from "./fields";
import { StatusPanel, type AuthState } from "./status-panel";

export function SignInForm({
  state = "idle",
  message,
  pending = false,
  audience = "student",
  onSubmit,
}: {
  state?: AuthState;
  message?: string;
  pending?: boolean;
  audience?: "student" | "staff";
  onSubmit?: (email: string, password: string) => Promise<void> | void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localState, setLocalState] = useState<AuthState>("idle");
  const view = state === "idle" ? localState : state;
  const busy = pending || view === "loading";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setLocalState("incomplete");
      return;
    }
    setLocalState("loading");
    await onSubmit?.(email.trim(), password);
  }

  return (
    <div className="flex flex-col gap-4">
      {view === "loading" ? (
        <StatusPanel state="loading" title="Signing in">
          Checking this email and password.
        </StatusPanel>
      ) : null}
      {view === "empty" ? (
        <StatusPanel state="empty" title="No account is signed in">
          Enter the email and password for this account.
        </StatusPanel>
      ) : null}
      {view === "error" ? (
        <StatusPanel state="error" title="Sign-in failed">
          {message ?? "The email or password did not match."}
        </StatusPanel>
      ) : null}
      {view === "incomplete" ? (
        <StatusPanel state="incomplete" title="Email and password are required">
          Fill in both fields, then try again.
        </StatusPanel>
      ) : null}
      {view === "permission-denied" ? (
        <StatusPanel state="permission-denied" title="This account cannot sign in here">
          {message ?? "Staff accounts are invited. Students create an account from the landing page."}
        </StatusPanel>
      ) : null}
      {view === "success" ? (
        <StatusPanel state="success" title="Signed in">
          Opening the account.
        </StatusPanel>
      ) : null}

      <form className="flex flex-col gap-4" method="post" onSubmit={submit}>
        <AuthField
          id={audience === "staff" ? "staff-email" : "email"}
          label="Email"
          name="username"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={busy}
          required
        />
        <AuthField
          id={audience === "staff" ? "staff-password" : "password"}
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={busy}
          required
        />
        <AuthButton disabled={busy}>{busy ? "Signing in…" : "Sign in"}</AuthButton>
      </form>
      <p className="text-sm text-fu-muted">
        {audience === "staff"
          ? "Staff accounts are created from an invitation."
          : "Students create an account from the landing page."}
      </p>
    </div>
  );
}
