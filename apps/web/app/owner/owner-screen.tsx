"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { StatusPanel } from "@/components/auth/status-panel";

export function OwnerScreen() {
  const owner = useQuery(api.accounts.ownerHome);
  if (owner === undefined) {
    return (
      <StatusPanel state="loading" title="Loading owner access">
        Checking the owner permission for this account.
      </StatusPanel>
    );
  }
  if (owner.status === "unauthenticated") {
    return (
      <StatusPanel state="empty" title="No owner session">
        Sign in with the founder account.
      </StatusPanel>
    );
  }
  if (owner.status === "incomplete") {
    return (
      <StatusPanel state="incomplete" title="Finish the account first">
        Complete account setup before opening the owner area.
      </StatusPanel>
    );
  }
  if (owner.status === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="The owner area is closed to this account">
        Only the founder role can open the owner dashboard.
      </StatusPanel>
    );
  }
  return (
    <StatusPanel state="success" title="Owner access is available">
      The owner dashboard itself is later work. This check confirms the founder permission.
    </StatusPanel>
  );
}
