"use client";

import { useId, useState } from "react";
import { Icon } from "@ingot/icons";
import { AuthButton, selectClassName } from "./fields";
import { StatusPanel } from "./status-panel";

export type MembershipRow = {
  id: string;
  displayName: string;
  email: string;
  roleKey: string;
  roleLabel: string;
  institutionName: string | null;
  status: "active" | "revoked";
  isSelf: boolean;
};

export type MembershipAdminState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied"
  | "ready";

const STAFF_ROLE_OPTIONS = [
  { key: "counselor", label: "Counselor" },
  { key: "program_director", label: "Program director" },
  { key: "program_coordinator", label: "Program coordinator" },
  { key: "program_admin", label: "Program admin" },
];

export function MembershipAdmin({
  state,
  members = [],
  message,
  onChangeRole,
  onRevoke,
  onRestore,
}: {
  state: MembershipAdminState;
  members?: MembershipRow[];
  message?: string;
  onChangeRole?: (membershipId: string, role: string) => Promise<void> | void;
  onRevoke?: (membershipId: string) => Promise<void> | void;
  onRestore?: (membershipId: string) => Promise<void> | void;
}) {
  const filterId = useId();
  const [query, setQuery] = useState("");
  const [pendingId, setPendingId] = useState<string>();

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading memberships">
        Reading staff memberships for this institution.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="Memberships are limited to staff">
        This account cannot manage memberships.
      </StatusPanel>
    );
  }
  if (state === "error" && members.length === 0) {
    return (
      <StatusPanel state="error" title="Memberships could not be updated">
        {message ?? "Try again."}
      </StatusPanel>
    );
  }
  if (state === "incomplete") {
    return (
      <StatusPanel state="incomplete" title="Finish the account before managing memberships">
        Complete account setup, then return to memberships.
      </StatusPanel>
    );
  }

  const visible = members.filter((member) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      member.displayName.toLowerCase().includes(needle) ||
      member.email.toLowerCase().includes(needle) ||
      member.roleLabel.toLowerCase().includes(needle)
    );
  });

  async function run(id: string, action: () => Promise<void> | void) {
    setPendingId(id);
    try {
      await action();
    } finally {
      setPendingId(undefined);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {state === "error" ? (
        <StatusPanel state="error" title="Memberships could not be updated">
          {message ?? "Try again."}
        </StatusPanel>
      ) : null}
      {state === "success" ? (
        <StatusPanel state="success" title="Membership updated">
          {message ?? "The membership change is saved."}
        </StatusPanel>
      ) : null}
      {state === "empty" || members.length === 0 ? (
        <StatusPanel state="empty" title="No staff memberships">
          Invite a counselor, program director, program coordinator, or program admin.
        </StatusPanel>
      ) : (
        <>
          <label htmlFor={filterId} className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
            Filter memberships
            <input
              id={filterId}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
              placeholder="Name, email, or role"
            />
          </label>
          {visible.length === 0 ? (
            <StatusPanel state="empty" title="No memberships match this filter">
              Clear the filter to see every staff membership.
            </StatusPanel>
          ) : (
            <ul className="flex flex-col gap-3">
              {visible.map((member) => {
                const roleSelectId = `membership-role-${member.id}`;
                const locked = member.isSelf || member.roleKey === "founder" || member.status !== "active";
                return (
                  <li
                    key={member.id}
                    className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-medium text-fu-ink">
                          <Icon name="user" size={16} />
                          <span className="truncate">{member.displayName}</span>
                        </p>
                        <p className="mt-1 break-all text-sm text-fu-body">{member.email}</p>
                        <p className="mt-1 text-sm text-fu-body">
                          {member.roleLabel}
                          {member.institutionName ? ` · ${member.institutionName}` : ""}
                          {member.status === "revoked" ? " · Revoked" : " · Active"}
                          {member.isSelf ? " · You" : ""}
                        </p>
                      </div>
                    </div>
                    {member.roleKey === "founder" ? (
                      <p className="mt-3 text-sm text-fu-body">The founder membership stays as it is.</p>
                    ) : (
                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                        <label
                          htmlFor={roleSelectId}
                          className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium text-fu-ink"
                        >
                          Role for {member.displayName}
                          <select
                            id={roleSelectId}
                            className={selectClassName}
                            defaultValue={member.roleKey}
                            disabled={locked || pendingId === member.id || !onChangeRole}
                            onChange={(event) => {
                              const role = event.target.value;
                              if (role === member.roleKey) return;
                              void run(member.id, () => onChangeRole?.(member.id, role));
                            }}
                          >
                            {STAFF_ROLE_OPTIONS.map((role) => (
                              <option key={role.key} value={role.key}>
                                {role.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        {member.status === "active" ? (
                          <AuthButton
                            type="button"
                            tone="quiet"
                            disabled={member.isSelf || pendingId === member.id || !onRevoke}
                            onClick={() => void run(member.id, () => onRevoke?.(member.id))}
                          >
                            {pendingId === member.id ? "Saving…" : "Revoke access"}
                          </AuthButton>
                        ) : (
                          <AuthButton
                            type="button"
                            tone="quiet"
                            disabled={pendingId === member.id || !onRestore}
                            onClick={() => void run(member.id, () => onRestore?.(member.id))}
                          >
                            {pendingId === member.id ? "Saving…" : "Restore access"}
                          </AuthButton>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
