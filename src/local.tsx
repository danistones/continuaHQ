import type { FunctionReturnType } from "convex/server";
import { TesterBanner } from "./patterns/TesterBanner";
import { BrandMark } from "./BrandMark";
import {
  Component,
  lazy,
  Suspense,
  useSyncExternalStore,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ClerkLoaded,
  ClerkLoading,
  ClerkFailed,
  ClerkProvider,
  useAuth,
  useSignIn,
  useSignUp,
  useClerk,
} from "@clerk/react";
import {
  ConvexReactClient,
  ConvexProviderWithAuth,
  useConvexAuth,
  useMutation,
  useAction,
  useQuery,
} from "convex/react";
import { api } from "../convex/_generated/api";
import { Badge, Button, Retry } from "./ui";
import { SessionPending } from "./auth/SessionPending";
import "./app.css";
import { AccessForm } from "./auth/AccessForm";
import { FormSurface, FormIntro } from "./patterns/Form";
import { AccessFrame } from "./auth/AccessFrame";
import { clerkEmail } from "./auth/clerkEmail";
import type { Intent } from "./auth/emailCode";
import { attendanceCollege, destination } from "./portalRoutes";
import { StaffInvitation } from "./auth/StaffInvitation";
import { StaffPortal } from "./StaffPortal";
import { authOrigin, portal, liveStudent, localStudent } from "./authTarget";
import { StudentPortal } from "./onboarding/flow/local.js";

import { comparisonIntent, studentReturnPath } from "./guideRoutes";
const CheckIn = lazy(() => import("./sessions/CheckIn"));
const CompareRoute = lazy(() => import("./onboarding/CompareRoute"));
const intentQuery = () => comparisonIntent(location.search);
const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const url = import.meta.env.VITE_CONVEX_URL;
const cloud = url?.endsWith(".convex.cloud");
const currentPage = () => portal ?? location.pathname.split("/")[1];
function subscribePage(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("continua:navigate", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("continua:navigate", update);
  };
}
function navigate(to: string, replace = false) {
  const dest = new URL(to, location.href);
  if (
    dest.origin !== location.origin ||
    !/^\/(sign-in|sign-up|student|staff|admin|local)(\/|$)/.test(dest.pathname)
  ) {
    if (replace) location.replace(dest.href);
    else location.assign(dest.href);
    return;
  }
  if (dest.href === location.href) return;
  if (replace) history.replaceState(null, "", dest);
  else history.pushState(null, "", dest);
  window.dispatchEvent(new Event("continua:navigate"));
}
const pushRoute = (to: string) => navigate(to);
const replaceRoute = (to: string) => navigate(to, true);
const studentPath = "/student";
const signInPath = authOrigin + "/sign-in";
const signUpPath = authOrigin + "/sign-up";
const client =
  (liveStudent || (localStudent && key?.startsWith("pk_test_"))) && url
    ? new ConvexReactClient(url)
    : null;

// Clerk's default session may already have aud=convex without the verified
// primary email. Explicitly request our template on every sign-in and refresh.
function useStudentAuth() {
  const { isLoaded, isSignedIn, getToken, sessionId, orgId, orgRole } =
    useAuth();
  const fetchAccessToken = useCallback(
    async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
      if (!sessionId) return null;
      try {
        return await getToken({
          template: "convex",
          skipCache: forceRefreshToken,
        });
      } catch {
        return null;
      }
    },
    [getToken, sessionId, orgId, orgRole],
  );
  return {
    isLoading: !isLoaded,
    isAuthenticated: !!isSignedIn,
    fetchAccessToken,
  };
}
function Failure() {
  return (
    <Retry
      retry={() => location.reload()}
      detail={
        liveStudent
          ? "We couldn’t verify your connection to Continua. Refresh this page to try again."
          : cloud
            ? "Check your connection and the development deployment on Convex Cloud. Use /local to check your account."
            : "Check your connection and make sure the local Convex server is running. Restart with npm run local if needed."
      }
    />
  );
}

