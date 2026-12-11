import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpScreen } from "./sign-up-screen";

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create a student account"
      description="Student accounts start here. Counselors, program directors, program coordinators, and program admins join by invitation."
    >
      <SignUpScreen />
      <p className="mt-4 text-sm text-fu-body">
        Already have an account?{" "}
        <a className="font-medium text-fu-accent" href="/sign-in">
          Sign in
        </a>
      </p>
    </AuthShell>
  );
}
