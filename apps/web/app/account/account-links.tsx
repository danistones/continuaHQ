"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export function AccountLinks() {
  const account = useQuery(api.accounts.current);
  if (!account || account.status !== "active") return null;
  const staff = account.permissions.includes("staff.access");
  const owner = account.permissions.includes("owner.dashboard");
  const invites = account.permissions.includes("invitations.manage");
  const sessions = account.permissions.includes("sessions.manage");
  return (
    <p className="mt-4 flex flex-col gap-2 text-sm">
      <a className="font-medium text-fu-accent" href="/sessions">
        Information sessions
      </a>
      {sessions ? (
        <a className="font-medium text-fu-accent" href="/staff/sessions">
          Session dashboard
        </a>
      ) : null}
      {staff ? (
        <a className="font-medium text-fu-accent" href="/staff">
          Staff area
        </a>
      ) : null}
      {invites ? (
        <a className="font-medium text-fu-accent" href="/invitations">
          Staff invitations
        </a>
      ) : null}
      {owner ? (
        <a className="font-medium text-fu-accent" href="/owner">
          Owner area
        </a>
      ) : null}
    </p>
  );
}
