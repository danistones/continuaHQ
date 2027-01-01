export type Intent = "sign-in" | "sign-up";
export type Operation = "send" | "resend" | "verify";

export type EmailCodeClient = {
  send(email: string): Promise<void>;
  resend(): Promise<void>;
  verify(code: string): Promise<void>;
};

export function digits(value: string) {
  return value.replace(/\D/g, "").slice(0, 6);
}

// Keep untrusted API details, identifiers and verification codes out of the UI.
export function problem(error: unknown, operation: Operation) {
  const code =
    error && typeof error === "object" && "code" in error ? error.code : null;
  switch (code) {
    case "form_code_incorrect":
    case "verification_failed":
      return "That code didn’t match. Enter the six digits from your most recent email.";
    case "verification_expired":
    case "verification_not_sent":
    case "verification_attempts_exceeded":
      return "That code is no longer valid. Request a new one.";
    case "captcha_invalid":
    case "captcha_missing_token":
    case "captcha_expired":
      return "The security check didn’t finish. Please try again.";
    case "form_identifier_exists":
      return "Try signing in with this email instead.";
    case "form_identifier_not_found":
      return "Check your email address or create a student account.";
    case "form_param_format_invalid":
      return operation === "send"
        ? "Enter a valid email address."
        : "Enter all six digits.";
    case "too_many_requests":
    case "rate_limit_exceeded":
      return "Too many attempts. Wait a few minutes and try again.";
    case "additional_step":
      return "Your account needs another verification step. Please contact support.";
    default:
      return operation === "verify"
        ? "We couldn’t verify your code. Check your connection and try again."
        : "We couldn’t send a code. Check your connection and try again.";
  }
}
