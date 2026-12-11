"use client";

import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import { api } from "../../../../convex/_generated/api";
import { AccountPanel } from "@/components/auth/account-panel";
import { RoleDisplay } from "@/components/auth/role-display";
import { ROLE_LABELS, type RoleKey } from "../../../../convex/lib/roles";

export function AccountScreen() {
  const account = useQuery(api.accounts.current);
  const role = useQuery(api.memberships.myRole);
  const complete = useMutation(api.accounts.completeStudentSignup);
  const { signOut } = useAuthActions();
  const router = useRouter();

  if (account === undefined) {
    return <AccountPanel state="loading" />;
  }
  if (account.status === "unauthenticated") {
    return <AccountPanel state="empty" />;
  }
  if (account.status === "incomplete") {
    return (
      <AccountPanel
        state="incomplete"
        email={account.login ?? account.email}
        displayName={account.displayName}
        onComplete={async (displayName, email) => {
          await complete({ displayName, email });
        }}
      />
    );
  }

  const roleLabel = account.roleKey ? ROLE_LABELS[account.roleKey as RoleKey] : undefined;
  return (
    <div className="flex flex-col gap-4">
      <AccountPanel
        state="ready"
        email={account.email}
        displayName={account.displayName}
        roleLabel={roleLabel}
        permissions={account.permissions}
        onSignOut={async () => {
          await signOut();
          router.push("/sign-in");
        }}
      />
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
      {role?.status === "unauthenticated" ? <RoleDisplay state="permission-denied" /> : null}
    </div>
  );
}
