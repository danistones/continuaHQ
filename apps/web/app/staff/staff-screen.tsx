"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { StatusPanel } from "@/components/auth/status-panel";
import { RoleDisplay } from "@/components/auth/role-display";
import { ROLE_LABELS, type RoleKey } from "../../../../convex/lib/roles";

export function StaffScreen() {
  const staff = useQuery(api.accounts.staffHome);
  const role = useQuery(api.memberships.myRole);
  if (staff === undefined) {
    return (
      <StatusPanel state="loading" title="Loading staff access">
        Checking the staff permission for this account.
      </StatusPanel>
    );
  }
  if (staff.status === "unauthenticated") {
    return (
      <StatusPanel state="empty" title="No staff session">
        Sign in with an invited staff account.
      </StatusPanel>
    );
  }
  if (staff.status === "incomplete") {
    return (
      <StatusPanel state="incomplete" title="Finish the account first">
        Complete account setup before opening staff features.
      </StatusPanel>
    );
  }
  if (staff.status === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="Staff features are closed to this account">
        Student accounts cannot open staff features.
      </StatusPanel>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <StatusPanel state="success" title="Staff access is available">
        Signed in as {ROLE_LABELS[staff.roleKey as RoleKey]}. Staff roles currently include every staff permission.
      </StatusPanel>
      {role === undefined ? <RoleDisplay state="loading" /> : null}
      {role?.status === "ready" ? (
        <RoleDisplay
          state="ready"
          roleLabel={role.roleLabel}
          institutionName={role.institutionName}
          membershipStatus={role.membershipStatus}
          permissions={role.permissions}
        />
      ) : null}
      {role?.status === "empty" ? <RoleDisplay state="empty" /> : null}
      {role?.status === "incomplete" ? <RoleDisplay state="incomplete" /> : null}
    </div>
  );
}
