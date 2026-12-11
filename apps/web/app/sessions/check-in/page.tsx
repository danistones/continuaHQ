import { Suspense } from "react";
import { SessionShell } from "@/components/sessions/session-shell";
import { CheckInForm } from "@/components/sessions/check-in-form";
import { CheckInScreen } from "./check-in-screen";

export default function CheckInPage() {
  return (
    <SessionShell
      title="Session check-in"
      description="At the end of the session, scan the QR code or enter the check-in code to mark attendance."
    >
      <Suspense fallback={<CheckInForm state="loading" />}>
        <CheckInScreen />
      </Suspense>
    </SessionShell>
  );
}
