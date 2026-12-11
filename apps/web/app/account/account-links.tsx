"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export function AccountLinks() {
  const account = useQuery(api.accounts.current);
  if (!account || account.status !== "active") return null;
  const staff = account.permissions.includes("staff.access");
  const owner = account.permissions.includes("owner.dashboard");
  const invites = account.permissions.includes("invitations.manage");
  const memberships = account.permissions.includes("memberships.manage");
  if (!staff && !owner && !invites && !memberships) return null;
  return (
    <p className="mt-4 flex flex-col gap-2 text-sm">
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
      {memberships ? (
        <a className="font-medium text-fu-accent" href="/memberships">
          Memberships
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
