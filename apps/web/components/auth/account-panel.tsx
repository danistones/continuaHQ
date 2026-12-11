"use client";

import { StatusPanel } from "./status-panel";
import { AuthButton, AuthField } from "./fields";
import { useState, type FormEvent } from "react";

export function AccountPanel({
  state,
  email,
  displayName,
  roleLabel,
  permissions,
  onComplete,
  onSignOut,
}: {
  state: "loading" | "empty" | "success" | "error" | "incomplete" | "permission-denied" | "ready";
  email?: string;
  displayName?: string;
  roleLabel?: string;
  permissions?: string[];
  onComplete?: (displayName: string, email: string) => Promise<void> | void;
  onSignOut?: () => Promise<void> | void;
}) {
  const [name, setName] = useState(displayName ?? "");
  const [mail, setMail] = useState(email ?? "");

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading the account">
        Reading the signed-in account.
      </StatusPanel>
    );
  }
  if (state === "empty") {
    return (
      <StatusPanel state="empty" title="No account is signed in">
        Sign in to see this account.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel state="error" title="The account could not be loaded">
        Try again. If this continues, sign in again.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="This account cannot be opened">
        Sign in with an account that belongs to you.
      </StatusPanel>
    );
  }
  if (state === "incomplete") {
    async function submit(event: FormEvent) {
      event.preventDefault();
      await onComplete?.(name.trim(), mail.trim());
    }
    return (
      <div className="flex flex-col gap-4">
        <StatusPanel state="incomplete" title="Finish setting up this account">
          Add the name and email for this student account.
        </StatusPanel>
        <form className="flex flex-col gap-4" method="post" onSubmit={submit}>
          <AuthField id="complete-name" label="Name" value={name} onChange={(event) => setName(event.target.value)} required />
          <AuthField id="complete-email" label="Email" type="email" value={mail} onChange={(event) => setMail(event.target.value)} required />
          <AuthButton>Save account</AuthButton>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <StatusPanel state="success" title={state === "ready" ? "Account ready" : "Account ready"}>
        <span className="flex flex-col gap-1">
          <span>{displayName || "Account"}</span>
          <span>{roleLabel ?? "Role pending"}</span>
          {email ? <span>{email}</span> : null}
        </span>
      </StatusPanel>
      <div className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 text-sm text-fu-body">
        {(permissions ?? []).length === 0 ? (
          <p>No permissions are assigned yet.</p>
        ) : (
          (permissions ?? []).map((permission) => <p key={permission}>{permission}</p>)
        )}
      </div>
      {onSignOut ? (
        <AuthButton type="button" onClick={() => void onSignOut()}>
          Sign out
        </AuthButton>
      ) : null}
    </div>
  );
}
