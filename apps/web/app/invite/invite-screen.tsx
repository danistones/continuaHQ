"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConvexAuth } from "convex/react";
import { useMutation } from "convex/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { api } from "../../../../convex/_generated/api";
import { InviteForm } from "@/components/auth/invite-form";
import type { AuthState } from "@/components/auth/status-panel";
import { signUpMessage } from "@/lib/auth-errors";

export function InviteScreen() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signUp } = useSignUpWithUsernamePassword(api.auth);
  const { signIn } = useSignInWithUsernamePassword(api.auth);
  const accept = useMutation(api.invitations.accept);
  const check = useMutation(api.invitations.check);
  const previewInvitation = useMutation(api.invitations.preview);
  const router = useRouter();
  const [state, setState] = useState<AuthState>("empty");
  const [message, setMessage] = useState<string>();
  const [preview, setPreview] = useState<{
    roleLabel: string;
    institutionName: string | null;
    expiresAt: number;
  } | null>(null);
  const [acceptedRole, setAcceptedRole] = useState<string>();

  function applyInviteStatus(status: string, nextMessage?: string) {
    setMessage(nextMessage);
    setPreview(null);
    if (status === "expired") setState("expired");
    else if (status === "permission-denied") setState("permission-denied");
    else if (status === "incomplete") setState("incomplete");
    else setState("error");
  }

  if (isLoading) {
    return <InviteForm state="loading" needsAccount={!isAuthenticated} />;
  }

  return (
    <InviteForm
      state={state}
      message={message}
      preview={preview}
      acceptedRole={acceptedRole}
      needsAccount={!isAuthenticated}
      onPreview={async (token) => {
        const lookedUp = await previewInvitation({ token });
        if (lookedUp.status === "valid") {
          setPreview({
            roleLabel: lookedUp.roleLabel,
            institutionName: lookedUp.institutionName,
            expiresAt: lookedUp.expiresAt,
          });
          if (state === "empty") setState("idle");
          return;
        }
        applyInviteStatus(lookedUp.status, lookedUp.message);
      }}
      onSubmit={async ({ name, email, password, token }) => {
        setState("loading");
        const checked = await check({ token, email: email || undefined });
        if (checked.status !== "valid") {
          applyInviteStatus(checked.status, checked.message);
          return;
        }
        setPreview({
          roleLabel: checked.roleLabel,
          institutionName: checked.institutionName,
          expiresAt: checked.expiresAt,
        });
        if (!isAuthenticated) {
          const created = await signUp({ username: email, password });
          if (created.status !== "complete") {
            if (created.userError.error === "USERNAME_TAKEN") {
              const signedIn = await signIn({ username: email, password });
              if (signedIn.status !== "complete") {
                setMessage("Sign in with the invited email, then accept the invitation.");
                setState("error");
                return;
              }
            } else {
              const error = created.userError;
              setMessage(
                signUpMessage(
                  error.error,
                  "minimumLength" in error ? error.minimumLength : undefined,
                ),
              );
              setState("error");
              return;
            }
          }
        }
        const result = await accept({ token, displayName: name });
        if (result.status === "accepted") {
          setAcceptedRole(result.roleLabel);
          setState("success");
          router.push("/account");
          return;
        }
        if (result.status === "expired") {
          applyInviteStatus("expired", result.message);
          return;
        }
        if (result.status === "permission-denied") {
          setMessage(result.message);
          setState("permission-denied");
          return;
        }
        if (result.status === "incomplete") {
          setMessage(result.message);
          setState("incomplete");
          return;
        }
        if (result.status === "unauthenticated") {
          setMessage("Create the account or sign in, then accept the invitation.");
          setState("incomplete");
          return;
        }
        setMessage(result.message);
        setState("error");
      }}
    />
  );
}
