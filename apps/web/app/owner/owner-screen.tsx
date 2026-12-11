"use client";

import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import { api } from "../../../../convex/_generated/api";
import { OwnerDashboard } from "@/components/owner/owner-dashboard";
import type { OwnerSnapshot } from "@/components/owner/types";

export function OwnerScreen() {
  const snapshot = useQuery(api.owner.snapshot);
  const prepare = useMutation(api.owner.prepare);
  const setFlag = useMutation(api.owner.setFlag);
  const setSwitch = useMutation(api.owner.setSwitch);
  const retryRun = useMutation(api.owner.retryRun);
  const resetDemo = useMutation(api.owner.resetDemo);
  const account = useQuery(api.accounts.current);
  const { signOut } = useAuthActions();
  const router = useRouter();

  const user =
    account && account.status === "active"
      ? {
          name: account.displayName,
          email: account.email,
          initials: account.displayName
            .split(" ")
            .map((part) => part[0] ?? "")
            .join("")
            .slice(0, 2)
            .toUpperCase() || "OW",
        }
      : undefined;

  const actions = {
    onPrepare: () => {
      void prepare({});
    },
    onFlag: (key: string, enabled: boolean) => {
      void setFlag({ key, enabled });
    },
    onSwitch: (key: string, engaged: boolean) => {
      void setSwitch({ key, engaged });
    },
    onRetry: (runKey: string) => {
      void retryRun({ runKey });
    },
    onReset: (confirmation: string) => {
      void resetDemo({ confirmation });
    },
    onSignOut: () => {
      void signOut().then(() => router.push("/sign-in"));
    },
    onAccount: () => router.push("/account"),
  };

  if (snapshot === undefined) {
    return <OwnerDashboard state="loading" user={user} actions={actions} />;
  }
  if (snapshot.status === "incomplete") {
    return (
      <OwnerDashboard
        state="permission-denied"
        message="Finish account setup before opening the owner dashboard."
        user={user}
        actions={actions}
      />
    );
  }
  if (snapshot.status === "unauthenticated" || snapshot.status === "permission-denied") {
    return <OwnerDashboard state="permission-denied" user={user} actions={actions} />;
  }
  if (snapshot.status === "empty") {
    return <OwnerDashboard state="empty" user={user} actions={actions} />;
  }
  if (snapshot.status !== "success") {
    return <OwnerDashboard state="error" message="The owner dashboard returned an unexpected status." user={user} actions={actions} />;
  }

  const data = snapshot as OwnerSnapshot;
  return (
    <OwnerDashboard
      state={data.incompleteCost ? "incomplete" : "success"}
      snapshot={data}
      user={user}
      actions={actions}
    />
  );
}
