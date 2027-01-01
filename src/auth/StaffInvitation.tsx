import { SessionPending } from "./SessionPending";
import { useEffect, useState } from "react";
import { useAuth, useClerk, useSignUp } from "@clerk/react";
import { Button } from "../ui";
import { AccessFrame } from "./AccessFrame";

// The server resolves the invitation after Clerk creates the session.
export function StaffInvitation({ ticket }: { ticket: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const { signUp } = useSignUp();
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    history.replaceState(history.state, "", location.pathname);
  }, []);
  async function accept() {
    setBusy(true);
    setFailed(false);
    try {
      if (signUp.status !== "complete") {
        const result = await signUp.ticket({ ticket });
        if (result.error || String(signUp.status) !== "complete") throw Error();
      }
      const result = await signUp.finalize({
        navigate: ({ session, decorateUrl }) => {
          if (session.currentTask) throw Error();
          location.replace(decorateUrl("/staff"));
        },
      });
      if (result.error) throw Error();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  if (!isLoaded) return <SessionPending />;
  return (
    <AccessFrame intent="sign-up">
      <section className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm">
        <h1>Staff invitation</h1>
        {isSignedIn ? (
          <>
            <p>
              You’re already signed in. Sign out first, then reopen the email to
              accept with the invited account.
            </p>
            <Button onClick={() => void signOut({ redirectUrl: "/sign-in" })}>
              Sign out
            </Button>
          </>
        ) : (
          <>
            <p>
              Accept to sign in with your invited email. Continua will check
              your program access before opening the staff portal.
            </p>
            <div id="clerk-captcha" />
            {failed && (
              <p role="alert">
                The invitation could not be completed. Reopen the original email
                or ask for a new invitation.
              </p>
            )}
            <Button disabled={!isLoaded || busy} onClick={accept}>
              {busy ? "Accepting…" : "Accept invitation"}
            </Button>
            <a href="/sign-in">Already accepted? Sign in</a>
          </>
        )}
      </section>
    </AccessFrame>
  );
}
