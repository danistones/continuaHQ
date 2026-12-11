"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { MembershipAdmin } from "@/components/auth/membership-admin";
import type { RoleKey } from "../../../../convex/lib/roles";

export function MembershipsScreen() {
  const list = useQuery(api.memberships.list);
  const changeRole = useMutation(api.memberships.changeRole);
  const revoke = useMutation(api.memberships.revoke);
  const restore = useMutation(api.memberships.restore);
  const [message, setMessage] = useState<string>();
  const [updated, setUpdated] = useState(false);
  const [failed, setFailed] = useState(false);

  if (list === undefined) return <MembershipAdmin state="loading" />;
  if (list.status === "permission-denied" || list.status === "unauthenticated") {
    return <MembershipAdmin state="permission-denied" />;
  }
  if (list.status === "incomplete") return <MembershipAdmin state="incomplete" />;
  if (list.status !== "ready") return <MembershipAdmin state="error" />;

  const members = list.members.map((row) => ({
    id: row.id,
    displayName: row.displayName,
    email: row.email,
    roleKey: row.roleKey,
    roleLabel: row.roleLabel,
    institutionName: row.institutionName,
    status: row.status,
    isSelf: row.isSelf,
  }));

  return (
    <MembershipAdmin
      state={failed ? "error" : updated ? "success" : members.length === 0 ? "empty" : "ready"}
      members={members}
      message={message}
      onChangeRole={async (membershipId, role) => {
        const result = await changeRole({
          membershipId: membershipId as (typeof list.members)[number]["id"],
          role: role as RoleKey,
        });
        if (result.status === "changed") {
          setFailed(false);
          setUpdated(true);
          setMessage("The staff role is saved. Permission records follow the new role.");
          return;
        }
        setUpdated(false);
        setFailed(true);
        setMessage(
          "message" in result ? result.message : "This account cannot change that membership.",
        );
      }}
      onRevoke={async (membershipId) => {
        const result = await revoke({
          membershipId: membershipId as (typeof list.members)[number]["id"],
        });
        if (result.status === "revoked") {
          setFailed(false);
          setUpdated(true);
          setMessage("Staff access is revoked. The membership stays on record.");
          return;
        }
        setUpdated(false);
        setFailed(true);
        setMessage("message" in result ? result.message : "This account cannot revoke that membership.");
      }}
      onRestore={async (membershipId) => {
        const result = await restore({
          membershipId: membershipId as (typeof list.members)[number]["id"],
        });
        if (result.status === "restored") {
          setFailed(false);
          setUpdated(true);
          setMessage("Staff access is restored.");
          return;
        }
        setUpdated(false);
        setFailed(true);
        setMessage("message" in result ? result.message : "This account cannot restore that membership.");
      }}
    />
  );
}
