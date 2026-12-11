"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@ingot/icons";
import { AuthButton, AuthField, selectClassName } from "./fields";
import { StatusPanel } from "./status-panel";

export type InvitationRow = {
  id: string;
  email: string;
  roleKey: string;
  roleLabel?: string;
  status: string;
  expiresAt?: number;
  institutionName?: string | null;
};

const ROLE_LABELS: Record<string, string> = {
  counselor: "Counselor",
  program_director: "Program director",
  program_coordinator: "Program coordinator",
  program_admin: "Program admin",
  founder: "Founder",
};

function statusLabel(status: string): string {
  if (status === "expired") return "Expired";
  if (status === "pending") return "Pending";
  if (status === "accepted") return "Accepted";
  if (status === "revoked") return "Revoked";
  return status;
}

export function InvitationsPanel({
  state,
  invitations = [],
  institutions = [],
  createdToken,
  message,
  allowFounder = false,
  onCreate,
  onRevoke,
}: {
  state: "loading" | "empty" | "success" | "error" | "incomplete" | "permission-denied" | "ready";
  invitations?: InvitationRow[];
  institutions?: Array<{ id: string; name: string }>;
  createdToken?: string;
  message?: string;
  allowFounder?: boolean;
  onCreate?: (input: { email: string; role: string; institutionId: string }) => Promise<void> | void;
  onRevoke?: (invitationId: string) => Promise<void> | void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("counselor");
  const [institutionId, setInstitutionId] = useState(institutions[0]?.id ?? "");
  const [localIncomplete, setLocalIncomplete] = useState(false);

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
      <div className="flex flex-col gap-4">
        <StatusPanel state="error" title="Invitations could not be loaded">
          {message ?? "Try again."}
        </StatusPanel>
      </div>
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
    const needsInstitution = role !== "founder";
    if (!email.trim() || (needsInstitution && !institutionId)) {
      setLocalIncomplete(true);
      return;
    }
    setLocalIncomplete(false);
    await onCreate?.({ email: email.trim(), role, institutionId });
  }

  return (
    <div className="flex flex-col gap-4">
      {localIncomplete ? (
        <StatusPanel state="incomplete" title="Invitation details are incomplete">
          Enter the staff email and, for a staff role, the institution.
        </StatusPanel>
      ) : null}
      {message && state !== "success" ? (
        <StatusPanel state="error" title="The invitation was not saved">
          {message}
        </StatusPanel>
      ) : null}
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
        <ul className="flex flex-col gap-3">
          {invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 text-sm text-fu-body"
            >
              <p className="flex items-center gap-2 font-medium text-fu-ink">
                <Icon name={invitation.status === "expired" ? "calendar" : "mail"} size={16} />
                <span className="min-w-0 break-all">{invitation.email}</span>
              </p>
              <p className="mt-1">
                {invitation.roleLabel ?? ROLE_LABELS[invitation.roleKey] ?? invitation.roleKey}
                {invitation.institutionName ? ` · ${invitation.institutionName}` : ""}
                {" · "}
                {statusLabel(invitation.status)}
                {invitation.expiresAt
                  ? ` · Expires ${new Date(invitation.expiresAt).toLocaleDateString("en-US", { timeZone: "UTC" })}`
                  : ""}
              </p>
              {invitation.status === "expired" ? (
                <p className="mt-2" role="status">
                  This invitation has expired.
                </p>
              ) : null}
              {invitation.status === "pending" && onRevoke ? (
                <div className="mt-3">
                  <AuthButton type="button" tone="quiet" onClick={() => void onRevoke(invitation.id)}>
                    Revoke invitation
                  </AuthButton>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <form className="flex flex-col gap-4" method="post" onSubmit={submit} noValidate>
        <AuthField
          id="invite-create-email"
          label="Staff email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label htmlFor="invite-role" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
          Role
          <select
            id="invite-role"
            className={selectClassName}
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="counselor">Counselor</option>
            <option value="program_director">Program director</option>
            <option value="program_coordinator">Program coordinator</option>
            <option value="program_admin">Program admin</option>
            {allowFounder ? <option value="founder">Founder</option> : null}
          </select>
        </label>
        <label htmlFor="invite-institution" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
          Institution
          <select
            id="invite-institution"
            className={selectClassName}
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
