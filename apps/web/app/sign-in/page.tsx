import { AuthShell } from "@/components/auth/auth-shell";
import { SignInScreen } from "./sign-in-screen";

export default function SignInPage() {
  return (
    <AuthShell title="Sign in" description="Students and invited staff sign in with email and password.">
      <SignInScreen audience="student" />
      <p className="mt-4 text-sm text-fu-body">
        <a className="font-medium text-fu-accent" href="/sign-up">
          Create a student account
        </a>
        <a className="ml-3 font-medium text-fu-accent" href="/invite">
          Accept a staff invitation
        </a>
      </p>
    </AuthShell>
  );
}
