"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { SignUpForm } from "@/components/auth/sign-up-form";
import type { AuthState } from "@/components/auth/status-panel";
import { signUpMessage } from "@/lib/auth-errors";

export function SignUpScreen() {
  const { signUp, pending } = useSignUpWithUsernamePassword(api.auth);
  const complete = useMutation(api.accounts.completeStudentSignup);
  const router = useRouter();
  const [state, setState] = useState<AuthState>("empty");
  const [message, setMessage] = useState<string>();

  return (
    <SignUpForm
      state={pending ? "loading" : state}
      message={message}
      pending={pending}
      onSubmit={async ({ name, email, password }) => {
        setState("loading");
        const result = await signUp({ username: email, password });
        if (result.status !== "complete") {
          const error = result.userError;
          setMessage(
            signUpMessage(
              error.error,
              "minimumLength" in error ? error.minimumLength : "maximumLength" in error ? error.maximumLength : undefined,
            ),
          );
          setState("error");
          return;
        }
        const finished = await complete({ email, displayName: name });
        if (finished.status === "active") {
          setState("success");
          router.push("/onboarding");
          return;
        }
        if (finished.status === "permission-denied") {
          setState("permission-denied");
          return;
        }
        setMessage(finished.status === "error" ? finished.message : "Sign in to finish this account.");
        setState(finished.status === "unauthenticated" ? "incomplete" : "error");
      }}
    />
  );
}
