"use client";

import { useState, type FormEvent } from "react";
import { AuthButton, AuthField } from "./fields";
import { StatusPanel, type AuthState } from "./status-panel";

export function SignUpForm({
  state = "idle",
  message,
  pending = false,
  onSubmit,
}: {
  state?: AuthState;
  message?: string;
  pending?: boolean;
  onSubmit?: (input: { name: string; email: string; password: string }) => Promise<void> | void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localState, setLocalState] = useState<AuthState>("idle");
  const view = state === "idle" ? localState : state;
  const busy = pending || view === "loading";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setLocalState("incomplete");
      return;
    }
    setLocalState("loading");
    await onSubmit?.({ name: name.trim(), email: email.trim(), password });
  }

  return (
    <div className="flex flex-col gap-4">
      {view === "loading" ? (
        <StatusPanel state="loading" title="Creating the student account">
          Saving the account. Staff roles are not available here.
        </StatusPanel>
      ) : null}
      {view === "empty" ? (
        <StatusPanel state="empty" title="No details entered yet">
          Add a name, email, and password to create a student account.
        </StatusPanel>
      ) : null}
      {view === "error" ? (
        <StatusPanel state="error" title="The account was not created">
          {message ?? "Check the details and try again."}
        </StatusPanel>
      ) : null}
      {view === "incomplete" ? (
        <StatusPanel state="incomplete" title="Name, email, and password are required">
          Complete every field before creating the account.
        </StatusPanel>
      ) : null}
      {view === "permission-denied" ? (
        <StatusPanel state="permission-denied" title="Staff accounts are invited">
          Program staff cannot create an account from this form.
        </StatusPanel>
      ) : null}
      {view === "success" ? (
        <StatusPanel state="success" title="Student account created">
          The account is ready for onboarding.
        </StatusPanel>
      ) : null}

      <form className="flex flex-col gap-4" method="post" onSubmit={submit}>
        <AuthField
          id="name"
          label="Name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={busy}
          required
        />
        <AuthField
          id="signup-email"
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
          id="signup-password"
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={busy}
          required
        />
        <AuthButton disabled={busy}>{busy ? "Creating account…" : "Create student account"}</AuthButton>
      </form>
    </div>
  );
}
