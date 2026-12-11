"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export function AccountLinks() {
  const account = useQuery(api.accounts.current);
  if (!account || account.status !== "active") return null;
  const staff = account.permissions.includes("staff.access");
  const owner = account.permissions.includes("owner.dashboard");
  const invites = account.permissions.includes("invitations.manage");
  const review = account.permissions.includes("transcripts.review");
  const own = account.roleKey === "student";
  if (!staff && !owner && !invites && !own) return null;
  return (
    <p className="mt-4 flex flex-col gap-2 text-sm">
      {own ? (
        <a className="font-medium text-fu-accent" href="/transcripts">
          Transcript deliveries
        </a>
      ) : null}
      {staff ? (
        <a className="font-medium text-fu-accent" href="/staff">
          Staff area
        </a>
      ) : null}
      {review ? (
        <a className="font-medium text-fu-accent" href="/staff/transcripts">
          Transcript intake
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
