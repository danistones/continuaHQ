import { SessionPending } from "../auth/SessionPending";
import { useState } from "react";
import { useClerk, useSignIn, useSignUp } from "@clerk/react";
import { useAction, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Button } from "../ui";
import { AccessForm } from "../auth/AccessForm";
import { checkInEmail } from "../auth/clerkEmail";
import { Confirmation, DetailsForm, StudentFrame } from "./Student";
import { Unavailable, useToken, type Receipt } from "./shared";

function Verification() {
  const { signIn } = useSignIn(),
    { signUp } = useSignUp();
  const [email, changeEmail] = useState("");
  return (
    <AccessForm
      checkIn
      intent="sign-in"
      email={email}
      changeEmail={changeEmail}
      switchMode={() => {}}
      client={checkInEmail(signIn, signUp)}
      challenge={<div id="clerk-captcha" />}
    />
  );
}
function Screen({ token, signedIn }: { token: string; signedIn: boolean }) {
  const info = useQuery(api.infoSessions.show, { token });
  const brand = useQuery(api.collegeBrands.forSession, { token });
  const session =
    info && brand === undefined ? undefined : info && { ...info, brand };
  const data = useQuery(
    api.infoSessions.mine,
    signedIn && session ? { token } : "skip",
  );
  const submit = useAction(api.infoSessions.checkIn);
  const { signOut } = useClerk();
  const [saved, setSaved] = useState<Receipt>();
  if (session === null || data === null) return <Unavailable />;
  if (!session || (signedIn && !data)) return <SessionPending />;
  const receipt =
    data?.kind === "receipt" ? data.receipt : signedIn ? saved : undefined;
  return (
    <StudentFrame
      session={session}
      receipt={receipt}
      recovery={!signedIn && <Verification />}
      tools={
        signedIn && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void signOut({ redirectUrl: "/check-in#" + token })}
          >
            Sign out
          </Button>
        )
      }
    >
      {receipt ? (
        <Confirmation
          receipt={receipt}
          done={() => location.assign("/student")}
        />
      ) : data?.kind === "form" ? (
        <DetailsForm
          session={session}
          data={data}
          key={data.revision}
          submit={async (answers) => {
            setSaved(await submit({ token, ...answers }));
          }}
        />
      ) : (
        <Verification />
      )}
    </StudentFrame>
  );
}
export default function CheckIn({ signedIn }: { signedIn: boolean }) {
  const token = useToken();
  if (!/^[a-f0-9]{32}$/.test(token)) return <Unavailable />;
  return <Screen key={token} token={token} signedIn={signedIn} />;
}
