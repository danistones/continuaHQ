import { studentReturnPath } from "../guideRoutes.ts";
import { isClerkAPIResponseError } from "@clerk/react/errors";
import type { useSignIn, useSignUp } from "@clerk/react";
import type { EmailCodeClient, Intent } from "./emailCode";

async function check(request: Promise<{ error: unknown }>) {
  try {
    const { error } = await request;
    if (error) throw error;
  } catch (error) {
    // Clerk wraps field failures (e.g. wrong code) in a general API response.
    if (isClerkAPIResponseError(error) && error.errors.length)
      throw error.errors[0];
    throw error;
  }
}

/** Only Clerk handles codes. The server assigns every public registration its student role. */
export function clerkEmail(
  intent: Intent,
  signIn: ReturnType<typeof useSignIn>["signIn"],
  signUp: ReturnType<typeof useSignUp>["signUp"],
  onComplete: (url: string) => void,
  search = "",
): EmailCodeClient {
  const registering = intent === "sign-up";
  const resend = () =>
    check(
      registering
        ? signUp.verifications.sendEmailCode()
        : signIn.emailCode.sendCode(),
    );

  return {
    async send(emailAddress) {
      if (registering) {
        await check(
          signUp.create({
            emailAddress,
            unsafeMetadata: { registrationSource: "continua-student" },
          }),
        );
        await resend();
      } else {
        await check(signIn.emailCode.sendCode({ emailAddress }));
      }
    },
    resend,
    async verify(code) {
      const attempt = registering ? signUp : signIn;
      if (attempt.status !== "complete") {
        await check(
          registering
            ? signUp.verifications.verifyEmailCode({ code })
            : signIn.emailCode.verifyCode({ code }),
        );
      }
      if (attempt.status !== "complete") throw { code: "additional_step" };
      await check(
        attempt.finalize({
          navigate: ({ session, decorateUrl }) => {
            if (session.currentTask) throw { code: "additional_step" };
            onComplete(decorateUrl(studentReturnPath(search)));
          },
        }),
      );
    },
  };
}

// Keep the QR route mounted while Clerk establishes the session. A transfer
// only happens after Clerk has verified the code and found no existing account.
export function checkInEmail(
  signIn: ReturnType<typeof useSignIn>["signIn"],
  signUp: ReturnType<typeof useSignUp>["signUp"],
): EmailCodeClient {
  const resend = () => check(signIn.emailCode.sendCode());
  return {
    async send(identifier) {
      await check(signIn.create({ identifier, signUpIfMissing: true }));
      await resend();
    },
    resend,
    async verify(code) {
      let transfer = signIn.isTransferable;
      if (signIn.status !== "complete" && !transfer) {
        try {
          await check(signIn.emailCode.verifyCode({ code }));
          transfer = signIn.isTransferable;
        } catch (error) {
          // Clerk signals a verified new address with this specific response.
          // Only a provider-issued transfer can register a new student.
          if (
            !error ||
            typeof error !== "object" ||
            !("code" in error) ||
            error.code !== "sign_up_if_missing_transfer"
          )
            throw error;
          transfer = true;
        }
      }
      let attempt: typeof signIn | typeof signUp = signIn;
      if (transfer) {
        if (signUp.status !== "complete")
          await check(
            signUp.create({
              transfer: true,
              unsafeMetadata: { registrationSource: "continua-student" },
            }),
          );
        attempt = signUp;
      }
      if (attempt.status !== "complete") throw { code: "additional_step" };
      await check(
        attempt.finalize({
          navigate: ({ session }) => {
            if (session.currentTask) throw { code: "additional_step" };
          },
        }),
      );
    },
  };
}
