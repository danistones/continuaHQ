"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export function AccountLinks() {
  const account = useQuery(api.accounts.current);
  if (!account || account.status !== "active") return null;
  const staff = account.permissions.includes("staff.access");
  const owner = account.permissions.includes("owner.dashboard");
  const invites = account.permissions.includes("invitations.manage");
  const messages = account.permissions.includes("messages.read");
  if (!staff && !owner && !invites && !messages) return null;
  return (
    <p className="mt-4 flex flex-col gap-2 text-sm">
      {messages ? (
        <a className="font-medium text-fu-accent" href="/messages">
          {staff ? "Program inbox" : "Program messages"}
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