class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Failure /> : this.props.children;
  }
}

function Redirect({ to }: { to: string }) {
  useEffect(() => {
    replaceRoute(to);
  }, [to]);
  return <SessionPending />;
}

function Student({ page }: { page: string }) {
  const access = useQuery(api.users.access);
  const { signOut } = useClerk();
  // PortalContent has already checked the student role. Both queries enforce
  // ownership server-side. Start them together but wait for sync before entry.
  const student = useQuery(api.students.me);
  const ensure = useMutation(api.students.ensure);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (access !== "sync" && !(access === "ready" && student === null)) return;
    let active = true;
    void ensure({}).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [access, student, ensure]);
  if (access === "blocked" || access === "verification_required")
    return (
      <section className="mx-auto max-w-md space-y-4 p-6">
        {access === "verification_required" ? (
          <>
            <h1>We couldn’t confirm your email</h1>
            <p>
              Sign out and sign back in with your verified email. You don’t need
              to create another account.
            </p>
          </>
        ) : (
          <>
            <h1>Student access only</h1>
            <p>Sign in with an active student account.</p>
          </>
        )}
        <Button onClick={() => void signOut({ redirectUrl: signInPath })}>
          Sign out
        </Button>
      </section>
    );
  if (failed) return <Failure />;
  if (access !== "ready" || !student) return <SessionPending />;

  if (page === "check-in")
    return (
      <Suspense fallback={<SessionPending />}>
        <CheckIn signedIn />
      </Suspense>
    );
  if (page === "student")
    return intentQuery() ? (
      <Suspense fallback={<SessionPending />}>
        <CompareRoute />
      </Suspense>
    ) : (
      <StudentPortal />
    );
  return (
    <div role="status" className="space-y-2">
      <Badge tone="positive">Connected to Convex</Badge>
      <h1>Student account saved</h1>
      <p>Record created on {new Date(student.createdAt).toLocaleString()}</p>
      <a className="underline" href={studentPath}>
        Open student account
      </a>
    </div>
  );
}

function Status({ children }: { children: ReactNode }) {
  const { signOut } = useClerk();
  const { isSignedIn } = useAuth();
  const [failed, setFailed] = useState(false);
  return (
    <section className="w-full max-w-md space-y-5 rounded-fu-lg border border-fu-line bg-fu-surface p-6">
      {children}
      {isSignedIn && (
        <Button
          variant="secondary"
          onClick={() => {
            setFailed(false);
            void signOut({ redirectUrl: "/local" }).catch(() =>
              setFailed(true),
            );
          }}
        >
          Sign out
        </Button>
      )}
      {failed && (
        <p role="alert">
          Sign-out failed. Check your connection and try again.
        </p>
      )}
      <div className="space-y-2 break-words border-t border-fu-line pt-4 text-sm text-fu-muted">
        <p>
          {cloud ? "Convex Cloud" : "Local Convex"} · {new URL(url).host}
        </p>
        <p>Clerk development · {atob(key.slice(8)).replace(/\$$/, "")}</p>
      </div>
    </section>
  );
}

function PortalRoute({ page }: { page: string }) {
  const identity = useQuery(api.portals.session);
  return (
    <>
      <TesterBanner
        tester={!!identity && "tester" in identity && identity.tester === true}
      />
      <PortalContent page={page} identity={identity} />
    </>
  );
}

