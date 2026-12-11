"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { InvitationsPanel } from "@/components/auth/invitations-panel";
import type { RoleKey } from "../../../../convex/lib/roles";

export function InvitationsScreen() {
  const list = useQuery(api.invitations.list);
  const institutions = useQuery(api.invitations.listInstitutions);
  const create = useMutation(api.invitations.create);
  const revoke = useMutation(api.invitations.revoke);
  const [createdToken, setCreatedToken] = useState<string>();
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState(false);

  if (list === undefined || institutions === undefined) {
    return <InvitationsPanel state="loading" />;
  }
  if (list.status === "permission-denied" || institutions.status === "permission-denied") {
    return <InvitationsPanel state="permission-denied" />;
  }
  if (list.status === "incomplete" || institutions.status === "incomplete") {
    return <InvitationsPanel state="incomplete" />;
  }
  if (list.status === "unauthenticated" || institutions.status === "unauthenticated") {
    return <InvitationsPanel state="permission-denied" />;
  }
  if (list.status !== "ready" || institutions.status !== "ready") {
    return <InvitationsPanel state="error" message={error} />;
  }

  return (
    <InvitationsPanel
      state={error ? "ready" : created ? "success" : list.invitations.length === 0 ? "empty" : "ready"}
      invitations={list.invitations.map((row) => ({
        id: row.id,
        email: row.email,
        roleKey: row.roleKey,
        roleLabel: row.roleLabel,
        status: row.status,
        expiresAt: row.expiresAt,
        institutionName: row.institutionName,
      }))}
      institutions={institutions.institutions.map((row) => ({ id: row.id, name: row.name }))}
      createdToken={createdToken}
      message={error}
      allowFounder={list.allowFounder}
      onRevoke={async (invitationId) => {
        const result = await revoke({
          invitationId: invitationId as (typeof list.invitations)[number]["id"],
        });
        if (result.status === "revoked") {
          setError(undefined);
          setCreated(false);
          return;
        }
        setCreated(false);
        setError(result.status === "error" ? result.message : "This account cannot revoke that invitation.");
      }}
      onCreate={async ({ email, role, institutionId }) => {
        const result = await create({
          email,
          role: role as RoleKey,
          institutionId: institutionId
            ? (institutionId as (typeof institutions.institutions)[number]["id"])
            : undefined,
        });
        if (result.status === "created") {
          setCreatedToken(result.token);
          setCreated(true);
          setError(undefined);
          return;
        }
        setCreated(false);
        setError(result.status === "error" ? result.message : "This account cannot create invitations.");
      }}
    />
  );
}
