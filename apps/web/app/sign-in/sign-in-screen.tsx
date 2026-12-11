"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { api } from "../../../../convex/_generated/api";
import { SignInForm } from "@/components/auth/sign-in-form";
import type { AuthState } from "@/components/auth/status-panel";
import { signInMessage } from "@/lib/auth-errors";

export function SignInScreen({ audience }: { audience: "student" | "staff" }) {
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const router = useRouter();
  const [state, setState] = useState<AuthState>("empty");
  const [message, setMessage] = useState<string>();

  return (
    <SignInForm
      audience={audience}
      state={pending ? "loading" : state}
      message={message}
      pending={pending}
      onSubmit={async (email, password) => {
        setState("loading");
        const result = await signIn({ username: email, password });
        if (result.status === "complete") {
          setState("success");
          router.push("/account");
          return;
        }
        const error = result.userError.error;
        setMessage(
          signInMessage(
            error,
            "minimumLength" in result.userError
              ? result.userError.minimumLength
              : "retryAfterMs" in result.userError
                ? result.userError.retryAfterMs
                : undefined,
          ),
        );
        setState("error");
      }}
    />
  );
}