function PortalContent({
  page,
  identity,
}: {
  page: string;
  identity: FunctionReturnType<typeof api.portals.session> | undefined;
}) {
  const { signOut } = useClerk();
  const activate = useAction(api.clerkSync.activateSignup);
  const [activation, setActivation] = useState<
    "waiting" | "blocked" | "failed"
  >("waiting");
  const kind = identity?.kind;
  useEffect(() => {
    if (kind !== "unlinked") return;
    let current = true;
    void activate({})
      .then((ok) => {
        if (current && !ok) setActivation("blocked");
      })
      .catch(() => {
        if (current) setActivation("failed");
      });
    return () => {
      current = false;
    };
  }, [kind, activate]);
  if (!identity || (identity.kind === "unlinked" && activation === "waiting"))
    return <SessionPending />;
  if (identity.kind === "unlinked" && activation === "failed")
    return <Failure />;
  if (identity.kind === "staff" || identity.kind === "student") {
    if (page === "check-in") {
      if (identity.kind === "student") return <Student page={page} />;
      return (
        <section className="mx-auto max-w-md space-y-4 p-6">
          <h1>Use a student account</h1>
          <p>Staff accounts can’t record student attendance.</p>
          <Button
            onClick={() =>
              void signOut({ redirectUrl: "/check-in" + location.hash })
            }
          >
            Switch account
          </Button>
        </section>
      );
    }
    const college = attendanceCollege(location.pathname);
    if (page === "staff" && identity.kind === "student") {
      return (
        <AccessFrame intent="sign-in">
          <FormSurface>
            <FormIntro title="Staff sign-in required">
              You’re signed in as a student.{" "}
              {college
                ? "Use a staff account assigned to this college to view attendance."
                : "Use your staff account to view applicants and program records."}
            </FormIntro>
            <Button
              onClick={() =>
                void signOut({
                  redirectUrl: college
                    ? signInPath + "?attendance=" + college
                    : signInPath,
                })
              }
            >
              Switch to a staff account
            </Button>
            <a
              className="text-center text-sm font-medium underline"
              href={authOrigin + "/student"}
            >
              Return to student portal
            </a>
          </FormSurface>
        </AccessFrame>
      );
    }
    const target = destination(
      identity.kind,
      page,
      location.origin,
      liveStudent,
      location.pathname,
      location.hash,
    );
    if (target)
      return (
        <Redirect
          to={target + (identity.kind === "student" ? intentQuery() : "")}
        />
      );
    return identity.kind === "staff" ? (
      <StaffPortal
        workspaces={identity.workspaces}
        tester={identity.tester === true}
      />
    ) : (
      <Student page={page} />
    );
  }
  return (
    <section className="mx-auto max-w-md space-y-4 p-6">
      <h1>
        {identity.kind === "verification_required"
          ? "We couldn’t confirm your email"
          : "Access isn’t available"}
      </h1>
      <p>
        {identity.kind === "verification_required"
          ? "Sign out and sign in again with a verified email."
          : identity.kind === "blocked"
            ? "Contact your account administrator for help."
            : "You need an active program assignment. If your invitation expired or access was paused, contact your administrator."}
      </p>
      <Button onClick={() => void signOut({ redirectUrl: signInPath })}>
        Sign out
      </Button>
    </section>
  );
}

function Routes({ page }: { page: string }) {
  const { isLoaded, isSignedIn, sessionId } = useAuth();
  const { isAuthenticated, isLoading } = useConvexAuth();
  if (!isLoaded) return <SessionPending />;
  if (!isSignedIn) {
    if (page === "check-in")
      return (
        <Suspense fallback={<SessionPending />}>
          <CheckIn signedIn={false} />
        </Suspense>
      );
    const college = attendanceCollege(location.pathname);
    if (page === "staff" && college)
      return <Redirect to={signInPath + "?attendance=" + college} />;
    if (page === "student" || page === "staff")
      return (
        <Redirect
          to={
            signInPath +
            (location.pathname.replace(/\/$/, "") ===
            (portal === "student" ? "/points" : "/student/points")
              ? "?view=points"
              : location.pathname.replace(/\/$/, "") ===
                  (portal === "student" ? "/record" : "/student/record")
                ? "?view=record"
                : intentQuery())
          }
        />
      );
    return (
      <Status>
        <h1>Local testing</h1>
        <p>
          Use a fictional account. The demo and student database are separate.
        </p>
        <div className="flex gap-5 font-medium text-fu-accent-text">
          <a href={signInPath}>Sign in</a>
          <a href={signUpPath}>Sign up</a>
        </div>
      </Status>
    );
  }
  const content = isLoading ? (
    <SessionPending />
  ) : isAuthenticated ? (
    <PortalRoute page={page} />
  ) : (
    <Failure />
  );
  return page === "local" ? (
    <Status>
      <Boundary key={sessionId}>{content}</Boundary>
    </Status>
  ) : (
    <Boundary key={sessionId}>{content}</Boundary>
  );
}

