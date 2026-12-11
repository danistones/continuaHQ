import { AuthShell } from "@/components/auth/auth-shell";
import { SignInScreen } from "../sign-in/sign-in-screen";

export default function StaffSignInPage() {
  return (
    <AuthShell
      title="Staff sign in"
      description="Program staff sign in here after accepting an invitation. Staff accounts are not created from public sign-up."
    >
      <SignInScreen audience="staff" />
      <p className="mt-4 text-sm text-fu-body">
        <a className="font-medium text-fu-accent" href="/invite">
          Accept an invitation
        </a>
      </p>
    </AuthShell>
  );
}
