"use client";

import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import { api } from "../../../../convex/_generated/api";
import { AccountPanel } from "@/components/auth/account-panel";
import { ROLE_LABELS, type RoleKey } from "../../../../convex/lib/roles";

export function AccountScreen() {
  const account = useQuery(api.accounts.current);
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
  );
}
