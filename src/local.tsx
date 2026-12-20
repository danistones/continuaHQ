import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ClerkLoading, ClerkFailed, ClerkProvider, SignInButton, SignUpButton, useAuth, useClerk } from "@clerk/react";
import { ConvexReactClient, useConvexAuth, useMutation, useQuery } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { api } from "../convex/_generated/api";
import { Badge, Button, Retry, Skeleton } from "./ui";
import "./app.css";

const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const url = import.meta.env.VITE_CONVEX_URL;
const client = key?.startsWith("pk_test_") && url ? new ConvexReactClient(url) : null;

function Failure() {
  return <Retry retry={() => location.reload()}
    detail="Check your connection and make sure the local Convex server is running. Restart with npm run local if needed." />;
}

class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Failure /> : this.props.children; }
}

function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 15000);
    return () => clearTimeout(timer);
  }, []);
  return slow ? <Failure /> : <Skeleton rows={1} />;
}

function Account() {
  const account = useQuery(api.accounts.me);
  const ensure = useMutation(api.accounts.ensure);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (account === null) {
      let active = true;
      void ensure({}).catch(() => { if (active) setFailed(true); });
      return () => { active = false; };
    }
  }, [account, ensure]);
  if (failed) return <Failure />;
  if (!account) return <Waiting />;
  return (
    <div role="status" className="space-y-2">
      <Badge tone="positive">Connected to Convex</Badge>
      <h1>You're signed in</h1>
      <p className="text-fu-body">Your test account was created on {new Date(account.createdAt).toLocaleString()}.
        Sign out and return to check that the date stays the same.</p>
    </div>
  );
}

function Session() {
  const { isLoaded, isSignedIn, sessionId } = useAuth();
  const { signOut } = useClerk();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [failed, setFailed] = useState(false);
  if (!isLoaded) return <Waiting />;
  if (!isSignedIn) return (
    <>
      <h1>Student sign-in</h1>
      <p className="text-fu-body">Use a test account to save your first sign-in date. Your demo applications stay separate.</p>
      <div className="flex flex-wrap gap-3">
        <SignInButton mode="modal"><Button>Sign in</Button></SignInButton>
        <SignUpButton mode="modal"><Button variant="secondary">Create test account</Button></SignUpButton>
      </div>
    </>
  );
  return (
    <>
      <Boundary key={sessionId}>
        {isLoading ? <Waiting /> : isAuthenticated ? <Account /> : <Failure />}
      </Boundary>
      {failed && <p role="alert">Sign-out failed. Check your connection and try again.</p>}
      <Button variant="secondary" onClick={() => {
        setFailed(false);
        void signOut({ redirectUrl: "/local" }).catch(() => setFailed(true));
      }}>Sign out</Button>
    </>
  );
}

document.title = "Local sign-in | Continua";
createRoot(document.getElementById("root")!).render(
  <main className="grid min-h-dvh place-items-center p-4">
    <section className="w-full max-w-md space-y-5 rounded-fu-lg border border-fu-line bg-fu-surface p-6 sm:p-9">
      <div className="flex items-center gap-2">
        <img src="/mark.svg" width="28" height="28" alt="" />
        <strong className="text-lg">Continua</strong>
        <Badge className="ml-auto" tone="accent">Local development</Badge>
      </div>
      {client ? (
        <Boundary>
          <ClerkProvider publishableKey={key} signInFallbackRedirectUrl="/local"
            signUpFallbackRedirectUrl="/local" afterSignOutUrl="/local" telemetry={false}
            localization={{
              signIn: { start: { title: "Sign in to Continua" } },
              signUp: { start: { title: "Create a Continua test account" } },
            }}>
            <ClerkLoading><Waiting /></ClerkLoading>
            <ClerkFailed><Failure /></ClerkFailed>
            <ConvexProviderWithClerk client={client} useAuth={useAuth}>
              <Session />
            </ConvexProviderWithClerk>
          </ClerkProvider>
        </Boundary>
      ) : (
        <>
          <h1>Start local sign-in</h1>
          <p>Stop the demo server and start <code>npm run local</code> from the project folder. Then refresh this page.</p>
        </>
      )}
      <footer className="border-t border-fu-line pt-4 text-sm text-fu-muted">
        Use fictional data only. <a className="underline" href="/demo">Open the interactive demo</a>
      </footer>
    </section>
  </main>,
);