function Access({ intent }: { intent: Intent }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [email, changeEmail] = useState("");
  const [slow, setSlow] = useState(false);
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const service = clerkEmail(
    intent,
    signIn,
    signUp,
    replaceRoute,
    location.search,
  );
  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setSlow(true), 15000);
    return () => clearTimeout(timer);
  }, [isLoaded]);
  if (isSignedIn) return <Redirect to={studentReturnPath(location.search)} />;
  return (
    <AccessFrame
      intent={intent}
      notice={localStudent && <span>Development · Use fictional data</span>}
    >
      {!isLoaded && !slow && <SessionPending />}
      <AccessForm
        key={intent}
        staffRoster={
          intent === "sign-in" &&
          !!attendanceCollege(studentReturnPath(location.search))
        }
        intent={intent}
        client={service}
        ready={isLoaded}
        slow={slow}
        email={email}
        changeEmail={changeEmail}
        switchMode={(next) =>
          pushRoute(
            "/" +
              next +
              (studentReturnPath(location.search) === "/student/points"
                ? "?view=points"
                : studentReturnPath(location.search) === "/student/record"
                  ? "?view=record"
                  : intentQuery()),
          )
        }
        challenge={intent === "sign-up" && <div id="clerk-captcha" />}
      />
    </AccessFrame>
  );
}

function Pages() {
  const page = useSyncExternalStore(subscribePage, currentPage);
  const [ticket] = useState(() =>
    new URLSearchParams(location.search).get("__clerk_ticket"),
  );
  useEffect(() => {
    const title = {
      "check-in": "Information session",
      "sign-in": "Sign in",
      "sign-up": "Sign up",
      student: "Student",
      staff: "Staff",
    }[page];
    document.title = (title || "Local testing") + " | Continua";
  }, [page]);
  if (ticket && page === "sign-up") return <StaffInvitation ticket={ticket} />;
  if (page === "sign-in" || page === "sign-up") return <Access intent={page} />;
  const content = (
    <>
      <ClerkFailed>
        <Failure />
      </ClerkFailed>
      <ClerkLoaded>
        <ConvexProviderWithAuth client={client!} useAuth={useStudentAuth}>
          <Routes page={page} />
        </ConvexProviderWithAuth>
      </ClerkLoaded>
      <ClerkLoading>
        <SessionPending />
      </ClerkLoading>
    </>
  );
  if (page === "student" || page === "staff" || page === "check-in")
    return content;
  return (
    <main
      style={{ margin: 0 }}
      className="auth-frame flex min-h-dvh flex-col items-center justify-center gap-5 px-3 py-8"
    >
      <a
        href="/"
        className="flex items-center gap-2 text-xl font-semibold tracking-tight"
      >
        <BrandMark size={29} violet />
        Continua
      </a>
      <div className="auth-slot">{content}</div>
      {localStudent && (
        <p className="text-sm text-fu-muted">
          Development only · Use fictional data
        </p>
      )}
    </main>
  );
}

function App() {
  if (!client)
    return (
      <section className="max-w-md space-y-3 p-6">
        <h1>Start local sign-in</h1>
        <p>
          Stop the demo server and run <code>npm run dev</code> from the project
          folder. Then refresh the page.
        </p>
      </section>
    );
  return (
    <ClerkProvider
      publishableKey={key}
      routerPush={pushRoute}
      routerReplace={replaceRoute}
      signInUrl={signInPath}
      signUpUrl={signUpPath}
      signInForceRedirectUrl={studentPath}
      signUpForceRedirectUrl={studentPath}
      afterSignOutUrl={signInPath}
      telemetry={false}
    >
      <Pages />
    </ClerkProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
