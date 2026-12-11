"use client";

import { Icon } from "@ingot/icons";
import { FieldInput } from "@ingot/axon/FieldInput";
import { StatusPanel } from "./status-panel";

export type RolePermission = {
  key: string;
  label: string;
  area: string;
  granted: boolean;
};

export type RoleDisplayState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied"
  | "ready";

const ROLE_NOTES: Record<string, string> = {
  Counselor: "Counselors currently hold every staff permission.",
  "Program director": "Program directors currently hold every staff permission.",
  "Program coordinator": "Program coordinators currently hold every staff permission.",
  "Program admin": "Program admins currently hold every staff permission.",
  Student: "Student accounts can read and manage their own account.",
  Founder: "The founder holds every permission, including the owner area.",
};

export function RoleDisplay({
  state,
  roleLabel,
  institutionName,
  membershipStatus,
  permissions = [],
  message,
}: {
  state: RoleDisplayState;
  roleLabel?: string;
  institutionName?: string | null;
  membershipStatus?: "active" | "revoked";
  permissions?: RolePermission[];
  message?: string;
}) {
  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading this role">
        Reading the role and the permission records attached to it.
      </StatusPanel>
    );
  }
  if (state === "empty") {
    return (
      <StatusPanel state="empty" title="No role is assigned">
        This account does not have an active membership yet.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel state="error" title="The role could not be loaded">
        {message ?? "Try again. If this continues, sign in again."}
      </StatusPanel>
    );
  }
  if (state === "incomplete") {
    return (
      <StatusPanel state="incomplete" title="Finish the account to see this role">
        Complete account setup, then return to the role.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="This role cannot be shown">
        {message ?? "Sign in with the account that holds this role."}
      </StatusPanel>
    );
  }

  const granted = permissions.filter((permission) => permission.granted);
  const withheld = permissions.filter((permission) => !permission.granted);
  const note = roleLabel ? ROLE_NOTES[roleLabel] : undefined;

  return (
    <section aria-labelledby="role-display-heading" className="flex flex-col gap-4">
      <StatusPanel state="success" title={state === "ready" ? "Role on this account" : "Role on this account"}>
        <span className="flex flex-col gap-1">
          <span>{roleLabel ?? "Role pending"}</span>
          {institutionName ? <span>{institutionName}</span> : null}
          {membershipStatus === "revoked" ? <span>This membership is revoked.</span> : null}
        </span>
      </StatusPanel>
      <div className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
        <FieldInput label="Role" value={roleLabel ?? "Not assigned"} />
        <p className="mt-3 text-sm leading-6 text-fu-body">
          {note ?? "This role keeps its permission records."} Permission records stay on the role
          so access can later be limited by removing grants.
        </p>
      </div>
      {permissions.length === 0 ? (
        <StatusPanel state="empty" title="No permission records">
          This role has no permission records yet.
        </StatusPanel>
      ) : (
        <div className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
          <h3 id="role-display-heading" className="text-sm font-medium text-fu-ink">
            Permission records
          </h3>
          <ul className="mt-3 flex flex-col gap-2">
            {permissions.map((permission) => (
              <li
                key={permission.key}
                className="flex flex-col gap-1 border-b border-fu-line py-2 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="flex min-w-0 items-start gap-2 text-sm text-fu-ink">
                  <Icon name={permission.granted ? "check" : "lock"} size={16} />
                  <span className="min-w-0">
                    <span className="block font-medium">{permission.label}</span>
                    <span className="block text-fu-muted">{permission.key}</span>
                  </span>
                </span>
                <span className="pl-6 text-sm text-fu-body sm:pl-0">
                  {permission.granted ? "Granted" : "Not granted"}
                  <span className="sr-only"> for {permission.area}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-fu-body">
            {granted.length} granted, {withheld.length} not granted.
          </p>
        </div>
      )}
    </section>
  );
}
