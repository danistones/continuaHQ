import { SessionPending } from "../auth/SessionPending";
import { checkInKey, clearCheckIn } from "./checkInDraft";
import { useEffect, useState } from "react";
import { useClerk, useSignIn, useSignUp, useAuth } from "@clerk/react";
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
  const [cache, setCache] = useState<{ id: string; key?: string }>();
  const { sessionId: id } = useAuth();
  const draftKey = id && cache?.id === id ? cache.key : undefined;
  useEffect(() => {
    if (!id || !signedIn) return;
    let live = true;
    void checkInKey(id, token)
      .catch(() => undefined)
      .then((key) => {
        if (live) setCache({ id, key });
      });
    return () => {
      live = false;
    };
  }, [id, token, signedIn]);
  useEffect(() => {
    if (!signedIn) clearCheckIn(cache?.key);
    else if (
      data === null ||
      data?.kind === "closed" ||
      data?.kind === "receipt"
    )
      clearCheckIn(draftKey);
  }, [signedIn, data, draftKey, cache]);
  const [saved, setSaved] = useState<Receipt>();
  if (session === null || data === null) return <Unavailable />;
  if (
    !session ||
    (signedIn && (!data || (id && data.kind === "form" && cache?.id !== id)))
  )
    return <SessionPending />;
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
            onClick={() => {
              clearCheckIn(draftKey);
              void signOut({ redirectUrl: "/check-in#" + token });
            }}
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
          key={String(id) + "-" + data.revision}
          draftKey={draftKey}
          submit={async (answers) => {
            setSaved(await submit({ token, ...answers }));
            clearCheckIn(draftKey);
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
