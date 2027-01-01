import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button, Input } from "../ui";
import { FormAction, FormIntro, FormSurface } from "../patterns/Form";
import {
  digits,
  problem,
  type EmailCodeClient,
  type Intent,
  type Operation,
} from "./emailCode";
import "./access.css";

function Resend({
  until,
  busy,
  onClick,
}: {
  until: number;
  busy: boolean;
  onClick: () => void;
}) {
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => {
    if (seconds === 0) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);
  return (
    <Button
      type="button"
      variant="ghost"
      className="access-text"
      disabled={busy || seconds > 0}
      onClick={onClick}
    >
      {seconds ? `Resend in ${seconds}s` : "Resend code"}
    </Button>
  );
}

export type InitialState = {
  stage: "email" | "code";
  error?: string;
  pending?: Operation;
};

type Props = {
  intent: Intent;
  email: string;
  changeEmail: (value: string) => void;
  switchMode: (intent: Intent) => void;
  client: EmailCodeClient;
  ready?: boolean;
  slow?: boolean;
  challenge?: ReactNode;
  initial?: InitialState;
  preview?: "gallery" | "page";
  checkIn?: boolean;
  staffRoster?: boolean;
};

export function AccessForm({
  intent,
  email,
  changeEmail,
  switchMode,
  client,
  ready = true,
  slow = false,
  challenge,
  initial,
  preview,
  checkIn,
  staffRoster,
}: Props) {
  const [verifying, setVerifying] = useState(initial?.stage === "code");
  const [pending, setPending] = useState<Operation | undefined>(
    initial?.pending,
  );
  const [error, setError] = useState(initial?.error);
  const [code, setCode] = useState("");
  const [resent, setResent] = useState(false);
  const [until, setUntil] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const active = useRef(false);
  const registering = intent === "sign-up";
  const alternate = registering ? "sign-in" : "sign-up";
  const pendingLabel =
    pending === "verify"
      ? "Verifying…"
      : pending === "resend"
        ? "Resending…"
        : pending
          ? "Sending…"
          : !ready && slow
            ? "Connecting…"
            : undefined;
  // A frame callback can run before React replaces the email field.
  // Wait for the form to commit before focusing its current input.
  const focusOnCommit = useRef(false);
  useLayoutEffect(() => {
    if (!focusOnCommit.current || pending) return;
    focusOnCommit.current = false;
    const input = form.current?.querySelector("input");
    input?.focus();
    input?.select();
  });

  async function run(operation: Operation) {
    if (active.current || !ready || pending) return;
    const input = form.current?.querySelector("input");
    if (operation === "send" && (!email.trim() || !input?.validity.valid)) {
      setError("Enter a valid email address.");
      input?.focus();
      return;
    }
    if (operation === "verify" && code.length !== 6) {
      setError("Enter all six digits.");
      input?.focus();
      return;
    }
    active.current = true;
    setPending(operation);
    setError(undefined);
    setResent(false);
    try {
      if (operation === "verify") {
        await client.verify(code);
      } else {
        if (operation === "send") {
          const address = checkIn ? email.trim().toLowerCase() : email.trim();
          changeEmail(address);
          await client.send(address);
        } else {
          await client.resend();
          setResent(true);
        }
        focusOnCommit.current = true;
        setCode("");
        setUntil(Date.now() + 30000);
        setVerifying(true);
      }
    } catch (err) {
      focusOnCommit.current = true;
      if (
        operation === "verify" &&
        err &&
        typeof err === "object" &&
        "code" in err &&
        (err.code === "form_code_incorrect" ||
          err.code === "verification_failed" ||
          err.code === "verification_expired")
      )
        setCode("");
      setError(problem(err, operation));
    } finally {
      setPending(undefined);
      active.current = false;
    }
  }

  const switchLink = (
    <a
      href={preview ? "#/student/gallery/access-" + alternate : "/" + alternate}
      aria-disabled={!!pending}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
          return;
        event.preventDefault();
        if (!pending) {
          switchMode(alternate);
          requestAnimationFrame(() =>
            document.getElementById("access-email")?.focus(),
          );
        }
      }}
    >
      {registering ? "Sign in" : "Sign up"}
    </a>
  );

  return (
    <div className="access-form" data-intent={intent}>
      <FormSurface
        footer={
          verifying ? (
            <div className="access-options">
              <Button
                className="access-text"
                type="button"
                variant="ghost"
                disabled={!!pending}
                onClick={() => {
                  focusOnCommit.current = true;
                  setError(undefined);
                  setResent(false);
                  setCode("");
                  setVerifying(false);
                }}
              >
                Change email
              </Button>
              <Resend
                key={until}
                until={until}
                busy={!!pending}
                onClick={() => void run("resend")}
              />
            </div>
          ) : checkIn || staffRoster ? null : (
            <>
              {registering ? "Already have an account?" : "New student?"}{" "}
              {switchLink}
            </>
          )
        }
      >
        <div aria-live="polite">
          <FormIntro
            level={preview === "gallery" ? 3 : 1}
            title={
              verifying
                ? "Check your email"
                : checkIn
                  ? "Record your attendance"
                  : registering
                    ? "Create your account"
                    : staffRoster
                      ? "Staff sign-in"
                      : "Welcome back"
            }
          >
            {verifying ? (
              <>
                {resent
                  ? "We sent a new code to "
                  : "Enter the six-digit code sent to "}
                <b>{email}</b>.
              </>
            ) : checkIn ? (
              "Enter the email you’ll use to apply. We’ll send you a six-digit verification code."
            ) : staffRoster ? (
              "Use your college staff email to open the attendance roster."
            ) : registering ? (
              "Use your email to start your student profile."
            ) : (
              "We’ll email you a one-time code to sign in."
            )}
          </FormIntro>
        </div>
        <form
          ref={form}
          noValidate
          aria-busy={!!pending}
          onSubmit={(e) => {
            e.preventDefault();
            void run(verifying ? "verify" : "send");
          }}
        >
          {verifying ? (
            <Input
              key="code"
              label="Verification code"
              id="access-code"
              fieldSize="lg"
              name="code"
              type="text"
              enterKeyHint="go"
              className="access-code"
              inputMode="numeric"
              autoComplete={preview ? "off" : "one-time-code"}
              required
              pattern="[0-9]{6}"
              placeholder="000000"
              readOnly={!!pending}
              value={code}
              error={error}
              onChange={(e) => {
                setCode(digits(e.target.value));
                setError(undefined);
              }}
            />
          ) : (
            <Input
              key="email"
              label="Email address"
              id="access-email"
              fieldSize="lg"
              type="email"
              name={registering ? "emailAddress" : "identifier"}
              leadingIcon="mail"
              autoComplete={preview ? "off" : "email"}
              autoCapitalize="none"
              inputMode="email"
              enterKeyHint="send"
              spellCheck={false}
              placeholder="you@example.com"
              required
              readOnly={!!pending}
              value={email}
              onBlur={
                checkIn
                  ? (e) =>
                      changeEmail(e.currentTarget.value.trim().toLowerCase())
                  : undefined
              }
              error={error}
              onChange={(e) => {
                changeEmail(e.target.value);
                setError(undefined);
              }}
            />
          )}
          {!verifying && challenge}
          {!ready && slow && (
            <p role="alert" className="access-connection">
              Connecting is taking longer than usual. Check your connection or{" "}
              <a href={location.href}>reload this page</a>.
            </p>
          )}
          <FormAction pending={pendingLabel} disabled={!ready}>
            {verifying
              ? checkIn
                ? "Verify email"
                : registering
                  ? "Create account"
                  : "Sign in"
              : "Send code"}
          </FormAction>
        </form>
      </FormSurface>
    </div>
  );
}
