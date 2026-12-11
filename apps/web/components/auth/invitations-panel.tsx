"use client";

import { useState, type FormEvent } from "react";
import { AuthButton, AuthField } from "./fields";
import { StatusPanel } from "./status-panel";

export function InvitationsPanel({
  state,
  invitations = [],
  institutions = [],
  createdToken,
  message,
  onCreate,
}: {
  state: "loading" | "empty" | "success" | "error" | "incomplete" | "permission-denied" | "ready";
  invitations?: Array<{ id: string; email: string; roleKey: string; status: string }>;
  institutions?: Array<{ id: string; name: string }>;
  createdToken?: string;
  message?: string;
  onCreate?: (input: { email: string; role: string; institutionId: string }) => Promise<void> | void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("counselor");
  const [institutionId, setInstitutionId] = useState(institutions[0]?.id ?? "");

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading invitations">
        Reading pending staff invitations.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="Invitations are limited to staff">
        This account cannot manage invitations.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel state="error" title="Invitations could not be loaded">
        {message ?? "Try again."}
      </StatusPanel>
    );
  }
  if (state === "incomplete") {
    return (
      <StatusPanel state="incomplete" title="Finish the account before inviting staff">
        Complete account setup, then return to invitations.
      </StatusPanel>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    await onCreate?.({ email: email.trim(), role, institutionId });
  }

  return (
    <div className="flex flex-col gap-4">
      {state === "empty" || invitations.length === 0 ? (
        <StatusPanel state="empty" title="No invitations yet">
          Invite a counselor, program director, program coordinator, or program admin.
        </StatusPanel>
      ) : null}
      {state === "success" ? (
        <StatusPanel state="success" title="Invitation created">
          Email is not sent. Share this code once: {createdToken ?? "shown after creation"}
        </StatusPanel>
      ) : null}
      {invitations.length > 0 ? (
        <div className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 text-sm text-fu-body">
          {invitations.map((invitation) => (
            <p key={invitation.id}>
              {invitation.email}, {invitation.roleKey}, {invitation.status}
            </p>
          ))}
        </div>
      ) : null}
      <form className="flex flex-col gap-4" method="post" onSubmit={submit}>
        <AuthField id="invite-create-email" label="Staff email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <label htmlFor="invite-role" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
          Role
          <select
            id="invite-role"
            className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="counselor">Counselor</option>
            <option value="program_director">Program director</option>
            <option value="program_coordinator">Program coordinator</option>
            <option value="program_admin">Program admin</option>
            <option value="founder">Founder</option>
          </select>
        </label>
        <label htmlFor="invite-institution" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
          Institution
          <select
            id="invite-institution"
            className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
            value={institutionId}
            onChange={(event) => setInstitutionId(event.target.value)}
          >
            <option value="">No institution</option>
            {institutions.map((institution) => (
              <option key={institution.id} value={institution.id}>
                {institution.name}
              </option>
            ))}
          </select>
        </label>
        <AuthButton>Create invitation</AuthButton>
      </form>
    </div>
  );
}
